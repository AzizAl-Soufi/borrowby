// Diagrams for the first chapters: memory, moves, borrows, enums and the store project.
import { box, codeLine, dim, el, figure, heading, line, text, type Shape } from './svg';

const ROW = 26;
const CELL = 22;

// A stack frame: a titled box. Rows are drawn inside it from y + 26.
const frame = (x: number, y: number, width: number, height: number, title: string): Shape[] => [box(x, y, width, height, 'f-frame'), text(x + 8, y + 17, title, 'f-dim')];

// One labelled field, such as "len 6".
const field = (x: number, y: number, width: number, label: string, cls = 'f-cell'): Shape[] => [box(x, y, width, ROW, cls), text(x + width / 2, y + 17, label, '', 'middle')];

// A binding: its name, then ptr, len and capacity, in that order everywhere.
// The arrow leaves the ptr field at (130, y + 10). `gone` marks a moved binding.
const binding = (y: number, name: string, len: number, gone = false): Shape[] => [
  text(8, y + 14, name, gone ? 'f-dim' : ''),
  ['ptr', 'len ' + len, 'capacity ' + len].map((label, i) => [
    box(46, y + i * 20, 94, 20, gone ? 'f-cell f-off' : 'f-cell'),
    text(86, y + i * 20 + 14, label, gone ? 'f-dim' : '', 'middle')]),
  gone ? line(5, y + 10, 36, y + 10, 'f-cross') : null
];

// A heap block: one cell for each byte.
const heap = (x: number, y: number, chars: string): Shape[] => [...chars].flatMap((c, i) => [
  box(x + i * CELL, y, CELL, ROW, 'f-heap'), text(x + i * CELL + CELL / 2, y + 17, c, '', 'middle')]);

// An arrow from a field to a heap block, always drawn left to right.
const pointer = (x1: number, y1: number, x2: number, y2: number): Shape[] => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const tip = (d: number, s: number) => `${(x2 - d * Math.cos(a) - s * Math.sin(a)).toFixed(1)},${(y2 - d * Math.sin(a) + s * Math.cos(a)).toFixed(1)}`;
  return [el('circle', { cx: x1, cy: y1, r: 3, class: 'f-tip' }), line(x1, y1, +tip(6, 0).split(',')[0], +tip(6, 0).split(',')[1], 'f-ptr'),
    el('polygon', { points: `${x2},${y2} ${tip(8, 4)} ${tip(8, -4)}`, class: 'f-tip' })];
};

const columns = (y: number, right = 'Heap'): Shape[] => [text(0, y, 'Stack', 'f-head'), text(204, y, right, 'f-head')];

// A tree of files. rows are [depth, name, note, class].
type Row = [depth: number, name: string, note?: string, cls?: string];
const tree = (rows: Row[]): Shape[] => rows.flatMap<Shape>(([depth, name, note, cls], i) => {
  const y = 16 + i * 26, x = 4 + depth * 18;
  return [depth && el('path', { d: `M${x - 11} ${y - 16}V${y - 4}H${x - 3}`, class: 'f-wire' }),
    text(x, y, name, cls || ''), note && text(356, y, note, 'f-dim', 'end')];
});

// One stacked field on its own, such as a reference or a number.
const cell = (x: number, y: number, width: number, label: string, cls = 'f-cell'): Shape[] => [box(x, y, width, 20, cls), text(x + width / 2, y + 14, label, '', 'middle')];
const freed = (x: number, y: number, n: number): Shape[] => Array.from({ length: n }, (_, i) => box(x + i * CELL, y, CELL, ROW, 'f-cell f-off'));

// main lends its String to another function through a reference.
const lend = (label: string, fn: string, refName: string, refLabel: string, chars: string, note: string[]) => figure(194, label,
  frame(0, 2, 148, 98, 'main'), binding(28, 'name', chars.length),
  pointer(130, 38, 206, 38), heap(208, 25, chars),
  frame(0, 134, 148, 56, fn), text(8, 174, refName), cell(46, 160, 94, refLabel),
  pointer(93, 160, 93, 90),
  note.map((n, i) => dim(164, 154 + i * 18, n)));

