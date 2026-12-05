import './style.css';

const app = document.getElementById('app');
if (!app) throw new Error('#app not found');

const trialUrl = `${import.meta.env.BASE_URL}trial/`;

app.innerHTML = `
  <h1>冥界の門番</h1>
  <p class="sub">本編　準備中</p>
  <div class="panel">
    <p>冥界の番犬ケルベロスとなって、門に来る客の札を確かめ、帳面を調べて企みを暴くゲームです。</p>
    <p>本編は、いま作っているところです。先に体験版で、門番の一夜を遊べます。</p>
  </div>
  <a class="btn" href="${trialUrl}">体験版で遊ぶ</a>
  <p class="note">Kerberos認証とSQLを、物語の中で学べます。</p>`;
