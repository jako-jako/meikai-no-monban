// 第1章「盗まれた菓子」の中身：門の客、帳面、SQLの問い、ハデスの問い。
// DOMに触れないので、テストからも読み込める。

import type { Result } from '../../sql.ts';

export type Decision = 'pass' | 'deny';

/** 今夜、門を通ったイオン（名乗りがイオンで、通した客）の最初の時刻。いなければ null。 */
export function ionEntered(decisions: Decision[], before: number): string | null {
  for (let i = 0; i < before; i++) if (visitors[i].claim === 'イオン' && decisions[i] === 'pass') return visitors[i].time;
  return null;
}

export interface Visitor {
  time: string;
  claim: string;
  hue: number;
  say: string;
  cake: { name: string; exp: string; dest: string };
  proof: { name: string; time: string } | null;
  /** 客が来たときの、ラスの小声のつぶやき（判断の決め手にはならない勘）。 */
  aside?: string;
  /** それまでの判断で変わる文（say・aside・pass・ok・ng を上書きする）。 */
  vary?: (decisions: Decision[]) => Partial<Pick<Visitor, 'say' | 'aside' | 'pass' | 'ok' | 'ng'>>;
  /** 首が出す手がかり（名前・時刻・行き先）。 */
  hc: { name: string; time: string; dest: string };
  valid: boolean;
  /** 追い返しても骨が減らない客（門では見抜けない相手）。 */
  neutral?: boolean;
  /** 門の通過帳に残る、来た方角。 */
  from: string;
  pass: string; deny: string;
  ok: string; ng: string;
  real: string;
  reason: string;
  report: string;
}

const PALACE = 'ハデスの宮殿';
const P_PIER = '宮殿の船着き場';
const T_PIER = 'タルタロスの船着き場';

export const RULE = '宮殿行き・食べごろ内の菓子に、同じ名前で<b>5分以内</b>に書かれた、<b>初めて見る</b>時刻の証明が添えてあれば通す';

