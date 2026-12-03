import { describe, it, expect } from 'vitest';
import { escapeNameSlug, unescapeNamePrefix } from '@lib/classPrefix';
import { generateCode } from '@lib/generateCode';
import { parseCode } from '@lib/parseCode';
import { DEFAULT_RECT_STYLES } from '@lib/defaults';
import { ROOT_ELEMENT_ID, type ElementType, type ScampElement } from '@lib/element';

describe('escapeNameSlug', () => {
  it('leaves a name that starts with no type word alone', () => {
    expect(escapeNameSlug('hero_card', 'rectangle')).toBe('hero_card');
  });

  it('escapes a name that starts with another type\'s word', () => {
    expect(escapeNameSlug('input', 'text')).toBe('text_input');
    expect(escapeNameSlug('text_card', 'rectangle')).toBe('rect_text_card');
    expect(escapeNameSlug('img', 'input')).toBe('input_img');
  });

  it('leaves its own type word alone, as before', () => {
    expect(escapeNameSlug('text', 'text')).toBe('text');
    expect(escapeNameSlug('rect_card', 'rectangle')).toBe('rect_card');
  });

  it('escapes its own word when a type word follows, so unescaping can\'t strip it', () => {
    expect(escapeNameSlug('text_input', 'text')).toBe('text_text_input');
  });

  it('leaves an empty slug and a component instance alone', () => {
    expect(escapeNameSlug('', 'text')).toBe('');
    expect(escapeNameSlug('text_card', 'component-instance')).toBe('text_card');
  });
});

describe('unescapeNamePrefix', () => {
  it('undoes every escape', () => {
    const cases: Array<[string, ElementType]> = [
      ['input', 'text'], ['text_card', 'rectangle'], ['text_input', 'text'], ['rect_text_x', 'rectangle'], ['hero', 'image'],
    ];
    for (const [slug, type] of cases) expect(unescapeNamePrefix(escapeNameSlug(slug, type), type)).toBe(slug);
  });

  it('leaves a prefix without the type\'s escape alone', () => {
    expect(unescapeNamePrefix('rect_card', 'rectangle')).toBe('rect_card');
    expect(unescapeNamePrefix('hero_card', 'text')).toBe('hero_card');
  });
});

const make = (id: string, type: ElementType, name: string, overrides: Partial<ScampElement> = {}): ScampElement => ({
  ...DEFAULT_RECT_STYLES,
  id,
  type,
  parentId: ROOT_ELEMENT_ID,
  childIds: [],
  x: 0,
  y: 0,
  customProperties: {},
  name,
  ...overrides,
});

describe('a layer named like another type round-trips', () => {
  const cases: Array<[string, ElementType, Partial<ScampElement>]> = [
    ['Input', 'text', { text: 'Input' }],
    ['Text card', 'rectangle', {}],
    ['Img caption', 'text', { text: 'A caption' }],
    ['Rect text x', 'rectangle', {}],
  ];
  for (const [name, type, extra] of cases) {
    it(`a ${type} named "${name}" keeps its type and name, byte for byte`, () => {
      const child = make('a1b2', type, name, extra);
      const root = { ...make(ROOT_ELEMENT_ID, 'rectangle', ''), parentId: null, childIds: ['a1b2'], name: undefined };
      const first = generateCode({ elements: { [ROOT_ELEMENT_ID]: root, a1b2: child }, rootId: ROOT_ELEMENT_ID, pageName: 'Home', isComponent: true });
      const parsed = parseCode(first.tsx, first.css, { isComponent: true });
      expect(parsed.elements.a1b2?.type).toBe(type);
      expect(parsed.elements.a1b2?.name).toBe(name.toLowerCase().replace(/ /g, '_'));
      expect(parsed.elements.a1b2?.inlineFragments ?? []).toEqual([]);
      const again = generateCode({ elements: parsed.elements, rootId: parsed.rootId, pageName: 'Home', isComponent: true });
      expect(again.tsx).toBe(first.tsx);
      expect(again.css).toBe(first.css);
    });
  }
});
