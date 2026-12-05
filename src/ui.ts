// Shared screen parts for every chapter: the top bar, the three-headed dog,
// visitor portraits and keyboard shortcuts. Ported from the trial version.

export const esc = (v: unknown): string =>
  String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

export type Keys = Record<string, () => void>;

let keys: Keys = {};
/** Replaces the keyboard shortcuts of the current screen. */
export function setKeys(k: Keys): void { keys = k; }

document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  const t = e.target as HTMLElement;
  if (t.closest?.('textarea,input,select')) return;
  const k = e.key.toLowerCase();
  if ((k === 'enter' || k === ' ') && t.closest?.('button,[role=button],summary,a')) return;
  let f = keys[k];
  if (!f && k === 'enter') {
    const b = ['go', 'next', 'tnext', 'fwd']
      .map(id => document.getElementById(id) as HTMLButtonElement | null)
      .find(b => b && !b.disabled);
    if (b) f = () => b.click();
  }
  if (f) { e.preventDefault(); f(); }
});

export const byId = <T extends HTMLElement = HTMLElement>(id: string): T | null => document.getElementById(id) as T | null;
export const on = (id: string, fn: () => void): void => { byId(id)?.addEventListener('click', fn); };

/** The page frame: a top bar with place, clock and bones, and the screen area. */
export function frame(root: HTMLElement) {
  root.innerHTML = `<div class="bar"><span><span id="loc"></span>　<b id="clock"></b></span><span id="score"></span></div><div id="app"></div>`;
  const app = byId('app')!;
  return {
    app,
    /** Sets the bar. Does not scroll, so a screen can re-render in place. */
    place(loc: string, time: string, wide = false) {
      root.classList.toggle('wide', wide);
      setKeys({});
      byId('loc')!.textContent = loc;
      byId('clock')!.textContent = 'いまの冥界時刻 ' + time;
    },
    bones(n: number | null, max = 5) {
      const bone = (lit: boolean) => `<svg viewBox="0 0 28 12" class="${lit ? 'b1' : 'b0'}"><circle cx="4" cy="3" r="3"/><circle cx="4" cy="9" r="3"/><circle cx="24" cy="3" r="3"/><circle cx="24" cy="9" r="3"/><rect x="4" y="3.5" width="20" height="5" rx="1"/></svg>`;
      byId('score')!.innerHTML = n === null ? ''
        : `ごほうびの骨 <span class="bones" role="img" aria-label="${n}本">${Array.from({ length: max }, (_, i) => bone(i < n)).join('')}</span>`;
    },
  };
}
export type Frame = ReturnType<typeof frame>;

export interface Head { key: string; who: string; pos: string; lab: string }

export const HEADS: Head[] = [
  { key: 'name', who: 'ラス', pos: '左', lab: '名前' },
  { key: 'time', who: 'ネム', pos: '中', lab: '時刻' },
  { key: 'dest', who: 'ハニ', pos: '右', lab: '行き先' },
];

/** The three-headed dog. With `seen`, heads are buttons that light up once used. */
export function dogSvg(seen?: Record<string, boolean>): string {
  const xs = [110, 260, 410];
  const live = !!seen;
  return `<svg class="dog" viewBox="0 0 520 250" role="img" aria-label="三つ首の番犬ケルベロス。左がラス、中がネム、右がハニ">
    <path d="M90 250 Q110 170 200 160 L320 160 Q410 170 430 250 Z" fill="#231c27" stroke="#55465c" stroke-width="2"/>
    ${xs.map((x, k) => {
      const y = k === 1 ? 0 : 25;
      const h = HEADS[k];
      const cls = live ? `head${seen![h.key] ? ' on' : ''}` : 'still';
      return `<g class="${cls}"${live ? ` tabindex="0" role="button" data-h="${k}" aria-label="${h.who}に確かめさせる"` : ''}>
      <path class="skull" d="M${x - 46} ${70 + y} L${x - 34} ${22 + y} L${x - 14} ${52 + y} L${x + 14} ${52 + y} L${x + 34} ${22 + y} L${x + 46} ${70 + y} L${x + 40} ${130 + y} Q${x} ${172 + y} ${x - 40} ${130 + y} Z"/>
      <circle class="eye" cx="${x - 18}" cy="${92 + y}" r="7"/><circle class="eye" cx="${x + 18}" cy="${92 + y}" r="7"/>
      <path d="M${x - 12} ${140 + y} Q${x} ${150 + y} ${x + 12} ${140 + y}" fill="none" stroke="#55465c" stroke-width="3"/>
      <text x="${x}" y="${196 + y}" text-anchor="middle" class="hname">${h.who}</text>
    </g>`;
    }).join('')}
  </svg>`;
}

/** A hooded soul. The hue tells visitors apart. */
export function soulSvg(hue: number): string {
  return `<svg viewBox="0 0 52 60" aria-hidden="true"><path d="M26 3C14 3 7 13 7 26v31h38V26C45 13 38 3 26 3z" fill="hsl(${hue} 16% 24%)" stroke="hsl(${hue} 20% 34%)"/><path d="M26 12c-7 0-11 6-11 13v8h22v-8c0-7-4-13-11-13z" fill="#0b080d"/><circle cx="21.5" cy="26" r="2.2" fill="hsl(${hue} 85% 70%)"/><circle cx="30.5" cy="26" r="2.2" fill="hsl(${hue} 85% 70%)"/></svg>`;
}

/** A two-column table of "story word → real word" rows. */
export function mapTable(head: [string, string], rows: [string, string][]): string {
  return `<div class="scroll"><table class="map"><thead><tr><th>${head[0]}</th><th>${head[1]}</th></tr></thead><tbody>
    ${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table></div>`;
}
