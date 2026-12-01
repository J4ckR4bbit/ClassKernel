// Finding a tool on the tools website's front page by what it's about, apart
// from the view so it can be tested in Node.

/**
 * Lower case, with accents and sub- and superscripts folded to plain letters,
 * so "ek" finds "Eₖ(max)", "e0" finds "E°" and "naive" would find "naïve".
 */
export function fold(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/°/g, "0")
    .toLowerCase();
}

interface Findable {
  name: string;
  tagline: string;
  description: string;
}

/**
 * The groups with only the tools that match every word typed, in the name,
 * the tagline, the description or the group's name; a group with none left
 * is dropped. Nothing typed gives the groups back as they are.
 */
export function findTools<T extends Findable, G extends { name: string; tools: T[] }>(groups: G[], query: string): G[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return groups;
  return groups
    .map((g) => ({
      ...g,
      tools: g.tools.filter((t) => {
        const text = fold(`${t.name} ${t.tagline} ${t.description} ${g.name}`);
        return words.every((w) => text.includes(w));
      }),
    }))
    .filter((g) => g.tools.length > 0);
}