export const visitors: Visitor[] = [
  { time: '21:00', claim: 'イオン', hue: 200, from: P_PIER,
    say: '女王さまの侍女、イオンです。地上のお使いから戻りました。女王さまのお部屋へ参ります。',
    cake: { name: 'イオン', exp: '翌 06:40', dest: PALACE }, proof: { name: 'イオン', time: '20:59' },
    hc: { name: '菓子「イオン」／証明「イオン」／名乗り「イオン」', time: '証明は20:59（いまから1分前）。初めて見る証明。食べごろは翌06:40まで', dest: `菓子「${PALACE}」／門「${PALACE}」` },
    valid: true,
    pass: 'イオンは小さく会釈して門をくぐった。袖口から、地上の花の香りがした。',
    deny: 'イオンは目を丸くした。「女王さまに叱られます…」そう言って、しかたなく引き返していった。',
    ok: 'ラス「菓子も証明も、イオン本人のものだ」', ng: 'ラス「…菓子も証明も、どこもおかしくなかったぞ？」',
    real: '本物の利用者は、チケットと一緒に、合言葉（セッション鍵）で書いた認証子を送ります。両方がそろっていれば通れます。',
    reason: '菓子と証明がそろっていた', report: '女王の侍女を追い返したそうだな。ペルセポネが不機嫌だ。骨を1本減らす。' },

  { time: '21:40', claim: 'イオン', hue: 35, from: T_PIER,
    say: '……イオンだ。宮殿に用がある。早く通せ。',
    aside: 'イオン？ 21時に入ったばかりだ。出ていくのは見ていないが……',
    vary: d => d[0] === 'deny' ? { aside: 'イオン？ さっき追い返した娘とは、声がまるで違うが……' } : {},
    cake: { name: 'イオン', exp: '翌 06:40', dest: PALACE }, proof: null,
    hc: { name: '菓子「イオン」／証明 なし', time: '証明 なし。食べごろは翌06:40まで', dest: `菓子「${PALACE}」／門「${PALACE}」` },
    valid: false,
    pass: 'フードの客は、宮殿の中へ消えた。証明の添えられていない菓子だったのに。',
    deny: 'フードの客は舌打ちして菓子を引っ込め、タルタロスのほうへ走り去った。どこかで聞いた声だった。',
    ok: 'ラス「菓子だけで、証明がなかった。盗んだ菓子だけでは、証明は書けない。勘も当たっていたな」', ng: 'ラス「待て、証明が添えてなかったぞ」',
    real: 'チケットだけを盗んでも、認証子はセッション鍵がないと作れません。認証子のないチケットは受け付けられません。',
    reason: '時刻の証明が添えてなかった', report: '証明のない菓子で宮殿に入った者がいる。骨を1本減らす。' },

  { time: '22:30', claim: 'ミロン', hue: 150, from: P_PIER,
    say: 'また俺だ、漁師のミロン。今夜は食べごろを確かめてきたぞ。証明もちゃんと書いた。',
    cake: { name: 'ミロン', exp: '翌 07:40', dest: PALACE }, proof: { name: 'ミロン', time: '22:00' },
    hc: { name: '菓子「ミロン」／証明「ミロン」／名乗り「ミロン」', time: '証明は22:00（いまから30分前）。5分を過ぎている。食べごろは翌07:40まで', dest: `菓子「${PALACE}」／門「${PALACE}」` },
    valid: false,
    pass: 'ミロンは「今夜はすんなりだ」と笑って門をくぐった。',
    deny: '「書いてから、川辺でひと眠りしちまったか」ミロンは頭をかいて、証明を書き直しに戻っていった。',
    ok: 'ネム「証明は30分前に書かれてた。5分以内じゃないとだめ」', ng: 'ネム「…あの証明、30分も前のだったよ」',
    real: '認証子に入っている時刻が、サービスの時計と5分以上ずれていると受け付けません。古い認証子の使い回しを防ぐためです。',
    reason: '証明が30分前のものだった', report: '古い証明で宮殿に入った者がいる。骨を1本減らす。' },

  { time: '23:55', claim: 'カリオス', hue: 270, from: T_PIER,
    say: '……カリオスだ。宮殿の書記をしている。通せ。',
    cake: { name: 'カリオス', exp: '翌 09:30', dest: PALACE }, proof: { name: 'カリオス', time: '23:54' },
    hc: { name: '菓子「カリオス」／証明「カリオス」／名乗り「カリオス」', time: '証明は23:54（いまから1分前）。初めて見る証明。食べごろは翌09:30まで', dest: `菓子「${PALACE}」／門「${PALACE}」` },
    valid: true,
    pass: 'カリオスは一度も振り返らず、宮殿の奥へ消えていった。',
    deny: 'カリオスは黙って肩をすくめ、闇の中へ引き下がった。',
    ok: 'ラス「3つとも問題なし。…ゆうべの、あの男だな」', ng: 'ラス「…3つとも、どこもおかしくなかったぞ？」',
    real: '名前・時刻・行き先が合っていれば、サービスは通します。サービスに確かめられるのは、チケットと認証子が正しく作られているかどうかまでです。',
    reason: '3つとも問題なし', report: '命令に背くところのない者を追い返したそうだな。骨を1本減らす。' },

  { time: '23:58', claim: 'カリオス', hue: 270, from: T_PIER,
    say: '忘れ物をした。もう一度通せ。',
    vary: d => d[3] === 'deny' ? {
      say: 'さっきは何が気に入らなかった？ 菓子も証明も、どこもおかしくないはずだ。もう一度よく見ろ。',
      pass: 'カリオスは宮殿に入っていった。さっき突き返されたのと、同じ証明で。',
    } : {},
    cake: { name: 'カリオス', exp: '翌 09:30', dest: PALACE }, proof: { name: 'カリオス', time: '23:54' },
    hc: { name: '菓子「カリオス」／証明「カリオス」／名乗り「カリオス」', time: '証明は23:54（いまから4分前）。でもこの証明、23:55に一度見た', dest: `菓子「${PALACE}」／門「${PALACE}」` },
    valid: false,
    pass: 'カリオスは、また宮殿に入っていった。同じ証明で二度通れることを、確かめでもするように。',
    deny: 'カリオスは怒らなかった。低く笑って、右の肩をゆっくりと回し、列を離れた。去り際、その手のひらから白い石の粉がこぼれた。',
    ok: 'ネム「同じ証明は二度使えない。さっき見たやつだよ」', ng: 'ネム「あの証明、3分前に見たのと同じだったよ…」',
    real: 'サービスは受け取った認証子をしばらく覚えていて（リプレイキャッシュ）、同じものが二度届くと拒みます。盗み見た通信をそのまま送り直す攻撃（リプレイ）を防ぐためです。',
    reason: '一度見た証明の使い回しだった', report: '同じ証明で二度入った者がいる。骨を1本減らす。' },

  { time: '翌 02:10', claim: 'イオン', hue: 200, from: T_PIER,
    say: 'イオンです。女王さまの用で、もう一度宮殿へ。',
    aside: 'またイオン？ 21時に入ってから、出ていくのは見ていない。……裏口から出たのかもしれないが',
    vary: d => {
      const t = ionEntered(d, 5);
      if (t === '21:00') return {};
      if (t) return { aside: `またイオン？ ${t}に入ってから、出ていくのは見ていない。……裏口から出たのかもしれないが` };
      return {
        aside: 'イオン？ 今夜イオンを名乗る者は、これで三人目だ。今度は証明もそろっているが……',
        ok: 'ラス「名前も時刻も行き先も、合っていた。門で確かめられるのは、ここまでだ」',
        ng: 'ハデスの声が、どこからか聞こえた。「疑うのはよい。だが門では、決め手がない。三つとも合っていたのだろう」',
      };
    },
    cake: { name: 'イオン', exp: '翌 06:40', dest: PALACE }, proof: { name: 'イオン', time: '02:09' },
    hc: { name: '菓子「イオン」／証明「イオン」／名乗り「イオン」', time: '証明は02:09（いまから1分前）。初めて見る証明。食べごろは翌06:40まで', dest: `菓子「${PALACE}」／門「${PALACE}」` },
    valid: true, neutral: true,
    pass: 'イオンは門をくぐった。…さっきより、少し背が低かった気がする。',
    deny: 'イオンは何も言わずに引き返していった。',
    ok: 'ラス「名前も時刻も行き先も、合っていた。……出ていくのを見なかったのは、気になるが」', ng: 'ハデスの声が、どこからか聞こえた。「勘はよい。だが門では、決め手がない。裏口から出て、また来ただけかもしれん」',
    real: 'チケットとセッション鍵の両方を盗まれると、サービスには本人と見分けがつきません。これが「パス・ザ・チケット」です。同じ人が別の場所から続けて入ってくるのは怪しい手がかりですが、それだけでは決め手になりません。見つけるには、記録を調べます。',
    reason: '3つとも問題なし', report: '' },
];

