// 第1章「盗まれた菓子」の画面の流れ：
// 導入 → 門番の夜（客6人）→ ハデスの書きつけ → 帳面調べ（SQL 3問）→ ハデスの問い → 結末と元ネタ。

import type { Database } from 'sql.js';
import { openLedger } from '../../db.ts';
import { prepare, strip, jaErr, type Result } from '../../sql.ts';
import { esc, on, byId, setKeys, dogSvg, soulSvg, mapTable, HEADS, type Frame } from '../../ui.ts';
import { visitors, setupSql, tasks, quiz, quizFeedback, TABLES, SCHEMA, RULE } from './data.ts';

interface State {
  i: number;
  seen: Record<string, boolean>;
  decided: 'pass' | 'deny' | null;
  decisions: ('pass' | 'deny')[];
  bones: number;
  log: string[];
  right: number;
  task: number;
  hint: number;
  quizMissed: boolean;
}

export function playChapter1(f: Frame, onExit: () => void): void {
  const { app } = f;
  let st: State;
  let db: Database | null = null;

  const reset = () => {
    st = { i: 0, seen: {}, decided: null, decisions: [], bones: 5, log: [], right: 0, task: 0, hint: 0, quizMissed: false };
  };

  // ── 導入 ──────────────────────────────────────────
  function intro(): void {
    window.scrollTo(0, 0);
    f.place('門番の詰所', '20:40'); f.bones(null);
    app.innerHTML = `<h2>第1章　盗まれた菓子</h2>
      <p class="big">体験版の夜から一日。夕方、詰所にハデスからの書きつけが届いた。</p>
      <div class="memo"><p>印章の行方は、わしが追う。おまえは、まずテオの件を片づけよ。</p>
        <p>ゆうべ、あやつはイオンの菓子を盗んで門を抜けようとした。名乗りが違ったから見抜けたが、名乗りなど、いくらでも偽れる。</p>
        <p>そこで今夜から、新しい決まりを設ける。　――ハデス</p></div>
      <h2 style="margin-top:22px">新しい決まり：時刻の証明</h2>
      <p>ヘルメスは菓子を焼くとき、その客にだけ<b>合言葉</b>をそっと教える。客は門へ来る直前に、名前と時刻を書いた<b>時刻の証明</b>を、この合言葉で封をして菓子に添える。</p>
      <p>菓子だけを盗んでも、合言葉を知らなければ証明は書けない。門では、三つの首が菓子と証明を見比べる。</p>
      <p>門で確かめるのは、<b>入ってくる者だけ</b>だ。宮殿には、女王の庭へ抜ける裏口もある。出ていく者は、門を通るとはかぎらない。</p>
      <ul><li><b>ラス</b>：菓子の名前と、証明の名前が同じか</li>
        <li><b>ネム</b>：証明の時刻が<b>5分以内</b>か。前に<b>一度見た証明</b>ではないか（ネムは見た証明を覚えておく）。菓子の食べごろも見る</li>
        <li><b>ハニ</b>：行き先が宮殿か</li></ul>
      <details class="note"><summary>現実では（ひらくと読めます）</summary>
        <p>合言葉は<b>セッション鍵</b>、時刻の証明は<b>認証子</b>（オーセンティケーター）にあたります。KDCはチケットを発行するとき、利用者にだけセッション鍵を渡します。利用者は名前と時刻をこの鍵で暗号化して、認証子としてチケットに添えます。</p>
      </details>
      <div class="btns"><button class="main" id="go">門に立つ</button><button id="exit">タイトルへ戻る</button></div>`;
    on('go', () => { judge(); window.scrollTo(0, 0); });
    on('exit', onExit);
  }

  // ── 門番の夜 ──────────────────────────────────────
  function judge(): void {
    const v = visitors[st.i];
    f.place('ハデスの宮殿の門', v.time, true); f.bones(st.bones);
    const first = st.i === 0;
    const t = { ...v, ...v.vary?.(st.decisions) };
    const vals: Record<string, string> = {
      name: `${v.cake.name}／${v.proof ? v.proof.name : '証明なし'}`,
      time: `${v.cake.exp}まで／${v.proof ? v.proof.time : '証明なし'}`,
      dest: v.cake.dest,
    };
    const labs: Record<string, string> = { name: '名前（菓子／証明）', time: '食べごろ／証明の時刻', dest: '行き先' };
    const rows = HEADS.map((h, k) => `<button class="trow" data-h="${k}"${st.decided ? ' disabled' : ''}>
        <span class="lab">${labs[h.key]}</span><span class="val">${esc(vals[h.key])}</span>
        ${st.seen[h.key] ? `<span class="hc">${h.who}：${esc(v.hc[h.key as keyof typeof v.hc])}</span>`
          : `<span class="hc off">${first ? `${h.pos}の首（${h.who}）か、この行をタップして確かめる` : 'タップすると、比べる手がかりが出る'}</span>`}
      </button>`).join('');
    const all = !first || HEADS.every(h => st.seen[h.key]);
    let tail: string;
    if (st.decided) {
      const right = (st.decided === 'pass') === v.valid;
      const lost = !right && !(v.neutral && st.decided === 'deny');
      tail = `<div class="react" id="react">${lost ? `<p class="lost">骨が1本減った（残り${st.bones}本）</p>` : ''}
        <p class="say">${esc(st.decided === 'pass' ? t.pass : v.deny)}</p>
        <p class="why">${esc(right ? t.ok : t.ng)}</p>
        <p class="real">${esc(v.real)}</p>
        <div class="btns"><button class="main" id="next">${st.i === visitors.length - 1 ? '夜明けを待つ' : '次の者を呼ぶ'}</button></div></div>`;
    } else {
      tail = `<div class="decide"><button class="main" id="pass"${all ? '' : ' disabled'}>通す</button><button id="deny"${all ? '' : ' disabled'}>追い返す</button>
        ${all ? '' : '<p class="need">3つの欄をすべて確かめると、判断できます（最初の1人だけ）</p>'}</div>`;
    }
    app.innerHTML = `<div class="stage"><div class="stage-l"><div class="rule"><b>命令</b>　${RULE}<br><span class="hint">時刻の「翌」は、日付が変わったあとのこと</span></div>
      <div class="dogs">${dogSvg(st.seen)}</div>
      <p class="dogcap">首をタップすると、その首が手がかりを出します</p></div>
      <div class="stage-r"><div class="panel"><div class="visitor">${soulSvg(v.hue)}<div><div class="hint">門を訪れた者（${st.i + 1}人目 / ${visitors.length}人）　名乗り「${esc(v.claim)}」</div><p class="say">「${esc(t.say)}」</p>${t.aside ? `<p class="hint">ラス（小声で）「${esc(t.aside)}」</p>` : ''}</div></div></div>
      <div class="ticket"><div class="hint" style="color:#c9a86a">差し出された蜂蜜菓子と、時刻の証明</div>${rows}</div>
      ${tail}
      <p class="kbd">キー操作：1・2・3＝首に確かめさせる　P＝通す　D＝追い返す　Enter＝次へ</p></div></div>`;
    const check = (k: number) => { if (st.decided) return; st.seen[HEADS[k].key] = true; judge(); };
    app.querySelectorAll<SVGGElement>('.head').forEach(g => {
      g.addEventListener('click', () => check(+g.dataset.h!));
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); check(+g.dataset.h!); } });
    });
    app.querySelectorAll<HTMLButtonElement>('.trow').forEach(b => b.addEventListener('click', () => check(+b.dataset.h!)));
    on('pass', () => decide('pass'));
    on('deny', () => decide('deny'));
    setKeys({ '1': () => check(0), '2': () => check(1), '3': () => check(2),
      p: () => byId('pass')?.click(), d: () => byId('deny')?.click() });
    on('next', () => {
      if (st.i === visitors.length - 1) { report(); return; }
      st.i++; st.seen = {}; st.decided = null; judge(); window.scrollTo(0, 0);
    });
  }

  function decide(d: 'pass' | 'deny'): void {
    const v = visitors[st.i];
    st.decided = d;
    st.decisions[st.i] = d;
    const right = (d === 'pass') === v.valid;
    if (right || (v.neutral && d === 'deny')) st.right++;
    else { st.bones--; st.log.push(v.report); }
    judge();
    byId('react')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ── 夜明けの書きつけ ──────────────────────────────
  function report(): void {
    window.scrollTo(0, 0);
    f.place('門番の詰所', '翌 05:00'); f.bones(st.bones);
    const lines = st.log.length ? st.log : ['今夜の門番ぶりに文句はない。骨はそのまま。'];
    const sixth = st.decisions[5];
    app.innerHTML = `<h2><span class="nb">夜明け、</span><span class="nb">ハデスからの書きつけ</span></h2>
      <div class="memo"><p>首たちの話を聞いた。</p>${lines.map(l => `<p>・${esc(l)}</p>`).join('')}
        <p>・だが、ひとつ気になる申し立てがある。イオンが言うには、2時ごろは女王の部屋で針仕事をしていて、門など${sixth === 'deny' ? '来ていない' : '通っていない'}そうだ。</p>
        <p>・門の通過帳には、2時10分に「イオン」が${sixth === 'deny' ? '来て、追い返された' : '通った'}とある。首たちは、証明まで正しかったと言う。</p>
        <p style="margin-top:12px">誰かが、イオンになりすましている。机に帳面を三冊運ばせた。調べよ。　――ハデス</p></div>
      <h2 style="margin-top:22px">今夜のあなたの判断</h2>
      <div class="scroll"><table class="map judge"><thead><tr><th>時刻</th><th>名乗り</th><th>判断</th><th>理由</th></tr></thead><tbody>
        ${visitors.map((v, i) => {
          const d = st.decisions[i];
          const ok = (d === 'pass') === v.valid || (v.neutral && d === 'deny');
          return `<tr><td>${esc(v.time)}</td><td>${esc(v.claim)}</td><td>${d === 'pass' ? '通した' : '追い返した'}${ok ? '' : '<br>（しくじり）'}</td><td>${esc(v.reason)}</td></tr>`;
        }).join('')}
      </tbody></table></div>
      <div class="btns"><button class="main" id="go">帳面を開く</button></div>`;
    on('go', async () => {
      db?.close();
      db = await openLedger(setupSql(st.decisions));
      st.task = 0; st.hint = 0; sql(); window.scrollTo(0, 0);
    });
  }

  // ── 帳面調べ ──────────────────────────────────────
  function sql(): void {
    f.place('門番の詰所の机', '翌 05:20', true);
    const tk = tasks[st.task];
    app.innerHTML = `<h2>帳面を調べる　${st.task + 1} / ${tasks.length}</h2>
      <div class="panel sqlgrid"><div class="sql-l">
        <p class="big">${tk.who}「${esc(tk.ask)}」</p>
        <p class="form"><span>使う呪文（SQL）のかたち</span>${esc(tk.form)}</p>
        <details class="note"${st.task === 0 ? ' open' : ''}><summary>帳面の欄（列）を見る</summary>
          <div class="schema">${SCHEMA.map(s => `<code>${s}</code>`).join('')}</div>
        </details>
        <div class="btns">${TABLES.map((t, k) => `<button data-q="SELECT * FROM ${t};">${['通過帳', '焼き帳', '乗船台帳'][k]}をめくる</button>`).join('')}</div>
        <p class="hint" style="margin-top:14px">帳面に唱える呪文（SQL。SELECT文だけ）</p>
        <textarea id="q" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="SQL">${esc(tk.start)}</textarea>
        <div class="btns"><button class="main" id="run">唱える</button><button id="reset">元に戻す</button><button id="hintb">首たちに相談する（残り${tk.hints.length - st.hint}回）</button></div>
        <div id="hintbox">${tk.hints.slice(0, st.hint).map(h => `<p class="hint">${esc(h)}</p>`).join('')}</div>
        <p class="kbd">Ctrl＋Enter（Macは⌘＋Enter）でも唱えられます</p></div>
        <div class="sql-r"><p class="hint sql-ph">唱えた結果は、ここに表示されます</p>
        <div id="err" class="err"></div><div id="out"></div><div id="solved"></div></div>
      </div>`;
    const q = byId<HTMLTextAreaElement>('q')!;
    app.querySelectorAll<HTMLButtonElement>('[data-q]').forEach(b => b.addEventListener('click', () => show(b.dataset.q!, false)));
    on('run', () => show(q.value, true));
    on('reset', () => { q.value = tk.start; byId('err')!.textContent = ''; });
    q.addEventListener('input', () => { byId('err')!.textContent = ''; });
    q.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); show(q.value, true); } });
    const hb = byId<HTMLButtonElement>('hintb')!;
    hb.disabled = st.hint >= tk.hints.length;
    hb.addEventListener('click', () => {
      if (st.hint < tk.hints.length) st.hint++;
      byId('hintbox')!.innerHTML = tk.hints.slice(0, st.hint).map(h => `<p class="hint">${esc(h)}</p>`).join('');
      const left = tk.hints.length - st.hint;
      hb.textContent = left ? `首たちに相談する（残り${left}回）` : '相談はここまで';
      hb.disabled = !left;
    });
  }

  function show(src: string, judging: boolean): void {
    const err = byId('err')!, out = byId('out')!;
    err.textContent = ''; out.innerHTML = '';
    const p = prepare(src);
    if (!p.ok) { err.textContent = p.error; return; }
    let r: Result | null;
    try { const res = db!.exec(p.body); r = res.length ? res[res.length - 1] : null; }
    catch (e) { err.textContent = '呪文がもつれた：' + jaErr((e as Error).message, TABLES); err.scrollIntoView({ block: 'nearest' }); return; }
    out.innerHTML = (p.fixed ? '<p class="hint">全角の記号を半角に直して唱えました。</p>' : '')
      + (r ? `<div class="scroll"><table><thead><tr>${r.columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead>
        <tbody>${r.values.map(row => `<tr>${row.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
        : '<p class="big">該当なし（0件）：帳面に記録がない</p>');
    if (judging && !byId('solved')!.innerHTML) {
      const tk = tasks[st.task], low = strip(p.body).toLowerCase();
      if (tk.check(low, r)) solved(r!);
      else out.insertAdjacentHTML('beforeend', `<p class="nudge">${esc(tk.nudge(low, r))}</p>`);
    }
    if (!byId('solved')!.innerHTML) out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function solved(r: Result): void {
    const tk = tasks[st.task];
    const last = st.task === tasks.length - 1;
    byId<HTMLButtonElement>('run')!.disabled = true;
    const box = byId('solved')!;
    const next = `<div class="btns"><button class="main" id="tnext">${last ? 'ハデスに報告する' : '次を調べる'}</button></div>`;
    const bindNext = () => on('tnext', () => { if (last) ask(); else { st.task++; st.hint = 0; sql(); window.scrollTo(0, 0); } });
    if (tk.pick) {
      const pk = tk.pick;
      box.innerHTML = `<div class="react"><p class="say">${esc(pk.ask)}</p>
        <div class="btns">${pk.from(r).map(n => `<button class="pick" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div>
        <p class="nudge" id="pickmsg"></p><div id="picked"></div></div>`;
      box.querySelectorAll<HTMLButtonElement>('.pick').forEach(b => b.addEventListener('click', () => {
        if (b.dataset.n === pk.answer) {
          box.querySelectorAll<HTMLButtonElement>('.pick').forEach(x => { x.disabled = true; });
          byId('pickmsg')!.textContent = '';
          byId('picked')!.innerHTML = `<p class="say">${pk.right}</p>${next}`;
          bindNext();
        } else {
          byId('pickmsg')!.textContent = pk.wrong(b.dataset.n!);
        }
      }));
    } else {
      box.innerHTML = `<div class="react"><p class="say">${tk.done}</p>${next}</div>`;
      bindNext();
    }
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // ── ハデスの問い ──────────────────────────────────
  function ask(): void {
    window.scrollTo(0, 0);
    f.place('ハデスの玉座の間', '翌 06:00'); f.bones(st.bones);
    const pick: { who: string | null; how: string | null } = { who: null, how: null };
    const group = (id: string, opts: string[]) =>
      `<div class="choice" id="${id}">${opts.map(o => `<button aria-pressed="false" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
    app.innerHTML = `<h2>ハデスの問い</h2>
      <div class="memo talk"><p>ハデス「帳面を調べたな。では答えよ、ケルベロス。誰が、どうやってイオンになりすました」</p></div>
      <p class="big">${esc(quiz.who.ask)}</p>${group('who', quiz.who.options)}
      <p class="big">${esc(quiz.how.ask)}</p>${group('how', quiz.how.options)}
      <div class="btns"><button class="main" id="answer" disabled>答える</button></div>
      <div id="verdict"></div>`;
    const ans = byId<HTMLButtonElement>('answer')!;
    (['who', 'how'] as const).forEach(g => {
      byId(g)!.querySelectorAll<HTMLButtonElement>('button').forEach(b => b.addEventListener('click', () => {
        byId(g)!.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        pick[g] = b.dataset.v!;
        ans.disabled = !(pick.who && pick.how);
      }));
    });
    on('answer', () => {
      const msg = quizFeedback(pick.who!, pick.how!);
      const box = byId('verdict')!;
      if (msg) {
        if (!st.quizMissed) { st.quizMissed = true; st.bones = Math.max(0, st.bones - 1); f.bones(st.bones); }
        box.innerHTML = `<div class="react"><p class="say">${esc(msg)}</p>${st.quizMissed ? `<p class="hint">骨が1本減った（残り${st.bones}本）。答え直せます。</p>` : ''}</div>`;
      } else {
        box.innerHTML = `<div class="react"><p class="say">ハデス「${st.decisions[1] === 'pass' ? 'そうだ。一度目は菓子だけで門を抜けたが、宮殿の奥で証明を求められて逃げ出した。それで合言葉まで手に入れて、戻ってきたのだ' : 'そうだ。菓子だけでは門を抜けられぬと知って、合言葉まで手に入れて戻ってきたのだ'}」</p>
          <div class="btns"><button class="main" id="go">テオを呼び出す</button></div></div>`;
        on('go', ending);
      }
      box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }

  // ── 結末と元ネタ ──────────────────────────────────
  function ending(): void {
    window.scrollTo(0, 0);
    f.place('ハデスの玉座の間', '翌 06:20'); f.bones(st.bones);
    const kDenied = st.decisions[4] === 'deny';
    app.innerHTML = `<h2><span class="nb">テオの白状と、</span><span class="nb">岩の男</span></h2>
      <p>引き立てられてきたテオは、ふてくされた顔で床に座りこんだ。</p>
      <div class="memo talk"><p>テオ「ああ、おれだよ。最初はイオンの菓子だけ渡されて、${st.decisions[1] === 'pass' ? '門は通れた。けど宮殿の奥で証明を見せろと言われて、裏口から逃げた' : '門で追い返された'}。戻ったら、今度は合言葉もよこされたんだ。証明は、そいつで書けばいいってな」</p>
        <p>ハデス「誰にだ」</p>
        <p>テオ「岩の男さ。名前は知らねえ。タルタロスで、いつも低く笑ってるやつだ。うまくいったら、地上へ連れてってやるって」</p></div>
      <p>イオンが青ざめた。「合言葉は、菓子を焼いてもらったときに、わたしだけが教わるものです。誰にも話していません」</p>
      ${kDenied ? '<p>ネムがふと顔を上げた。「低く笑う…。ゆうべ、同じ証明を二度出した客も、そんなふうに笑ってたよ」ハデスは聞いていなかった。</p>' : ''}
      <p class="big">イオンの合言葉は、どこから漏れたのか。</p>
      <p>ハデスからのほうびの骨は<b>${st.bones}本</b>。${st.bones === 5 ? 'ハニ「一本も減らなかったね！」' : 'ハニ「減った分は、次の章で取り返そう」'}</p>
      <h2 style="margin-top:22px">このお話の元ネタ　その3</h2>
      <p>第1章は、<b>パス・ザ・チケット</b>（Pass-the-Ticket）という攻撃が元になっています。あなたは前半は門番（サービス）、後半は記録を調べる監視の担当でした。</p>
      ${mapTable(['冥界', '現実のKerberos'], [
        ['合言葉', '<b>セッション鍵</b>。KDCがチケットを発行するとき、利用者にだけ渡す鍵'],
        ['時刻の証明', '<b>認証子</b>（Authenticator）。名前と時刻をセッション鍵で暗号化して、チケットに添える。チケットだけでは作れない'],
        ['5分以内（ネム）', '時刻のずれの許容範囲。既定は5分'],
        ['一度見た証明を拒む（ネム）', '<b>リプレイキャッシュ</b>。同じ認証子が二度届いたら拒む'],
        ['菓子と合言葉ごと渡す', '<b>パス・ザ・チケット</b>。チケットとセッション鍵を、利用者の端末のメモリーからまとめて盗んで使う'],
        ['焼いた場所', 'イベント <b>4769</b>（サービスチケットの要求）に残る、要求元の端末のアドレス'],
        ['来た方角', 'サービス側のログオンの記録（イベント <b>4624</b>）に残る、接続元の端末のアドレス'],
      ])}
      <ul>
        <li>チケットとセッション鍵がそろっていれば、認証子は正しく作れます。サービスには本人と見分けがつきません</li>
        <li>同じ利用者が、別々の端末から続けてログオンしているのは怪しい手がかりです。ただ、本人が端末を替えただけのこともあるので、それだけでは決め手になりません（ラスの勘と同じです）</li>
        <li>見つける手がかりは記録です。チケットが発行された端末（4769）と、実際に使われた端末（4624）が食い違っていないかを突き合わせます。今回のJOINは、その考え方を冥界に置き換えたものです</li>
        <li>守りの例：端末のメモリーから資格情報を盗まれにくくする（Credential Guard）、管理者は専用の端末だけを使う</li>
      </ul>
      <p class="hint">第2章「硬貨を持たない客」は準備中です。</p>
      <div class="btns"><button class="main" id="again">第1章をもう一度</button><button id="exit">タイトルへ戻る</button></div>`;
    on('again', () => { reset(); intro(); });
    on('exit', onExit);
  }

  reset();
  intro();
}
