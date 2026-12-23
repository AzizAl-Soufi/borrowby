// Check every solution, starter and snippet with the real compiler.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { loadLessons, root, withTests } from './load.mjs';

const cargoRustc = path.join(os.homedir(), '.cargo', 'bin', 'rustc');
const rustc = fs.existsSync(cargoRustc) ? cargoRustc : 'rustc';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'borrowby-'));
const fails = [];
let n = 0;

// A project with crates: build the dependencies in its Cargo.toml once, then hand them to rustc.
const cratesOf = {};
function crateFlags(folder) {
  if (folder === 'exercises') return [];
  if (cratesOf[folder]) return cratesOf[folder];
  const dir = path.join(tmp, 'crates-' + Object.keys(cratesOf).length);
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  fs.copyFileSync(path.join(root, folder, 'Cargo.toml'), path.join(dir, 'Cargo.toml'));
  fs.writeFileSync(path.join(dir, 'src', 'lib.rs'), '');
  const r = spawnSync(rustc.replace(/rustc$/, 'cargo'), ['build', '--message-format=json'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e8 });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`${folder}: the crates did not build\n${r.stderr}`);
  const manifest = fs.readFileSync(path.join(dir, 'Cargo.toml'), 'utf8').split('[dependencies]')[1];
  const direct = new Set([...manifest.matchAll(/^([\w-]+)\s*=/gm)].map(m => m[1].replaceAll('-', '_')));
  const built = r.stdout.split('\n').filter(x => x.startsWith('{')).map(x => JSON.parse(x)).filter(m => m.reason === 'compiler-artifact');
  const externs = built.filter(m => direct.has(m.target.name) && m.target.kind.includes('lib'))
    .map(m => `${m.target.name}=${m.filenames.find(f => f.endsWith('.rlib'))}`);
  // Newer Cargo versions keep each crate in its own directory, so list the directories it reports.
  const dirs = new Set(built.flatMap(m => m.filenames.map(f => path.dirname(f))));
  return cratesOf[folder] = [...[...dirs].flatMap(d => ['-L', 'dependency=' + d]), ...externs.flatMap(e => ['--extern', e])];
}

let target = { folder: 'exercises', edition: '2021' }; // the lesson being checked
function compile(code, flags = []) {
  const src = path.join(tmp, `s${++n}.rs`), bin = path.join(tmp, `s${n}`);
  fs.writeFileSync(src, code);
  const r = spawnSync(rustc, ['--edition', target.edition, ...crateFlags(target.folder), ...flags, '-o', bin, src], { encoding: 'utf8' });
  if (r.error) throw r.error;
  return { ok: r.status === 0, err: r.stderr, run: () => spawnSync(bin, { encoding: 'utf8', timeout: 10000 }) };
}
const same = (a, b) => a.trimEnd() === b.trimEnd();
const check = (cond, msg) => { if (!cond) fails.push(msg); };

// Optional argument: only check one chapter or course, such as `ch13` or `rust`.
const only = process.argv[2];
const lessons = loadLessons().filter(l => !only || l.chapter === only || l.course === only);
check(new Set(lessons.map(l => l.bin)).size === lessons.length, 'duplicate bin names');
check(new Set(lessons.map(l => `${l.chapter}/${l.id}`)).size === lessons.length, 'duplicate lesson ids');
check(lessons.length > 0, `no lessons for ${only}`);

