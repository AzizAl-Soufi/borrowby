import { createElement, type ReactElement, type ReactNode } from 'react';

/** What a drawing helper may return: shapes, nested lists of them, or nothing. */
export type Shape = ReactElement | string | number | false | null | undefined | Shape[];
type Attributes = Record<string, string | number | undefined>;

// Drawings use the attribute names of SVG. React has its own for these.
const REACT_NAMES: Record<string, string> = {
  class: 'className',
  'text-anchor': 'textAnchor',
};

/** Creates one SVG element. */
export function el(tag: string, attributes: Attributes, ...children: ReactNode[]): ReactElement {
  const props = Object.fromEntries(Object.entries(attributes).map(([name, value]) => [REACT_NAMES[name] ?? name, value]));
  return createElement(tag, props, ...children.flat());
}

/** Flattens nested shapes and drops the empty ones. */
export const flatten = (shapes: Shape[]): ReactNode[] => shapes.flatMap(shape => (Array.isArray(shape) ? flatten(shape) : shape)).filter(Boolean);

/** Figures are 360 units wide, so that labels stay readable on a phone. */
export const WIDTH = 360;

export const figure = (height: number, label: string, ...shapes: Shape[]): ReactElement =>
  el('svg', { viewBox: `-2 0 ${WIDTH + 4} ${height}`, role: 'img', 'aria-label': label }, el('desc', {}, label), ...flatten(shapes));

export const text = (x: number, y: number, label: string | number, cls = '', anchor = 'start') =>
  el('text', { x, y, class: cls, 'text-anchor': anchor }, label);
export const mid = (x: number, y: number, label: string | number, cls = '') => text(x, y, label, cls, 'middle');
export const dim = (x: number, y: number, label: string | number, anchor?: string) => text(x, y, label, 'f-dim', anchor);
export const box = (x: number, y: number, width: number, height: number, cls = 'f-frame') =>
  el('rect', { x, y, width, height, rx: 3, class: cls });
export const line = (x1: number, y1: number, x2: number, y2: number, cls: string) => el('line', { x1, y1, x2, y2, class: cls });
export const codeLine = (x: number, y: number, source: string) => el('text', { x, y, class: 'f-code' }, source);

/** A heading for one moment in time, with a rule above all but the first. */
export const heading = (y: number, label: string): Shape[] => [y > 20 && line(0, y - 18, WIDTH, y - 18, 'f-rule'), text(0, y, label, 'f-head')];
