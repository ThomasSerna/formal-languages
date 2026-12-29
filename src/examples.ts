import type {
  CfgMachine,
  CfgProduction,
  FiniteMachine,
  Machine,
  MachineKind,
  PdaMachine,
  PdaTransition,
  State,
  TmMachine,
  TmTransition,
} from './domain'

const state = (id: string, x: number, y: number): State => ({ id, name: id, x, y })
const finite = (id: string, from: string, to: string, read: string) => ({ id, from, to, read })
const pda = (id: string, from: string, to: string, read: string, pop: string, push: string[]): PdaTransition => ({ id, from, to, read, pop, push })
const tm = (id: string, from: string, to: string, read: string, write: string, move: 'L' | 'R'): TmTransition => ({ id, from, to, read, write, move })
const prod = (id: string, left: string, right: string[]): CfgProduction => ({ id, left, right })

export interface MachinePreset<M extends Machine = Machine> {
  id: string
  label: string
  description: string
  sampleInput: string
  machine: M
}

export type CfgPreset = MachinePreset<CfgMachine>

export const DFA_PRESETS: MachinePreset<FiniteMachine>[] = [
  {
    id: 'even-ones',
    label: 'Cantidad par de unos',
    description: '#1(w) ≡ 0 (mod 2)',
    sampleInput: '1010',
    machine: {
      schemaVersion: 1, kind: 'dfa', name: 'Cantidad par de unos', alphabet: ['0', '1'],
      states: [state('q0', 230, 230), state('q1', 530, 230)], initialStateIds: ['q0'], acceptingStateIds: ['q0'],
      transitions: [finite('d0', 'q0', 'q0', '0'), finite('d1', 'q0', 'q1', '1'), finite('d2', 'q1', 'q1', '0'), finite('d3', 'q1', 'q0', '1')],
    },
  },
  {
    id: 'divisible-by-3',
    label: 'Múltiplos de 3',
    description: 'val(w) ≡ 0 (mod 3)',
    sampleInput: '1001',
    machine: {
      schemaVersion: 1, kind: 'dfa', name: 'Múltiplos de 3 en binario', alphabet: ['0', '1'],
      states: [state('q0', 150, 230), state('q1', 410, 230), state('q2', 670, 230)],
      initialStateIds: ['q0'], acceptingStateIds: ['q0'],
      transitions: [
        finite('m0', 'q0', 'q0', '0'), finite('m1', 'q0', 'q1', '1'),
        finite('m2', 'q1', 'q2', '0'), finite('m3', 'q1', 'q0', '1'),
        finite('m4', 'q2', 'q1', '0'), finite('m5', 'q2', 'q2', '1'),
      ],
    },
  },
  {
    id: 'no-aa',
    label: 'Sin «aa» seguidas',
    description: '(b + ab)*(ε + a)',
    sampleInput: 'ababa',
    machine: {
      schemaVersion: 1, kind: 'dfa', name: 'Cadenas sin dos «a» seguidas', alphabet: ['a', 'b'],
      states: [state('q0', 150, 230), state('q1', 410, 230), state('q2', 670, 230)],
      initialStateIds: ['q0'], acceptingStateIds: ['q0', 'q1'],
      transitions: [
        finite('a0', 'q0', 'q0', 'b'), finite('a1', 'q0', 'q1', 'a'),
        finite('a2', 'q1', 'q0', 'b'), finite('a3', 'q1', 'q2', 'a'),
        finite('a4', 'q2', 'q2', 'a'), finite('a5', 'q2', 'q2', 'b'),
      ],
    },
  },
  {
    id: 'contains-101',
    label: 'Contiene 101',
    description: '(0+1)*101(0+1)*',
    sampleInput: '011010',
    machine: {
      schemaVersion: 1, kind: 'dfa', name: 'Cadenas que contienen 101', alphabet: ['0', '1'],
      states: [state('q0', 100, 260), state('q1', 310, 120), state('q2', 520, 260), state('q3', 730, 260)],
      initialStateIds: ['q0'], acceptingStateIds: ['q3'],
      transitions: [
        finite('s0', 'q0', 'q0', '0'), finite('s1', 'q0', 'q1', '1'),
        finite('s2', 'q1', 'q2', '0'), finite('s3', 'q1', 'q1', '1'),
        finite('s4', 'q2', 'q0', '0'), finite('s5', 'q2', 'q3', '1'),
        finite('s6', 'q3', 'q3', '0'), finite('s7', 'q3', 'q3', '1'),
      ],
    },
  },
]

