# mandala-chart

3×3 のマスを 9 個並べたマンダラチャート（目標達成シート）をブラウザで作る Web アプリです。

- 中央に「達成したい目標」、その周りに 8 つの「要素」、外側の各ブロックに要素ごとの「行動」を書き込みます。
- 中央ブロックの要素は、外側ブロックの中央マスに自動で反映されます。
- スマホでは「全体」表示と 1 ブロックだけの拡大表示を切り替えて編集できます。
- マスを選んでパレットから背景色を付けられます。
- 入力内容と色はブラウザ（localStorage）に自動保存されます。
- PNG 画像・PDF（A4）に書き出せます。
- 共有リンクはチャートの内容を圧縮して URL の `#` 以降に入れる方式です。サーバーには何も保存しません。
- 「Xでポスト」「Blueskyでポスト」「Facebookでシェア」で、チャートへのリンク付きの投稿画面を開けます。SNS 側で `#` 以降が落とされないよう、このリンクだけは内容を `?c=` に入れます。

## 開発

```sh
npm install
npm run dev     # 開発サーバー
npm test        # データモデルのテスト
npm run build   # 本番ビルド (dist/)
```

## 公開

`main` に push すると GitHub Actions（`.github/workflows/deploy.yml`）がビルドして GitHub Pages に公開します。
公開 URL: https://chc1129.github.io/mandala-chart/

初回のみ、リポジトリの Settings → Pages → Build and deployment の Source を「GitHub Actions」にしてください。
