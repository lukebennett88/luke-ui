# @luke-ui/theme-tactile

Tactile theme for [Luke UI](https://github.com/lukebennett88/luke-ui). It ships a precompiled
stylesheet, its identity class, the `defineTheme` input it was compiled from, and the Bricolage
Grotesque, Public Sans, and DM Mono fonts it uses.

## Install

```sh
npm install @luke-ui/theme-tactile @luke-ui/react
```

## Use

<!-- font families declared in src/fonts.css; import paths from package.json#exports -->

Import the Luke UI stylesheet, then the theme stylesheet. Import `fonts.css` to load the bundled
fonts (Bricolage Grotesque, Public Sans, and DM Mono), or load them another way.

```ts
import '@luke-ui/react/stylesheet.css';
import '@luke-ui/theme-tactile/fonts.css';
import '@luke-ui/theme-tactile/stylesheet.css';
```

Set the identity class on `<html>`. It is `luke-ui-theme-tactile`, and the root entry exports it.

```ts
import { themeClassName } from '@luke-ui/theme-tactile';
```

## Compose

`@luke-ui/theme-tactile/input` exports `theme`, the input the stylesheet was compiled from. Compose
it with ordinary TypeScript and compile the result with `defineTheme` from
`@luke-ui/react/theme/compiler`. Your compiled stylesheet replaces this package's `stylesheet.css`,
but it still names Bricolage Grotesque, Public Sans, and DM Mono, so keep importing `fonts.css`.

## Exports

<!-- package.json#exports, excluding ./package.json -->

| Export             | Contents                                 |
| ------------------ | ---------------------------------------- |
| `.`                | `themeClassName`                         |
| `./input`          | `theme`, the `defineTheme` input         |
| `./stylesheet.css` | The compiled theme stylesheet            |
| `./fonts.css`      | `@font-face` rules for the bundled fonts |

## Fonts

<!-- font roles from src/input.ts typography.fonts; families, weights, and versions from src/fonts.css, vite.config.ts fonts, and pnpm-workspace.yaml catalog; licence files from vite.config.ts fonts.licenses -->

Tactile sets headings in Bricolage Grotesque, body text in Public Sans, and code in DM Mono.
`fonts.css` declares each as the Latin subset, with `font-display: swap`:

| Family              | Weights                              | Source                                                                                                                        |
| ------------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Bricolage Grotesque | 200–800 (variable `wght` and `opsz`) | [`@fontsource-variable/bricolage-grotesque` 5.3.0](https://npmx.dev/package/@fontsource-variable/bricolage-grotesque/v/5.3.0) |
| Public Sans         | 100–900 (variable `wght`)            | [`@fontsource-variable/public-sans` 5.3.0](https://npmx.dev/package/@fontsource-variable/public-sans/v/5.3.0)                 |
| DM Mono             | 400, 500                             | [`@fontsource/dm-mono` 5.3.0](https://npmx.dev/package/@fontsource/dm-mono/v/5.3.0)                                           |

Bricolage Grotesque's `opsz` axis follows the font size, because browsers apply
`font-optical-sizing: auto` by default. Large headings get the tighter display cut and small ones
the wider text cut. DM Mono has no variable build and no weight above 500, so code inside heavier
text is synthesised bold.

[Bricolage Grotesque](https://github.com/ateliertriay/bricolage) is by The Bricolage Grotesque
Project Authors, [Public Sans](https://github.com/uswds/public-sans) by The Public Sans Project
Authors, and [DM Mono](https://github.com/googlefonts/dm-mono) by The DM Mono Project Authors. All
three are licensed under the SIL Open Font License 1.1, included as
`dist/fonts/OFL-Bricolage-Grotesque.txt`, `dist/fonts/OFL-Public-Sans.txt`, and
`dist/fonts/OFL-DM-Mono.txt`.
