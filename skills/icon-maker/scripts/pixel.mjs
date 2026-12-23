// ドット絵の格子データ(JSON)を、SVGとPNGにする。

import { join } from 'node:path';
import { readNumber, run, UserError, writeOutputs } from './lib/cli.mjs';
import { encodePng } from './lib/png.mjs';
import { openSource } from './lib/source.mjs';

const USAGE = `使い方: node scripts/pixel.mjs <入力.json> --out <出力フォルダ> [オプション]
  --name <名前>    出力ファイル名の頭(標準 icon)
  --size <px>      PNGの幅と高さ(標準 512)。格子の整数倍で描き、余りは背景で埋める
  --corner <%>     角丸の半径。マス単位の階段状になる(標準 0)
  --force          出力先にファイルがあっても上書きする
出力: <名前>.svg、<名前>.png、簡略版があれば <名前>-small.svg`;

const OPTIONS = {
  out: { type: 'string' },
  name: { type: 'string', default: 'icon' },
  size: { type: 'string', default: '512' },
  corner: { type: 'string', default: '0' },
  force: { type: 'boolean', default: false },
};

await run(USAGE, OPTIONS, async (values, [input]) => {
  if (!input || !values.out) throw new UserError('入力か --out がありません', USAGE);
  if (!/^[\w-]+$/.test(values.name)) throw new UserError(`--name の値「${values.name}」が使えません`, '英数字、ハイフン、アンダースコアだけにしてください。');
  const size = readNumber(values.size, 'size', { min: 16, max: 2048, integer: true });
  const corner = readNumber(values.corner, 'corner', { min: 0, max: 50 });
  const source = await openSource(input);
  if (source.kind !== 'pixel') throw new UserError('格子データではありません', 'ドット絵の .json を指定してください。SVGは render.mjs で画像にできます。');

  const files = [
    { path: join(values.out, `${values.name}.svg`), data: source.toSvg({ corner }) },
    { path: join(values.out, `${values.name}.png`), data: encodePng(source.draw({ size, corner })) },
  ];
  if (source.hasSmall) {
    files.push({ path: join(values.out, `${values.name}-small.svg`), data: source.toSvg({ corner, small: true }) });
  }
  writeOutputs(files, { force: values.force });
  console.log(`書き出しました:\n  ${files.map((file) => file.path).join('\n  ')}`);
});
