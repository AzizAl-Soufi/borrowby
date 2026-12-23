// Diagrams for the advanced chapters and the concurrent store.
import { box, dim, el, figure, heading, line, mid, text, type Shape } from './svg';

// A box with a centred label.
const node = (x: number, y: number, w: number, label: string, cls?: string, h = 28): Shape[] => [box(x, y, w, h, cls), mid(x + w / 2, y + h / 2 + 4.5, label)];
// An arrow through a list of points. The head sits on the last one.
type Point = [x: number, y: number];
const arrow = (points: Point[], dashed = false): Shape[] => {
  const [[x1, y1], [x2, y2]] = points.slice(-2);
  const a = Math.atan2(y2 - y1, x2 - x1);
  const at = (d: number, s: number) => [x2 - d * Math.cos(a) - s * Math.sin(a), y2 - d * Math.sin(a) + s * Math.cos(a)].map(v => +v.toFixed(1));
  const end = [...points.slice(0, -1), at(7, 0)];
  return [el('polyline', { points: end.join(' '), class: dashed ? 'f-ptr f-open f-dash' : 'f-ptr f-open' }),
    el('polygon', { points: [[x2, y2], at(8, 4), at(8, -4)].join(' '), class: 'f-tip' })];
};

// The store project: one picture, with the part of the lesson highlighted.
const architecture = (part: 'parser' | 'expiry' | 'shards' | 'log' | 'server') => () => {
  const names = { parser: 'the parser', expiry: 'expiry', shards: 'the sharded map', log: 'the log', server: 'the server and its workers' };
  const piece = (id: string, x: number, y: number, w: number, title: string, note: string) => {
    const on = id === part;
    return [box(x, y, w, 44, on ? 'f-now' : 'f-frame'), mid(x + w / 2, y + 19, title, on ? 'f-strong' : ''), mid(x + w / 2, y + 35, note, 'f-dim')];
  };
  return figure(274,
    `Callers send lines to the server. Its workers parse each line and use the sharded map, which applies expiry and writes each change to the log. Highlighted: ${names[part]}.`,
    node(110, 2, 140, 'callers'), arrow([[180, 30], [180, 56]]),
    piece('server', 60, 58, 240, 'server', 'queue and worker threads'),
    arrow([[82, 102], [82, 130]]), arrow([[180, 176], [180, 204]]),
    piece('parser', 4, 132, 100, 'parser', 'commands'),
    piece('shards', 128, 132, 104, 'shards', 'locked maps'),
    piece('expiry', 256, 132, 100, 'expiry', 'deadlines'),
    arrow([[104, 154], [126, 154]]), arrow([[256, 154], [234, 154]]),
    piece('log', 100, 206, 160, 'log', 'one line per change'),
    dim(358, 266, 'replayed at start', 'end'));
};