// A titled node with a centred label.
const node = (x: number, y: number, w: number, label: string, cls = 'f-frame'): Shape[] => [box(x, y, w, 30, cls), text(x + w / 2, y + 20, label, '', 'middle')];

// The store project, shared by its four lessons. `part` is the piece the lesson builds.
const store = (part: 'parse' | 'store' | 'execute' | 'run') => {
  const names = { parse: 'the parser', store: 'the store', execute: 'execute', run: 'the script loop' };
  const piece = (key: string, x: number, y: number, w: number, label: string) => node(x, y, w, label, key === part ? 'f-heap' : 'f-frame');
  return figure(330,
    `A script of text lines goes into run. For each line, parse makes a Command, execute applies it to the Store, and the result becomes a line of reply text. A parse error skips execute. This lesson builds ${names[part]}.`,
    box(0, 46, 356, 232, part === 'run' ? 'f-heap' : 'f-band'), text(346, 64, 'run: each line', part === 'run' ? 'f-head' : 'f-dim', 'end'),
    node(56, 2, 150, 'script text'), pointer(131, 32, 131, 76),
    piece('parse', 56, 76, 150, 'parse'), pointer(131, 106, 131, 150), dim(139, 132, 'Command'),
    piece('execute', 56, 150, 150, 'execute'), piece('store', 248, 150, 96, 'Store'),
    pointer(206, 158, 248, 158), pointer(248, 173, 206, 173),
    pointer(131, 180, 131, 228), dim(139, 208, 'Result'),
    node(56, 228, 150, 'reply text'),
    el('path', { d: 'M56 91H16V243H48', class: 'f-ptr f-open' }), el('polygon', { points: '56,243 48,239 48,247', class: 'f-tip' }),
    dim(22, 132, 'Err'),
    pointer(131, 258, 131, 296), node(56, 296, 150, 'joined replies'),
    text(356, 316, 'green: this lesson', 'f-dim', 'end'));
};

