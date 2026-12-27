import { LIMITS, type Machine, type State } from './domain';
import { MAX_MODEL_BYTES, validateStoredModel } from './storage';

// Wire format v1. Keep this order independent of the tabs and examples in the UI.
const kinds = ['dfa', 'nfa', 'pda', 'tm', 'cfg'] as const;
const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
const uuid = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/;

class Writer {
  private data = new Uint8Array(MAX_MODEL_BYTES);
  private view = new DataView(this.data.buffer);
  private offset = 0;

  finish() {
    return this.data.slice(0, this.offset);
  }

  // Unsigned LEB128. Counts, short strings and state indices usually take one byte.
  uint(value: number) {
    while (value >= 128) {
      this.view.setUint8(this.offset++, value | 128);
      value >>>= 7;
    }
    this.view.setUint8(this.offset++, value);
  }

  text(value: string) {
    if (/\p{Surrogate}/u.test(value)) throw new Error('Texto Unicode incompleto.');
    const bytes = encoder.encode(value);
    this.uint(bytes.length);
    this.data.set(bytes, this.offset);
    this.offset += bytes.length;
  }

  symbol(value: string) {
    this.uint(value === '' ? 0 : value.codePointAt(0)! + 1);
  }

  // Consecutive IDs are implicit. Older drafts keep their UUIDs in 16 bytes.
  id(value: string, expected: string) {
    if (value === expected) return this.uint(0);
    if (uuid.test(value)) {
      this.uint(1);
      for (const byte of value.match(/[\da-f]{2}/g)!) this.view.setUint8(this.offset++, parseInt(byte, 16));
    } else {
      this.uint(2);
      this.text(value);
    }
  }

  coordinate(value: number) {
    if (Number.isInteger(value) && value >= 0 && value < 16383 && !Object.is(value, -0)) {
      this.uint(value + 1);
    } else {
      this.uint(0);
      this.view.setFloat64(this.offset, value);
      this.offset += 8;
    }
  }
}

class Reader {
  private view: DataView;
  private offset = 0;

  constructor(private data: Uint8Array) {
    this.view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  }

  finish() {
    if (this.offset !== this.data.length) throw new Error('Datos sobrantes.');
  }

  uint() {
    let result = 0;
    for (let shift = 0; shift <= 14; shift += 7) {
      const byte = this.view.getUint8(this.offset++);
      result |= (byte & 127) << shift;
      if (byte < 128) return result;
    }
    throw new Error('Longitud inválida.');
  }

  list<T>(limit: number, read: (index: number) => T): T[] {
    const length = this.uint();
    if (length > limit) throw new Error('Se excedió el límite de elementos.');
    return Array.from({ length }, (_, index) => read(index));
  }

  text() {
    const length = this.uint();
    const start = this.offset;
    this.offset += length;
    if (this.offset > this.data.length) throw new Error('Texto incompleto.');
    return decoder.decode(this.data.subarray(start, this.offset));
  }

  symbol() {
    const code = this.uint();
    return code ? String.fromCodePoint(code - 1) : '';
  }

  id(expected: string) {
    switch (this.uint()) {
      case 0: return expected;
      case 1: {
        const hex = Array.from({ length: 16 }, () => this.view.getUint8(this.offset++).toString(16).padStart(2, '0')).join('');
        return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
      }
      case 2: return this.text();
      default: throw new Error('Identificador inválido.');
    }
  }

  coordinate() {
    const value = this.uint();
    if (value) return value - 1;
    const result = this.view.getFloat64(this.offset);
    this.offset += 8;
    return result;
  }
}

