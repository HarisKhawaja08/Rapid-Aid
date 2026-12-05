const categories: Record<string, string> = {
  medical: "Medical emergency", fire: "Fire fighting", collapse: "Structure collapse",
  security: "Crime scene", accident: "Road accident", flood: "Flood", wild_animal: "Wild animal attack",
};

export function categoryLabel(category: string) {
  return categories[category] ?? category.replaceAll("_", " ");
}

export function dateTime(value: string) {
  return new Date(value.endsWith("Z") || /[+-]\d\d:\d\d$/.test(value) ? value : `${value}Z`).toLocaleString();
}