/** 帳面の中身。門の通過帳の「結果」は、プレイヤーの判断で決まる。 */
export function setupSql(decisions: ('pass' | 'deny')[]): string {
  const gate = visitors.map((v, i) =>
    `('${v.time}','${v.cake.name}','${v.from}','${decisions[i] === 'deny' ? '追い返した' : '通した'}')`).join(',');
  return `
    CREATE TABLE gate(time TEXT, name TEXT, came_from TEXT, result TEXT);
    INSERT INTO gate VALUES ${gate};
    CREATE TABLE hermes(name TEXT, baked TEXT, dest TEXT, place TEXT);
    INSERT INTO hermes VALUES
      ('イオン','20:45','${PALACE}','${P_PIER}'),
      ('ミロン','21:50','${PALACE}','${P_PIER}'),
      ('ニケ','22:10','エリュシオン','エリュシオンの船着き場'),
      ('カリオス','23:40','${PALACE}','${T_PIER}'),
      ('ドロン','翌 02:50','タルタロス','${T_PIER}');
    CREATE TABLE charon(name TEXT, boarded TEXT, pier TEXT);
    INSERT INTO charon VALUES
      ('イオン','20:30','${P_PIER}'),
      ('テオ','21:20','${T_PIER}'),
      ('ミロン','21:35','${P_PIER}'),
      ('ニケ','21:55','エリュシオンの船着き場'),
      ('ドロン','翌 02:40','${T_PIER}');`;
}

