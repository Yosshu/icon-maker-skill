// 画素データの扱い。画像は { width, height, data } で、data は RGBA(アルファは乗算していない)。

export function createImage(width, height, color = [0, 0, 0, 0]) {
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < data.length; i += 4) data.set(color, i);
  return { width, height, data };
}

export function parseHexColor(text) {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(text ?? '');
  return match ? [...match.slice(1).map((hex) => parseInt(hex, 16)), 255] : null;
}

export function fillRect(image, left, top, width, height, color) {
  for (let y = Math.max(0, top); y < Math.min(image.height, top + height); y++) {
    for (let x = Math.max(0, left); x < Math.min(image.width, left + width); x++) {
      image.data.set(color, (y * image.width + x) * 4);
    }
  }
}

// source を target の (left, top) に、透明度を考えて重ねる。zoom は整数倍の拡大(ぼかさない)。
export function pasteImage(target, source, left, top, zoom = 1) {
  for (let y = 0; y < source.height * zoom; y++) {
    for (let x = 0; x < source.width * zoom; x++) {
      const from = (Math.floor(y / zoom) * source.width + Math.floor(x / zoom)) * 4;
      const to = ((top + y) * target.width + left + x) * 4;
      blendPixel(target.data, to, source.data, from);
    }
  }
}

function blendPixel(target, to, source, from) {
  const sourceAlpha = source[from + 3] / 255;
  const targetAlpha = (target[to + 3] / 255) * (1 - sourceAlpha);
  const alpha = sourceAlpha + targetAlpha;
  if (alpha === 0) return;
  for (let c = 0; c < 3; c++) {
    target[to + c] = Math.round((source[from + c] * sourceAlpha + target[to + c] * targetAlpha) / alpha);
  }
  target[to + 3] = Math.round(alpha * 255);
}

// 透明な所がないか。
export function isOpaque(image) {
  for (let i = 3; i < image.data.length; i += 4) {
    if (image.data[i] < 255) return false;
  }
  return true;
}

// 絵のある画素が、中心からどこまで届くか。画像の幅に対する割合で返す(0.5 = 辺に接する円)。
// 薄い影は数えない(アルファ50%以上だけを見る)。何も描かれていなければ 0。
export function contentRadius(image) {
  const center = image.width / 2;
  let farthest = 0;
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      if (image.data[(y * image.width + x) * 4 + 3] < 128) continue;
      const dx = Math.max(Math.abs(x - center), Math.abs(x + 1 - center));
      const dy = Math.max(Math.abs(y - center), Math.abs(y + 1 - center));
      farthest = Math.max(farthest, Math.hypot(dx, dy));
    }
  }
  return farthest / image.width;
}
