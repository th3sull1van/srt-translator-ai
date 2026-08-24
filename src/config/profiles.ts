export const STYLES = ["Natural","Equilibrado","Literal","Cinematográfico","Informal","Formal"] as const;
export const PRIORITIES = ["Fidelidade","Naturalidade","Equilíbrio"] as const;
export const DEFAULT_PROFILE = {
  style: "Equilibrado",
  formality: "Neutro",
  literalness: "Equilibrado",
  naturalness: "Alta",
  subtitleConcision: true,
  priority: "Equilíbrio" as const,
};

// These ARE domain values (persisted in DB + sent to the LLM prompt).
// The list above stays stable in Portuguese; only the UI label is localized.
// Map each value to a dictionary key so components can render `t(key)`.
const STYLE_SLUG: Record<string, string> = {
  Natural: "natural",
  Equilibrado: "equilibrado",
  Literal: "literal",
  "Cinematográfico": "cinematografico",
  Informal: "informal",
  Formal: "formal",
};
const PRIORITY_SLUG: Record<string, string> = {
  Fidelidade: "fidelidade",
  Naturalidade: "naturalidade",
  Equilíbrio: "equilibrio",
};

/** Return the i18n key for a style value, or "" if the value is not a known style. */
export function styleLabelKey(value: string): string {
  const slug = STYLE_SLUG[value];
  return slug ? `translation.start.styles.${slug}` : "";
}

/** Return the i18n key for a priority value, or "" if the value is not a known priority. */
export function priorityLabelKey(value: string): string {
  const slug = PRIORITY_SLUG[value];
  return slug ? `translation.start.priorities.${slug}` : "";
}
