/** Polish labels of the interactive reference: Scalar has no Polish of its own. Missing ones stay English. */
export const scalarTexts = {
  common: {
    description: "Opis",
    httpMethod: "Metoda HTTP",
    path: "Ścieżka",
    copyDefault: "Kopiuj wartość domyślną",
    copyExample: "Kopiuj przykład",
  },
  search: {
    label: "Szukaj",
    inputLabel: "Wpisz, czego szukasz",
    open: "Otwórz wyszukiwanie",
    placeholder: "Szukaj w API…",
    control: "Control",
    command: "Command",
    clear: "Wyczyść",
    noResults: "Brak wyników",
    indexing: "Przygotowuję wyszukiwanie…",
    keyboardShortcut: "Skrót klawiszowy:",
    results: "Wyniki wyszukiwania",
    navigate: "Wybór",
    select: "Otwórz",
    instructions: "Strzałki w górę i w dół wybierają wynik, Enter go otwiera",
    entryHeading: "Nagłówek",
    entryOperation: "Operacja",
    entryTag: "Grupa",
    entryTagGroup: "Grupa",
  },
  navigation: {
    introduction: "Wprowadzenie",
    closeGroup: "Zwiń grupę",
    closeMenu: "Zamknij menu",
    openGroup: "Rozwiń grupę",
    openMenu: "Otwórz menu",
    operations: "Operacje",
    endpoints: "Operacje: {name}",
    showAllEndpoints: "Pokaż wszystkie operacje: {name}",
    sidebarFor: "Menu: {name}",
    mainContent: "Opis API: {name}",
    collapsed: "Zwinięte",
  },
  server: { label: "Adres API", select: "Wybierz adres" },
  clientLibraries: {
    heading: "Język przykładów",
    more: "Więcej",
    selectAll: "Wybierz z całej listy",
    searchLabel: "Szukaj języka",
    changeClient: "Zmień język przykładu",
  },
  operation: {
    body: "Treść",
    headers: "Nagłówki",
    pathParameters: "Parametry w ścieżce",
    queryParameters: "Parametry w zapytaniu",
    request: "Żądanie",
    requestExample: "Przykład żądania",
    requestBody: "Treść żądania",
    responses: "Odpowiedzi",
    codeSample: "Przykład kodu",
    codeSampleUnavailable: "Brak przykładu kodu.",
    selectedContentType: "Typ treści",
  },
  response: {
    exampleResponses: "Przykładowe odpowiedzi",
    noBody: "Bez treści",
    showSchema: "Pokaż schemat",
    status: "Status",
  },
  schema: {
    example: "Przykład",
    examples: "Przykłady",
    default: "Domyślnie",
    schema: "Schemat",
    emptyObject: "Pusty obiekt",
    showAdditionalProperties: "Pokaż pozostałe pola",
    showOneMoreProperty: "Pokaż jeszcze 1 pole",
    showMoreProperties: "Pokaż więcej pól ({count})",
    forName: "– {name}",
    showSchemaDetails: "Pokaż szczegóły schematu",
    requiredProperties: "Wymagane pola: {names}",
    oneOf: "Jedno z",
    anyOf: "Co najmniej jedno z",
    allOf: "Wszystkie",
    not: "Nie",
    variants: "Warianty",
    propertyCount: "Pola: {count}",
    unknownType: "nieznany typ",
    additionalProperties: "dodatkowe pola",
    deprecated: "wycofane",
    enum: "jedna z wartości",
    format: "Format",
    greaterThan: "większe niż",
    lessThan: "mniejsze niż",
    max: "maks.",
    min: "min.",
    maxLength: "maks. długość",
    minLength: "min. długość",
    pattern: "Wzorzec",
    copyPattern: "Kopiuj wzorzec",
    required: "wymagane",
    hideValues: "Ukryj wartości",
    showAllValues: "Pokaż wszystkie wartości",
    type: "Typ",
    unique: "bez powtórzeń",
    nullable: "może być null",
    readOnly: "tylko do odczytu",
    writeOnly: "tylko do zapisu",
    const: "stała wartość",
    multipleOf: "wielokrotność",
    recursive: "rekurencyjne",
    values: "wartości",
    typeInteger: "Liczby całkowite.",
    formatDate: "data według RFC 3339, np. 2017-07-21",
    formatDateTime: "data i godzina według RFC 3339, np. 2017-07-21T17:32:28Z",
  },
  download: { openapi: "Pobierz dokument OpenAPI", asFormat: "{label} jako {format}" },
  models: { label: "Schematy" },
  actions: {
    copied: "Skopiowano",
    copyLink: "Kopiuj link",
    copyLinkTo: "Kopiuj link: {name}",
    copyToClipboard: "Kopiuj link do schowka",
    copyAsMarkdown: "Kopiuj jako Markdown",
    copyEndpointUrl: "Kopiuj adres operacji",
    copyEndpointUrlFailed: "Nie udało się skopiować adresu operacji",
    copyMarkdownFailed: "Nie udało się skopiować Markdownu",
    preparingMarkdown: "Przygotowuję Markdown…",
    showMore: "Pokaż więcej",
  },
  authentication: {
    title: "Klucz API",
    apiKey: "Klucz API",
    apiKeyHeader: "Wyślij klucz API w nagłówku „{name}”.",
    required: "Wymaga klucza",
    requires: "Wymaga",
    detailsRequired: "Wymaga klucza API",
  },
  footer: { poweredByScalar: "Działa na Scalar" },
};

/** Labels written into the code of Scalar, outside its translations. */
const fixedTexts: Record<string, string> = {
  "Copied to the clipboard": "Skopiowano do schowka",
  Copy: "Kopiuj",
  Copied: "Skopiowano",
  "Copy code": "Kopiuj kod",
  "Code sample": "Przykład kodu",
  "Clear Search": "Wyczyść wyszukiwanie",
  "Close modal": "Zamknij okno",
  // Between the names of types: "array of object", "string or null".
  "array of": "tablica:",
  or: "lub",
  "No results found": "Brak wyników",
};

export function translateFixedText(text: string): string {
  const trimmed = text.trim();
  if (Object.hasOwn(fixedTexts, trimmed)) return text.replace(trimmed, fixedTexts[trimmed]);
  // The language of a sample and the shortcut of the notifications differ.
  return text.replace(/^Copy (.+) code$/, "Kopiuj kod ($1)").replace(/^Notifications (\S+)$/, "Powiadomienia $1");
}

/** Translates the fixed labels under `root`, now and whenever Scalar adds or changes one. */
export function watchFixedTexts(root: HTMLElement) {
  const translate = (node: Node) => {
    if (node instanceof Text) {
      // Code samples and descriptions are not labels.
      if (node.parentElement?.closest("pre, code, .markdown")) return;
      const translated = translateFixedText(node.data);
      if (translated !== node.data) node.data = translated;
    } else if (node instanceof Element) {
      const label = node.getAttribute("aria-label");
      if (label && translateFixedText(label) !== label) node.setAttribute("aria-label", translateFixedText(label));
      node.childNodes.forEach(translate);
    }
  };
  translate(root);
  new MutationObserver((records) => {
    for (const { type, target, addedNodes } of records)
      if (type === "childList") addedNodes.forEach(translate);
      else translate(target);
  }).observe(root, { subtree: true, childList: true, characterData: true, attributeFilter: ["aria-label"] });
}
