# mandala-chart

3×3 のマスを 9 個並べたマンダラチャート（目標達成シート）をブラウザで作る Web アプリです。

- 中央に「達成したい目標」、その周りに 8 つの「要素」、外側の各ブロックに要素ごとの「行動」を書き込みます。
- 中央ブロックの要素は、外側ブロックの中央マスに自動で反映されます。
- スマホでは「全体」表示と 1 ブロックだけの拡大表示を切り替えて編集できます。
- 長い文字はマスに収まるよう自動で小さくなります。それでも入りきらないときは、マスの下端に影が付き、入力中はスクロール、マウスを乗せると全文が見られます。
- マスを選んでパレットから背景色を付けられます。
- 入力内容と色はブラウザ（localStorage）に自動保存されます。
- 「元に戻す」「やり直し」ボタンと Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y（Mac は ⌘）で編集を戻せます。同じマスへの続けての入力は 1 回の操作として戻ります。
- PNG 画像・PDF（A4）に書き出せます。
- 「JSONで保存」で入力内容と色を JSON ファイルにバックアップし、「JSONを読み込む」で戻せます。読み込みも「元に戻す」で取り消せます。
- 外側ブロックの「行動」を選んで Google ToDo リスト（Google Tasks）に送れます。要素を親タスク、行動をサブタスクにすることもできます。
- 共有リンクはチャートの内容を圧縮して URL の `#` 以降に入れる方式です。サーバーには何も保存しません。
- ダークモードに対応しています。右上で「自動（OS の設定に合わせる）／ライト／ダーク」を切り替えられます。書き出す画像・PDF はいつも白背景です。
- PWA に対応しています。スマホの「ホーム画面に追加」やパソコンのブラウザの「インストール」でアプリとして使え、一度開いたあとはオフラインでも編集できます（Google ToDo リスト連携と共有リンクの読み込みにはネット接続が必要です）。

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

## Google ToDo リスト連携の設定

ブラウザから直接 Google Tasks API を呼ぶため、Google Cloud の OAuth クライアント ID が必要です（クライアントシークレットは不要）。

1. [Google Cloud Console](https://console.cloud.google.com/) でプロジェクトを作り、「Google Tasks API」を有効にする。
2. 「OAuth 同意画面」を設定し、スコープに `https://www.googleapis.com/auth/tasks` を追加する。公開ステータスが「テスト」の間は、テストユーザーに登録した Google アカウントだけが使えます。
3. 「認証情報」→「OAuth クライアント ID を作成」で種類を「ウェブ アプリケーション」にし、「承認済みの JavaScript 生成元」に `https://chc1129.github.io` と（ローカル開発用に）`http://localhost:5173` を追加する。
4. 発行されたクライアント ID を、GitHub のリポジトリの Settings → Secrets and variables → Actions → Variables に `GOOGLE_CLIENT_ID` という名前で登録する。
5. ローカル開発では `.env.local` に `VITE_GOOGLE_CLIENT_ID=<クライアント ID>` を書く。

クライアント ID が未設定のときは、送信ボタンが押せず、設定されていない旨が表示されます。
