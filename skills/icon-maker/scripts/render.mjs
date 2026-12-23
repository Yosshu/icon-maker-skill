// SVG(またはドット絵のJSON)を1枚のPNGにする。

import { readNumber, run, UserError, writeOutputs } from './lib/cli.mjs';
import { encodePng } from './lib/png.mjs';
import { openSource } from './lib/source.mjs';

const USAGE = `使い方: node scripts/render.mjs <入力.svg|.json> --out <出力.png> [オプション]
  --size <px>      画像の幅と高さ(標準 512)
  --layer <名前>   all / background / foreground(標準 all)
  --corner <%>     角丸の半径。0で四角、50で円(標準 0)
  --force          出力先にファイルがあっても上書きする`;

const OPTIONS = {
  out: { type: 'string' },
  size: { type: 'string', default: '512' },
  layer: { type: 'string', default: 'all' },
  corner: { type: 'string', default: '0' },
  force: { type: 'boolean', default: false },
};

await run(USAGE, OPTIONS, async (values, [input]) => {
  if (!input || !values.out) throw new UserError('入力か --out がありません', USAGE);
  if (!['all', 'background', 'foreground'].includes(values.layer)) {
    throw new UserError(`--layer の値「${values.layer}」が正しくありません`, 'all / background / foreground のどれかにしてください。');
  }
  const size = readNumber(values.size, 'size', { min: 16, max: 2048, integer: true });
  const corner = readNumber(values.corner, 'corner', { min: 0, max: 50 });
  const source = await openSource(input);
  const image = source.draw({ size, layer: values.layer, corner });
  writeOutputs([{ path: values.out, data: encodePng(image) }], { force: values.force });
  console.log(`書き出しました: ${values.out}(${size}x${size})`);
});
