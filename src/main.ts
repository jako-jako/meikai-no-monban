import './style.css';
import { frame, on, setKeys } from './ui.ts';
import { playChapter1 } from './chapters/ch1/play.ts';

const root = document.getElementById('root');
if (!root) throw new Error('#root not found');

const f = frame(root);
const trialUrl = `${import.meta.env.BASE_URL}trial/`;

function title(): void {
  f.place('冥界', '―'); f.bones(null); setKeys({});
  root!.classList.add('is-title');
  f.app.innerHTML = `<div class="title">
    <h1>冥界の門番</h1>
    <p class="sub">本編</p>
    <div class="panel">
      <p>冥界の番犬ケルベロスとなって、門に来る客の札を確かめ、帳面を調べて企みを暴くゲームです。</p>
      <p>体験版の夜の続きから始まります。まだの人は、先に体験版で門番の一夜を遊んでください。</p>
    </div>
    <div class="chap">
      <button class="main" id="ch1"><span>第1章　盗まれた菓子</span><small style="color:inherit">パス・ザ・チケット／JOIN</small></button>
      <button disabled><span>第2章　硬貨を持たない客</span><small>準備中</small></button>
      <a href="${trialUrl}"><span>体験版　冥界の門番</span><small>ゴールデンチケット／WHERE</small></a>
    </div>
    <p class="hint">Kerberos認証とSQLを、物語の中で学べます。</p>
  </div>`;
  on('ch1', () => { root!.classList.remove('is-title'); playChapter1(f, title); window.scrollTo(0, 0); });
  window.scrollTo(0, 0);
}

title();
