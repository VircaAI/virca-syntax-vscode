// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 WhaTap Labs
// Tokenizes the samples with the grammars in ../syntaxes (vscode-textmate + vscode-oniguruma,
// the engine VS Code uses) and checks scopes. Usage: node test/run.js [dump <scope> <file>]
// Set VIRCA_BOOK to also check another .book file (e.g. a library book of VIRCA open).
const fs = require('fs'), path = require('path');
const vt = require('vscode-textmate'), onig = require('vscode-oniguruma');
const SYN = path.join(__dirname, '..', 'syntaxes');
const S = (f) => path.join(__dirname, '..', 'samples', f);
const FILES = {
  'source.actionbook': 'actionbook',
  'source.actionflow': 'actionflow',
  'text.html.markdown.actionpage': 'actionpage',
};

// [grammar scope, file, token text (first occurrence), expected scope part ("!x" = must not contain x)]
const CHECKS = [
  ['source.actionbook', S('example.book'), '/**', 'comment.block.documentation'],
  ['source.actionbook', S('example.book'), '@name', 'keyword.other.documentation'],
  ['source.actionbook', S('example.book'), 'import', 'keyword.other.import'],
  ['source.actionbook', S('example.book'), 'ACTION', 'keyword.control.block'],
  ['source.actionbook', S('example.book'), 'STEP', 'keyword.control.block'],
  ['source.actionbook', S('example.book'), 'lock', 'variable.parameter.step-option'],
  ['source.actionbook', S('example.book'), 'wait', 'variable.parameter.step-option'],
  ['source.actionbook', S('example.book'), 'timeout', 'variable.parameter.step-option'],
  ['source.actionbook', S('example.book'), 'let', 'storage.type'],
  ['source.actionbook', S('example.book'), 'param', 'support.function.builtin'],
  ['source.actionbook', S('example.book'), 'disk_used_pct', 'entity.name.function'],
  ['source.actionbook', S('example.book'), '// from os_basic', 'comment.line'],
  ['source.actionbook', S('example.book'), '"""', 'string.quoted.triple'],
  ['source.actionbook', S('example.book'), '\\"', 'constant.character.escape'],
  ['source.actionbook', S('example.book'), '>=', 'keyword.operator.comparison'],
  ['source.actionbook', S('example.book'), '90', 'constant.numeric'],
  ['source.actionbook', S('example.book'), '!', 'keyword.operator.logical'],
  ['source.actionbook', S('example.book'), 'ROLLBACK', 'keyword.control.block'],
  ['source.actionbook', S('example.book'), 'null', 'constant.language.null'],
  ['source.actionbook', S('example.book'), 'true', 'constant.language.boolean'],
  ['source.actionbook', S('example.book'), 'this', 'variable.language'],
  ['source.actionflow', S('example.flow'), 'book_start', 'support.function.builtin.actionflow'],
  ['source.actionflow', S('example.flow'), 'book_wait', 'support.function.builtin.actionflow'],
  ['source.actionflow', S('example.flow'), 'book_status', 'support.function.builtin.actionflow'],
  ['source.actionflow', S('example.flow'), 'arr_add', 'support.function.builtin.actionflow'],
  ['source.actionflow', S('example.flow'), 'for', 'keyword.control.actionflow'],
  ['source.actionbook', S('example.flow'), 'book_start', '!support.function.builtin'],
  ['text.html.markdown.actionpage', S('example.page'), '{%@', 'keyword.control.directive'],
  ['text.html.markdown.actionpage', S('example.page'), '@name', 'storage.type.annotation'],
  ['text.html.markdown.actionpage', S('example.page'), 'host_disk_review', 'string.unquoted.directive-value'],
  ['text.html.markdown.actionpage', S('example.page'), '// SPDX-License-Identifier: Apache-2.0', 'comment.line'],
  ['text.html.markdown.actionpage', S('example.page'), 'let', 'storage.type.actionbook'],
  ['text.html.markdown.actionpage', S('example.page'), 'query', 'support.function.page'],
  ['text.html.markdown.actionpage', S('example.page'), 'has %} inside string', 'string.quoted.double.actionbook'],
  ['text.html.markdown.actionpage', S('example.page'), 'Disk Review —', 'markup.heading'],
  ['text.html.markdown.actionpage', S('example.page'), '{%=', 'keyword.control.template'],
  ['text.html.markdown.actionpage', S('example.page'), 'oname', 'source.actionbook.embedded'],
  ['text.html.markdown.actionpage', S('example.page'), '**bold**', 'markup.bold'],
  ['text.html.markdown.actionpage', S('example.page'), '[!WARNING]', 'keyword.other.alert'],
  ['text.html.markdown.actionpage', S('example.page'), 'fmt', 'support.function.page'],
  ['text.html.markdown.actionpage', S('example.page'), 'for', 'keyword.control.actionbook'],
  ['text.html.markdown.actionpage', S('example.page'), '|', 'punctuation.separator.table'],
  ['text.html.markdown.actionpage', S('example.page'), '`{% not code %}`', 'markup.inline.raw'],
  ['text.html.markdown.actionpage', S('example.page'), '\\{%', 'constant.character.escape'],
  ['text.html.markdown.actionpage', S('example.page'), '{"v":1, "x": "{% not code %}"}', 'markup.raw.block'],
  ['text.html.markdown.actionpage', S('example.page'), '***', 'meta.separator'],
  ['text.html.markdown.actionpage', S('example.page'), 'table', 'support.function.page'],
  ['text.html.markdown.actionpage', S('example.page'), 'callout', 'support.function.page'],
  ['text.html.markdown.actionpage', S('example.page'), '-', 'punctuation.definition.list'],
  ['text.html.markdown.actionpage', S('example.page'), 'report', 'entity.name.function.actionpage'],
  ['text.html.markdown.actionpage', S('example.page'), 'report', '!support.function.builtin'],
];
if (process.env.VIRCA_BOOK) {
  for (const [t, s] of [['ACTION', 'keyword.control.block'], ['STEP', 'keyword.control.block'], ['import', 'keyword.other.import'],
    ['report', 'support.function.builtin'], ['@name', 'keyword.other.documentation'], ['// SPDX-License-Identifier: Apache-2.0', 'comment.line']])
    CHECKS.push(['source.actionbook', process.env.VIRCA_BOOK, t, s]);
}

