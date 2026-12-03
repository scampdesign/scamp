---
title: "Class-name prefixes: a layer's name can't change its type"
related:
  - src/renderer/lib/classPrefix.ts
  - src/renderer/lib/generateCode/internal.ts
  - src/renderer/lib/parseCode/tsx.ts
  - src/renderer/lib/agentEdits.ts
---

# Class-name prefixes: a layer's name can't change its type

The parser decides an element's type from its class name's first word
before it looks at the tag (`inferElementType` in `parseCode/tsx.ts`).
That's on purpose: hand-written and agent-written files use `<div>` for
text and boxes alike.

| First word | Type |
|---|---|
| `rect_` | rectangle |
| `text_` | text |
| `img_` | image |
| `input_` | input |

A named layer's class starts with its name (`classNameFor`). So a text
layer named "Input" used to be written `input_a1b2` and read back as an
input; its words fell into an inline fragment. A box named "Text card"
came back as text.

## The escape

`escapeNameSlug` (generator side) puts the element's own word in front
when the name's slug would mislead the parser:

- **It starts with another type's word.** A text layer named "Input"
  becomes `text_input_a1b2`.
- **It starts with its own word and the next word is a type word.** A
  text layer named "text input" becomes `text_text_input_a1b2`. Without
  this, unescaping would strip it to `input`.

Anything else is written as before, so existing files keep their class
names. That covers "Hero card", "Rect card", and an unnamed or plain
"Text" layer.

`unescapeNamePrefix` (parser side) strips the element's own word when
what follows starts with a type word. The parser's "no custom name" check
(a bare `rect`, `text`, `img` or `input`) runs on the raw prefix first, so
`text_input` names the layer `input` instead of dropping its name.

The agent's `add_element` builds a draft class name the same way, so it
escapes too.

## Files written before this

- A layer whose old class misled the parser (`<p class="input_a1b2">`)
  still reads as the wrong type. The parser can't tell it apart from a
  real input, since tags can be overridden.
- A layer whose class happens to look escaped (`text_input_a1b2` from a
  text named "text input") now reads as `input`. It writes back the same
  bytes, so the file doesn't change; only the panel shows the shorter
  name.