export const NFA_PRESETS: MachinePreset<FiniteMachine>[] = [
  {
    id: 'ends-with-01',
    label: 'Termina en 01',
    description: '(0+1)*01',
    sampleInput: '1101',
    machine: {
      schemaVersion: 1, kind: 'nfa', name: 'Cadenas que terminan en 01', alphabet: ['0', '1'],
      states: [state('s', 100, 230), state('q0', 300, 230), state('q1', 500, 230), state('q2', 700, 230)],
      initialStateIds: ['s'], acceptingStateIds: ['q2'],
      transitions: [finite('n0', 's', 'q0', ''), finite('n1', 'q0', 'q0', '0'), finite('n2', 'q0', 'q0', '1'), finite('n3', 'q0', 'q1', '0'), finite('n4', 'q1', 'q2', '1')],
    },
  },
  {
    id: 'third-from-last-1',
    label: 'Antepenúltimo es 1',
    description: '(0+1)*1(0+1)(0+1)',
    sampleInput: '0101',
    machine: {
      schemaVersion: 1, kind: 'nfa', name: 'Antepenúltimo símbolo igual a 1', alphabet: ['0', '1'],
      states: [state('q0', 100, 230), state('q1', 300, 230), state('q2', 500, 230), state('q3', 700, 230)],
      initialStateIds: ['q0'], acceptingStateIds: ['q3'],
      transitions: [
        finite('k0', 'q0', 'q0', '0'), finite('k1', 'q0', 'q0', '1'), finite('k2', 'q0', 'q1', '1'),
        finite('k3', 'q1', 'q2', '0'), finite('k4', 'q1', 'q2', '1'),
        finite('k5', 'q2', 'q3', '0'), finite('k6', 'q2', 'q3', '1'),
      ],
    },
  },
  {
    id: 'multiple-of-2-or-3',
    label: 'Longitud par o múltiplo de 3',
    description: '(aa)* + (aaa)*',
    sampleInput: 'aaa',
    machine: {
      schemaVersion: 1, kind: 'nfa', name: 'Longitud par o múltiplo de 3', alphabet: ['a'],
      states: [
        state('s', 100, 230),
        state('p0', 320, 120), state('p1', 560, 120),
        state('r0', 320, 340), state('r1', 520, 420), state('r2', 680, 290),
      ],
      initialStateIds: ['s'], acceptingStateIds: ['p0', 'r0'],
      transitions: [
        finite('u0', 's', 'p0', ''), finite('u1', 'p0', 'p1', 'a'), finite('u2', 'p1', 'p0', 'a'),
        finite('u3', 's', 'r0', ''), finite('u4', 'r0', 'r1', 'a'), finite('u5', 'r1', 'r2', 'a'), finite('u6', 'r2', 'r0', 'a'),
      ],
    },
  },
  {
    id: 'ends-aa-or-bb',
    label: 'Termina en aa o bb',
    description: '(a+b)*(aa + bb)',
    sampleInput: 'ababb',
    machine: {
      schemaVersion: 1, kind: 'nfa', name: 'Termina en aa o bb · dos iniciales', alphabet: ['a', 'b'],
      states: [
        state('a0', 150, 120), state('a1', 400, 120), state('a2', 650, 120),
        state('b0', 150, 350), state('b1', 400, 350), state('b2', 650, 350),
      ],
      initialStateIds: ['a0', 'b0'], acceptingStateIds: ['a2', 'b2'],
      transitions: [
        finite('e0', 'a0', 'a0', 'a'), finite('e1', 'a0', 'a0', 'b'), finite('e2', 'a0', 'a1', 'a'), finite('e3', 'a1', 'a2', 'a'),
        finite('e4', 'b0', 'b0', 'a'), finite('e5', 'b0', 'b0', 'b'), finite('e6', 'b0', 'b1', 'b'), finite('e7', 'b1', 'b2', 'b'),
      ],
    },
  },
]

