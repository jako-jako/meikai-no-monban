# 冥界の門番

冥界の番犬ケルベロスとなって、Kerberos認証とSQLを学ぶブラウザゲーム。

- 公開先: https://jako-jako.github.io/meikai-no-monban/ （体験版だけ。トップは体験版へ移る。本編は GitHub Pages には載せない）
- 体験版: `public/trial/index.html`（1ファイルで完結。本編の作業では手を入れない）
- 本編: `index.html` と `src/`（Vite＋TypeScript）

## 開発

```sh
npm install
npm run dev      # 開発サーバー
npm test         # SQLまわりのテスト（node:test）
npm run build    # 型チェックとビルド（dist/）
npm run shots    # ビルド済みの画面をPCとスマホの幅で撮影（shots/）
npm run walk     # 第1章を正解の手順と、判断をすべて逆にした手順で遊び、全画面を撮影（shots/ch1/）
```

`npm run shots` の初回は `npx playwright install chromium` が必要。

main に push すると、GitHub Actions がテストとビルドをして、体験版だけを GitHub Pages に公開する。本編はビルドの確認だけで、公開しない。
