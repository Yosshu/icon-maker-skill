// 元データ(.svg か .json)を開き、同じ使い方ができる形にそろえる。
//   source.draw({ size, layer, scale, corner })  画素データを返す
//   source.toSvg({ small, corner })              SVGの文字列を返す

import { UserError, readText } from './cli.mjs';
import { contentRadius } from './image.mjs';
import { createPixelSource } from './pixel-source.mjs';
import { createSvgSource } from './svg-source.mjs';

export async function openSource(path) {
  if (/\.svg$/i.test(path)) return createSvgSource(readText(path));
  if (/\.json$/i.test(path)) return createPixelSource(readText(path));
  throw new UserError(`対応していない形式です: ${path}`, '.svg か、ドット絵の .json を指定してください。');
}

// 前景が中心からどこまで届くか(幅に対する割合)。安全範囲に収めるための縮小率を決めるのに使う。
// 検査と書き出しの両方で使うので、一度測ったら覚えておく。
export function foregroundRadius(source) {
  source.radius ??= contentRadius(source.draw({ size: source.measureSize, layer: 'foreground' }));
  return source.radius;
}