export function packModel(machine: Machine) {
  validateStoredModel(machine);
  const out = new Writer();
  out.uint(kinds.indexOf(machine.kind));
  out.text(machine.name);
  out.text(machine.alphabet.join(''));

  const indices = new Map(machine.states.map(({ id }, i) => [id, i]));
  const reference = (id: string) => out.uint(indices.get(id)!);
  out.uint(machine.states.length);
  machine.states.forEach(({ id, name, x, y }, i) => {
    out.id(id, 'q' + i);
    out.text(name);
    out.coordinate(x);
    out.coordinate(y);
  });
  for (const role of [machine.initialStateIds, machine.acceptingStateIds]) {
    out.uint(role.length);
    role.forEach(reference);
  }

  out.uint(machine.transitions.length);
  machine.transitions.forEach((rule, i) => {
    out.id(rule.id, machine.kind[0] + i);
    reference(rule.from);
    reference(rule.to);
    out.symbol(rule.read);
    if (machine.kind === 'pda') {
      const { pop, push } = machine.transitions[i];
      out.symbol(pop);
      out.text(push.join(''));
    } else if (machine.kind === 'tm') {
      const { write, move } = machine.transitions[i];
      out.symbol(write);
      out.uint(move === 'R' ? 1 : 0);
    }
  });

  if (machine.kind === 'pda') {
    out.text(machine.stackAlphabet.join(''));
    out.symbol(machine.initialStackSymbol);
  } else if (machine.kind === 'tm') {
    out.text(machine.tapeAlphabet.join(''));
    out.symbol(machine.leftMarker);
    out.symbol(machine.blankSymbol);
    out.uint(machine.rejectStateId ? indices.get(machine.rejectStateId)! + 1 : 0);
  } else if (machine.kind === 'cfg') {
    out.text(machine.nonterminals.join(''));
    out.symbol(machine.startSymbol);
    out.uint(machine.productions.length);
    machine.productions.forEach(({ id, left, right }, i) => {
      out.id(id, 'c' + i);
      out.symbol(left);
      out.text(right.join(''));
    });
  }
  return out.finish();
}

export function unpackModel(bytes: Uint8Array): Machine {
  const input = new Reader(bytes);
  const kind = kinds[input.uint()];
  if (!kind) throw new Error('Tipo de modelo desconocido.');
  const name = input.text();
  const alphabet = Array.from(input.text());
  const states = input.list<State>(LIMITS.states, i => ({
    id: input.id('q' + i), name: input.text(), x: input.coordinate(), y: input.coordinate(),
  }));
  let referenceLength = 0;
  const reference = () => {
    const state = states[input.uint()];
    if (!state || (referenceLength += state.id.length) > MAX_MODEL_BYTES) throw new Error('Referencia inválida.');
    return state.id;
  };
  const initialStateIds = input.list(states.length, reference);
  const acceptingStateIds = input.list(states.length, reference);
  const transitions = input.list(LIMITS.transitions, i => {
    const rule = { id: input.id(kind[0] + i), from: reference(), to: reference(), read: input.symbol() };
    if (kind === 'pda') return { ...rule, pop: input.symbol(), push: Array.from(input.text()) };
    if (kind === 'tm') return { ...rule, write: input.symbol(), move: ['L', 'R'][input.uint()] };
    return rule;
  });

  const model = { schemaVersion: 1, kind, name, alphabet, states, initialStateIds, acceptingStateIds, transitions };
  if (kind === 'pda') {
    Object.assign(model, { stackAlphabet: Array.from(input.text()), initialStackSymbol: input.symbol() });
  } else if (kind === 'tm') {
    const tapeAlphabet = Array.from(input.text());
    const leftMarker = input.symbol();
    const blankSymbol = input.symbol();
    const reject = input.uint();
    Object.assign(model, { tapeAlphabet, leftMarker, blankSymbol, rejectStateId: reject ? states[reject - 1].id : '' });
  } else if (kind === 'cfg') {
    const nonterminals = Array.from(input.text());
    const startSymbol = input.symbol();
    const productions = input.list(LIMITS.cfgProductions, i => ({
      id: input.id('c' + i), left: input.symbol(), right: Array.from(input.text()),
    }));
    Object.assign(model, { nonterminals, startSymbol, productions });
  }
  input.finish();
  return validateStoredModel(model);
}
