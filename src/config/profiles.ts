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