export const PDA_PRESETS: MachinePreset<PdaMachine>[] = [
  {
    id: 'anbn',
    label: 'aⁿbⁿ',
    description: '{aⁿbⁿ | n ≥ 0}',
    sampleInput: 'aabb',
    machine: {
      schemaVersion: 1, kind: 'pda', name: 'aⁿbⁿ · primero a, después b', alphabet: ['a', 'b'],
      states: [state('p', 180, 230), state('q', 460, 230), state('f', 700, 230)], initialStateIds: ['p'], acceptingStateIds: ['f'],
      stackAlphabet: ['⊥', 'A'], initialStackSymbol: '⊥',
      transitions: [pda('p0', 'p', 'p', 'a', '⊥', ['A', '⊥']), pda('p1', 'p', 'p', 'a', 'A', ['A', 'A']), pda('p2', 'p', 'q', 'b', 'A', []), pda('p3', 'q', 'q', 'b', 'A', []), pda('p4', 'p', 'f', '', '⊥', ['⊥']), pda('p5', 'q', 'f', '', '⊥', ['⊥'])],
    },
  },
  {
    id: 'parentheses',
    label: 'Paréntesis balanceados',
    description: '{w ∈ {(, )}* | balanceados}',
    sampleInput: '(()())',
    machine: {
      schemaVersion: 1, kind: 'pda', name: 'Paréntesis balanceados', alphabet: ['(', ')'],
      states: [state('q0', 220, 230), state('f', 540, 230)],
      initialStateIds: ['q0'], acceptingStateIds: ['f'],
      stackAlphabet: ['⊥', '('], initialStackSymbol: '⊥',
      transitions: [
        pda('b0', 'q0', 'q0', '(', '⊥', ['(', '⊥']),
        pda('b1', 'q0', 'q0', '(', '(', ['(', '(']),
        pda('b2', 'q0', 'q0', ')', '(', []),
        pda('b3', 'q0', 'f', '', '⊥', ['⊥']),
      ],
    },
  },
  {
    id: 'even-palindromes',
    label: 'Palíndromos pares',
    description: '{ww^R | w ∈ {a, b}*}',
    sampleInput: 'abba',
    machine: {
      schemaVersion: 1, kind: 'pda', name: 'Palíndromos pares · ww^R', alphabet: ['a', 'b'],
      states: [state('p', 180, 230), state('q', 460, 230), state('f', 720, 230)],
      initialStateIds: ['p'], acceptingStateIds: ['f'],
      stackAlphabet: ['⊥', 'a', 'b'], initialStackSymbol: '⊥',
      transitions: [
        pda('r0', 'p', 'p', 'a', '⊥', ['a', '⊥']),
        pda('r1', 'p', 'p', 'a', 'a', ['a', 'a']),
        pda('r2', 'p', 'p', 'a', 'b', ['a', 'b']),
        pda('r3', 'p', 'p', 'b', '⊥', ['b', '⊥']),
        pda('r4', 'p', 'p', 'b', 'a', ['b', 'a']),
        pda('r5', 'p', 'p', 'b', 'b', ['b', 'b']),
        pda('r6', 'p', 'q', '', '⊥', ['⊥']),
        pda('r7', 'p', 'q', '', 'a', ['a']),
        pda('r8', 'p', 'q', '', 'b', ['b']),
        pda('r9', 'q', 'q', 'a', 'a', []),
        pda('r10', 'q', 'q', 'b', 'b', []),
        pda('r11', 'q', 'f', '', '⊥', ['⊥']),
      ],
    },
  },
  {
    id: 'equal-a-b',
    label: 'Igual cantidad de a y b',
    description: '{w ∈ {a, b}* | #a(w) = #b(w)}',
    sampleInput: 'baab',
    machine: {
      schemaVersion: 1, kind: 'pda', name: 'Igual cantidad de a y b', alphabet: ['a', 'b'],
      states: [state('q0', 220, 230), state('f', 540, 230)],
      initialStateIds: ['q0'], acceptingStateIds: ['f'],
      stackAlphabet: ['⊥', 'A', 'B'], initialStackSymbol: '⊥',
      transitions: [
        pda('c0', 'q0', 'q0', 'a', '⊥', ['A', '⊥']),
        pda('c1', 'q0', 'q0', 'a', 'A', ['A', 'A']),
        pda('c2', 'q0', 'q0', 'a', 'B', []),
        pda('c3', 'q0', 'q0', 'b', '⊥', ['B', '⊥']),
        pda('c4', 'q0', 'q0', 'b', 'B', ['B', 'B']),
        pda('c5', 'q0', 'q0', 'b', 'A', []),
        pda('c6', 'q0', 'f', '', '⊥', ['⊥']),
      ],
    },
  },
]

