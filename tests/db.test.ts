import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { openLedger, rows } from '../src/db.ts';

const require = createRequire(import.meta.url);
const wasm = require.resolve('sql.js/dist/sql-wasm.wasm');

// The same ledgers as the trial version, to check that JOIN-style answers work.
const SETUP = `
  CREATE TABLE charon(name TEXT, boarded TEXT);
  CREATE TABLE hermes(name TEXT, requested TEXT, dest TEXT);
  INSERT INTO charon VALUES ('ミロン','08:40'),('イオン','18:05'),('プシュケ','20:10'),('アガテ','20:30'),('テオ','翌 01:20');
  INSERT INTO hermes VALUES ('ミロン','08:55','ハデスの宮殿'),('イオン','18:20','ハデスの宮殿'),('プシュケ','20:25','ハデスの宮殿'),
    ('アガテ','20:40','エリュシオン'),('テオ','翌 01:30','タルタロス'),('カリオス','翌 03:20','ハデスの宮殿'),('シシュポス','翌 03:25','地上');`;

test('names in the baking ledger but not on the ferry are Kallios and Sisyphus', async () => {
  const db = await openLedger(SETUP, () => wasm);
  const got = rows(db, `SELECT h.name FROM hermes h LEFT JOIN charon c ON c.name = h.name WHERE c.name IS NULL ORDER BY h.requested`);
  assert.deepEqual(got, [['カリオス'], ['シシュポス']]);
});
