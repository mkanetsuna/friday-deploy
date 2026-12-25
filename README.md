# Friday Deploy ｜ 金曜デプロイ！

[ブラウザでプレイ](https://mkanetsuna.github.io/friday-deploy/)

金曜の夕方、猫のエンジニアに最後のデプロイ依頼が届きます。30秒で10語打てば定時退社、15語で伝説のエンジニアです。

- Space で開始、英字で入力、Esc で中断。タッチ操作と標準ゲームパッドにも対応。
- ミスが続くと架空の DB 接続プールが枯渇。高速入力でオートスケール、50コンボで全サービスを復旧できます。
- デイリーは端末の現地日付で出題を固定し、装備とスキルを無効化します。
- 完走で20 XP、1語につき10 XP。100 XP ごとにレベルが上がります。
- 戦績と直近20回のリプレイ用データ（プレイ中の英字と経過時間）は端末の IndexedDB に保存します。最高点と実績は localStorage にも保存します。端末間の同期はありません。画面内の通知や監視値はすべてシミュレーションです。

## 開発

Node.js 24 と npm を使用します。

```sh
npm ci
npm run dev
```

React、TypeScript、Vite、Tailwind CSS、Zustand で UI を構築。Three.js でオフィスを描画し、WebGL 2 が使えない場合は Canvas に切り替えます。負荷計算は Web Worker、効果音は Web Audio API で処理します。

## 検証と公開

```sh
npm test
npm run build
npx playwright install chromium --only-shell
npm run e2e
```

main への push で GitHub Actions が Vitest と Playwright を実行し、成功後に dist を GitHub Pages へ公開します。初回オンライン起動で Service Worker のキャッシュが完成するとオフラインで遊べます。更新が反映されない場合はゲームのタブをすべて閉じて開き直してください。
