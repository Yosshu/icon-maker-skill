# グラデーション

## 特徴と、向き・不向き

なめらかな色の変化で、光、温度、時間の移り変わりを感じさせる。

- 向いている: 健康、音楽、天気、写真、移動など、気分や変化を扱うアプリ。
- 向かない: 印刷や単色の表示が多いアプリ、素朴さや手作り感を出したいアプリ。

## 描き方のルール

| 項目 | 数値 |
|---|---|
| 1つのグラデーションの色 | 2〜3色。色相の差は隣どうしで60度まで |
| 遠い色をつなぐとき | 橙と青緑のような反対の色は、直接つながない。間に明るい色を1つ入れるか、別の面に分ける |
| 明るさの差 | 1つの面の中で、明度の差は20〜45 |
| 向き | 光は左上。左上を明るく、右下を暗くする。全部の面でそろえる |
| 背景 | 2〜3色の斜めのグラデーション。主役と反対の色合い(温かい主役なら、冷たい背景) |
| 半透明の重なり | 2〜3枚まで。白の不透明度は .2〜.7 |
| 照り返し | 左上に1か所。太さ14〜18の丸い線で、不透明度 .7 前後 |
| 紫から青へのグラデーション | 使わない。ありふれて見えるため |

## 作り方

1. まず1色ずつで塗って、形と明るさの差を決める。グラデーションは最後に付ける。
2. `gradientUnits="userSpaceOnUse"` にして、座標を絵全体の位置で書く。背景は広く塗るので、これを付けないと見える範囲の色が薄まる。
3. 主役の面を2〜4枚に分け、面ごとに違うグラデーションを付ける。
4. 透ける面(ガラス、水、光)を重ね、最後に照り返しを1本足す。

ガラスの中の砂。背景は冷たい色、主役は温かい色にする例。

```svg
<defs>
  <linearGradient id="bg" gradientUnits="userSpaceOnUse" x1="60" y1="0" x2="452" y2="512">
    <stop offset="0" stop-color="#27c2ad"/><stop offset=".5" stop-color="#1489a3"/><stop offset="1" stop-color="#12466f"/>
  </linearGradient>
  <linearGradient id="glass" gradientUnits="userSpaceOnUse" x1="130" y1="90" x2="390" y2="430">
    <stop offset="0" stop-color="#ffffff" stop-opacity=".62"/><stop offset="1" stop-color="#ffffff" stop-opacity=".18"/>
  </linearGradient>
  <linearGradient id="sand" gradientUnits="userSpaceOnUse" x1="180" y1="200" x2="330" y2="430">
    <stop offset="0" stop-color="#ffe07a"/><stop offset=".5" stop-color="#ff9a3f"/><stop offset="1" stop-color="#ee4b4b"/>
  </linearGradient>
  <clipPath id="jar"><rect x="136" y="96" width="240" height="320" rx="72"/></clipPath>
</defs>
<g id="background"><rect x="-176" y="-176" width="864" height="864" fill="url(#bg)"/></g>
<g id="foreground">
  <g clip-path="url(#jar)">
    <rect width="512" height="512" fill="url(#glass)"/>
    <path d="M100 290Q256 230 412 290V440H100z" fill="url(#sand)"/>
    <path d="M168 150V230" stroke="#ffffff" stroke-opacity=".7" stroke-width="16" stroke-linecap="round"/>
  </g>
</g>
```

## よくある失敗と直し方

| 失敗 | 直し方 |
|---|---|
| 中間の色が灰色に濁る | 反対の色を直接つないでいる。間に明るい黄色や白に近い色を入れる |
| 全体がぼんやりして、主役が沈む | 主役と背景の明るさか、温かい・冷たいをはっきり分ける |
| どこかで見たような絵になる | 色を先に決めず、モチーフの本当の色(砂、火、水、夜明け)から選ぶ |
| 光の向きがばらばら | 全部のグラデーションで、`x1 y1` を左上、`x2 y2` を右下にそろえる |
| 重ねた所で切れ目が見える | 形を途中で切らず、つながった1つの `path` にする |

## 小さいサイズでの簡略化

- 主役のグラデーションを単色に戻す。背景のグラデーションはそのままでよい。
- 半透明と照り返しは消すか、不透明な明るい色に置き換える。
- 光のにじみ(`radialGradient` の輪)は消す。
- 主役と背景の明るさの差を、大きい絵より強くする。
