/** Code without comments and with emptied strings, so that a pattern sees code only. */
const bare = (code) =>
  code.replace(
    /\/\*[\s\S]*?\*\/|(?<![:'"\w])\/\/[^\n]*|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/g,
    (part) => (part.startsWith("/") ? "" : "''"),
  );

const NEWER_THAN_74 = {
  "named argument": /[(,]\s*[a-z_]\w*\s*:(?!:)/i,
  enum: /\benum\s+\w+\s*[:{]/,
  readonly: /\breadonly\b/,
  match: /\bmatch\s*\(/,
  "nullsafe operator": /\?->/,
  "union type": /(?<!catch\s*)[(,]\s*\??\w+\s*\|\s*\w+\s+\$|\)\s*:\s*\w+\s*\|/,
  attribute: /#\[/,
  "promoted constructor property": /__construct\s*\([^)]*\b(?:public|private|protected)\b/,
  "catch without a variable": /catch\s*\(\s*[\w\\|\s]+\)/,
  "function added in 8.0 or later":
    /\b(?:str_contains|str_starts_with|str_ends_with|array_is_list|array_find|json_validate)\s*\(/,
  "first-class callable": /\(\s*\.\.\.\s*\)/,
};

/** Names of the PHP features in the code that PHP 7.4 does not have. */
export const newerThanPhp74 = (code) =>
  Object.entries(NEWER_THAN_74)
    .filter(([, pattern]) => pattern.test(bare(code)))
    .map(([name]) => name);
