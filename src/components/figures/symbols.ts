import type { ReactElement } from 'react';
import { el } from './svg';

// The symbol of each chapter, as original line work.
const path = (d: string) => el('path', { d });
const circle = (cx: number, cy: number, r: number) => el('circle', { cx, cy, r });

const gear = (cx: number, cy: number, r: number, teeth: number, turn: number) => {
  const pts: string[] = [];
  for (let i = 0; i < teeth; i++)
    for (const [at, radius] of [[0, r * .74], [.14, r], [.46, r], [.6, r * .74]]) {
      const a = (i + at) / teeth * 2 * Math.PI + turn;
      pts.push(`${(cx + radius * Math.cos(a)).toFixed(1)},${(cy + radius * Math.sin(a)).toFixed(1)}`);
    }
  return [el('polygon', { points: pts.join(' ') }), circle(cx, cy, r * .3)];
};
const cube = (x: number, y: number) => path(`M${x} ${y}l12 6-12 6-12-6zM${x - 12} ${y + 6}v15l12 6 12-6v-15M${x} ${y + 12}v15`);
const ingot = (x: number, y: number) => path(`M${x + 6} ${y}h14l6 15h-26zM${x + 3} ${y + 6}h20`);
const piston = (x: number, y: number) => [path(`M${x} ${y}h14v16h-14zM${x} ${y + 6}h14M${x + 7} ${y + 16}v16`), circle(x + 7, y + 37, 5)];

// Each symbol sits in a 96 by 96 box, centred on 48,48.
export const SYMBOLS: Record<string, () => ReactElement[]> = {
  ch01: () => [el('g', { transform: 'rotate(42 48 48)' }, path('M29 28l5-5h29l5 5v10l-5 5H34l-5-5zM44 43v32l2 2h4l2-2V43'))],
  ch02: () => [...gear(40, 41, 18, 8, .1), ...gear(61, 62, 13, 6, .35)],
  ch03: () => [el('g', { transform: 'rotate(-45 48 48)' }, path('M44 46.5A15 15 0 1 1 52 46.5V61h9v6h-9v4h9v6h-9l-4 2-4-4z'), circle(48, 30, 5))],
  ch04: () => [circle(39, 43, 14), circle(57, 53, 14)],
  ch05: () => [cube(48, 20), cube(35, 45), cube(61, 45)],
  ch06: () => [path('M48 66V36M48 56L29 43V40M48 56L67 43V40M39 66h18l4 9H35z'), circle(29, 32, 8), path('M48 20l10 16H38zM59 24h16v16H59z')],
  ch07: () => [path('M48 21l24 8-3 27-21 21-21-21-3-27zM52 22l-9 17 11 7-11 13 5 17')],
  ch08: () => [ingot(35, 29), ingot(20, 50), ingot(50, 50)],
  ch09: () => [path('M18 29h22v12c3-4 14-3 14 7s-11 11-14 7v12H18zM59 29h19v38H59V55c3 5 14 4 14-7s-11-12-14-7z')],
  ch10: () => [path('M28 22h40M28 74h40M33 22v8l15 18-15 18v8M63 22v8L48 48l15 18v8M40 36h16M37 68l11-12 11 12')],
  ch11: () => [...piston(21, 22), ...piston(41, 32), ...piston(61, 24)],
  ch12: () => [path('M19 30h17v-2h39v13l-12 6h-6v13l11 7v7H29v-7l15-9V47h-8v-4l-9-3zM36 30v13')],
  ch13: () => [path('M18 26h60v10H18zM18 36v30l8 7 6-11V36M57 36v26l6 11 8-7V36'), circle(44.5, 55, 12), circle(44.5, 55, 4)],
  ch14: () => [el('g', { transform: 'rotate(-40 48 48)' }, path('M35 18l8-1 12 32 2 19h-6l-2-17M61 18l-8-1-12 32-2 19h6l2-17M37 71h22v10H37z'), circle(48, 39, 3))],
  ch15: () => [path('M27 21h42M48 21v17M24 31h48v8H24zM26 39v31M70 39v31M37 39h22v10l-6 6H43l-6-6zM35 62h26v8H35zM20 70h56v8H20z')],
  ch16: () => [path('M48 18l31 56H17zM45 37h6l-1 19h-4z'), circle(48, 65, 3.5)],
  ch17: () => [circle(40, 52, 22), circle(40, 52, 4), path('M40 30v18M21 63l15-9M59 63l-15-9M51 35l20 13M64 45h16v14H64z'), circle(48, 34, 4)],
  ch18: () => [path('M38 43v-9a10 10 0 0 1 20 0v9M32 43h32v29H32zM48 59v6'), circle(48, 55, 4),
    ...[[19, 68, -35], [27, 62, -35], [77, 68, 35], [69, 62, 35]].map(([x, y, a]) => el('ellipse', { cx: x, cy: y, rx: 6, ry: 3.5, transform: `rotate(${a} ${x} ${y})` }))],
  ch19: () => [circle(48, 43, 27), path('M31 43h5M36 31l3.500 3.500M48 26v5M60 31l-3.500 3.500M65 43h-5M46 43l16-11M43 70v5M53 70v5M34 75h28v5H34z'), circle(48, 44, 3)],
  ch20: () => [path('M24 76V22h54v7H33v47M33 46l17-17M18 76h26M66 29v19M66 48c-5 3-9 7-10 12M66 48c5 3 9 7 10 12'), ingot(53, 60)],
  cli: () => [path('M20 26h56v44H20zM20 37h56M29 47l8 7-8 7M42 61h13'), circle(26, 31.5, 1.5), circle(32, 31.5, 1.5)],
  http01: () => [path('M16 34h20v28H16zM60 34h20v28H60zM22 41h8M66 41h8M36 44h5M45 44h6M55 44h5M36 53h9M49 53h3M56 53h4')],
  http02: () => [path('M26 22h44v52H26zM26 34h44M33 28h9M48 28h15M33 43h8M47 43h16M33 52h8M47 52h12M33 61h8M47 61h16')],
  http03: () => [path('M18 42h60v22H18zM28 42v8M38 42v13M48 42v8M58 42v13M68 42v8M18 26v8M78 26v8M18 30h60')],
  http04: () => [path('M20 24h56v36H46L34 73V60H20zM31 37h34M31 47h20')],
  http05: () => [path('M15 38h16v20H15zM40 38h16v20H40zM65 38h16v20H65zM31 48h9M56 48h9')],
  http06: () => [path('M33 33h30a15 15 0 0 1 0 30H33a15 15 0 0 1 0-30zM37 27l-6 6 6 6M59 57l6 6-6 6')],
  http07: () => [path('M20 24h56L55 50v20l-14 6V50zM29 35h38')],
  http08: () => [path('M24 20h48v16H24zM24 40h48v16H24zM24 60h48v16H24zM50 28h14M50 48h14M50 68h14'), circle(33, 28, 2.5), circle(33, 48, 2.5), circle(33, 68, 2.5)]
};
