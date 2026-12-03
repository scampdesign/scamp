import type { ElementType } from './element';

/**
 * A class name's leading word tells the parser an element's type
 * (`text_a1b2` is text). A layer's name leads its class name, so a name
 * that starts with another type's word is escaped with the element's own.
 * see docs/notes/class-name-prefix.md
 */
const TYPE_WORD: Partial<Record<ElementType, string>> = {
  rectangle: 'rect',
  text: 'text',
  image: 'img',
  input: 'input',
};

const WORD_TYPE: ReadonlyMap<string, ElementType> = new Map(
  Object.entries(TYPE_WORD).map(([type, word]) => [word, type as ElementType])
);

/** A name's slug as it leads the class name, escaped when the parser would misread it. */
export const escapeNameSlug = (slug: string, type: ElementType): string => {
  const own = TYPE_WORD[type];
  if (own === undefined) return slug;
  const [first = '', second] = slug.split('_');
  const declared = WORD_TYPE.get(first);
  if (declared === undefined) return slug;
  // Another type's word misreads the type; our own word followed by a
  // type word would be stripped by `unescapeNamePrefix`.
  const ambiguous = declared !== type || (second !== undefined && WORD_TYPE.has(second));
  return ambiguous ? `${own}_${slug}` : slug;
};

/** The name a class prefix carries: undoes `escapeNameSlug`. */
export const unescapeNamePrefix = (prefix: string, type: ElementType): string => {
  const own = TYPE_WORD[type];
  if (own === undefined || !prefix.startsWith(`${own}_`)) return prefix;
  const rest = prefix.slice(own.length + 1);
  return WORD_TYPE.has(rest.split('_')[0] ?? '') ? rest : prefix;
};
