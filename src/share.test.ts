import { deflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { LIMITS, type Machine, type TmMachine } from './domain';
import { CFG_PRESETS, createBlankMachine, EXAMPLES, MACHINE_PRESETS } from './examples';
import { packModel } from './modelBytes';
import { createModelLink, INVALID_LINK, readModelLink } from './share';
import { MAX_MODEL_BYTES } from './storage';

const origin = 'https://thomasserna.github.io';
const linkFor = (machine: Machine) => createModelLink(machine, origin);
const examples = Object.values(MACHINE_PRESETS).flat().map(preset => preset.machine);

describe('enlaces de modelos', () => {
  it('lee enlaces de la versión 1 aunque cambie el codificador', async () => {
    const hash = '#m1eJwFwVsRgCAQhtHv3yGCAYjAUsEkO4MPvqB4SWJIangOyxr92Vu0fMaV25bfftxW3LBRpqaw4V-aEiIBDqpIjqg_FiENKQ';
    const machine = await readModelLink(origin + '/formal-languages/' + hash);
    expect(machine.kind).toBe('dfa');
    expect(machine.name).toBe('Cantidad par de unos');
    expect(machine.states[1]).toEqual({ id: 'q1', name: 'q1', x: 530, y: 230 });
    expect(machine.transitions[3]).toEqual({ id: 'd3', from: 'q1', to: 'q0', read: '1' });
  });

  it.each(examples)('reconstruye $name en un enlace compacto', async machine => {
    const link = await linkFor(machine);
    const url = new URL(link);
    expect(url.origin).toBe(origin);
    expect(url.hash).toMatch(/^#m1[\w-]+$/);
    expect(url.hash.length).toBeLessThan(JSON.stringify(machine).length / 2);
    expect(await readModelLink(link)).toStrictEqual(machine);
  });

  it.each(Object.values(EXAMPLES))('conserva un borrador vacío de tipo $kind', async ({ kind }) => {
    const empty = createBlankMachine(kind);
    expect(await readModelLink(await linkFor(empty))).toStrictEqual(empty);
  });

  it('conserva UUID anteriores, coordenadas exactas, roles en orden y símbolos fuera del BMP', async () => {
    const id = 'da19fd0c-14eb-4369-8d70-45dbf7814ea0';
    const machine: Machine = {
      schemaVersion: 1, kind: 'nfa', name: '\uFEFFNombres • # + 💭', alphabet: ['🍎', 'ñ'],
      states: [
        { id, name: 'uno', x: -123.987654321, y: 0.1 + 0.2 },
        { id: 'q1', name: '', x: 16383, y: -0 },
        { id: 'otro', name: '𝓐', x: -200, y: 28 },
      ],
      initialStateIds: ['otro', id], acceptingStateIds: ['q1', 'otro', id],
      transitions: [
        { id: 'n0', from: 'q1', to: id, read: '' },
        { id: 'regla / #1', from: id, to: 'otro', read: '🍎' },
      ],
    };
    expect(await readModelLink(await linkFor(machine))).toStrictEqual(machine);
  });

  it('mantiene producciones vacías y símbolos de la gramática en su orden original', async () => {
    const machine: Machine = {
      ...CFG_PRESETS[0].machine, name: '', alphabet: ['🍎', '☀'], nonterminals: ['Α', '𝓢'], startSymbol: '𝓢',
      productions: [
        { id: '5d871aa6-31b0-4b34-afa0-a16113085450', left: '𝓢', right: [] },
        { id: '1', left: 'Α', right: ['☀', '𝓢', '🍎'] },
      ],
    };
    expect(await readModelLink(await linkFor(machine))).toStrictEqual(machine);
  });

  it('admite el límite de estados y transiciones, incluso en borradores incompletos', async () => {
    const machine: TmMachine = {
      ...EXAMPLES.tm as TmMachine, name: 'Turing 🐢'.repeat(15), initialStateIds: [], acceptingStateIds: [],
      states: Array.from({ length: LIMITS.states }, (_, i) => ({ id: 'q' + i, name: 'q' + i, x: i * 3, y: i - 1 })),
      rejectStateId: 'q0',
      transitions: Array.from({ length: LIMITS.transitions }, (_, i) => ({
        id: 't' + i, from: 'q' + i % 50, to: 'q' + (i + 1) % 50, read: '0', write: 'X', move: i % 2 ? 'R' : 'L',
      })),
    };
    const link = await linkFor(machine);
    expect(link.length).toBeLessThan(2000);
    expect(await readModelLink(link)).toStrictEqual(machine);
  });

  it('rechaza versiones desconocidas, datos ajenos, enlaces cortados y contenido alterado', async () => {
    const link = await linkFor(EXAMPLES.pda);
    const index = link.indexOf('#') + 10;
    for (const invalid of [
      '', 'texto', origin + '/#lab', origin + '/#m1', origin + '/#m1!!!', origin + '/#m1bm8',
      link.replace('#m1', '#m2'), link.slice(0, -1), link + 'x',
      link.slice(0, index) + (link[index] === 'A' ? 'B' : 'A') + link.slice(index + 1),
      link.replace('https:', 'javascript:'),
    ]) {
      await expect(readModelLink(invalid)).rejects.toThrow(INVALID_LINK);
    }
  });

  it('descarta contenido descomprimido excesivo, modelos truncados y referencias inválidas', async () => {
    const bytes = packModel(EXAMPLES.dfa);
    const malformed = bytes.slice();
    malformed[malformed.length - 3] = LIMITS.states;
    for (const data of [new Uint8Array(MAX_MODEL_BYTES + 1), bytes.slice(0, -1), new Uint8Array([...bytes, 0]), malformed]) {
      const link = origin + '/#m1' + deflateSync(data).toString('base64url');
      await expect(readModelLink(link)).rejects.toThrow(INVALID_LINK);
    }
  });
});