export const TM_PRESETS: MachinePreset<TmMachine>[] = [
  {
    id: '0n1n',
    label: '0ⁿ1ⁿ',
    description: '{0ⁿ1ⁿ | n ≥ 0}',
    sampleInput: '0011',
    machine: {
      schemaVersion: 1, kind: 'tm', name: '0ⁿ1ⁿ · emparejar ceros y unos', alphabet: ['0', '1'],
      states: [state('s', 90, 240), state('q0', 280, 240), state('q1', 470, 100), state('q2', 470, 380), state('q3', 650, 240), state('t', 820, 140), state('r', 820, 360)],
      initialStateIds: ['s'], acceptingStateIds: ['t'], rejectStateId: 'r',
      tapeAlphabet: ['0', '1', 'X', 'Y', '⊢', '␣'], leftMarker: '⊢', blankSymbol: '␣',
      transitions: [
        tm('t0', 's', 'q0', '⊢', '⊢', 'R'),
        tm('t1', 'q0', 'q0', 'X', 'X', 'R'), tm('t2', 'q0', 'q1', '0', 'X', 'R'), tm('t3', 'q0', 'q3', 'Y', 'Y', 'R'), tm('t4', 'q0', 't', '␣', '␣', 'R'),
        tm('t5', 'q1', 'q1', '0', '0', 'R'), tm('t6', 'q1', 'q1', 'Y', 'Y', 'R'), tm('t7', 'q1', 'q2', '1', 'Y', 'L'),
        ...['0', '1', 'X', 'Y'].map((letter, index) => tm(`t${index + 8}`, 'q2', 'q2', letter, letter, 'L')),
        tm('t12', 'q2', 'q0', '⊢', '⊢', 'R'), tm('t13', 'q3', 'q3', 'Y', 'Y', 'R'), tm('t14', 'q3', 't', '␣', '␣', 'R'),
      ],
    },
  },
  {
    id: 'anbncn',
    label: 'aⁿbⁿcⁿ',
    description: '{aⁿbⁿcⁿ | n ≥ 0}',
    sampleInput: 'aabbcc',
    machine: {
      schemaVersion: 1, kind: 'tm', name: 'aⁿbⁿcⁿ · tres bloques iguales', alphabet: ['a', 'b', 'c'],
      states: [
        state('s', 60, 290), state('q0', 250, 290),
        state('q1', 460, 90), state('q2', 810, 120),
        state('q3', 600, 295), state('q4', 520, 470),
        state('t', 250, 470), state('r', 810, 470),
      ],
      initialStateIds: ['s'], acceptingStateIds: ['t'], rejectStateId: 'r',
      tapeAlphabet: ['a', 'b', 'c', 'X', 'Y', 'Z', '⊢', '␣'], leftMarker: '⊢', blankSymbol: '␣',
      transitions: [
        tm('a0', 's', 'q0', '⊢', '⊢', 'R'),
        tm('a1', 'q0', 'q0', 'X', 'X', 'R'), tm('a2', 'q0', 'q1', 'a', 'X', 'R'), tm('a3', 'q0', 'q4', 'Y', 'Y', 'R'), tm('a4', 'q0', 't', '␣', '␣', 'R'),
        tm('a5', 'q1', 'q1', 'a', 'a', 'R'), tm('a6', 'q1', 'q1', 'Y', 'Y', 'R'), tm('a7', 'q1', 'q2', 'b', 'Y', 'R'),
        tm('a8', 'q2', 'q2', 'b', 'b', 'R'), tm('a9', 'q2', 'q2', 'Z', 'Z', 'R'), tm('a10', 'q2', 'q3', 'c', 'Z', 'L'),
        ...['a', 'b', 'X', 'Y', 'Z'].map((letter, index) => tm(`a${index + 11}`, 'q3', 'q3', letter, letter, 'L')),
        tm('a16', 'q3', 'q0', '⊢', '⊢', 'R'),
        tm('a17', 'q4', 'q4', 'Y', 'Y', 'R'), tm('a18', 'q4', 'q4', 'Z', 'Z', 'R'), tm('a19', 'q4', 't', '␣', '␣', 'R'),
      ],
    },
  },
  {
    id: 'palindromes',
    label: 'Palíndromos',
    description: '{w ∈ {a, b}* | w = w^R}',
    sampleInput: 'ababa',
    machine: {
      schemaVersion: 1, kind: 'tm', name: 'Palíndromos sobre {a, b}', alphabet: ['a', 'b'],
      states: [
        state('s', 60, 260), state('q0', 240, 260),
        state('q1', 460, 70), state('q3', 720, 70),
        state('q2', 460, 480), state('q4', 720, 480),
        state('q5', 950, 340), state('t', 720, 250), state('r', 950, 480),
      ],
      initialStateIds: ['s'], acceptingStateIds: ['t'], rejectStateId: 'r',
      tapeAlphabet: ['a', 'b', 'X', '⊢', '␣'], leftMarker: '⊢', blankSymbol: '␣',
      transitions: [
        tm('p0', 's', 'q0', '⊢', '⊢', 'R'),
        tm('p1', 'q0', 'q0', 'X', 'X', 'R'), tm('p2', 'q0', 'q1', 'a', 'X', 'R'), tm('p3', 'q0', 'q2', 'b', 'X', 'R'), tm('p4', 'q0', 't', '␣', '␣', 'R'),
        tm('p5', 'q1', 'q1', 'a', 'a', 'R'), tm('p6', 'q1', 'q1', 'b', 'b', 'R'), tm('p7', 'q1', 'q3', 'X', 'X', 'L'), tm('p8', 'q1', 'q3', '␣', '␣', 'L'),
        tm('p9', 'q3', 'q5', 'a', 'X', 'L'), tm('p10', 'q3', 't', 'X', 'X', 'R'),
        tm('p11', 'q2', 'q2', 'a', 'a', 'R'), tm('p12', 'q2', 'q2', 'b', 'b', 'R'), tm('p13', 'q2', 'q4', 'X', 'X', 'L'), tm('p14', 'q2', 'q4', '␣', '␣', 'L'),
        tm('p15', 'q4', 'q5', 'b', 'X', 'L'), tm('p16', 'q4', 't', 'X', 'X', 'R'),
        tm('p17', 'q5', 'q5', 'a', 'a', 'L'), tm('p18', 'q5', 'q5', 'b', 'b', 'L'), tm('p19', 'q5', 'q0', 'X', 'X', 'R'),
      ],
    },
  },
  {
    id: 'powers-of-two',
    label: 'Potencias de 2',
    description: '{0^(2ⁿ) | n ≥ 0}',
    sampleInput: '0000',
    machine: {
      schemaVersion: 1, kind: 'tm', name: 'Potencias de dos · 0^(2ⁿ)', alphabet: ['0'],
      states: [
        state('s', 70, 240), state('q0', 240, 240), state('q1', 440, 240),
        state('q2', 660, 240), state('q3', 880, 240), state('q4', 470, 490),
        state('t', 200, 70), state('r', 880, 490),
      ],
      initialStateIds: ['s'], acceptingStateIds: ['t'], rejectStateId: 'r',
      tapeAlphabet: ['0', 'X', '⊢', '␣'], leftMarker: '⊢', blankSymbol: '␣',
      transitions: [
        tm('w0', 's', 'q0', '⊢', '⊢', 'R'),
        tm('w1', 'q0', 'q1', '0', '0', 'R'),
        tm('w2', 'q1', 'q1', 'X', 'X', 'R'), tm('w3', 'q1', 't', '␣', '␣', 'R'), tm('w4', 'q1', 'q2', '0', 'X', 'R'),
        tm('w5', 'q2', 'q2', 'X', 'X', 'R'), tm('w6', 'q2', 'q3', '0', '0', 'R'), tm('w7', 'q2', 'q4', '␣', '␣', 'L'),
        tm('w8', 'q3', 'q3', 'X', 'X', 'R'), tm('w9', 'q3', 'q2', '0', 'X', 'R'),
        tm('w10', 'q4', 'q4', '0', '0', 'L'), tm('w11', 'q4', 'q4', 'X', 'X', 'L'), tm('w12', 'q4', 'q0', '⊢', '⊢', 'R'),
      ],
    },
  },
]

