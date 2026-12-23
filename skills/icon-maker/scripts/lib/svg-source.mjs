// 決まった構造のSVG(background と foreground の2層)を読み、必要な形に組み直して画像にする。
//
// 層のid:
//   background        背景。切れてもよい絵もここに置く。viewBoxの外まで広く塗る
//   foreground        主役のモチーフ
//   background-small  32px以下で使う簡略版(省略可。display="none" にしておく)
//   foreground-small  同上

import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { UserError } from './cli.mjs';
import { parseXml } from './xml.mjs';

export const LAYER_IDS = ['background', 'foreground', 'background-small', 'foreground-small'];
export const SMALL_MAX_PIXELS = 32;

export async function createSvgSource(text) {
  const document = parseXml(text);
  const Resvg = await loadRenderer();
  const viewSize = readViewSize(document.root);
  const layers = Object.fromEntries(
    LAYER_IDS.map((id) => [id, document.elements.find((element) => element.attrs.id === id)]),
  );
  const hasSmall = Boolean(layers['background-small'] || layers['foreground-small']);

  // scale: 絵全体の縮小率。1 で viewBox がちょうど画像いっぱいになる。corner: 角丸の半径(幅に対する%)
  function toSvg({ layer = 'all', small = false, scale = 1, corner = 0 } = {}) {
    const wanted = [];
    if (layer !== 'foreground') wanted.push(pickLayer('background', small));
    if (layer !== 'background') wanted.push(pickLayer('foreground', small));
    let body = '';
    let position = document.root.openEnd;
    const present = Object.values(layers).filter(Boolean).sort((a, b) => a.start - b.start);
    for (const element of present) {
      body += text.slice(position, element.start);
      if (wanted.includes(element)) body += showElement(text, element);
      position = element.end;
    }
    body += text.slice(position, document.root.closeStart);

    if (scale !== 1) {
      const shift = (viewSize / 2) * (1 - scale);
      body = `<g transform="translate(${shift} ${shift}) scale(${scale})">${body}</g>`;
    }
    if (corner > 0) {
      const radius = (viewSize * corner) / 100;
      body =
        `<clipPath id="icon-maker-corner"><rect width="${viewSize}" height="${viewSize}" rx="${radius}"/></clipPath>` +
        `<g clip-path="url(#icon-maker-corner)">${body}</g>`;
    }
    return `${text.slice(document.root.start, document.root.openEnd)}${body}</svg>\n`;
  }

  function pickLayer(name, small) {
    return (small && layers[`${name}-small`]) || layers[name];
  }

  return {
    kind: 'svg',
    hasSmall,
    measureSize: 512,
    toSvg,
    draw({ size, layer = 'all', scale = 1, corner = 0 }) {
      const small = hasSmall && size * scale <= SMALL_MAX_PIXELS;
      return renderSvg(Resvg, toSvg({ layer, small, scale, corner }), size);
    },
  };
}

function readViewSize(root) {
  const numbers = (root.attrs.viewBox ?? '').trim().split(/[\s,]+/).map(Number);
  const [x, y, width, height] = numbers;
  if (numbers.length !== 4 || x !== 0 || y !== 0 || !(width > 0) || width !== height) {
    throw new UserError(
      `viewBox が「${root.attrs.viewBox ?? 'なし'}」になっています`,
      '左上が0で正方形の viewBox="0 0 512 512" にしてください。',
    );
  }
  return width;
}

// 隠してある簡略版(display="none")を見えるようにして取り出す。
function showElement(text, element) {
  const openTag = text.slice(element.start, element.openEnd).replace(/\s+display\s*=\s*(?:"none"|'none')/, '');
  return openTag + text.slice(element.openEnd, element.end);
}

// 描画エンジンを読み込む。URLではなくファイルの中身を渡すので、通信は起きない。
let rendererPromise = null;
function loadRenderer() {
  rendererPromise ??= (async () => {
    let wasmPath;
    try {
      wasmPath = createRequire(import.meta.url).resolve('@resvg/resvg-wasm/index_bg.wasm');
    } catch {
      throw new UserError(
        '描画用のパッケージ @resvg/resvg-wasm が入っていません',
        'この skill のフォルダ(package.json がある所)で npm ci --ignore-scripts を実行してください。',
      );
    }
    const { initWasm, Resvg } = await import('@resvg/resvg-wasm');
    await initWasm(readFileSync(wasmPath));
    return Resvg;
  })();
  return rendererPromise;
}

function renderSvg(Resvg, svg, size) {
  let renderer;
  try {
    renderer = new Resvg(svg, { fitTo: { mode: 'width', value: size } });
  } catch (error) {
    throw new UserError(`SVGを画像にできません(${error.message ?? error})`, 'SVGの書き方を直してください。xmlns="http://www.w3.org/2000/svg" の書き忘れにも注意してください。');
  }
  const rendered = renderer.render();
  const image = { width: rendered.width, height: rendered.height, data: undoPremultiply(rendered.pixels) };
  rendered.free();
  renderer.free();
  return image;
}

// 描画エンジンは「色 × アルファ」の値を返すので、元の色に戻す。
function undoPremultiply(pixels) {
  const data = new Uint8Array(pixels);
  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3];
    if (alpha === 0 || alpha === 255) continue;
    for (let c = 0; c < 3; c++) data[i + c] = Math.min(255, Math.round((data[i + c] * 255) / alpha));
  }
  return data;
}