export const foundations = {
  'store-parse': () => store('parse'),
  'store-data': () => store('store'),
  'store-execute': () => store('execute'),
  'store-run': () => store('run'),
  channel: () => figure(160,
    'Three worker threads each hold a clone of the sender and put values into one channel. A single receiver in main takes them out one at a time.',
    [0, 1, 2].map(i => [node(0, 2 + i * 52, 104, 'worker ' + (i + 1)), dim(108, (i === 2 ? 32 : 12) + i * 52, 'tx')]),
    pointer(104, 17, 160, 64), pointer(104, 69, 160, 72), pointer(104, 121, 160, 80),
    node(160, 57, 78, 'channel', 'f-heap'), pointer(238, 72, 280, 72), dim(260, 62, 'rx', 'middle'), node(280, 57, 76, 'main')),

  'arc-mutex': () => figure(190,
    'Three threads each hold an Arc pointing to one Mutex that contains the value 0. One thread holds the lock and reaches the value. The other two wait for their turn.',
    [['thread 1', 'holds lock'], ['thread 2', 'waits'], ['thread 3', 'waits']].map(([n, s], i) => [node(0, 4 + i * 62, 104, n), dim(52, 48 + i * 62, s, 'middle')]),
    box(216, 46, 140, 96, 'f-frame'), dim(226, 64, 'Mutex'), field(228, 74, 116, 'value: 0', 'f-heap'), dim(286, 126, 'count: 3 Arcs', 'middle'),
    pointer(104, 19, 228, 80), pointer(104, 81, 216, 94), pointer(104, 143, 216, 114)),

  overlap: () => {
    // Horizontal bars show the stretch of lines in which each name is alive.
    const code = ['let r;', '{', '  let x = 5;', '  r = &x;', '}', 'println!("{r}");'];
    const y = (i: number) => 40 + i * 28;
    const life = (x: number, name: string, from: number, to: number, cls?: string) => [el('line', { x1: x, y1: y(from) - 5, x2: x, y2: y(to) - 5, class: cls }),
      el('circle', { cx: x, cy: y(from) - 5, r: 4, class: 'f-tip' }), line(x - 7, y(to) - 5, x + 7, y(to) - 5, 'f-cross'), text(x, y(from) - 15, name, '', 'middle')];
    return figure(214,
      'The value x is alive from its let to the inner closing brace. The reference r borrows x from the assignment to the println, which comes after that brace. The borrow is longer than the value, so the program is rejected.',
      text(0, 14, 'Code', 'f-head'), box(-2, y(5) - 18, 190, 26, 'f-band'),
      code.map((c, i) => codeLine(4, y(i), c)),
      life(232, 'x', 2, 4, 'f-life'), life(304, 'r = &x', 3, 5, 'f-life'),
      text(232, y(4) + 16, 'x ends', 'f-bad', 'middle'), text(304, y(5) + 16, 'still used', 'f-bad', 'middle'));
  },

  'box-list': () => {
    const node = (x: number, y: number, n: number) => [box(x, y, 96, 56, 'f-heap'), text(x + 48, y + 18, 'Node ' + n, '', 'middle'), field(x + 6, y + 26, 84, 'Box')];
    return figure(170,
      'The variable list on the stack is a node holding 1 and a box. The box points to a second node on the heap, holding 2 and a box, which points to End.',
      columns(14, 'Heap'),
      node(0, 26, 1), pointer(90, 65, 204, 65), node(204, 26, 2),
      pointer(294, 65, 300, 116), box(240, 116, 96, 34, 'f-heap'), text(288, 138, 'End', '', 'middle'),
      dim(0, 102, 'list: fixed size'));
  },

  rc: () => figure(176,
    'The variables a and b on the stack each hold a pointer to one heap allocation. It stores a count of 2 owners and the shared text "doc".',
    columns(14),
    frame(0, 24, 148, 112, 'main'), text(8, 68, 'a'), cell(46, 54, 94, 'ptr'), text(8, 110, 'b'), cell(46, 96, 94, 'ptr'),
    box(204, 44, 152, 80, 'f-frame'), dim(212, 62, 'shared block'), field(212, 70, 136, 'owners: 2'), heap(247, 98 - 2, 'doc'),
    pointer(130, 64, 204, 70), pointer(130, 106, 204, 100),
    dim(0, 160, 'freed when the count reaches 0')),

  dispatch: () => {
    const node = (x: number, y: number, w: number, label: string, cls = 'f-frame') => [box(x, y, w, 26, cls), text(x + w / 2, y + 17, label, '', 'middle')];
    return figure(280,
      'Above, the generic function last is compiled twice, once for numbers and once for text, and each call goes straight to its copy. Below, a Box of dyn Area holds two pointers: one to the value Sq and one to a vtable that lists the address of the area method for Sq.',
      heading(14, 'Generic: one copy per type'),
      node(0, 26, 130, 'last(&[1])'), node(0, 60, 130, 'last(&["a"])'),
      pointer(130, 39, 210, 39), pointer(130, 73, 210, 73), node(212, 26, 144, 'last for i32', 'f-heap'), node(212, 60, 144, 'last for &str', 'f-heap'),
      heading(122, 'dyn: a pointer to a table'),
      dim(0, 140, 'Box<dyn Area>'), field(0, 148, 110, 'value'), field(0, 174, 110, 'vtable'),
      pointer(110, 161, 210, 161), dim(212, 146, 'the value'), node(212, 148, 144, 'Sq(3)', 'f-heap'),
      dim(212, 208, 'table for Sq'), node(212, 214, 144, 'area', 'f-cell'), pointer(110, 187, 210, 227),
      pointer(284, 240, 284, 256), dim(284, 272, 'code of Sq::area', 'middle'));
  },

  entry: () => {
    const node = (x: number, y: number, w: number, label: string, cls = 'f-frame') => [box(x, y, w, 30, cls), text(x + w / 2, y + 20, label, '', 'middle')];
    return figure(232,
      'The call entry with the key jam looks for a slot. If the slot is empty, or_insert puts the default 0 in it. If it is filled, the value stays. Both paths return a mutable reference to the value, and adding 1 changes it in the map.',
      node(96, 2, 168, 'entry("jam")'),
      pointer(130, 32, 80, 78), pointer(230, 32, 280, 78), dim(64, 58, 'empty'), dim(268, 58, 'filled'),
      node(4, 78, 152, 'put the default 0', 'f-heap'), node(204, 78, 152, 'keep the value', 'f-heap'),
      pointer(80, 108, 140, 154), pointer(280, 108, 220, 154),
      node(96, 154, 168, '&mut value'), pointer(180, 184, 180, 210), dim(180, 226, '*slot += 1', 'middle'));
  },

  pipeline: () => {
    const stage = (y: number, name: string, note: string) => [box(70, y, 170, 30, 'f-frame'), text(155, y + 20, name, '', 'middle'), dim(356, y + 20, note, 'end')];
    return figure(236,
      'Four stages from top to bottom: iter, map, take and the for loop. Requests for the next item travel upwards from the loop. Items travel downwards, one at a time.',
      stage(2, 'nums.iter()', 'source'), stage(70, '.map(times ten)', 'adapter'), stage(138, '.take(2)', 'adapter'), stage(206, 'for y in ...', 'consumer'),
      [32, 100, 168].map(y => [pointer(110, y + 38, 110, y), pointer(200, y, 200, y + 38)]),
      dim(4, 55, 'next?'), dim(214, 55, '1'), dim(4, 123, 'next?'), dim(214, 123, '10'), dim(4, 191, 'next?'), dim(214, 191, '10'));
  },

  'question-flow': () => {
    const stage = (y: number, label: string) => [box(0, y, 208, 30, 'f-frame'), text(10, y + 20, label)];
    const exit = (y: number) => [pointer(208, y, 272, y), dim(214, y - 7, 'Err')];
    return figure(196,
      'Inside the function area, the first line parses w and the second parses h. Each question mark either passes the number down to the next line or leaves the function at once with the error. Only the last line returns Ok.',
      stage(2, 'w.parse()?'), pointer(104, 32, 104, 68), dim(112, 54, 'Ok: a number'),
      stage(68, 'h.parse()?'), pointer(104, 98, 104, 134), dim(112, 120, 'Ok: a number'),
      stage(134, 'Ok(w * h)'), pointer(104, 164, 104, 192), dim(112, 184, 'return Ok'),
      exit(17), exit(83),
      box(272, 2, 84, 96, 'f-band'), text(314, 46, 'return', '', 'middle'), text(314, 66, 'the error', '', 'middle'));
  },

  'enum-layout': () => {
    const row = (y: number, name: string, parts: Shape) => [text(0, y + 17, name), field(108, y, 46, 'tag', 'f-heap'), parts];
    return figure(128,
      'Three values of the same enum, each the same size. Quit holds only the tag. Key holds the tag and a character. Click holds the tag and two numbers, x and y.',
      row(4, 'Quit', box(154, 4, 200, ROW, 'f-cell f-off')),
      row(48, "Key('q')", [field(154, 48, 80, "'q'"), box(234, 48, 120, ROW, 'f-cell f-off')]),
      row(92, 'Click', [field(154, 92, 100, 'x: i32'), field(254, 92, 100, 'y: i32')]));
  },

  'state-machine': () => {
    const node = (x: number, y: number, label: string) => [box(x, y, 112, 30, 'f-frame'), text(x + 56, y + 20, label, '', 'middle')];
    return figure(250,
      'Idle moves to Running on Start. Running stays Running on Progress below 100. It moves to Done when progress reaches 100 or more, and to Failed on Fail. Done and Failed do not change.',
      node(122, 2, 'Idle'), node(122, 92, 'Running(p)'), node(4, 204, 'Done'), node(240, 204, 'Failed'),
      pointer(178, 32, 178, 92), dim(188, 66, 'Start'),
      el('path', { d: 'M234 98C292 80 292 134 242 118', class: 'f-ptr f-open' }), el('polygon', { points: '234,114 243,113 241,123', class: 'f-tip' }),
      dim(282, 92, 'Progress'), dim(282, 108, 'p + n < 100'),
      pointer(146, 122, 72, 204), dim(6, 160, 'Progress'), dim(6, 176, 'p + n >= 100'),
      pointer(210, 122, 284, 204), dim(258, 164, 'Fail'));
  },

  receivers: () => {
    const row = (y: number, head: string, note: string, ...marks: boolean[]) => [
      heading(y, head), frame(0, y + 10, 100, 52, 'caller'), box(10, y + 34, 80, 20, marks[0] ? 'f-cell f-off' : 'f-cell'),
      text(50, y + 48, 'value', marks[0] ? 'f-dim' : '', 'middle'),
      frame(196, y + 10, 160, 52, 'method'), box(206, y + 34, 140, 20, 'f-cell'), text(276, y + 48, note, '', 'middle')];
    return figure(264,
      'With &self the method holds a read-only reference to the value of the caller. With &mut self it holds a reference that may write. With self the value moves into the method and the caller can no longer use it.',
      row(14, '&self', 'self: reads'), pointer(196, 58, 92, 58), dim(148, 50, 'borrow', 'middle'),
      row(106, '&mut self', 'self: may write'), pointer(196, 150, 92, 150), dim(148, 142, 'borrow', 'middle'),
      row(198, 'self', 'self: owns it', true), pointer(92, 242, 204, 242), dim(148, 234, 'move', 'middle'));
  },

  'shared-ref': () => lend('In main, name is a String that points to the heap text "Ada". In the function length, the reference s holds the address of name, not of the text.',
    'length', 's', '&name', 'Ada', ['s borrows name', 'and owns nothing']),
  'mut-ref': () => lend('The mutable reference s in add_dot points to name in main. Through it, push adds a dot to the heap text, which now reads "end.".',
    'add_dot', 's', '&mut name', 'end.', ['may write to name', 'while it lives']),

  dangling: () => figure(318,
    'Two moments. Inside make, the String s owns the heap text "temp" and a reference to s would be returned. After make returns, s and its text are gone, so the reference in main would point at freed memory.',
    heading(14, 'Inside make'),
    frame(0, 24, 148, 92, 'make'), binding(50, 's', 4),
    pointer(130, 60, 206, 60), heap(208, 47, 'temp'),
    heading(150, 'After make returns'),
    box(0, 160, 148, 80, 'f-cell f-off'), dim(74, 204, 's is dropped', 'middle'),
    freed(208, 187, 4), dim(208, 230, 'freed memory'),
    frame(0, 258, 148, 56, 'main'), text(8, 298, 'r'), cell(46, 284, 94, '&s'),
    pointer(93, 284, 93, 242), line(83, 253, 103, 273, 'f-cross'), line(103, 253, 83, 273, 'f-cross'),
    text(164, 298, 'refused by rustc', 'f-bad')),

  'str-views': () => {
    const x = (i: number) => 75 + i * 30;
    const view = (at: number, name: string, rows: string[]) => [dim(at + 55, 118, name, 'middle'), rows.map((r, i) => cell(at, 126 + i * 20, 110, r))];
    return figure(190,
      'One heap block holds "ada@lab". The String addr owns it and points to its first byte with length 7 and capacity 7. The &str called all points to the first byte with length 7. The &str called domain points to the fifth byte with length 3.',
      dim(75, 14, 'heap block'), [...'ada@lab'].map((c, i) => [box(x(i), 24, 30, ROW, 'f-heap'), text(x(i) + 15, 41, c, '', 'middle')]),
      view(0, 'addr: String', ['ptr', 'len 7', 'capacity 7']),
      view(125, 'all: &str', ['ptr', 'len 7']),
      view(246, 'domain: &str', ['ptr', 'len 3']),
      pointer(55, 102, x(0) + 7, 50), pointer(180, 102, x(0) + 23, 50), pointer(301, 102, x(4) + 15, 50));
  },

  layout: () => figure(212,
    'The folder hello holds Cargo.toml, which you write, Cargo.lock, which Cargo writes, the folder src with main.rs, and the folder target with a debug folder and a release folder for build output.',
    tree([[0, 'hello/'], [1, 'Cargo.toml', 'you write', 'f-head'], [1, 'Cargo.lock', 'Cargo writes'], [1, 'src/'],
      [2, 'main.rs', 'you write', 'f-head'], [1, 'target/', 'Cargo writes'], [2, 'debug/hello', 'cargo build'], [2, 'release/hello', '--release']])),

  range: () => {
    const bar = (y: number, name: string, lo: string, hi: string) => [text(0, y - 10, name, 'f-head'), box(2, y, 356, 16, 'f-heap'),
      text(2, y + 34, lo), text(358, y + 34, hi, '', 'end')];
    return figure(172,
      'A u8 runs from 0 to 255. An i8 runs from minus 128 to 127, with zero in the middle. Adding 1 to the largest u8 is an overflow.',
      bar(24, 'u8', '0', '255'), text(180, 58, '255 + 1 does not fit', 'f-bad', 'middle'),
      bar(108, 'i8', '-128', '127'), line(180, 104, 180, 128, 'f-rule2'), text(180, 142, '0', '', 'middle'));
  },

  'string-layout': () => figure(150,
    'The variable s is on the stack as three fields: a pointer, length 5 and capacity 8. The pointer leads to a heap block of eight bytes. The first five hold the letters h, e, l, l, o and three are free.',
    columns(14, 'Heap'),
    frame(0, 24, 148, 122, 'frame of main: s'),
    ['ptr', 'len 5', 'capacity 8'].map((label, i) => field(10, 50 + i * 30, 128, label)),
    pointer(116, 63, 176, 63),
    heap(178, 50, 'hello   '),
    text(178, 94, '5 bytes used, 3 free', 'f-dim')),

  move: () => figure(328,
    'Before let b = a, the variable a points to the heap text "report". After it, b holds the same pointer to the same heap text, and a is struck out as moved. The text was not copied.',
    heading(14, 'Before let b = a;'),
    frame(0, 24, 148, 92, 'main'),
    binding(50, 'a', 6),
    pointer(130, 60, 206, 60), heap(208, 47, 'report'),
    heading(150, 'After let b = a;'),
    frame(0, 160, 148, 164, 'main'),
    binding(186, 'a', 6, true),
    binding(254, 'b', 6),
    pointer(130, 264, 206, 210), heap(208, 197, 'report')),

  clone: () => figure(192,
    'After b = a.clone(), the variables a and b each point to their own heap block. Both blocks hold the text "draft".',
    columns(14),
    frame(0, 24, 148, 162, 'main'),
    binding(50, 'a', 5), binding(100 + 18, 'b', 5),
    pointer(130, 60, 206, 60), heap(208, 47, 'draft'),
    pointer(130, 128, 206, 128), heap(208, 115, 'draft')),

  'fn-ownership': () => figure(494,
    'Three moments. First, name in main points to the heap text "hi". During the call, name is struck out and s in shout owns the text, now "hi!". After the return, loud in main owns it and the frame of shout is gone.',
    heading(14, 'Before the call'),
    frame(0, 24, 148, 92, 'main'), binding(50, 'name', 2),
    pointer(130, 60, 206, 60), heap(208, 47, 'hi'),
    heading(148, 'Inside shout, after push'),
    frame(0, 158, 148, 92, 'main'), binding(184, 'name', 2, true),
    frame(0, 262, 148, 92, 'shout'), binding(288, 's', 3),
    pointer(130, 298, 206, 298), heap(208, 285, 'hi!'),
    heading(388, 'After shout returns'),
    frame(0, 398, 148, 92, 'main'), binding(424, 'loud', 3),
    pointer(130, 434, 206, 434), heap(208, 421, 'hi!')),

  'drop-order': () => {
    const code = ['fn main() {', '  let _a = Noisy("a");', '  {', '    let _b = Noisy("b");', '  }', '  println!("end");', '}'];
    const y = (i: number) => 40 + i * 28;
    // A bar from the line that creates a value to the brace that drops it.
    const life = (x: number, name: string, from: number, to: number) => [
      line(x, y(from) - 5, x, y(to) - 5, 'f-life'),
      el('circle', { cx: x, cy: y(from) - 5, r: 4, class: 'f-tip' }),
      line(x - 7, y(to) - 5, x + 7, y(to) - 5, 'f-cross'),
      text(x, y(from) - 15, name, '', 'middle'),
      text(x, y(to) + 11, 'drop ' + name.slice(1), 'f-bad', 'middle')];
    return figure(236,
      'The value _b lives from its line in the inner block to the inner closing brace, where it is dropped first. The value _a lives from its line to the closing brace of main, where it is dropped last.',
      text(0, 14, 'Code', 'f-head'), text(234, 14, 'Lifetime', 'f-head'),
      [4, 6].map(i => box(-2, y(i) - 18, 226, 26, 'f-band')),
      code.map((c, i) => codeLine(4, y(i), c)),
      life(260, '_a', 1, 6), life(320, '_b', 3, 4));
  }
};