export const advanced = {
  'assoc-types': () => figure(236,
    'With a type parameter, Sensor has two impls, Reading of u32 and Reading of String, and the caller must choose. With an associated type, Thermometer has one impl of Reading, and that impl fixes Value to u32.',
    heading(14, 'Parameter: many impls'),
    node(0, 46, 104, 'Sensor'), arrow([[104, 56], [160, 39]]), arrow([[104, 66], [160, 83]]),
    node(162, 24, 194, 'Reading<u32>', 'f-cell'), node(162, 70, 194, 'Reading<String>', 'f-cell'),
    heading(136, 'Associated: one impl'),
    node(0, 164, 104, 'Thermometer'), arrow([[104, 178], [160, 178]]),
    box(162, 148, 194, 62, 'f-cell'), mid(259, 168, 'Reading'),
    node(174, 176, 170, 'type Value = u32', 'f-heap', 24),
    dim(162, 228, 'the impl fills the slot')),

  'cow-states': () => figure(226,
    'Two states of a Cow. Borrowed points into text that the caller owns, "log". After to_mut and push_str, the Cow is Owned and points to its own copy, "log.txt". The text of the caller is unchanged.',
    heading(14, 'Borrowed'),
    node(0, 26, 120, 'name: Cow'), arrow([[120, 40], [208, 40]]), node(210, 26, 146, "caller's \"log\"", 'f-heap'),
    heading(96, 'After to_mut() and push_str'),
    node(0, 108, 120, 'name: Cow'), arrow([[120, 122], [208, 122]]), node(210, 108, 146, 'own "log.txt"', 'f-heap'),
    node(210, 170, 146, "caller's \"log\"", 'f-cell'), dim(200, 188, 'unchanged', 'end'),
    dim(0, 218, 'the copy is made once')),

  'weak-cycle': () => {
    const value = (x: number, y: number, name: string, count: string) => [box(x, y, 100, 44), mid(x + 50, y + 19, name), mid(x + 50, y + 35, count, 'f-dim')];
    return figure(236,
      'Two values, a and b. When each holds a strong link to the other, both strong counts stay at 1 after the variables are gone, so neither is freed. When the link back is Weak, it does not count, so dropping a frees it, and then b is freed too.',
      heading(14, 'Two strong links: never freed'),
      value(20, 28, 'a', 'strong 1'), value(240, 28, 'b', 'strong 1'),
      arrow([[120, 40], [238, 40]]), arrow([[240, 62], [122, 62]]),
      mid(180, 34, 'Rc', 'f-dim'), mid(180, 76, 'Rc', 'f-dim'),
      heading(126, 'Weak link back: freed'),
      value(20, 140, 'parent', 'strong 0'), value(240, 140, 'child', 'strong 0'),
      arrow([[120, 152], [238, 152]]), arrow([[240, 174], [122, 174]], true),
      mid(180, 146, 'Rc', 'f-dim'), mid(180, 188, 'Weak', 'f-dim'),
      dim(20, 214, 'the dashed link only looks'), dim(20, 230, 'and can be upgraded while the value lives'));
  },

  niche: () => {
    const cell = (x: number, y: number, w: number, label: string, cls = 'f-cell') => node(x, y, w, label, cls);
    return figure(190,
      'A u32 takes 4 bytes. Option of u32 takes 8: a tag, padding and the number. Option of NonZeroU32 takes 4, because the value zero stands for None.',
      text(0, 14, 'u32: 4 bytes', 'f-head'), cell(0, 22, 172, 'number', 'f-heap'),
      text(0, 78, 'Option<u32>: 8 bytes', 'f-head'), cell(0, 86, 44, 'tag'), cell(44, 86, 128, 'padding', 'f-cell f-off'), cell(172, 86, 172, 'number', 'f-heap'),
      text(0, 142, 'Option<NonZeroU32>: 4 bytes', 'f-head'), cell(0, 150, 172, 'number, 0 = None', 'f-heap'));
  },

  expansion: () => figure(222,
    'The call show!(count * 2) is matched against the pattern $value:expr, which captures count * 2. The expansion places those tokens twice: once inside stringify, as text, and once to be computed.',
    text(0, 14, 'You write', 'f-head'), node(0, 22, 356, 'show!(count * 2)'),
    arrow([[178, 50], [178, 76]]), dim(190, 68, 'match $value:expr'),
    node(96, 78, 164, '$value = count * 2', 'f-heap'),
    arrow([[150, 106], [128, 148]]), arrow([[206, 106], [252, 148]]),
    text(0, 140, 'Compiler sees', 'f-head'),
    node(0, 150, 172, '"count * 2"', 'f-cell'), node(184, 150, 172, 'count * 2', 'f-cell'),
    mid(86, 196, 'the source text', 'f-dim'), mid(270, 196, 'the value', 'f-dim')),

  'unsafe-scope': () => figure(230,
    'Type checking, borrow checking, move checking and bounds checks stay on everywhere. An unsafe block only adds five operations: dereference a raw pointer, call an unsafe function, use a mutable static, implement an unsafe trait and read a union field.',
    box(0, 2, 356, 220), text(12, 22, 'Always checked', 'f-head'),
    ['types', 'borrows', 'moves', 'bounds'].map((s, i) => node(12 + i * 84, 32, 80, s, 'f-cell')),
    box(12, 76, 332, 134, 'f-now'), text(24, 96, 'inside unsafe { } you also may', 'f-strong'),
    ['read or write through a raw pointer', 'call an unsafe fn', 'use a static mut', 'implement an unsafe trait', 'read a union field']
      .map((s, i) => [el('circle', { cx: 28, cy: 114 + i * 20, r: 2.5, class: 'f-tip' }), text(38, 118 + i * 20, s)])),

  split: () => {
    const cells = [1, 2, 3, 4, 5].map((n, i) => [box(58 + i * 48, 70, 48, 30, i < 2 ? 'f-heap' : 'f-cell'), mid(82 + i * 48, 90, String(n))]);
    return figure(158,
      'A buffer of five items. The midpoint is 2. Slice a covers items 0 and 1, and slice b covers items 2 to 4. The two ranges share no item.',
      node(58, 2, 96, 'a: len 2'), node(202, 2, 96, 'b: len 3'),
      arrow([[106, 30], [70, 68]]), arrow([[250, 30], [166, 68]]),
      cells, line(154, 58, 154, 118, 'f-cross'),
      mid(154, 136, 'mid', 'f-bad'), dim(58, 154, 'one buffer, two ranges that never overlap'));
  },

  'future-states': () => figure(268,
    'The future of an async function moves from Start to Waiting on the first poll and returns Pending. Waiting keeps the variables needed later. A later poll that finds the awaited work ready moves to Done and returns Ready with the value.',
    node(100, 2, 160, 'Start'), arrow([[180, 30], [180, 80]]), dim(190, 60, 'first poll'),
    box(60, 82, 240, 62), mid(180, 102, 'Waiting at .await'), node(76, 112, 208, 'keeps: buffer', 'f-heap', 24),
    arrow([[300, 98], [340, 98], [340, 130], [302, 130]]), dim(356, 76, 'Pending', 'end'),
    arrow([[180, 144], [180, 196]]), dim(190, 174, 'poll, now ready'),
    node(100, 198, 160, 'Done'), arrow([[180, 226], [180, 244]]), mid(180, 260, 'Ready(value)', 'f-dim')),

  'waker-loop': () => figure(254,
    'A loop of four steps. The executor polls the future. The future returns Pending and keeps the waker. An outside event, such as data arriving, calls wake. The waker tells the executor to poll again.',
    node(110, 2, 140, 'executor', 'f-now', 36), node(214, 108, 142, 'future', 'f-frame', 36),
    node(110, 214, 140, 'outside event', 'f-frame', 36), node(0, 108, 142, 'waker', 'f-heap', 36),
    arrow([[250, 20], [285, 20], [285, 106]]), dim(292, 62, '1 poll'),
    arrow([[285, 144], [285, 232], [252, 232]]), dim(292, 182, '2 keeps'), dim(292, 198, 'the waker'),
    arrow([[110, 232], [71, 232], [71, 146]]), dim(63, 190, '3 wake()', 'end'),
    arrow([[71, 108], [71, 20], [108, 20]]), dim(63, 54, '4 poll', 'end'), dim(63, 70, 'again', 'end')),

  'lost-update': () => {
    const rows = [['load: reads 5', ''], ['', 'load: reads 5'], ['store 6', ''], ['', 'store 6']];
    return figure(190,
      'Two threads add one to a counter that holds 5, each with a load and a store. Both load 5, then both store 6. One addition is lost.',
      mid(86, 14, 'thread 1', 'f-head'), mid(270, 14, 'thread 2', 'f-head'),
      rows.map((r, i) => r.map((s, t) => s && node(t ? 184 : 0, 26 + i * 34, 172, s, i < 2 ? 'f-cell' : 'f-heap'))),
      mid(178, 184, 'counter is 6, not 7', 'f-bad'));
  },

  deadlock: () => figure(200,
    'Thread 1 holds lock a and waits for lock b. Thread 2 holds lock b and waits for lock a. The arrows form a ring, so neither thread can continue.',
    node(0, 2, 130, 'thread 1', 'f-frame', 36), node(226, 162, 130, 'thread 2', 'f-frame', 36),
    node(226, 2, 130, 'lock b', 'f-heap', 36), node(0, 162, 130, 'lock a', 'f-heap', 36),
    arrow([[65, 162], [65, 40]]), dim(74, 104, 'held by 1'),
    arrow([[130, 20], [224, 20]], true), mid(178, 36, 'wants', 'f-dim'),
    arrow([[291, 38], [291, 160]]), dim(282, 104, 'held by 2', 'end'),
    arrow([[226, 180], [132, 180]], true), mid(178, 172, 'wants', 'f-dim'),
    mid(178, 104, 'a ring', 'f-bad')),

  growth: () => {
    const row = (y: number, n: number, used: number, cls?: string) => Array.from({ length: n }, (_, i) => box(110 + i * 30, y, 30, 24, i < used ? cls : 'f-cell f-off'));
    return figure(222,
      'A Vec that grows gets a new, larger block several times and copies its items each time. A Vec made with with_capacity gets one block of the right size and fills it.',
      text(0, 14, 'Grown by push', 'f-head'),
      dim(0, 42, 'block 1'), row(26, 2, 2, 'f-cell'),
      dim(0, 74, 'block 2, copy'), row(58, 4, 4, 'f-cell'),
      dim(0, 106, 'block 3, copy'), row(90, 8, 6, 'f-heap'),
      line(0, 132, 356, 132, 'f-rule'), text(0, 154, 'with_capacity(6)', 'f-head'),
      dim(0, 182, 'one block'), row(166, 6, 6, 'f-heap'),
      dim(0, 214, 'no copies while it fills'));
  },

  shards: () => figure(214,
    'The key user:1 is hashed, and the remainder picks shard 2 of four. Only the lock of that shard is taken. The other three stay free for other threads.',
    node(110, 2, 136, '"user:1"'), arrow([[178, 30], [178, 56]]),
    node(92, 58, 172, 'hash % 4 = 2', 'f-heap'), arrow([[178, 86], [178, 108], [223, 108], [223, 138]]),
    [0, 1, 2, 3].map(i => [box(i * 90, 140, 86, 50, i === 2 ? 'f-now' : 'f-frame'),
      mid(i * 90 + 43, 161, 'shard ' + i, i === 2 ? 'f-strong' : ''), mid(i * 90 + 43, 179, i === 2 ? 'locked' : 'free', 'f-dim')]),
    mid(178, 210, 'each shard has its own Mutex', 'f-dim')),

  'arch-parser': architecture('parser'),
  'arch-expiry': architecture('expiry'),
  'arch-shards': architecture('shards'),
  'arch-log': architecture('log'),
  'arch-server': architecture('server')
};
