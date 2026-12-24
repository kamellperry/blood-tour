export const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')

const tokens = {
  blood:
    /(?<comment>\/\/[^\n]*)|(?<str>"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])')|(?<kw>\b(?:priv|pub|fn|let|if|else|is|namespace|needs|fails|fail|match|mut|move|for|while|in|return|struct|enum|test|assert|provide|with|fork|scope|all|race|race_ok|try|catch|break|continue|requires|ensures|impl|trait|type|const|defer|errdefer|layer|service|view|loop|linear|where|from)\b)|(?<ty>\?[A-Z]\w*|\b(?:[uif](?:8|16|32|64|128)|bool|str|[A-Z]\w*)\b)|(?<num>\b(?:true|false|(?:0x[\da-fA-F_]+|\d[\d_]*(?:\.\d+)?)(?:[uif]\d+)?)\b)|(?<call>\b[a-z_]\w*(?=\(|<[A-Za-z][^>\n]*>\())|(?<op>->|=>|\?\??|\.\.=?)/g,
  shell:
    /(?<call>^[\w-]+)|(?<kw>--?[\w-]+)|(?<str>"[^"\n]*"|https?:\/\/\S+)|(?<num>\b\d+(?:\.\d+)+\b)|(?<ty>\b[A-Z_]+\b)/gm,
  lua: /(?<call>\b\w+(?=\())|(?<str>"[^"\n]*")/g,
}

export function color(source, language = 'blood') {
  if (language === 'text') return esc(source)
  let html = ''
  let pos = 0
  for (const match of source.matchAll(tokens[language])) {
    const kind = Object.keys(match.groups).find((key) => match.groups[key] !== undefined)
    const text =
      kind === 'str' && language !== 'lua'
        ? match[0].replace(/\\(?:u\{[\da-fA-F]+\}|.)|\$(?:\$|\w+|\{[^}]*\})|[<>&"]/g, (part) =>
            part.length === 1 ? esc(part) : '<span class="escape">' + esc(part) + '</span>',
          )
        : esc(match[0])
    html += esc(source.slice(pos, match.index)) + '<span class="' + kind + '">' + text + '</span>'
    pos = match.index + match[0].length
  }
  return html + esc(source.slice(pos))
}
