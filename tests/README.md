# テスト（Playwright で画面を動かして確かめる）

リポジトリのいちばん上で `python3 -m http.server 8765` を動かしてから：

- `node tests/plank-new.mjs <node_modules のパス> [http://localhost:8765/kaitei/]` … プランクの音（5秒の「チ」・休憩の終わりの「ビー」・セットの終わりは音なし）と、伸ばし方（60秒まで → 3セット目 → 次の難易度を30秒から → また60秒まで）、カードに難易度ボタンが出ないこと
- `node tests/regress.mjs <node_modules のパス> [URL]` … ひと月の練習・休憩の終わりのビーと⏭・朝4時・画面の幅・Android への受け渡し
- `node tests/plank-levels-node.mjs kaitei/index.html` … ブラウザなしで、プランクの進め方と、カードに難易度ボタンが出ないことを確かめる（サーバーもいらない）
- `node tests/longsim.mjs <node_modules のパス>` … 4か月分を続けて、プランクがどう伸びるかを出す

URL を `http://localhost:8765/` にすると通常版を確かめる。
