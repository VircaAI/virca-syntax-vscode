# VIRCA syntax for VS Code

Highlighting for the VIRCA languages:

| Language | Files | Grammar | Highlights |
|---|---|---|---|
| ActionBook | `.book` (`.act`) | `source.actionbook` | `/** @name = … */` header, `ACTION` / `STEP` / `ROLLBACK` (any case), `STEP` options (`lock`, `wait`, `nowait`, `timeout`), keywords, builtins, strings, `"""` text blocks, comments, operators |
| ActionFlow | `.flow` | `source.actionflow` | the ActionBook language; builtins add `book_start book_wait book_run book_status book_cancel` and drop `handoff inspect` |
| ActionPage | `.page` (`.actdoc`) | `text.html.markdown.actionpage` | Markdown (headings, lists, tables, quotes and `> [!WARNING]` alerts, hr, bold, italic, links); `{%@ … %}` header (`@key = value`, `//` comment lines); `{% … %}` and `{%= … %}` as embedded ActionBook; page functions `table chart value callout fmt md_escape print query`. A ```` ``` ```` fence at line start and inline `` `code` `` are left raw, `\{%` is a literal `{%`, and `%}` inside a string does not close a tag (the same rules as the page compiler) |

These grammars are the single source: `../virca-syntax-eclipse/build.sh` copies them, and the
Sublime and vim ports follow the same scopes. Builtin lists come from VIRCA open
`crates/actionbook/src/natives.rs` (`NATIVES`, `FLOW_NATIVES`, `FLOW_EXCLUDED`, `PAGE_EXCLUDED`) and
`crates/actionbook/src/page/`; update all four editors when they change.

## Install

```sh
npx @vscode/vsce package          # makes virca-syntax-<version>.vsix
code --install-extension virca-syntax-<version>.vsix
```

For a quick try without packaging, copy or link this folder to
`~/.vscode/extensions/whatap.virca-syntax-<version>` and reload the window.

## Test

```sh
npm install && npm test           # tokenizes samples/ with vscode-textmate and checks the scopes
node test/run.js dump text.html.markdown.actionpage samples/example.page   # print every token
```

License: Apache-2.0 (`SPDX-License-Identifier: Apache-2.0`).

## License

Copyright (c) 2026 WhaTap Labs. The copyright is held by WhaTap Labs.
Licensed under the Apache License 2.0; see [LICENSE](LICENSE) and [NOTICE](NOTICE).