// Format and style rules.
function style(l) {
  const at = l.bin;
  const kind = l.challenge ? 'challenge' : 'step';
  check(l.kind === kind, `${at}: kind must be '${kind}'`);
  check(new RegExp(`^${l.chapter}_\\d\\d_[a-z0-9_]+$`).test(l.bin), `${at}: bin must look like ${l.chapter}_07_slug`);
  check(Number.isInteger(l.difficulty) && l.difficulty >= 1 && l.difficulty <= 10, `${at}: difficulty must be 1 to 10`);
  check(l.xp === undefined, `${at}: remove xp, it comes from difficulty`);
  // Prose words: everything outside code fences. A predict block is prose.
  let fence = null, words = 0;
  const paragraphs = [];
  for (const line of l.body.split('\n')) {
    const open = line.match(/^(~~~|```)\s*(\w*)/);
    if (open && fence === null) { fence = open[2] || 'rust'; paragraphs.push(''); }
    else if (open) fence = null;
    else if (fence === null || fence === 'predict') {
      words += line.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length;
      paragraphs.push(line);
    }
  }
  const [min, max] = l.challenge ? [50, 170] : [130, 300];
  check(words >= min && words <= max, `${at}: ${words} words of prose, needs ${min} to ${max}`);
  const questions = l.type === 'quiz' ? [l, ...(l.more || [])] : [];
  const texts = [l.title, ...paragraphs, l.task, l.extra, l.hint, l.tip,
    questions.map(q => [q.question, q.options, q.explain, q.why])].flat(4).filter(Boolean);
  for (const text of texts) {
    const prose = text.replace(/`[^`]*`|~[^~]+~/g, 'code').replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1');
    const where = `${at}: "${text.slice(0, 60)}"`;
    check(!/\b(real|really|quiet)\b/i.test(prose), `${where} uses a banned word`);
    check(!/[·•→⇒✨]/.test(prose), `${where} uses a banned character`);
    check((prose.match(/—/g) || []).length < 2, `${where} chains em dashes`);
    check(!/\bchapter \d|\blesson \d|\bstep \d/i.test(prose), `${where} names a chapter or step number`);
  }
  // Sentences of two words or fewer, in plain paragraphs only.
  for (const p of paragraphs.filter(p => p && !/^(#|>|\||-|\d+\.|!\[|---)/.test(p))) {
    const prose = p.replace(/`[^`]*`|~[^~]+~/g, 'code').replace(/\*\*/g, '');
    for (const s of prose.split(/(?<=[.!?])\s+/).filter(s => /[.!?]$/.test(s)))
      check(s.split(/\s+/).length > 2, `${at}: sentence too short: "${s}"`);
  }
  if (l.challenge) {
    check(l.type === 'code', `${at}: a challenge is a code task`);
    check(typeof l.hint === 'string', `${at}: no hint`);
    const tests = (l.tests.match(/#\[test\]/g) || []).length;
    check(tests >= 6 && tests <= 10, `${at}: ${tests} tests, needs 6 to 10`);
  } else if (l.type === 'code') {
    check(Array.isArray(l.task) && l.task.length && typeof l.hint === 'string', `${at}: needs task and hint`);
  } else check(!l.more || l.more.length === 1, `${at}: a quiz has 1 or 2 questions`);
}
for (const id of new Set(lessons.map(l => l.chapter)))
  check(lessons.some(l => l.chapter === id && (l.draft || l.optional)) || lessons.filter(l => l.chapter === id && l.challenge).length === 2, `${id}: needs 2 challenges`);
for (const l of lessons) {
  const at = l.bin;
  target = l;
  style(l);
  if (l.type === 'quiz') {
    for (const [i, q] of [l, ...(l.more || [])].entries()) {
      const id = `${at} question ${i + 1}`;
      check(typeof q.question === 'string' && typeof q.explain === 'string', `${id}: no question or explain`);
      check(q.options.length >= 3 && q.options.length <= 4, `${id}: needs 3 or 4 options`);
      check(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length, `${id}: bad answer index`);
      if (q.why) check(q.why.length === q.options.length && q.why.every((w, j) => j === q.answer || w), `${id}: why must explain each wrong option`);
      // Code shown in a question must be compiled by a snippet (snippets indent it inside main).
      const flat = s => s.replace(/^\s+/gm, '');
      if (q.code) check((l.snippets || []).some(s => flat(s.code).includes(flat(q.code))), `${id}: code has no snippet`);
    }
  }
  if (l.type === 'code') {
    const sol = compile(withTests(l.solution, l.tests), ['--test']);
    check(sol.ok && sol.run().status === 0, `${at}: solution fails tests\n${sol.err}`);
    const main = compile(l.solution);
    check(main.ok && !main.err.includes('warning:'), `${at}: solution main has errors or warnings\n${main.err}`);
    if (l.expected != null) check(main.ok && same(main.run().stdout, l.expected), `${at}: solution stdout differs`);
    const st = compile(withTests(l.starter, l.tests), ['--test']);
    check(!(st.ok && st.run().status === 0), `${at}: starter already passes`);
    // starterError: the lesson teaches this compiler error. Otherwise the starter must compile and fail a test.
    // An error code such as E0382, or part of the message for errors without a code.
    if (l.starterError) check(st.err.includes(/^E\d+$/.test(l.starterError) ? `error[${l.starterError}]` : l.starterError), `${at}: starter lacks ${l.starterError}\n${st.err}`);
    else check(st.ok, `${at}: starter should compile\n${st.err}`);
    // wrong: typical mistakes as [from, to] edits of the solution; the tests must reject each.
    for (const [from, to] of l.wrong || []) {
      check(l.solution.includes(from), `${at}: wrong edit not found: ${from}`);
      const w = compile(withTests(l.solution.replace(from, to), l.tests), ['--test']);
      check(!(w.ok && w.run().status === 0), `${at}: tests accept wrong answer ${to}`);
    }
  }
  const errors = []; // stderr of this lesson's snippets, to check pasted compiler output
  const panics = [];
  for (const [i, s] of (l.snippets || []).entries()) {
    const id = `${at} snippet ${i + 1}`;
    const c = compile(s.code, [...(s.release ? ['-O'] : []), ...(s.test ? ['--test'] : [])]);
    check(c.ok === s.compiles, `${id}: compiles=${c.ok}\n${c.err}`);
    errors.push(c.err.split('\n').map(x => x.trimEnd()));
    if (s.errorCode) check(c.err.includes(`error[${s.errorCode}]`), `${id}: no ${s.errorCode}\n${c.err}`);
    if (s.stderr) check(c.err.includes(s.stderr), `${id}: missing "${s.stderr}"`);
    if (s.warning) check(c.err.includes(s.warning), `${id}: missing warning`);
    if (c.ok && (s.stdout != null || s.panics)) {
      const r = c.run();
      if (s.panics) panics.push(r.stderr);
      if (s.stdout != null) check(same(r.stdout, s.stdout), `${id}: stdout was ${JSON.stringify(r.stdout)}`);
      if (s.panics) check(r.status !== 0 && r.stderr.includes(s.panics), `${id}: no panic "${s.panics}"`);
    }
  }
  // A pasted panic must be what a snippet prints. The thread id and file path differ on each run.
  for (const [, block] of l.body.matchAll(/^~~~text\n(thread 'main'[\s\S]*?)\n~~~$/gm)) {
    const lines = block.split('\n').slice(1).filter(x => x && x !== '...');
    check(panics.some(err => lines.every(x => err.includes(x))), `${at}: pasted panic does not match any snippet: ${lines[0]}`);
  }
  // Every pasted rustc line must be in one snippet's output. "..." marks a cut; file paths differ.
  for (const [, block] of l.body.matchAll(/^~~~text\n((?:error|warning)[\s\S]*?)\n~~~$/gm)) {
    const lines = block.split('\n').map(x => x.trimEnd()).filter(x => x && x !== '...' && !x.trimStart().startsWith('-->'));
    // Older lessons shorten errors by hand; only the message line is compared for those.
    const full = block.includes('-->');
    const found = errors.some(err => full ? lines.every(x => err.includes(x)) : err.join('\n').includes(lines[0]));
    check(found, `${at}: pasted compiler output does not match any snippet: ${lines[0]}`);
  }
}
fs.rmSync(tmp, { recursive: true, force: true });
const code = lessons.filter(l => l.type === 'code').length;
const hard = lessons.filter(l => l.challenge).length;
console.log(`${lessons.length - hard} steps and ${hard} challenges (${code} code, ${lessons.length - code} quiz), ${n} compilations`);
if (fails.length) { console.error(fails.join('\n\n')); process.exit(1); }
console.log('OK');
