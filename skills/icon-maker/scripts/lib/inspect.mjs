// 元データの検査。check.mjs と export.mjs から使う。
// 問題を { level: 'error' | 'warning', message, fix } の配列で返す。

import { isOpaque } from './image.mjs';
import { LAYER_IDS } from './svg-source.mjs';
import { foregroundRadius } from './source.mjs';
import { parseXml } from './xml.mjs';

const TEXT_ELEMENTS = ['text', 'tspan', 'textPath', 'tref', 'altGlyph', 'font', 'font-face'];
const EMBED_ELEMENTS = ['image', 'feImage', 'foreignObject', 'script', 'iframe', 'video', 'audio', 'a'];
const MOTION_ELEMENTS = ['animate', 'animateTransform', 'animateMotion', 'set'];
const NON_DRAWING_ELEMENTS = ['defs', 'title', 'desc', 'metadata', 'style', 'linearGradient', 'radialGradient', 'filter', 'clipPath', 'mask', 'pattern', 'symbol'];

// 絵文字、国旗用の文字、囲み数字など。© ® ™ は記号なので除く
const EMOJI = /(?![\u00a9\u00ae\u2122])[\p{Extended_Pictographic}\u{1f1e6}-\u{1f1ff}\u{20e3}\u{fe0f}]/u;

// 書き出しで絵を一番小さく縮めたとき(Androidの前景)でも背景が足りるかを見る縮小率
export const SMALLEST_SCALE = 0.61;

export function inspect(text, source) {
  return [...inspectEmoji(text), ...(source.kind === 'svg' ? inspectSvgText(text) : []), ...inspectPixels(source)];
}

function inspectEmoji(text) {
  const decoded = text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => toCharacter(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, decimal) => toCharacter(Number(decimal)))
    .replace(/\\u\{?([0-9a-f]{4,6})\}?/gi, (_, hex) => toCharacter(parseInt(hex, 16)));
  const line = decoded.split('\n').findIndex((content) => EMOJI.test(content));
  if (line < 0) return [];
  return [error(`${line + 1}行目に絵文字があります`, '絵文字を消し、必要な形は図形やパスで描いてください。')];
}

function toCharacter(code) {
  return code <= 0x10ffff ? String.fromCodePoint(code) : '';
}

function inspectSvgText(text) {
  const { root, elements } = parseXml(text);
  return [
    ...inspectForbidden(text, elements),
    ...inspectReferences(text, elements),
    ...inspectLayers(root, elements),
  ];
}

function inspectForbidden(text, elements) {
  const problems = [];
  const report = (names, message, fix) => {
    const found = [...new Set(elements.map((element) => element.name).filter((name) => names.includes(name)))];
    if (found.length > 0) problems.push(error(`${message}: <${found.join('>, <')}>`, fix));
  };
  report(TEXT_ELEMENTS, '文字の要素があります', '文字はなるべく使わず、必要ならパス(<path>)で描いてください。環境によって字の形が変わるためです。');
  report(EMBED_ELEMENTS, '画像やプログラムを埋め込む要素があります', '図形とパスだけで描き直してください。');
  report(MOTION_ELEMENTS, '動きを付ける要素があります', '静止した絵にしてください。');
  if (/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(text)) {
    problems.push(error('DOCTYPE や外部スタイルの宣言があります', '宣言の行を消してください。'));
  }
  if (elements.some((element) => Object.keys(element.attrs).some((name) => /^on/i.test(name)))) {
    problems.push(error('onclick などの属性があります', '属性を消してください。'));
  }
  const color = /\b(var|oklch|oklab|lch|lab|color|color-mix|light-dark)\(/.exec(text);
  if (color) problems.push(error(`描画エンジンが読めない書き方があります: ${color[0]}…)`, '色は #rrggbb で書いてください。'));
  return problems;
}

function inspectReferences(text, elements) {
  const problems = [];
  const ids = elements.map((element) => element.attrs.id).filter(Boolean);
  const repeated = ids.find((id, index) => ids.indexOf(id) !== index);
  if (repeated) problems.push(error(`id「${repeated}」が2回以上使われています`, 'idはすべて別の名前にしてください。'));

  const links = elements.flatMap((element) => [element.attrs.href, element.attrs['xlink:href']]).filter((link) => link !== undefined);
  const urls = [...text.matchAll(/url\(\s*(?:&quot;|["'])?([^)"'&]*)/gi)].map((match) => match[1].trim());
  for (const target of new Set([...links, ...urls])) {
    if (!target.startsWith('#')) {
      problems.push(error(`SVGの外を参照しています: ${target.slice(0, 60)}`, '外部ファイルや埋め込み画像は使わず、同じSVGの中の #id だけを参照してください。'));
    } else if (!ids.includes(target.slice(1))) {
      problems.push(error(`参照先の ${target} がありません`, 'idの書き間違いを直すか、参照先の定義を足してください。'));
    }
  }
  if (/@import|@font-face/i.test(text)) problems.push(error('外部のスタイルやフォントを読み込んでいます', '@import と @font-face を消してください。'));
  return problems;
}

function inspectLayers(root, elements) {
  const problems = [];
  for (const id of ['background', 'foreground']) {
    const layer = elements.find((element) => element.attrs.id === id);
    if (!layer) problems.push(error(`<g id="${id}"> がありません`, '背景を <g id="background">、主役を <g id="foreground"> に分けてください。'));
  }
  for (const layer of elements.filter((element) => LAYER_IDS.includes(element.attrs.id))) {
    if (layer.name !== 'g' || layer.parent !== root) {
      problems.push(error(`id="${layer.attrs.id}" の置き場所が違います`, '<svg> のすぐ下の <g> にしてください。'));
    }
    if (layer.attrs.id.endsWith('-small') && layer.attrs.display !== 'none') {
      problems.push(error(`簡略版の id="${layer.attrs.id}" が表示されたままです`, 'その <g> に display="none" を付けてください。書き出すときに自動で外れます。'));
    }
  }
  const stray = root.children.find((element) => !NON_DRAWING_ELEMENTS.includes(element.name) && !LAYER_IDS.includes(element.attrs.id));
  if (stray) problems.push(error(`どの層にも入っていない <${stray.name}> があります`, 'background か foreground の中に移してください。'));
  return problems;
}

// 実際に描いてみないと分からないこと。
function inspectPixels(source) {
  const problems = [];
  if (!isOpaque(source.draw({ size: 128, layer: 'background', scale: SMALLEST_SCALE }))) {
    problems.push(error('背景がviewBoxの外まで塗られていません', '背景の四角形を x="-176" y="-176" width="864" height="864"(viewBoxが512のとき)まで広げてください。maskableやAndroid用に縮めたとき、端が透けるのを防ぎます。'));
  }
  const radius = foregroundRadius(source);
  if (radius === 0) {
    problems.push(error('前景に何も描かれていません', 'foreground の中身と、色や透明度の指定を確かめてください。'));
  } else if (radius > 0.5) {
    problems.push(error(`前景が、中心から幅の${Math.round(radius * 100)}%の所まではみ出しています`, '主役は、辺に接する円(中心から50%)の内側に収めてください。切れてもよい絵は background に移してください。'));
  } else if (radius < 0.3) {
    problems.push(warning(`前景が小さめです(中心から${Math.round(radius * 100)}%まで)`, '中心から36〜46%を目安に大きくすると、小さい表示でも見やすくなります。'));
  }
  return problems;
}

function error(message, fix) {
  return { level: 'error', message, fix };
}

function warning(message, fix) {
  return { level: 'warning', message, fix };
}
