/** Code is navy in the light and the dark mode, so this is the only syntax theme. */
const scopes = {
  "#f2f5ff": ["variable", "meta.definition.variable", "support.variable", "punctuation", "meta.brace"],
  "#8f9cc9": ["comment", "punctuation.definition.comment"],
  "#8fb0ff": ["keyword", "storage", "keyword.operator", "variable.language", "support.type", "keyword.other.php"],
  "#8aea92": ["string", "punctuation.definition.string", "string.template"],
  "#ffc98a": ["constant.numeric", "constant.language", "variable.other.constant"],
  "#a5e6ff": ["entity.name.function", "support.function", "entity.name.type", "entity.name.class", "support.class"],
  "#ced8fa": ["meta.object-literal.key", "support.type.property-name", "variable.other.property"],
};

export const codeTheme = {
  name: "paycadoo",
  type: "dark",
  colors: { "editor.background": "#0a1440", "editor.foreground": "#f2f5ff" },
  settings: Object.entries(scopes).map(([foreground, scope]) => ({ scope, settings: { foreground } })),
};
