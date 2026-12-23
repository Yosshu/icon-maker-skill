# icon-maker-skill

AIエージェントに「アイコンを作って」と頼むと、アプリの内容に合ったアイコンを描き、アプリへの組み込みまで進める skill です。
画像生成AIやAPIキーは使わず、SVGなどのコードだけで描きます。

**In English:** This is a skill for AI coding agents. It draws an app icon in code (SVG or pixel art). No image AI and no API key. You can pick from six styles. It exports a favicon, PWA icons, and iOS and Android images. The docs are in Japanese, but the agent talks to you in your language. To use it, paste this in your agent chat: "Use https://github.com/Yosshu/icon-maker-skill to make an icon for this app."

<table>
  <tr>
    <td align="center"><a href="examples/yadokari-flat/"><img src="examples/yadokari-flat/icon.png" width="180" alt="フラットの作例: やどかり(引っ越しの準備)"></a><br><b>フラット</b><br>やどかり(引っ越しの準備)</td>
    <td align="center"><a href="examples/shiodoki-pixel/"><img src="examples/shiodoki-pixel/icon.png" width="180" alt="ドット絵の作例: しおどき(潮見表)"></a><br><b>ドット絵</b><br>しおどき(潮見表)</td>
    <td align="center"><a href="examples/otoato-line/"><img src="examples/otoato-line/icon.png" width="180" alt="線画の作例: おとあと(楽器の練習記録)"></a><br><b>線画</b><br>おとあと(楽器の練習記録)</td>
  </tr>
  <tr>
    <td align="center"><a href="examples/totonoi-gradient/"><img src="examples/totonoi-gradient/icon.png" width="180" alt="グラデーションの作例: ととのい帖(サウナの記録)"></a><br><b>グラデーション</b><br>ととのい帖(サウナの記録)</td>
    <td align="center"><a href="examples/hamigaki-clay/"><img src="examples/hamigaki-clay/icon.png" width="180" alt="立体風(クレイ風)の作例: はみがきタイム(子どもの歯みがき)"></a><br><b>立体風(クレイ風)</b><br>はみがきタイム(子どもの歯みがき)</td>
    <td align="center"><a href="examples/hatakebiyori-handdrawn/"><img src="examples/hatakebiyori-handdrawn/icon.png" width="180" alt="手描き風の作例: はたけびより(家庭菜園の日記)"></a><br><b>手描き風</b><br>はたけびより(家庭菜園の日記)</td>
  </tr>
</table>

アプリはどれも架空のものです。ほかの案と元データは [examples/](examples/) にあります。

## 使い方

アプリを作っているチャットに、これを貼るだけです。インストールは要りません。

```text
https://github.com/Yosshu/icon-maker-skill を使って、このアプリのアイコンを作って
```

1. エージェントが、アプリの内容と今の配色を調べます。
2. 画風と基調の色を聞かれます。アプリに合うおすすめが付くので、選ぶだけです。
3. モチーフか構図の違う3案が、1枚の比較画像で出ます。選んで、直したい所を伝えます。
4. 画像だけ受け取るか、アプリに組み込むかを選びます。

一言添えると、質問が減ります。

