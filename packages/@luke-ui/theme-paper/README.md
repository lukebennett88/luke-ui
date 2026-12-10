# @luke-ui/theme-paper

Paper theme for [Luke UI](https://github.com/lukebennett88/luke-ui). It ships a precompiled
stylesheet, its identity class, the `defineTheme` input it was compiled from, and the IBM Plex fonts
it uses.

## Install

```sh
npm install @luke-ui/theme-paper @luke-ui/react
```

## Use

Import the Luke UI stylesheet, then the theme stylesheet. Import `fonts.css` to load the bundled
fonts (IBM Plex Sans, Serif, and Mono), or load them another way.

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
but it still names IBM Plex Sans, Serif, and Mono, so keep importing `fonts.css`.

## Exports

| Export             | Contents                                 |
| ------------------ | ---------------------------------------- |
| `.`                | `themeClassName`                         |
| `./input`          | `theme`, the `defineTheme` input         |
| `./stylesheet.css` | The compiled theme stylesheet            |
| `./fonts.css`      | `@font-face` rules for the bundled fonts |

## Fonts

Paper sets body text in IBM Plex Sans, headings in IBM Plex Serif, and code in IBM Plex Mono.
`fonts.css` declares each as the Latin subset, with `font-display: swap`, and only the weights Paper
uses:

| Family         | Weights                   | Source                                                                                                            |
| -------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| IBM Plex Sans  | 100–700 (variable `wght`) | [`@fontsource-variable/ibm-plex-sans` 5.3.0](https://npmx.dev/package/@fontsource-variable/ibm-plex-sans/v/5.3.0) |
| IBM Plex Serif | 600                       | [`@fontsource/ibm-plex-serif` 5.3.0](https://npmx.dev/package/@fontsource/ibm-plex-serif/v/5.3.0)                 |
| IBM Plex Mono  | 400, 600                  | [`@fontsource/ibm-plex-mono` 5.3.0](https://npmx.dev/package/@fontsource/ibm-plex-mono/v/5.3.0)                   |

[IBM Plex](https://github.com/IBM/plex) is by IBM Corp. It is licensed under the SIL Open Font
License 1.1, included as `dist/fonts/OFL-IBM-Plex-Sans.txt`, `dist/fonts/OFL-IBM-Plex-Serif.txt`,
and `dist/fonts/OFL-IBM-Plex-Mono.txt`.
