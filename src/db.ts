import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';

let sqlPromise: Promise<SqlJsStatic> | null = null;

/**
 * Loads sql.js once. In the browser the WebAssembly file is bundled by Vite
 * (no CDN), so the game also works offline. Tests pass their own locateFile.
 */
export function loadSql(locateFile?: (file: string) => string): Promise<SqlJsStatic> {
  if (!sqlPromise) {
    sqlPromise = locateFile
      ? initSqlJs({ locateFile })
      : import('sql.js/dist/sql-wasm.wasm?url').then(m => initSqlJs({ locateFile: () => m.default }));
  }
  return sqlPromise;
}

/** Creates a fresh database for one chapter from its setup SQL. */
export async function openLedger(setupSql: string, locateFile?: (file: string) => string): Promise<Database> {
  const SQL = await loadSql(locateFile);
  const db = new SQL.Database();
  db.run(setupSql);
  return db;
}

/** Runs one query and returns its rows as arrays of strings, for comparing answers. */
export function rows(db: Database, sql: string): string[][] {
  const res = db.exec(sql);
  if (res.length === 0) return [];
  return res[res.length - 1].values.map(r => r.map(v => (v === null ? '' : String(v))));
}
