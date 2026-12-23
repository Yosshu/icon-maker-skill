# 書き出すサイズと、組み込み方

`export.mjs` は下の表のとおりに書き出す。手で大きさを変えない。
確認日: 2026-12-23(下の出典による)。

## 書き出すファイル

| 対象 | ファイル | 大きさ | 決まり |
|---|---|---|---|
| web | `web/favicon.svg` | 可変 | 角丸付き。簡略版があれば、それを使う |
| web | `web/favicon.ico` | 16・32・48 | 1つのファイルに3枚入り |
| web | `web/apple-touch-icon.png` | 180 | 四角いまま。透明なし |
| pwa | `web/icon-192.png`、`web/icon-512.png` | 192・512 | 角丸付き |
| pwa | `web/icon-maskable-512.png` | 512 | 四角いまま。主役は中央の直径80%の円の内側 |
| ios | `ios/icon-1024.png` | 1024 | 四角いまま。透明の情報を持たないPNG |
| android | `android/play-store-512.png` | 512 | 四角いまま。32bitのPNG、1024KB以下。角丸と影はストアが付ける |
| android | `android/res/mipmap-*/ic_launcher_{foreground,background}.png` | 108〜432 | 108dpの層。主役は中央の直径66dpの円の内側 |
| android | `android/res/mipmap-anydpi-v26/ic_launcher.xml` | - | 前景と背景を組み合わせる設定 |

maskableとAndroid用では、主役が安全範囲に収まるように、絵全体を自動で縮める。そのぶん背景が足りなくなるので、背景はviewBoxの外まで塗っておく。

角丸は `--corner` で変えられる。0で四角、50で円、標準は22。`apple-touch-icon.png`、maskable、iOS、Android用は、OSやストアが形を決めるので、常に四角いまま出る。

## Webアプリへの組み込み

`web/` の中身を、公開フォルダ(そのまま配信されるフォルダ)に置く。

| 構成 | 置き場所 | 書き換える所 |
|---|---|---|
| 素のHTML | `index.html` と同じ階層 | `index.html` の `<head>` |
| Vite | `public/` | `index.html` の `<head>` |
| Next.js(App Router) | `app/` に `favicon.ico`、`icon.svg`(favicon.svgを改名)、`apple-icon.png`(apple-touch-icon.pngを改名)。PWA用のPNGは `public/` | linkタグは自動で付く。`app/manifest.json` か `app/manifest.ts` の `icons` |
| そのほか | そのフレームワークの公開フォルダ | 共通の `<head>` を作っている所 |

- `snippet-head.html` を `<head>` に入れる。すでにある `rel="icon"`、`rel="shortcut icon"`、`rel="apple-touch-icon"` の行と入れ替え、二重にしない。
- `snippet-manifest.json` の `icons` を、今の manifest の `icons` と入れ替える。ほかの項目は変えない。manifestがなければ、PWAにしたいかをユーザに聞いてから作る。
- `any` と `maskable` は、1つの画像で兼ねない。余白の量が違うため。
- サブフォルダで公開するアプリは、`--base-path /フォルダ名/` を付けて書き出す。
- faviconはブラウザに強く残る。変わらないときは、別のブラウザか、シークレットウィンドウで確かめる。
- Service Workerがファイルの一覧を持っていれば、アイコンの名前もそろえる。

## iOSアプリへの組み込み

`icon-1024.png` を、Xcodeの `Assets.xcassets` にある `AppIcon` に入れる。ほかの大きさはXcodeが作る。

- 今のAppleは、層を分けた Icon Composer の形式も勧めている。使う場合は、`render.mjs --layer background` と `--layer foreground` で層ごとの画像を作り、ユーザがIcon Composerに読み込む。
- iOSは、絵に光や影を重ねて表示することがある。影やハイライトの多い絵は、二重に見えないか実機で確かめるよう伝える。

## Androidアプリへの組み込み

`android/res/` の中身を、アプリの `res/` に重ねる。

- 今の `ic_launcher.xml` が、`@drawable/ic_launcher_background` など別の画像を指していることがある。新しいXMLは `@mipmap/` を指す。
- `mipmap-anydpi-v26` と `mipmap-anydpi` の両方に `ic_launcher.xml` があれば、中身をそろえる。
- 同じ名前で拡張子が違うファイル(`ic_launcher_foreground.webp` など)が残っていると、ビルドに失敗する。古いほうを消すことを、確認の一覧に入れる。
- `ic_launcher_round.xml` を使っているアプリは、同じ中身にする。
- Android 7.1以前にも対応するアプリは、`mipmap-*/ic_launcher.png` も要る。`render.mjs --corner 22` で、48・72・96・144・192px を作る。
- 単色のテーマアイコン(`<monochrome>`)は作らない。付ける場合は、ユーザと相談する。

## 出典

人が確かめるためのもの。アイコンを作るときに開く必要はない。

- W3C Web Application Manifest: https://www.w3.org/TR/appmanifest/
- web.dev Maskable icon: https://web.dev/articles/maskable-icon
- HTML Standard(rel=icon): https://html.spec.whatwg.org/multipage/links.html
- Apple HIG App icons: https://developer.apple.com/design/human-interface-guidelines/app-icons
- Apple Safari Web Content Guide: https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html
- Android Adaptive icons: https://developer.android.com/develop/ui/views/launch/icon_design_adaptive
- Google Play icon design: https://developer.android.com/distribute/google-play/resources/icon-design-specifications
- Next.js App icons: https://nextjs.org/docs/app/api-reference/file-conventions/metadata/app-icons
- Vite public directory: https://vite.dev/guide/assets.html
