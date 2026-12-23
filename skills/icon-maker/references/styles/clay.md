# 立体風(クレイ風)

## 特徴と、向き・不向き

粘土のおもちゃのように、丸くふくらんで見せる。触りたくなる、やさしい印象になる。

- 向いている: 子ども、食べ物、ペット、健康習慣など、かわいさや安心感が大事なアプリ。
- 向かない: 業務用、金融、ニュースなど、軽く見られたくないアプリ。iOSが主な対象のとき(OSが光や影を足し、二重に見えることがある)は注意する。

## 描き方のルール

| 項目 | 数値 |
|---|---|
| 光の向き | 左上に固定。全部の部品で同じ |
| 部品の数 | 3〜9個。1つずつ丸くふくらませて重ねる |
| 角の丸み | 40以上。とがった角を作らない |
| 部品の細さ | 一番細い所でも40以上。細いとふくらんで見えない |
| 内側の影 | 右下の縁。ぼかし18、色は部品の色を濃くした同系色、不透明度 .5 |
| 内側の光 | 左上の縁。ぼかし18、白、不透明度 .8 |
| 落ちる影 | 右下へ 8, 16。ぼかし12、不透明度 .35 |
| 小さい部品(幅100未満) | ぼかしとずれを、すべて半分にする |
| 背景 | 左上が明るい、同系2色の `radialGradient` |
| 平らに塗る所 | 目、口、模様だけ。フィルタを付けない |

## 作り方

1. 部品ごとに、単色の丸い形を描く。グラデーションは付けない。
2. 部品1つずつに、下の `filter` を付ける。複数の部品を1つの `<g>` にまとめて付けると、つながった1つの塊に見える。
3. 奥の部品から順に重ねる。手前の部品の影が、奥の部品に落ちる。
4. 目や口は、最後に平らな色で描く。

フィルタは、大きい部品用と小さい部品用の2つを用意する。範囲は `%` で書く。絵全体の大きさにすると、描画が何倍も遅くなる。

```svg
<defs>
  <radialGradient id="bg" gradientUnits="userSpaceOnUse" cx="170" cy="120" r="520">
    <stop offset="0" stop-color="#ffe48a"/><stop offset="1" stop-color="#ffb52e"/>
  </radialGradient>
  <filter id="clay" x="-20%" y="-20%" width="150%" height="150%" color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceAlpha" stdDeviation="18" result="soft"/>
    <!-- 右下の内側の影 -->
    <feOffset in="soft" dx="-18" dy="-22" result="up"/>
    <feComposite in="SourceAlpha" in2="up" operator="out" result="lowerRim"/>
    <feFlood flood-color="#1d5a4a" flood-opacity=".5"/>
    <feComposite in2="lowerRim" operator="in" result="dark"/>
    <!-- 左上の内側の光 -->
    <feOffset in="soft" dx="14" dy="18" result="down"/>
    <feComposite in="SourceAlpha" in2="down" operator="out" result="upperRim"/>
    <feFlood flood-color="#ffffff" flood-opacity=".8"/>
    <feComposite in2="upperRim" operator="in" result="light"/>
    <!-- 落ちる影 -->
    <feGaussianBlur in="SourceAlpha" stdDeviation="12"/>
    <feOffset dx="8" dy="16" result="fall"/>
    <feFlood flood-color="#1d5a4a" flood-opacity=".35"/>
    <feComposite in2="fall" operator="in" result="drop"/>
    <feMerge><feMergeNode in="drop"/><feMergeNode in="SourceGraphic"/><feMergeNode in="dark"/><feMergeNode in="light"/></feMerge>
  </filter>
</defs>
<g id="background"><rect x="-176" y="-176" width="864" height="864" fill="url(#bg)"/></g>
<g id="foreground">
  <rect x="112" y="256" width="288" height="152" rx="72" fill="#35b27d" filter="url(#clay)"/>
  <circle cx="240" cy="208" r="104" fill="#46c98f" filter="url(#clay)"/>
  <circle cx="272" cy="192" r="18" fill="#23344f"/>
</g>
```

影の色(`flood-color`)は、主役の色に合わせて変える。緑なら深緑、白なら青、桃色なら赤紫。黒や灰色は汚く見える。

## よくある失敗と直し方

| 失敗 | 直し方 |
|---|---|
| ふくらまず、縁が汚れて見える | 部品が細すぎる。40以上に太らせるか、小さい部品用のフィルタに替える |
| 小さい部品が白っぽくぼやける | ぼかしとずれを半分にする |
| 影が途中で直線に切れる | フィルタの範囲が足りない。小さい部品用に替えるか、`width` と `height` を広げる |
| 部品どうしの境目が分からない | 奥と手前で、色の明るさを1段変える |
| 口の中などの奥まった所が、板に見える | そこだけフィルタを付けず、手前に開いた側を曲線でへこませる |

## 小さいサイズでの簡略化

- フィルタを全部外し、フラットとして描き直す。ぼかしは16pxでは濁りになる。
- 部品を3〜5個に減らし、明るい段と暗い段の2色で前後を見せる。
- 目は64以上の大きさにする。生き物は、目が残れば生き物に見える。
