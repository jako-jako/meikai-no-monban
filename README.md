# 冥界の門番

冥界の番犬ケルベロスとなって、Kerberos認証とSQLを学ぶブラウザゲーム。

- 公開先: https://jako-jako.github.io/meikai-no-monban/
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

main に push すると、GitHub Actions がビルドして GitHub Pages に公開する。