async function registry() {
  await onig.loadWASM(fs.readFileSync(require.resolve('vscode-oniguruma/release/onig.wasm')).buffer);
  return new vt.Registry({
    onigLib: Promise.resolve({ createOnigScanner: (p) => new onig.OnigScanner(p), createOnigString: (s) => new onig.OnigString(s) }),
    loadGrammar: async (sc) => FILES[sc] && vt.parseRawGrammar(fs.readFileSync(path.join(SYN, FILES[sc] + '.tmLanguage.json'), 'utf8'), 'x.json'),
  });
}

async function tokens(reg, scope, file) {
  const g = await reg.loadGrammar(scope);
  let st = vt.INITIAL;
  const out = [];
  fs.readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
    const r = g.tokenizeLine(line, st);
    st = r.ruleStack;
    for (const t of r.tokens) {
      const text = line.slice(t.startIndex, t.endIndex);
      if (text.trim()) out.push({ line: i + 1, text, trimmed: text.trim(), scopes: t.scopes.join(' ') });
    }
  });
  return out;
}

(async () => {
  const reg = await registry();
  if (process.argv[2] === 'dump') {
    for (const t of await tokens(reg, process.argv[3], process.argv[4])) console.log(String(t.line).padStart(3), JSON.stringify(t.text).padEnd(30), t.scopes);
    return;
  }
  const cache = {};
  let fail = 0;
  for (const [scope, file, want, part] of CHECKS) {
    const key = scope + file;
    cache[key] = cache[key] || (await tokens(reg, scope, file));
    const hit = cache[key].find((t) => t.trimmed === want);
    const ok = !!hit && (part.startsWith('!') ? !hit.scopes.includes(part.slice(1)) : hit.scopes.includes(part));
    if (!ok) fail++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${path.basename(file).padEnd(16)} ${JSON.stringify(want).padEnd(26)} ${part.padEnd(36)} ${hit ? hit.line + ' [' + hit.scopes + ']' : '(not found)'}`);
  }
  console.log(fail ? `${fail} failed` : 'all passed');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
