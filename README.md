# FRIDAY DEPLOY OS

[CatOS を起動する](https://mkanetsuna.github.io/friday-deploy/)

金曜日の17時59分。猫のミケを定時に帰すはずが、会社の業務用 OS までできました。

**Space** で開始して英字を入力。Enter は不要です。30秒で10語打てば定時退社、15語で伝説のエンジニア。Esc で中断できます。スマホは画面内のキー、標準ゲームパッドは十字キーと A・B で操作します。

## 最初の1日

1. 左上の CatOS か下のドックからアプリを選びます。PC ではタイトルバーをドラッグして移動、ダブルクリックで最大化、右下をドラッグしてサイズを変更できます。配置が崩れたら CatOS メニューからリセットします。
2. **Deploy** でミスを重ねると **CatDog** の監視値が悪化し、**CatSlack** に障害報告が届きます。速く5打鍵で Pod を増設、50コンボでサービスを復旧できます。
3. **CatTerminal** で `help`、`kubectl get pods`、`chaos`、`rollback`、`scale 6`、`auto`、`deploy` を試してみてください。ゲーム内のコマンドだけが動きます。
4. **Cluster** でカナリア配信率、HPA、再試行、遮断状態、各 Pod のリソースと処理履歴を確認。**Data Center** では W/S で前後移動、A/D で旋回。WebGL 2 が必要です。**Code** で仮想クラスタの設定を編集できます。
5. **GitCat** でレビューと競合解消、**MeowJira** でタスク消化、**CatCalendar** で会議の辞退や休暇取得。**Career** の技術力が50に達したら専門職を選択できます。100で CTO、150で起業。**CatExpense** の金額はすべて架空です。
6. **CatSQL** で打鍵分析と苦手単語の練習。**Browser** には初代ゲームを収録しています。

通常・デイリーの完走で1営業日が進みます。デイリーは端末の現地日付で出題を固定し、装備とスキルは無効です。完走で20 XP、1語につき10 XP、100 XP ごとにレベルアップします。練習、通信プレイ、リプレイは成績に加算しません。

## 通信と保存

- 初回オンライン起動後、基本ゲームと初代はオフラインで遊べます。追加アプリは初回利用時に読み込みます。更新後は古いゲームのタブをすべて閉じて再度開いてください。
- 戦績と直近20回の打鍵（ゲーム中の英字と経過時間）は IndexedDB、キャリア・装備関連のデータなどは端末内に保存されます。端末間同期や外部の監視サービスはありません。
- **CatAI** は定型文で起動します。WebGPU 対応端末では、任意で WebLLM の Qwen2.5 0.5B を取得し端末内で推論できます。初回は Hugging Face 等から数百 MB のダウンロードが発生します。モデルはリポジトリに含めていません。
- **Link** は招待・返信の順でコードまたは QR 画像を交換し、参加者が「準備完了」、招待者が「対戦開始」または「協力開始」を選びます。20コンボで相手に障害を送るか、協力時は相手の障害を解除。協力は合計20語で復旧します。信頼できる相手とのみコードを交換してください。別端末は同一 LAN 推奨。中継なしの WebRTC なのでネットワークやブラウザによっては接続できません。同一ブラウザのタブ間では BroadcastChannel も使えます。
- 追加のサーバー、有料 API、認証情報は不要です。アプリ内の会社、監視、障害はすべてシミュレーションです。

## 開発と公開

Node.js 24 以降と npm を使います。React、TypeScript、Vite、Zustand、Tailwind CSS で UI を構築。Three.js と Rapier で 3D を描画し、Web Worker、RxJS、XState、Rust/Wasm で負荷と障害を処理します。OpenTelemetry は端末内メモリにのみ記録します。SQL エンジンは DuckDB-Wasm、エディタは Monaco です。

```sh
npm ci
npm run dev
```

Rust の生成物は同梱済みです。engine/pod.rs を更新する場合のみ rustup で wasm32-unknown-unknown ターゲットを追加し、npm run wasm で再生成します。

```sh
npm test
npm run build
node publish.mjs
npx playwright install chromium --only-shell
npm run e2e
git diff --check
```

GitHub Pages は main の docs/ から配信します。公開時はソースと生成物を一緒にコミットしてください。GitHub Actions が利用できる場合は push 時にテストも実行します。Pages の配信元を GitHub Actions に変更する場合のみ、リポジトリ変数 PAGES_WORKFLOW を true にします。

開発用には npm run catalog で Storybook、npm run mutate でゲームロジックの Stryker テストが動きます。通常の npm test には fast-check を含みます。
