# @luke-ui/theme-tactile

Tactile theme for [Luke UI](https://github.com/lukebennett88/luke-ui). It ships a precompiled
stylesheet, its identity class, the `defineTheme` input it was compiled from, and the Instrument
Sans and JetBrains Mono fonts it uses.

## Install

```sh
npm install @luke-ui/theme-tactile @luke-ui/react
```

## Use

Import the Luke UI stylesheet, then the theme stylesheet. Import `fonts.css` to load the bundled
fonts (Instrument Sans and JetBrains Mono), or load them another way.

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
but it still names Instrument Sans and JetBrains Mono, so keep importing `fonts.css`.

## Exports

| Export             | Contents                                 |
| ------------------ | ---------------------------------------- |
| `.`                | `themeClassName`                         |
| `./input`          | `theme`, the `defineTheme` input         |
| `./stylesheet.css` | The compiled theme stylesheet            |
| `./fonts.css`      | `@font-face` rules for the bundled fonts |

## Fonts

Tactile sets all its text in Instrument Sans and its code in JetBrains Mono. `fonts.css` declares
both as the Latin subset of the variable `wght` axis, with `font-display: swap`:

| Family          | Weights | File                                      | Source                                                                                                                |
| --------------- | ------- | ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Instrument Sans | 400–700 | `instrument-sans-latin-wght-normal.woff2` | [`@fontsource-variable/instrument-sans` 5.3.0](https://npmx.dev/package/@fontsource-variable/instrument-sans/v/5.3.0) |
| JetBrains Mono  | 100–800 | `jetbrains-mono-latin-wght-normal.woff2`  | [`@fontsource-variable/jetbrains-mono` 5.3.0](https://npmx.dev/package/@fontsource-variable/jetbrains-mono/v/5.3.0)   |

[Instrument Sans](https://github.com/Instrument/instrument-sans) is by The Instrument Sans Project
Authors, and [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) by The JetBrains Mono
Project Authors. Both are licensed under the SIL Open Font License 1.1, included as
`dist/fonts/OFL-Instrument-Sans.txt` and `dist/fonts/OFL-JetBrains-Mono.txt`.
