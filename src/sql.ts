// Turning what the player typed into a safe, read-only query, and explaining
// SQLite errors in the game's words. Pure functions, so tests can use them.

export interface Result { columns: string[]; values: (string | number | null | Uint8Array)[][] }

/** Full-width ASCII and curly quotes, as phone keyboards type them, to plain ASCII. */
export function half(s: string): string {
  return s.replace(/[！-～]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/　/g, ' ');
}

/** Removes comments, so checks look only at the query itself. */
export const strip = (q: string): string => q.replace(/--[^\n]*/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ');

export type Prepared = { ok: true; body: string; fixed: boolean } | { ok: false; error: string };

/** Accepts exactly one SELECT (or WITH … SELECT) statement. */
export function prepare(src: string): Prepared {
  const raw = src.trim();
  const q = half(raw);
  if (!q) return { ok: false, error: '呪文が空っぽだ。' };
  const body = q.replace(/;\s*$/, '');
  const bare = strip(body).replace(/'[^']*'/g, "''");
  if (!/^\s*(select|with)\b/i.test(strip(body)) || bare.includes(';')) {
    return { ok: false, error: '帳面を書き換える呪文は、ここでは効かない。読むための SELECT を1つだけ。' };
  }
  return { ok: true, body, fixed: q !== raw };
}

/** SQLite error messages in the game's words. `tables` names the ledgers on the desk. */
export function jaErr(m: string, tables: string[]): string {
  const list = tables.join('、');
  let x: RegExpMatchArray | null;
  if (/_{2,}/.test(m)) return `＿＿＿のところを、表の名前（${list}）や列の名前に書き換えてね`;
  if ((x = m.match(/no such table: (\S+)/))) return `「${x[1]}」という帳面は見当たらない。表の名前（${list}）を確かめて`;
  if ((x = m.match(/no such column: (\S+)/))) return `「${x[1]}」という欄は見当たらない。列の名前と、表の別名（g. や h. など）を確かめて`;
  if (/ambiguous column name: (\S+)/.test(m)) return '同じ名前の欄が二つの帳面にある。g.name のように、どちらの帳面の欄かを書いて';
  if (/unrecognized token/.test(m)) return '読めない文字がある。＿＿＿が残っていないか、引用符が半角の \' か確かめて';
  if (/incomplete input|syntax error/.test(m)) return '呪文の書き方がどこか崩れている。＿＿＿の残りや、カッコや引用符の閉じ忘れがないか確かめて';
  return m;
}
