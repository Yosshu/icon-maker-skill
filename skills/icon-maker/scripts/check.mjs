// 元データを検査する。直すべき問題が1つでもあれば、終了コード1で終わる。

import { readText, run, UserError } from './lib/cli.mjs';
import { inspect } from './lib/inspect.mjs';
import { openSource } from './lib/source.mjs';

const USAGE = `使い方: node scripts/check.mjs <入力.svg|.json> [<入力2> …]
  絵文字、文字の要素、外部参照、viewBoxの不備、層の分け方、前景の大きさを調べる`;

await run(USAGE, {}, async (values, inputs) => {
  if (inputs.length === 0) throw new UserError('入力がありません', USAGE);
  for (const input of inputs) {
    const problems = await inspectFile(input);
    const errors = problems.filter((problem) => problem.level === 'error');
    console.log(`${errors.length > 0 ? '不合格' : '合格'}: ${input}`);
    for (const { level, message, fix } of problems) {
      console.log(`  [${level === 'error' ? '要修正' : '注意'}] ${message}\n    直し方: ${fix}`);
    }
    if (errors.length > 0) process.exitCode = 1;
  }
});

// 読み込みの段階で失敗したものも、問題の1つとして並べる。
async function inspectFile(input) {
  try {
    return inspect(readText(input), await openSource(input));
  } catch (error) {
    if (!(error instanceof UserError)) throw error;
    return [{ level: 'error', message: error.message, fix: error.fix }];
  }
}
