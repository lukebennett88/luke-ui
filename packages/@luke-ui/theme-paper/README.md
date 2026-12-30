# @luke-ui/theme-paper

Paper theme for [Luke UI](https://github.com/lukebennett88/luke-ui). It ships a precompiled
stylesheet, its identity class, the `defineTheme` input it was compiled from, and the Geist fonts it
uses.

## Install

```sh
npm install @luke-ui/theme-paper @luke-ui/react
```

## Use

<!-- font families declared in src/fonts.css; import paths from package.json#exports -->

Import the Luke UI stylesheet, then the theme stylesheet. Import `fonts.css` to load the bundled
fonts (Geist, Geist Serif, and Geist Mono), or load them another way.

```ts
import '@luke-ui/react/stylesheet.css';
import '@luke-ui/theme-paper/fonts.css';
import '@luke-ui/theme-paper/stylesheet.css';
```

Set the identity class on `<html>`. It is `luke-ui-theme-paper`, and the root entry exports it.

```ts
import { themeClassName } from '@luke-ui/theme-paper';
```

## Compose

`@luke-ui/theme-paper/input` exports `theme`, the input the stylesheet was compiled from. Compose it
with ordinary TypeScript and compile the result with `defineTheme` from
`@luke-ui/react/theme/compiler`. Your compiled stylesheet replaces this package's `stylesheet.css`,
but it still names Geist, Geist Serif, and Geist Mono, so keep importing `fonts.css`.

## Exports

<!-- package.json#exports, excluding ./package.json -->

| Export             | Contents                                 |
| ------------------ | ---------------------------------------- |
| `.`                | `themeClassName`                         |
| `./input`          | `theme`, the `defineTheme` input         |
| `./stylesheet.css` | The compiled theme stylesheet            |
| `./fonts.css`      | `@font-face` rules for the bundled fonts |

## Fonts

<!-- font roles from src/input.ts typography.fonts; families and weights from src/fonts.css and vite.config.ts fonts; licence files from vite.config.ts fonts.licenses -->

Paper sets body text in Geist, headings in Geist Serif, and code in Geist Mono. `fonts.css` declares
each as the Latin subset, with `font-display: swap`:

| Family      | Weights                   | Source                                                                                        |
| ----------- | ------------------------- | --------------------------------------------------------------------------------------------- |
| Geist       | 100–900 (variable `wght`) | [`@fontsource-variable/geist`](https://npmx.dev/package/@fontsource-variable/geist)           |
| Geist Serif | 400                       | [`@fontsource/geist-serif`](https://npmx.dev/package/@fontsource/geist-serif)                 |
| Geist Mono  | 100–900 (variable `wght`) | [`@fontsource-variable/geist-mono`](https://npmx.dev/package/@fontsource-variable/geist-mono) |

Geist Serif has one weight and no `wght` axis, so Paper sets its heading weight to 400 and the
browser never synthesises a bold. Its Capsize metrics come from the shipped font file, because
`@capsizecss/metrics` has none for it. See `src/geist-serif-metrics.ts`.

[Geist](https://github.com/vercel/geist-font) is by Vercel and The Geist Project Authors. It is
licensed under the SIL Open Font License 1.1, included as `dist/fonts/OFL-Geist.txt`,
`dist/fonts/OFL-Geist-Serif.txt`, and `dist/fonts/OFL-Geist-Mono.txt`.
