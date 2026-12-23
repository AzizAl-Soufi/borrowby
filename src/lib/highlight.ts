export type TokenKind = 'comment' | 'string' | 'number' | 'keyword' | 'type' | 'function';
export type Token = string | { kind: TokenKind; text: string };

// One capture group for each kind, in this order.
const KINDS: TokenKind[] = ['comment', 'string', 'number', 'keyword', 'type', 'function'];
const RUST = /(\/\/.*|\/\*[\s\S]*?\*\/)|(\bb?r#"[\s\S]*?(?:"#|$)|b?"(?:\\[\s\S]|[^"\\])*"?|'(?:\\.[^']*|[^'\\\n])')|\b(\d[\w]*(?:\.\d\w*)?)|\b(as|async|await|break|const|continue|crate|dyn|else|enum|extern|false|fn|for|if|impl|in|let|loop|match|mod|move|mut|pub|ref|return|self|Self|static|struct|super|trait|true|type|unsafe|use|where|while)\b|\b([iu](?:8|16|32|64|128|size)|f32|f64|bool|char|str|[A-Z]\w*)\b|\b([a-z_]\w*!?)(?=\s*[([{]|(?<=!))/g;

/** Splits Rust code into coloured tokens and plain text. Joined, they give the source back. */
export function highlight(source: string): Token[] {
  const tokens: Token[] = [];
  let at = 0;
  for (const match of source.matchAll(RUST)) {
    const kind = KINDS[match.slice(1).findIndex(group => group !== undefined)];
    if (match.index > at) tokens.push(source.slice(at, match.index));
    tokens.push({ kind, text: match[0] });
    at = match.index + match[0].length;
  }
  if (at < source.length) tokens.push(source.slice(at));
  return tokens;
}
