// SVGの文字列から、タグの木を作る小さな読み取り器。
// 描画はしない。「どの要素が、文字列のどこからどこまでか」を調べるためだけに使う。

import { UserError } from './cli.mjs';

const MARKUP =
  /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<![^>]*>|<\/?[^\s<>/!?][^<>"']*(?:(?:"[^"]*"|'[^']*')[^<>"']*)*>/g;
const ATTRIBUTE = /([^\s=/<>"']+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

// 戻り値の elements は、出てきた順の要素の一覧。root は一番外側の要素。
// 各要素: { name, attrs, start, openEnd, closeStart, end, parent, children }
export function parseXml(text) {
  const elements = [];
  let current = null;
  let root = null;
  for (const match of text.matchAll(MARKUP)) {
    const tag = match[0];
    if (tag.startsWith('<!') || tag.startsWith('<?')) continue;
    if (tag.startsWith('</')) {
      const name = tag.slice(2, -1).trim();
      if (current?.name !== name) throw brokenTag(text, match.index, `</${name}> に対応する開始タグがありません`);
      current.closeStart = match.index;
      current.end = match.index + tag.length;
      current = current.parent;
      continue;
    }
    const element = readOpenTag(tag, match.index, current);
    elements.push(element);
    if (current) current.children.push(element);
    else if (!root) root = element;
    else throw brokenTag(text, match.index, '一番外側の要素が2つあります');
    if (!tag.endsWith('/>')) current = element;
  }
  if (current) throw brokenTag(text, current.start, `<${current.name}> が閉じられていません`);
  if (root?.name !== 'svg') throw new UserError('SVGとして読めません', '一番外側が <svg> … </svg> になっているか確かめてください。');
  return { root, elements };
}

function readOpenTag(tag, start, parent) {
  const end = start + tag.length;
  const [, name] = /^<([^\s/>]+)/.exec(tag);
  const attrs = {};
  for (const [, key, double, single] of tag.matchAll(ATTRIBUTE)) attrs[key] = double ?? single;
  // 自己終了タグ(<path/>)は、閉じタグの位置を自分の終わりと同じにしておく
  return { name, attrs, start, openEnd: end, closeStart: end, end, parent, children: [] };
}

function brokenTag(text, index, message) {
  const line = text.slice(0, index).split('\n').length;
  return new UserError(`SVGの${line}行目: ${message}`, 'タグの開始と終了の組を直してください。');
}