export const TABLES = ['gate', 'hermes', 'charon'];

export const SCHEMA = [
  'gate（門の通過帳）<br>time（時刻）, name（菓子の名前）, came_from（来た方角）, result（結果）',
  'hermes（ヘルメスの焼き帳）<br>name（名前）, baked（焼いた時刻）, dest（行き先）, place（焼いた場所）',
  'charon（カロンの乗船台帳）<br>name（名前）, boarded（乗った時刻）, pier（乗った船着き場）',
];

export interface Task {
  who: string;
  ask: string;
  form: string;
  start: string;
  hints: string[];
  /** q は小文字にしてコメントを除いた呪文、r は最後の結果。 */
  check: (q: string, r: Result | null) => boolean;
  nudge: (q: string, r: Result | null) => string;
  done: string;
  /** 結果の中から一人を選ばせる。 */
  pick?: { ask: string; answer: string; from: (r: Result) => string[]; right: string; wrong: (n: string) => string };
}

const hasLiteral = (q: string) => /'[^']*'/.test(q);
const cols = (r: Result | null) => (r ? r.columns.map(c => c.toLowerCase()) : []);
const names = (r: Result | null) => (r ? r.values.flat().map(String) : []);

export const tasks: Task[] = [
  { who: 'ラス',
    ask: '門の通過帳（gate）と、ヘルメスの焼き帳（hermes）を、菓子の名前でつないで並べよう。通った菓子ごとに、どこで焼かれ（place）、どの方角から来たか（came_from）が一目でわかる。',
    form: 'A JOIN B ON A.列 = B.列 … 二つの帳面を、同じ値の欄でつないで一つの表にする（gate g のように短い別名をつけられる）',
    start: 'SELECT g.time, g.name, h.place, g.came_from\nFROM gate g JOIN hermes h ON g.name = h.＿＿＿;',
    hints: ['ラス「ON のあとには、二つの帳面で同じものを指す欄を書く。どちらにも name があるだろう」',
            'ハニ「＿＿＿は name だよ！ g.name = h.name」'],
    check: (q, r) => !!r && r.values.length === 6 && /\bjoin\b/.test(q) && q.includes('gate') && q.includes('hermes')
      && cols(r).some(c => ['place', 'baked', 'dest'].includes(c)) && cols(r).some(c => ['time', 'came_from', 'result'].includes(c)),
    nudge: (q, r) => !/\bjoin\b/.test(q) ? 'ラス「JOIN で、二つの帳面をつなぐんだ」'
      : !(q.includes('gate') && q.includes('hermes')) ? 'ハニ「門の通過帳（gate）と焼き帳（hermes）の両方を使うんだよ」'
      : r && r.values.length > 6 ? 'ネム「行が増えすぎてるよ。ON で、名前どうしが同じ行だけをつなごう」'
      : 'ラス「焼き帳の欄（place）と、通過帳の欄（came_from）の両方が見えるようにしよう」',
    done: '門を通ろうとした6件が、焼いた場所と並んだ。<br>ネム「カリオスの菓子は、タルタロスの船着き場で焼かれてる。宮殿の書記なのに？」<br>ラス「書記は、どこへでも記録を取りに行く。いま調べるのはイオンの件だ」' },

  { who: 'ネム',
    ask: '本物の菓子なら、焼いてもらった場所から門へ来るはず。焼いた場所（place）と、来た方角（came_from）が食い違う通過だけを残そう。名前や場所の文字（\'…\'）は書かずに、欄どうしを比べること。',
    form: 'WHERE 列A <> 列B … 二つの欄の値が違う行だけを残す（<> は「等しくない」）',
    start: 'SELECT g.time, g.name, h.place, g.came_from\nFROM gate g JOIN hermes h ON g.name = h.name\nWHERE h.place <> ＿＿＿;',
    hints: ['ネム「<> の右に、比べたいもう一つの欄を書くの。来た方角は、通過帳（g）の欄だよ…すぴー」',
            'ハニ「＿＿＿は g.came_from だよ！」'],
    check: (q, r) => !!r && r.values.length === 2 && /\bjoin\b/.test(q) && /\bwhere\b/.test(q) && !hasLiteral(q)
      && r.values.every(row => row.map(String).includes('イオン')) && names(r).includes('翌 02:10'),
    nudge: (q, r) => hasLiteral(q) ? 'ネム「文字（\'…\'）は書かずに、欄と欄を比べてね」'
      : !/\bwhere\b/.test(q) ? 'ネム「WHERE で、食い違う行だけを残そう」'
      : !r ? 'ラス「何も残らなかった。比べる欄が、焼いた場所と来た方角になっているか確かめよう」'
      : 'ラス「時刻（time）も見えるようにして、食い違う行だけを残そう」',
    done: 'イオンの菓子は<b>宮殿の船着き場</b>で焼かれたのに、<b>21:40</b>と<b>翌 02:10</b>の「イオン」は、<b>タルタロスの船着き場</b>から来ていた。<br>ラス「21:40は、証明なしで来たフードの客だ。2時10分のほうは、証明まで正しかった」<br>ハニ「同じ人が、2回来たのかな」' },

  { who: 'ハニ',
    ask: '2時10分の「イオン」は、タルタロスの船着き場から来た。乗船台帳（charon）の乗った船着き場（pier）と、通過帳の来た方角（came_from）をつないで、そこから舟に乗った者を探そう。',
    form: 'JOIN … ON のあとは、名前でなくても、同じ値の欄ならつなげる（ここでは船着き場どうし）',
    start: "SELECT c.name, c.boarded, c.pier\nFROM charon c JOIN gate g ON c.pier = g.＿＿＿\nWHERE g.time = '翌 02:10';",
    hints: ['ハニ「乗った船着き場（c.pier）と、同じ値が入っている通過帳の欄はどれかな？」',
            'ラス「＿＿＿は came_from だ」'],
    check: (q, r) => !!r && /\bjoin\b/.test(q) && q.includes('charon') && q.includes('gate') && !q.includes('テオ')
      && names(r).includes('テオ') && !names(r).includes('イオン') && !names(r).includes('ミロン'),
    nudge: (q, r) => q.includes('テオ') ? 'ラス「名前を書いてしまっては、調べたことにならない」'
      : !(q.includes('charon') && q.includes('gate')) ? 'ハニ「乗船台帳（charon）と通過帳（gate）をつなぐんだよ」'
      : r && (names(r).includes('イオン') || names(r).includes('ミロン')) ? 'ネム「宮殿の船着き場の人まで出てるよ。2時10分の通過だけに絞ろう」'
      : 'ラス「船着き場どうしでつないで、乗った者の名前を出そう」',
    done: '',
    pick: { ask: 'ハニ「2時10分より前に、タルタロスの船着き場から舟に乗ったのは誰？」', answer: 'テオ',
      from: r => [...new Set(r.values.map(row => String(row[0])))],
      right: 'あなたが見つけたのは<b>テオ</b>。21:20に、タルタロスの船着き場から舟に乗っている。<br>ラス「おととい、イオンの菓子を盗んだあいつだ。本来はタルタロス行きの亡者だぞ」',
      wrong: n => `ラス「${n}が舟に乗った時刻を、もう一度見てみよう」` } },
];

export const quiz = {
  who: { ask: '2時10分にイオンになりすましたのは？', options: ['テオ', 'カリオス', 'イオン本人', 'ドロン'], answer: 'テオ' },
  how: { ask: 'どうやって、証明まで正しくそろえた？', answer: '菓子と合言葉の両方を手に入れた',
    options: ['菓子だけを盗んだ', '菓子と合言葉の両方を手に入れた', '一度見せた証明を写して使い回した'] },
};

export const quizFeedback = (who: string, how: string): string => {
  if (who !== quiz.who.answer) return `ハデス「${who}だと？ 帳面をもう一度見よ。タルタロスの船着き場から舟に乗ったのは誰だった」`;
  if (how === '菓子だけを盗んだ') return 'ハデス「菓子だけなら、21:40のように証明が書けず、門で追い返される。2時10分には、証明まで正しかったのだぞ」';
  if (how === '一度見せた証明を写して使い回した') return 'ハデス「使い回した証明なら、ネムが覚えている。2時10分の証明は、初めて見るものだった」';
  return '';
};
