// ドット絵の格子データ(JSON)を読み、整数倍だけで拡大して画像にする。ぼかしは一切しない。
//
// データの形:
//   size        16 / 24 / 32
//   palette     { "a": "#rrggbb", ... } 1文字に1色。"." は透明で予約済み
//   background  "#rrggbb"(1色) または size行 × size文字の配列
//   foreground  size行 × size文字の配列
//   small       小さい表示用の 16x16 版 { background, foreground }(size が 24 / 32 のとき必須)

import { UserError } from './cli.mjs';
import { createImage, parseHexColor } from './image.mjs';

export const PIXEL_SIZES = [16, 24, 32];
const SMALL_SIZE = 16;
const TRANSPARENT = '.';

export function createPixelSource(text) {
  const main = readPixelData(text);
  const grids = main.small ? [main, main.small] : [main];

  // 元の格子を優先し、余白が目立つ(絵が85%未満になる)ときは、一番大きく描ける格子に替える。
  function pickGrid(size, scale) {
    const coverage = (grid) => (zoomFor(grid, size, scale) * grid.size) / (size * scale);
    if (coverage(main) >= 0.85) return main;
    return grids.reduce((best, grid) => (coverage(grid) > coverage(best) ? grid : best));
  }

  function draw({ size, layer = 'all', scale = 1, corner = 0 }) {
    const grid = pickGrid(size, scale);
    const zoom = zoomFor(grid, size, scale);
    if (zoom < 1) {
      throw new UserError(`${grid.size}x${grid.size} の格子は ${size}px に描けません`, '"small" に16x16の簡略版を足すか、16px以上の大きさを指定してください。');
    }
    const offset = Math.floor((size - zoom * grid.size) / 2);
    const image = createImage(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const column = Math.floor((x - offset) / zoom);
        const row = Math.floor((y - offset) / zoom);
        const color = colorAt(grid, column, row, layer, corner);
        if (color) image.data.set(color, (y * size + x) * 4);
      }
    }
    return image;
  }

  function toSvg({ small = false, corner = 0 } = {}) {
    const grid = small && main.small ? main.small : main;
    const layer = (name) => `<g id="${name}">\n${pathsFor(grid, name, corner)}</g>\n`;
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${grid.size} ${grid.size}" shape-rendering="crispEdges">\n` +
      `${layer('background')}${layer('foreground')}</svg>\n`
    );
  }

  return { kind: 'pixel', hasSmall: Boolean(main.small), measureSize: main.size * 8, grid: main, toSvg, draw };
}

function zoomFor(grid, size, scale) {
  return Math.floor((size * scale) / grid.size + 1e-9);
}

// 格子の外側は、背景だけを一番近いマスの色で延ばす。これで余りが背景で埋まる。
function colorAt(grid, column, row, layer, corner) {
  const last = grid.size - 1;
  const nearColumn = Math.min(last, Math.max(0, column));
  const nearRow = Math.min(last, Math.max(0, row));
  if (isCornerCut(grid.size, nearColumn, nearRow, corner)) return null;
  const inside = nearColumn === column && nearRow === row;
  const front = inside && layer !== 'background' ? grid.foreground[row][column] : null;
  return front ?? (layer !== 'foreground' ? grid.background[nearRow][nearColumn] : null);
}

// 角丸もマス単位で欠けさせて、階段状にする。
function isCornerCut(size, column, row, corner) {
  const radius = (size * corner) / 100;
  const dx = Math.max(radius - (column + 0.5), column + 0.5 - (size - radius), 0);
  const dy = Math.max(radius - (row + 0.5), row + 0.5 - (size - radius), 0);
  return Math.hypot(dx, dy) > radius;
}

// 同じ色が横に続くマスを1つの長方形にまとめ、色ごとに1本のパスにする。
function pathsFor(grid, layer, corner) {
  const paths = new Map();
  for (let row = 0; row < grid.size; row++) {
    let column = 0;
    while (column < grid.size) {
      const color = colorAt(grid, column, row, layer, corner);
      let end = column + 1;
      while (end < grid.size && colorAt(grid, end, row, layer, corner) === color) end++;
      if (color) {
        const width = end - column;
        paths.set(color, `${paths.get(color) ?? ''}M${column} ${row}h${width}v1h-${width}z`);
      }
      column = end;
    }
  }
  const hex = (color) => `#${Buffer.from(color.slice(0, 3)).toString('hex')}`;
  return [...paths].map(([color, d]) => `<path fill="${hex(color)}" d="${d}"/>\n`).join('');
}

function readPixelData(text) {
  let raw;
  try {
    raw = JSON.parse(text);
  } catch (error) {
    throw new UserError(`格子データのJSONを読めません(${error.message})`, 'カンマや引用符の過不足を直してください。');
  }
  if (!PIXEL_SIZES.includes(raw?.size)) {
    throw new UserError(`size が「${raw?.size}」になっています`, `${PIXEL_SIZES.join(' / ')} のどれかにしてください。`);
  }
  const palette = readPalette(raw.palette);
  const grid = readGrid(raw, raw.size, palette, '');
  if (raw.small) {
    grid.small = readGrid(raw.small, SMALL_SIZE, palette, 'small.');
  } else if (raw.size !== SMALL_SIZE) {
    throw new UserError(`${raw.size}x${raw.size} の格子は16pxに縮められません`, '"small" に、16行×16文字の簡略版 { "background", "foreground" } を足してください。');
  }
  return grid;
}

function readPalette(palette) {
  const entries = Object.entries(palette ?? {});
  const bad = entries.find(([key, value]) => [...key].length !== 1 || key === TRANSPARENT || !parseHexColor(value));
  if (entries.length === 0 || bad) {
    throw new UserError(
      bad ? `palette の「${bad[0]}: ${bad[1]}」が正しくありません` : 'palette がありません',
      `"." 以外の1文字に "#rrggbb" の色を割り当ててください。半透明は使えません。`,
    );
  }
  // 同じ文字の色は同じ配列を指す。pathsFor が === で色を比べるために必要
  return new Map(entries.map(([key, value]) => [key, parseHexColor(value)]));
}

function readGrid(raw, size, palette, prefix) {
  const flat = parseHexColor(raw.background);
  const background = flat
    ? Array.from({ length: size }, () => new Array(size).fill(flat))
    : readRows(raw.background, size, palette, `${prefix}background`);
  if (background.some((row) => row.includes(null))) {
    throw new UserError(`${prefix}background に透明のマスがあります`, '背景は全部のマスを色で埋めてください。');
  }
  return { size, background, foreground: readRows(raw.foreground, size, palette, `${prefix}foreground`) };
}

function readRows(rows, size, palette, name) {
  if (!Array.isArray(rows) || rows.length !== size) {
    throw new UserError(`${name} の行数が ${Array.isArray(rows) ? rows.length : 0} です`, `${size}行にしてください。`);
  }
  return rows.map((row, y) => {
    const cells = [...String(row)];
    if (cells.length !== size) {
      throw new UserError(`${name} の${y + 1}行目が ${cells.length} 文字です`, `${size}文字にしてください。`);
    }
    return cells.map((cell, x) => {
      if (cell === TRANSPARENT) return null;
      if (!palette.has(cell)) {
        throw new UserError(`${name} の${y + 1}行${x + 1}文字目「${cell}」が palette にありません`, 'palette に足すか、文字を直してください。');
      }
      return palette.get(cell);
    });
  });
}
