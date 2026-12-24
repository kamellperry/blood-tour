export const editor = { editor: true }

export function listing(text, file, language = 'blood') {
  return { language, lines: text.trimEnd().split('\n'), file }
}

export const shell = (text) => listing(text, null, 'shell')
export const table = (...rows) => ({ rows })

export function program(body, definitions = '', tests = '', namespace = 'tour') {
  const before = definitions ? definitions.trimEnd() + '\n\n' : ''
  const after = tests ? '\n' + tests.trimEnd() + '\n' : ''
  const lines = body
    .split('\n')
    .map((s) => s && '    ' + s)
    .join('\n')
  return `namespace ${namespace}

${before}pub fn main()
    needs { std.sys.Stdio }
    fails { std.sys.IoError }
{
${lines}
}
${after}`
}
