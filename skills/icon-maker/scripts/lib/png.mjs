// PNG と ICO のファイルを組み立てる。
// PNG: https://www.w3.org/TR/png-3/ の「チャンク」と「フィルタ」に沿う。

import { deflateSync } from 'node:zlib';

// alpha: false にすると、透明度の情報を持たないPNG(RGB)にする。iOS用に使う。
export function encodePng(image, { alpha = true } = {}) {
  const channels = alpha ? 4 : 3;
  const header = Buffer.alloc(13);
  header.writeUInt32BE(image.width, 0);
  header.writeUInt32BE(image.height, 4);
  header[8] = 8; // 1色あたり8bit
  header[9] = alpha ? 6 : 2; // 6 = RGBA, 2 = RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('sRGB', Buffer.from([0])),
    chunk('IDAT', deflateSync(filterRows(image, channels), { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// 行ごとに5種類のフィルタを試し、差の合計が一番小さいもの(よく縮むもの)を選ぶ。
function filterRows({ width, height, data }, channels) {
  const rowLength = width * channels;
  const output = Buffer.alloc((rowLength + 1) * height);
  let above = new Uint8Array(rowLength);
  for (let y = 0; y < height; y++) {
    const row = new Uint8Array(rowLength);
    for (let x = 0; x < width; x++) {
      for (let c = 0; c < channels; c++) row[x * channels + c] = data[(y * width + x) * 4 + c];
    }
    let best = null;
    for (let type = 0; type < PREDICTORS.length; type++) {
      const filtered = filterRow(row, above, channels, type);
      const cost = filtered.reduce((sum, byte) => sum + (byte < 128 ? byte : 256 - byte), 0);
      if (!best || cost < best.cost) best = { type, filtered, cost };
    }
    output[y * (rowLength + 1)] = best.type;
    output.set(best.filtered, y * (rowLength + 1) + 1);
    above = row;
  }
  return output;
}

// 左・上・左上の画素から値を予想する方法。並び順がPNGのフィルタ番号(0〜4)になる。
const PREDICTORS = [
  () => 0,
  (left) => left,
  (left, up) => up,
  (left, up) => (left + up) >> 1,
  paeth,
];

function filterRow(row, above, channels, type) {
  const predict = PREDICTORS[type];
  return row.map((value, i) => {
    const left = i >= channels ? row[i - channels] : 0;
    const upLeft = i >= channels ? above[i - channels] : 0;
    return value - predict(left, above[i], upLeft); // Uint8Array なので 0〜255 に折り返す
  });
}

function paeth(left, up, upLeft) {
  const estimate = left + up - upLeft;
  const toLeft = Math.abs(estimate - left);
  const toUp = Math.abs(estimate - up);
  const toUpLeft = Math.abs(estimate - upLeft);
  if (toLeft <= toUp && toLeft <= toUpLeft) return left;
  return toUp <= toUpLeft ? up : upLeft;
}

function chunk(name, body) {
  const content = Buffer.concat([Buffer.from(name, 'latin1'), body]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(body.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(content));
  return Buffer.concat([length, content, checksum]);
}

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// 複数の大きさのPNGを1つの .ico にまとめる。images は256px未満の正方形。
export function encodeIco(images) {
  const pngs = images.map((image) => encodePng(image));
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(1, 2); // 1 = アイコン
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach((image, i) => {
    const entry = 6 + 16 * i;
    header[entry] = image.width;
    header[entry + 1] = image.height;
    header.writeUInt16LE(1, entry + 4); // 色プレーン数
    header.writeUInt16LE(32, entry + 6); // 1画素あたりのbit数
    header.writeUInt32LE(pngs[i].length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += pngs[i].length;
  });
  return Buffer.concat([header, ...pngs]);
}