const CFG_ANBN: CfgMachine = {
  schemaVersion: 1, kind: 'cfg', name: 'aⁿbⁿ · bloques balanceados',
  alphabet: ['a', 'b'], nonterminals: ['S'], startSymbol: 'S',
  productions: [prod('c0', 'S', ['a', 'S', 'b']), prod('c1', 'S', [])],
  states: [], initialStateIds: [], acceptingStateIds: [], transitions: [],
}

export const CFG_PRESETS: CfgPreset[] = [
  {
    id: 'anbn',
    label: 'aⁿbⁿ',
    description: 'S → aSb | ε',
    sampleInput: 'aabb',
    machine: CFG_ANBN,
  },
  {
    id: 'palindromes',
    label: 'Palíndromos',
    description: 'S → aSa | bSb | a | b | ε',
    sampleInput: 'ababa',
    machine: {
      schemaVersion: 1, kind: 'cfg', name: 'Palíndromos sobre {a, b}',
      alphabet: ['a', 'b'], nonterminals: ['S'], startSymbol: 'S',
      productions: [
        prod('pal0', 'S', ['a', 'S', 'a']),
        prod('pal1', 'S', ['b', 'S', 'b']),
        prod('pal2', 'S', ['a']),
        prod('pal3', 'S', ['b']),
        prod('pal4', 'S', []),
      ],
      states: [], initialStateIds: [], acceptingStateIds: [], transitions: [],
    },
  },
  {
    id: 'parentheses',
    label: 'Paréntesis',
    description: 'S → SS | (S) | ε',
    sampleInput: '(()())',
    machine: {
      schemaVersion: 1, kind: 'cfg', name: 'Paréntesis balanceados',
      alphabet: ['(', ')'], nonterminals: ['S'], startSymbol: 'S',
      productions: [
        prod('par0', 'S', ['S', 'S']),
        prod('par1', 'S', ['(', 'S', ')']),
        prod('par2', 'S', []),
      ],
      states: [], initialStateIds: [], acceptingStateIds: [], transitions: [],
    },
  },
  {
    id: 'ambiguous',
    label: 'Ambigüedad a+a*a',
    description: 'E → E+E | E*E | (E) | a',
    sampleInput: 'a+a*a',
    machine: {
      schemaVersion: 1, kind: 'cfg', name: 'Expresiones aritméticas ambiguas',
      alphabet: ['a', '+', '*', '(', ')'], nonterminals: ['E'], startSymbol: 'E',
      productions: [
        prod('e0', 'E', ['E', '+', 'E']),
        prod('e1', 'E', ['E', '*', 'E']),
        prod('e2', 'E', ['(', 'E', ')']),
        prod('e3', 'E', ['a']),
      ],
      states: [], initialStateIds: [], acceptingStateIds: [], transitions: [],
    },
  },
]

