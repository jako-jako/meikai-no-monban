import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { openLedger } from '../src/db.ts';
import { prepare, strip, type Result } from '../src/sql.ts';
import { tasks, setupSql, visitors, quizFeedback, quiz, type Decision } from '../src/chapters/ch1/data.ts';

const require = createRequire(import.meta.url);
const wasm = require.resolve('sql.js/dist/sql-wasm.wasm');

const ALL_RIGHT = visitors.map(v => (v.valid ? 'pass' : 'deny') as 'pass' | 'deny');

async function judge(taskIndex: number, src: string, decisions = ALL_RIGHT): Promise<boolean> {
  const db = await openLedger(setupSql(decisions), () => wasm);
  const p = prepare(src);
  assert.ok(p.ok, `not accepted: ${src}`);
  const res = db.exec(p.body);
  const r: Result | null = res.length ? res[res.length - 1] : null;
  return tasks[taskIndex].check(strip(p.body).toLowerCase(), r);
}

const fill = (s: string, v: string) => s.replace('＿＿＿', v);

test('each task accepts its template filled with the hinted answer', async () => {
  assert.ok(await judge(0, fill(tasks[0].start, 'name')));
  assert.ok(await judge(1, fill(tasks[1].start, 'g.came_from')));
  assert.ok(await judge(2, fill(tasks[2].start, 'came_from')));
});

test('task answers also pass when the player let everyone in', async () => {
  const allPass = visitors.map(() => 'pass' as const);
  assert.ok(await judge(1, fill(tasks[1].start, 'g.came_from'), allPass));
  assert.ok(await judge(2, fill(tasks[2].start, 'came_from'), allPass));
});

test('other ways of writing the answers are accepted', async () => {
  assert.ok(await judge(0, 'select * from gate join hermes on gate.name = hermes.name'));
  assert.ok(await judge(1, 'SELECT * FROM hermes h JOIN gate g USING(name) WHERE g.came_from != h.place'));
  assert.ok(await judge(2, "SELECT c.name, c.boarded FROM gate g INNER JOIN charon c ON g.came_from = c.pier WHERE g.time = '翌 02:10'"));
});

test('wrong answers are rejected', async () => {
  // no join condition → cross join, too many rows
  assert.ok(!(await judge(0, 'SELECT * FROM gate g JOIN hermes h')));
  // comparing against a typed-in place name is not allowed
  assert.ok(!(await judge(1, "SELECT * FROM gate g JOIN hermes h ON g.name = h.name WHERE g.came_from = 'タルタロスの船着き場' AND g.name = 'イオン'")));
  // typing Teo's name skips the investigation; joining without a real condition brings in other piers
  assert.ok(!(await judge(2, "SELECT * FROM charon WHERE name = 'テオ'")));
  assert.ok(!(await judge(2, 'SELECT c.name FROM charon c JOIN gate g ON c.pier = g.came_from OR 1')));
});

test('the pick in task 3 offers Teo and the decoy, both from the Tartarus pier', async () => {
  const db = await openLedger(setupSql(ALL_RIGHT), () => wasm);
  const p = prepare(fill(tasks[2].start, 'came_from'));
  assert.ok(p.ok);
  const r = db.exec(p.body)[0];
  assert.deepEqual(tasks[2].pick!.from(r).sort(), ['テオ', 'ドロン'].sort());
});

test('only Teo with both the cake and the password is the right answer to Hades', () => {
  assert.equal(quizFeedback(quiz.who.answer, quiz.how.answer), '');
  for (const how of quiz.how.options.filter(o => o !== quiz.how.answer)) assert.notEqual(quizFeedback('テオ', how), '');
  for (const who of quiz.who.options.filter(o => o !== quiz.who.answer)) assert.notEqual(quizFeedback(who, quiz.how.answer), '');
});

test('only one SELECT is accepted', () => {
  assert.equal(prepare('DELETE FROM gate').ok, false);
  assert.equal(prepare('SELECT 1; DROP TABLE gate').ok, false);
  assert.equal(prepare("SELECT ';' AS x").ok, true);
  const p = prepare('ＳＥＬＥＣＴ　＊　ＦＲＯＭ　gate；');
  assert.ok(p.ok && p.fixed);
});

test('Ras asides follow who was let through', () => {
  const aside = (i: number, d: Decision[]) => ({ ...visitors[i], ...visitors[i].vary?.(d) }).aside ?? '';
  assert.match(aside(1, ['pass']), /21時に入った/);
  assert.doesNotMatch(aside(1, ['deny']), /入った/);
  assert.match(aside(5, ['pass', 'deny', 'deny', 'pass', 'deny']), /21時に入って/);
  assert.match(aside(5, ['deny', 'pass', 'deny', 'pass', 'deny']), /21:40に入って/);
  assert.doesNotMatch(aside(5, ['deny', 'deny', 'deny', 'pass', 'deny']), /入って/);
});

test('Kallios at 23:58 does not claim he got in, if he was turned away at 23:55', () => {
  const k = (d: Decision[]) => ({ ...visitors[4], ...visitors[4].vary?.(d) });
  assert.match(k(['pass', 'deny', 'deny', 'pass']).say, /忘れ物/);
  assert.doesNotMatch(k(['pass', 'deny', 'deny', 'deny']).say, /忘れ物/);
  assert.doesNotMatch(k(['pass', 'deny', 'deny', 'deny']).pass, /また/);
});
