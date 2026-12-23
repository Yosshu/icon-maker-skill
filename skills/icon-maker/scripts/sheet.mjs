// 案を横に並べた比較画像を作る。1案ごとに、明るい背景と暗い背景の両方で
// 大きい表示、実寸の48/32/16px、16pxの4倍拡大(形の確認用)を並べる。

import { readNumber, run, UserError, writeOutputs } from './lib/cli.mjs';
import { createImage, fillRect, pasteImage } from './lib/image.mjs';
import { canDrawLabel, drawLabel } from './lib/label.mjs';
import { encodePng } from './lib/png.mjs';
import { openSource } from './lib/source.mjs';

const USAGE = `使い方: node scripts/sheet.mjs <案1> [<案2> …] --out <出力.png> [オプション]
  入力は .svg か .json。9個まで。3個ごとに改行する
  --labels <A,B,C>  見出し。英数字とハイフンだけ(標準 A,B,C…)
  --corner <%>      角丸の半径(標準 22)
  --force           出力先にファイルがあっても上書きする`;

const OPTIONS = {
  out: { type: 'string' },
  labels: { type: 'string' },
  corner: { type: 'string', default: '22' },
  force: { type: 'boolean', default: false },
};

const PAGE = [226, 229, 234, 255];
const INK = [52, 58, 70, 255];
const PANELS = [
  { background: [255, 255, 255, 255], caption: [120, 126, 138, 255] },
  { background: [24, 25, 28, 255], caption: [150, 156, 168, 255] },
];
const COLUMNS = 3;
const MARGIN = 24;
const LARGE = 240;
const ZOOM = 4;
const SIDE = 16 * ZOOM; // 右側の列の幅
const CARD = MARGIN + LARGE + MARGIN + SIDE + MARGIN;
const PANEL_HEIGHT = MARGIN + LARGE + MARGIN;
const LABEL_HEIGHT = 40;

await run(USAGE, OPTIONS, async (values, inputs) => {
  if (inputs.length === 0 || !values.out) throw new UserError('入力か --out がありません', USAGE);
  if (inputs.length > 9) throw new UserError(`入力が${inputs.length}個あります`, '9個までにしてください。');
  const corner = readNumber(values.corner, 'corner', { min: 0, max: 50 });
  const labels = readLabels(values.labels, inputs.length);

  const columns = Math.min(COLUMNS, inputs.length);
  const rows = Math.ceil(inputs.length / COLUMNS);
  const rowHeight = LABEL_HEIGHT + PANEL_HEIGHT * PANELS.length + MARGIN;
  const sheet = createImage(MARGIN + columns * (CARD + MARGIN), MARGIN + rows * rowHeight, PAGE);

  for (const [index, input] of inputs.entries()) {
    const source = await openSource(input);
    const left = MARGIN + (index % COLUMNS) * (CARD + MARGIN);
    const top = MARGIN + Math.floor(index / COLUMNS) * rowHeight;
    drawLabel(sheet, labels[index], left, top + 4, 3, INK);
    PANELS.forEach((panel, i) => drawPanel(sheet, source, corner, panel, left, top + LABEL_HEIGHT + i * PANEL_HEIGHT));
  }
  writeOutputs([{ path: values.out, data: encodePng(sheet, { alpha: false }) }], { force: values.force });
  console.log(`書き出しました: ${values.out}(${sheet.width}x${sheet.height}、左から ${labels.join(' / ')})`);
});

function drawPanel(sheet, source, corner, panel, left, top) {
  fillRect(sheet, left, top, CARD, PANEL_HEIGHT, panel.background);
  pasteImage(sheet, source.draw({ size: LARGE, corner }), left + MARGIN, top + MARGIN);
  const sideLeft = left + MARGIN + LARGE + MARGIN;
  let y = top + MARGIN;
  for (const { size, zoom } of [{ size: 48, zoom: 1 }, { size: 32, zoom: 1 }, { size: 16, zoom: 1 }, { size: 16, zoom: ZOOM }]) {
    pasteImage(sheet, source.draw({ size, corner }), sideLeft, y, zoom);
    y += size * zoom + 4;
    drawLabel(sheet, zoom === 1 ? `${size}` : `${size} X${zoom}`, sideLeft, y, 1, panel.caption);
    y += 7 + 9;
  }
}

function readLabels(text, count) {
  const labels = text ? text.toUpperCase().split(',').map((label) => label.trim()) : [...'ABCDEFGHI'].slice(0, count);
  if (labels.length !== count) throw new UserError(`見出しが${labels.length}個で、入力が${count}個です`, '--labels の数を入力の数に合わせてください。');
  const bad = labels.find((label) => !canDrawLabel(label) || label.length * 18 > CARD);
  if (bad !== undefined) throw new UserError(`見出し「${bad}」は描けません`, '英数字とハイフンだけの、20文字以内にしてください。');
  return labels;
}
