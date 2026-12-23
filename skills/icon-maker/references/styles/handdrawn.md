# 手描き風

## 特徴と、向き・不向き

線の揺れ、太さの変化、塗りのかすれとずれで、紙に描いたように見せる。

- 向いている: 日記、園芸、料理、子育て、地域の活動など、暮らしの温かさが合うアプリ。
- 向かない: 正確さや速さを売りにするアプリ、線が細かい機械や建物が主役のとき。

## 描き方のルール

| 項目 | 数値 |
|---|---|
| 線の太さ | 12の線を、揺れ方を変えて2枚重ねる。見た目は12〜20の間で変わる |
| 線の色 | 濃い茶か濃い紺を1色。真っ黒は使わない |
| 線の揺れ | 大きさ16と22、細かさ .014 と .022 |
| 塗りのずれ | 線から右下へ4〜8。塗り残しとはみ出しを、少しだけ作る |
| 塗りのかすれ | 塗りの1〜2割まで。下に、同じ色を薄めた下地を敷く |
| 色数 | 5〜7色。背景1、線1、塗り3〜5 |
| 形 | 左右対称にしない。直線は、端を少しずらして描く |
| 傾き | 全体を8〜24度傾けると、勢いが出る |

雑に見せないために、揺らすのは線と塗りの縁だけにする。輪郭の形、余白、重なりは、ほかの画風と同じくらい丁寧に決める。

## 作り方

1. 線を `defs` の中の `<g id="ink">` に描く。1本を1つの `path` にし、輪郭も2〜3本に分けて、つなぎ目を少し行き過ぎさせる。
2. 塗りを、線とは別の形で描く。線をなぞらず、少しずらす。
3. 塗りに `crayon`、線に `inkA` と `inkB` のフィルタを付けて重ねる。
4. 物が重なる絵は、奥の物の塗りと線、手前の物の塗りと線、の順に置く。線を全部最後に描くと、奥の線が透けて見える。

```svg
<defs>
  <filter id="inkA" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".014" numOctaves="2" seed="4"/>
    <feDisplacementMap in="SourceGraphic" scale="16" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="inkB" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="2" seed="11"/>
    <feDisplacementMap in="SourceGraphic" scale="22" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="crayon" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="2" seed="9"/>
    <feDisplacementMap in="SourceGraphic" scale="20" xChannelSelector="R" yChannelSelector="G" result="shape"/>
    <!-- かすれ。4.7 を大きくすると、かすれが減る -->
    <feTurbulence type="fractalNoise" baseFrequency=".05 .11" numOctaves="3" seed="2"/>
    <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -7 4.7"/>
    <feComposite in="shape" operator="in" result="rub"/>
    <!-- 薄い下地 -->
    <feColorMatrix in="shape" values=".62 0 0 0 .38  0 .62 0 0 .38  0 0 .62 0 .34  0 0 0 1 0"/>
    <feMerge><feMergeNode/><feMergeNode in="rub"/></feMerge>
  </filter>
  <g id="ink" fill="none" stroke="#47302c" stroke-width="12" stroke-linecap="round" stroke-linejoin="round">
    <path d="M250 176C180 172 118 224 120 300C122 372 184 424 260 422"/>
    <path d="M244 180C330 168 396 224 394 302C392 376 330 426 250 418"/>
    <path d="M256 178C250 142 262 108 290 84"/>
  </g>
</defs>
<g id="background"><rect x="-176" y="-176" width="864" height="864" fill="#ffe9a6"/></g>
<g id="foreground">
  <g filter="url(#crayon)">
    <path d="M262 184C346 178 402 232 400 306C398 380 336 430 262 428C188 428 128 376 128 304C128 232 184 186 262 184z" fill="#ec4470"/>
  </g>
  <use href="#ink" filter="url(#inkA)"/>
  <use href="#ink" filter="url(#inkB)"/>
</g>
```

## よくある失敗と直し方

| 失敗 | 直し方 |
|---|---|
| かすれが、汚れやカビに見える | 下地を敷く。`4.7` を `5.2` まで上げて、かすれを減らす |
| 線がギザギザに震える | 揺れの細かさ(`baseFrequency`)を .03 より小さくする |
| 機械の線にノイズをかけただけに見える | 元の形を左右対称にしない。輪郭を2本に分け、端をずらす |
| 形が崩れて雑に見える | 揺れの大きさ(`scale`)を下げる。形が崩れた所は、元の線を直す |
| 細い物や小さい物の端が切れる | 単独でフィルタを付けず、大きい物と同じ `<g>` に入れる |

## 小さいサイズでの簡略化

- フィルタと輪郭線を外し、色の面だけで描く。
- 傾きを0度に戻す。
- 手描きらしさは、左右の大きさを少し変えることで残す(葉の一方を大きくするなど)。