export const MACHINE_PRESETS: Record<MachineKind, readonly MachinePreset[]> = {
  dfa: DFA_PRESETS,
  nfa: NFA_PRESETS,
  pda: PDA_PRESETS,
  tm: TM_PRESETS,
  cfg: CFG_PRESETS,
}

export const EXAMPLES: Record<MachineKind, Machine> = {
  dfa: DFA_PRESETS[0].machine,
  nfa: NFA_PRESETS[0].machine,
  pda: PDA_PRESETS[0].machine,
  tm: TM_PRESETS[0].machine,
  cfg: CFG_PRESETS[0].machine,
}

export const EXAMPLE_INPUTS: Record<MachineKind, string> = {
  dfa: DFA_PRESETS[0].sampleInput,
  nfa: NFA_PRESETS[0].sampleInput,
  pda: PDA_PRESETS[0].sampleInput,
  tm: TM_PRESETS[0].sampleInput,
  cfg: CFG_PRESETS[0].sampleInput,
}

export function createBlankMachine(kind: MachineKind): Machine {
  const common = {
    schemaVersion: 1 as const,
    name: kind === 'cfg' ? 'Mi gramática' : 'Mi autómata',
    alphabet: kind === 'pda' || kind === 'cfg' ? ['a', 'b'] : ['0', '1'],
    states: [] as State[], initialStateIds: [] as string[], acceptingStateIds: [] as string[],
  }
  if (kind === 'cfg') return {
    ...common, kind, nonterminals: ['S'], startSymbol: 'S', productions: [], transitions: [],
  }
  if (kind === 'pda') return { ...common, kind, stackAlphabet: ['⊥', 'A'], initialStackSymbol: '⊥', transitions: [] }
  if (kind === 'tm') return {
    ...common, kind, rejectStateId: '',
    tapeAlphabet: ['0', '1', 'X', 'Y', '⊢', '␣'], leftMarker: '⊢', blankSymbol: '␣', transitions: [],
  }
  return { ...common, kind, transitions: [] }
}
