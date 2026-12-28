import type { HLJSApi, Language, Mode } from 'highlight.js'

// Xenith for highlight.js, after the Neovim syntax file of the language.
export default function xenith(hljs: HLJSApi): Language {
  const keywords = {
    keyword: 'let mut export const external async struct enum function fn if else match for while in return panic await skip stop try catch grab from as',
    literal: 'true false null None Some Pass Fail',
    built_in: 'echo len map filter flat_map range find contains append remove json_encode json_decode',
  }
  const type: Mode = { scope: 'type', match: /\b(?:i32|i64|float|string|bytes|bool|list|tuple|[A-Z]\w*[a-z]\w*)\b/ }
  const number: Mode = { scope: 'number', match: /\b\d+(?:\.\d+)?(?:i32|i64)?\b/ }
  const call: Mode = { scope: 'title.function', match: /\b[a-z_]\w*(?=\s*(?:<[\w<>, ]*>)?\()/, keywords }
  const field: Mode = { scope: 'attr', match: /\b[a-z_]\w*(?=:)/ }
  const value: Mode = { scope: 'subst', begin: /\{/, end: /\}/, keywords, contains: [number] }
  const text: Mode = { scope: 'string', begin: '"', end: '"', contains: [{ match: /\\./ }, { match: /\{\{|\}\}/ }, value] }

  return {
    name: 'Xenith',
    aliases: ['xen'],
    keywords,
    contains: [hljs.COMMENT('#', '$'), text, { scope: 'literal', match: /\b(?:None|Some|Pass|Fail)\b/ }, type, number, field, call],
  }
}