- 色を決めているとき: 「基調の色は紺(#1f3a5f)で」
- 画風を決めているとき: 「ドット絵で」
- 任せるとき: 「おまかせで」

頼まれるまで、GitHubへのpushやcommitはしない決まりにしています。ただし、これはエージェントへの指示で、強制する仕組みではありません。より確実にしたいときは、「pushしないで」と添えてください。

コマンドを実行できるエージェントと、Node.js 18.3以上、npm が必要です。会話だけのAIでは使えません。URLを貼る使い方は Claude Code で動きました。Codex CLI、Cursor、Gemini CLI では、まだ試していません。

## AIエージェントへ

このリポジトリを渡されて「アイコンを作って」と頼まれたら、次のとおりに進めてください。

- **読むファイル**: [skills/icon-maker/SKILL.md](skills/icon-maker/SKILL.md)。手順はすべてここから始まります。必要になった資料だけを、SKILL.md の案内に従って読んでください。
- **インストールせずに、その場で使う**: このリポジトリを、アプリのフォルダの外(一時フォルダなど)に置きます。SKILL.md の `<skill>` を、その中の `skills/icon-maker` の絶対パスに読み替えて、手順どおりに進めてください。
- **インストールして使う**: ユーザが望んだときだけ、下の「何度も使うとき」のとおりに、`skills/icon-maker` フォルダを手でコピーします。ほかの方法(インストーラや外部のコマンド)は使わないでください。
- **GitHubに上げない**: ユーザが頼むまで、commit、push、プルリクエストの作成をしないでください。画像はチャットで見せてください。

最初に1回だけ、`skills/icon-maker` の中で `npm ci --ignore-scripts` を実行します。アプリの package.json には何も足しません。

## 何度も使うとき

`skills/icon-maker` フォルダを、エージェントがskillを読む場所にコピーすると、URLを貼らずに使えます。このフォルダだけで動きます。

| エージェント | 置き場所(全部のアプリで使う場合) |
|---|---|
| Claude Code | `~/.claude/skills/icon-maker/` |
| Codex CLI | `~/.agents/skills/icon-maker/` |
| Cursor | `~/.cursor/skills/icon-maker/` または `~/.agents/skills/icon-maker/` |
| Gemini CLI | `~/.gemini/skills/icon-maker/` または `~/.agents/skills/icon-maker/` |

置き場所は、2026年12月に各公式ドキュメントで確認したものです。

Claude Code の例(macOS、Linux)。このリポジトリの一番上のフォルダで実行します。

```bash
mkdir -p ~/.claude/skills && cp -R skills/icon-maker ~/.claude/skills/
```

コピーしたあとは、「icon-makerで、このアプリのアイコンを作って」と頼みます。名前を付けるのは、エージェントによっては、skillの名前しか先に読み込まないためです。必要なパッケージは、最初に使うときにエージェントが入れます。消すときは、コピーしたフォルダを消すだけです。

## 書き出すもの

| 対象 | ファイル |
|---|---|
| Web | favicon.svg、favicon.ico(16、32、48)、apple-touch-icon.png(180) |
| PWA | 192、512、maskable用の512 |
| iOS | 1024(透明なし、角丸なし) |
| Android | ストア用の512、アダプティブアイコンの前景と背景 |

HTMLの link タグと、manifest の icons の記述例も出力します。書き出した一式の例は [examples/yadokari-flat/export/](examples/yadokari-flat/export/) にあります。

画面の中の小さいアイコンと、.icns などデスクトップアプリ用のアイコンは対象外です。

## 安全性

| 項目 | 内容 |
|---|---|
| 通信 | スクリプトは通信しない。通信するのは、最初の `npm ci` だけ |
| 読むもの | 指定された入力ファイルと、画像化パッケージの本体 |
| 書くもの | `--out` で指定した場所だけ。今あるファイルは `--force` がなければ上書きしない。書き込みは [scripts/lib/cli.mjs](skills/icon-maker/scripts/lib/cli.mjs) の `writeOutputs` 1か所にまとめてある |
| 外部コマンド、環境変数 | どちらも使わない |
| 外部パッケージ | [@resvg/resvg-wasm](https://www.npmjs.com/package/@resvg/resvg-wasm) 2.6.2 の1つだけ(MPL-2.0)。それ自身の依存は0。バージョンと中身のハッシュを package-lock.json で固定している。このリポジトリには含めていない |

スクリプトは約1,100行で、圧縮も難読化もしていません。使う前に読んで確かめられます。

## 画風を増やす

`skills/icon-maker/references/styles/` に、今ある6つと同じ見出しのファイルを1つ足すと、選べるようになります。[SKILL.md](skills/icon-maker/SKILL.md) の表にも1行足すと、おすすめに選ばれやすくなります。

## 中身

```text
skills/icon-maker/     skill本体。このフォルダだけで動く
  SKILL.md             全体の手順
  references/          デザインの原則、画風ごとの描き方、書き出しと組み込み
  scripts/             検査、比較画像、画像化、ドット絵、書き出し
examples/              このskillで作った作例
```

## ライセンス

[MIT](LICENSE)
