// 選んだアイコンを、Web・PWA・iOS・Android用の大きさで書き出す。
// 大きさと安全範囲の根拠は references/platforms.md にある。

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { readNumber, readText, run, UserError, writeOutputs } from './lib/cli.mjs';
import { inspect } from './lib/inspect.mjs';
import { encodeIco, encodePng } from './lib/png.mjs';
import { foregroundRadius, openSource } from './lib/source.mjs';

const TARGETS = ['web', 'pwa', 'ios', 'android'];

const USAGE = `使い方: node scripts/export.mjs <入力.svg|.json> --out <出力フォルダ> [オプション]
  --targets <一覧>    ${TARGETS.join(',')} から選ぶ(標準は全部)
  --corner <%>        faviconとPWA用の角丸の半径。0で四角、50で円(標準 22)
  --base-path <パス>  記述例に書く、公開時のフォルダ(標準 /)
  --dry-run           何も書かずに、書くファイルの一覧だけを出す
  --force             出力先にファイルがあっても上書きする`;

const OPTIONS = {
  out: { type: 'string' },
  targets: { type: 'string', default: TARGETS.join(',') },
  corner: { type: 'string', default: '22' },
  'base-path': { type: 'string', default: '/' },
  'dry-run': { type: 'boolean', default: false },
  force: { type: 'boolean', default: false },
};

// maskable: 中心から幅の40%までが安全範囲(直径80%の円)
const MASKABLE_SAFE_RADIUS = 0.4;

// アダプティブアイコン: 108dpの層のうち、見えるのは中央の72dp、必ず見えるのは直径66dpの円
const ADAPTIVE = { layer: 108, visible: 72, safe: 66, smallestLogo: 48 };
const ANDROID_DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

// 書き出し先ごとの一覧。make は中身を作る関数で、書くと決まってから呼ぶ。
const PLANS = {
  web: ({ source, corner, basePath }) => [
    // ブラウザのタブでは16〜32pxで出るので、簡略版があればそちらを使う
    { path: 'web/favicon.svg', make: () => source.toSvg({ small: source.hasSmall, corner }) },
    { path: 'web/favicon.ico', make: () => encodeIco([16, 32, 48].map((size) => source.draw({ size, corner }))) },
    { path: 'web/apple-touch-icon.png', make: () => encodePng(source.draw({ size: 180 }), { alpha: false }) },
    { path: 'snippet-head.html', make: () => headSnippet(basePath) },
  ],

  pwa: ({ source, corner, basePath, radius }) => [
    { path: 'web/icon-192.png', make: () => encodePng(source.draw({ size: 192, corner })) },
    { path: 'web/icon-512.png', make: () => encodePng(source.draw({ size: 512, corner })) },
    {
      path: 'web/icon-maskable-512.png',
      make: () => encodePng(source.draw({ size: 512, scale: Math.min(1, MASKABLE_SAFE_RADIUS / radius) }), { alpha: false }),
    },
    { path: 'snippet-manifest.json', make: () => manifestSnippet(basePath) },
  ],

  ios: ({ source }) => [{ path: 'ios/icon-1024.png', make: () => encodePng(source.draw({ size: 1024 }), { alpha: false }) }],

  android: ({ source, radius }) => {
    const { layer, visible, safe, smallestLogo } = ADAPTIVE;
    const scale = Math.min(visible / layer, safe / 2 / layer / radius);
    if (radius * scale * layer * 2 < smallestLogo) {
      console.log(`注意: Androidの前景が${smallestLogo}dpより小さくなります。前景を大きくすると見やすくなります。`);
    }
    const layerFile = (density, name) => ({
      path: `android/res/mipmap-${density}/ic_launcher_${name}.png`,
      make: () => encodePng(source.draw({ size: layer * ANDROID_DENSITIES[density], layer: name, scale }), { alpha: name === 'foreground' }),
    });
    return [
      { path: 'android/play-store-512.png', make: () => encodePng(source.draw({ size: 512 })) },
      { path: 'android/res/mipmap-anydpi-v26/ic_launcher.xml', make: () => ADAPTIVE_ICON_XML },
      ...Object.keys(ANDROID_DENSITIES).flatMap((density) => [layerFile(density, 'foreground'), layerFile(density, 'background')]),
    ];
  },
};

const ADAPTIVE_ICON_XML = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
`;

function headSnippet(basePath) {
  return `<link rel="icon" href="${basePath}favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" href="${basePath}favicon.svg" sizes="any" type="image/svg+xml">
<link rel="apple-touch-icon" href="${basePath}apple-touch-icon.png">
`;
}

function manifestSnippet(basePath) {
  const icon = (file, size, extra) => ({ src: basePath + file, sizes: `${size}x${size}`, type: 'image/png', ...extra });
  const icons = [icon('icon-192.png', 192), icon('icon-512.png', 512), icon('icon-maskable-512.png', 512, { purpose: 'maskable' })];
  return `${JSON.stringify({ icons }, null, 2)}\n`;
}

function readTargets(text) {
  const targets = text.split(',').map((target) => target.trim());
  const unknown = targets.find((target) => !TARGETS.includes(target));
  if (unknown !== undefined) throw new UserError(`--targets の「${unknown}」が分かりません`, `${TARGETS.join(' / ')} をカンマ区切りで指定してください。`);
  return targets;
}

await run(USAGE, OPTIONS, async (values, [input]) => {
  if (!input || !values.out) throw new UserError('入力か --out がありません', USAGE);
  const targets = readTargets(values.targets);
  const corner = readNumber(values.corner, 'corner', { min: 0, max: 50 });
  const basePath = values['base-path'].replace(/\/*$/, '/');

  const source = await openSource(input);
  const errors = inspect(readText(input), source).filter((problem) => problem.level === 'error');
  if (errors.length > 0) {
    throw new UserError(`検査に合格していません:\n  ${errors.map((problem) => problem.message).join('\n  ')}`, 'node scripts/check.mjs で内容を確かめ、直してから書き出してください。');
  }

  const plan = { source, corner, basePath, radius: foregroundRadius(source) };
  const files = targets.flatMap((target) => PLANS[target](plan));
  for (const file of files) file.path = join(values.out, file.path);

  if (values['dry-run']) {
    console.log('書き出す予定のファイル(まだ何も書いていません):');
    for (const { path } of files) console.log(`  ${existsSync(path) ? '上書き' : '新規　'} ${path}`);
    return;
  }
  writeOutputs(files.map(({ path, make }) => ({ path, data: make() })), { force: values.force });
  console.log(`書き出しました:\n  ${files.map((file) => file.path).join('\n  ')}`);
  if (targets.includes('web')) console.log(`\nHTMLの <head> に入れる例:\n${headSnippet(basePath).trimEnd()}`);
  if (targets.includes('pwa')) console.log(`\nmanifest に入れる例:\n${manifestSnippet(basePath).trimEnd()}`);
});
