// コマンドラインの共通処理: 引数の解釈、エラー表示、ファイルの読み書き。
// このskillでファイルを書くのは、このファイルの writeOutputs だけ。

import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';

// 使う人が直せる失敗。原因(message)と直し方(fix)を必ず組にする。
export class UserError extends Error {
  constructor(message, fix) {
    super(message);
    this.fix = fix;
  }
}

// main を実行し、失敗を「原因」と「直し方」の形で表示する。
export async function run(usage, options, main) {
  try {
    const { values, positionals } = readArgs(usage, options);
    if (values.help) {
      console.log(usage);
      return;
    }
    await main(values, positionals);
  } catch (error) {
    if (error instanceof UserError) {
      console.error(`エラー: ${error.message}\n直し方: ${error.fix}`);
    } else {
      console.error(`想定外のエラー: ${error.stack ?? error}`);
      console.error('直し方: 上の内容はスクリプト側の不具合の可能性があります。入力ファイルを減らして再現するか確かめてください。');
    }
    process.exitCode = 1;
  }
}

function readArgs(usage, options) {
  try {
    return parseArgs({
      options: { ...options, help: { type: 'boolean', short: 'h' } },
      allowPositionals: true,
    });
  } catch (error) {
    throw new UserError(`引数を解釈できません(${error.message})`, `使い方に合わせてください。\n${usage}`);
  }
}

export function readNumber(text, name, { min, max, integer = false }) {
  const value = Number(text);
  const ok = text !== '' && Number.isFinite(value) && value >= min && value <= max && (!integer || Number.isInteger(value));
  if (!ok) {
    throw new UserError(`--${name} の値「${text}」が正しくありません`, `${min}から${max}までの${integer ? '整数' : '数'}を指定してください。`);
  }
  return value;
}

export function readText(path) {
  if (!existsSync(path) || !statSync(path).isFile()) {
    throw new UserError(`入力ファイルが見つかりません: ${path}`, 'パスを確かめてください。相対パスは、今いるフォルダが基準です。');
  }
  return readFileSync(path, 'utf8');
}

// files は [{ path, data }]。先に全部の行き先を調べ、1つでも問題があれば何も書かない。
export function writeOutputs(files, { force = false } = {}) {
  const existing = files.filter((file) => existsSync(file.path)).map((file) => file.path);
  if (existing.length > 0 && !force) {
    throw new UserError(
      `すでにあるファイルを上書きしようとしました:\n  ${existing.join('\n  ')}`,
      '別の出力先を指定するか、上書きしてよいと確認できたら --force を付けてください。',
    );
  }
  for (const file of files) {
    try {
      mkdirSync(dirname(resolve(file.path)), { recursive: true });
      writeFileSync(file.path, file.data);
    } catch (error) {
      throw new UserError(`書き込めません: ${file.path}(${error.code})`, '出力先のフォルダに書き込めるか、空き容量があるかを確かめてください。');
    }
  }
}
