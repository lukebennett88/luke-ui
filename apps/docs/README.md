# docs

Documentation app for the Luke UI design system. [DOCUMENTATION.md](../../docs/DOCUMENTATION.md)
owns the content rules, and [Docs app styling](../../docs/STYLING.md#docs-app-styling) owns the
stylesheet rules.

## Commands

Run from the repository root:

```bash
pnpm run dev:docs
pnpm run build:docs
pnpm run check
```

## Architecture

Luke UI components and docs-local Vanilla Extract styles own the visible UI. Fumadocs provides only
MDX compilation, the page tree, search data, and prop extraction. Its one UI import is
`RootProvider`, with search and theme UI disabled. Import no other Fumadocs UI or CSS.

- A module imported by browser code must not import `node:fs` or `node:path`, including through
  `src/lib/`. Such an import can leave an MDX body empty while the page still returns HTTP 200.
- Keep both discovery roots. Fumadocs discovers `content/docs` with `baseUrl: '/'`, so content paths
  and `meta.json` determine routes. `ExampleBlock`, source inlining, and Knip all know
  `src/examples/*/*.tsx`. Moving a guide beside its TSX changes URLs and breaks example tooling.
- `/sitemap.xml`, `/robots.txt`, and Markdown 404 links use `SITE_URL` and `VITE_BASE_URL`.
  Cloudflare Pages also reads both at request time, so keep those bindings aligned with the build.
- The docs article and each example frame use `isolation: isolate`, so example content cannot paint
  over the sticky header. Leave the header `z-index` alone.

## Ownership

- `src/playground/` contains the playground compiler, editor, and preview. Import modules from
  `src/playground/generate/` only in Node scripts. The playground imports theme settings from
  `src/appearance/`. Keep `src/appearance/` independent of the playground.
- `src/navigation/` owns sidebar preference persistence and consumes search and appearance controls.
- `src/lib/theme-prefs-script.ts` composes the appearance and sidebar pre-hydration setup outside
  both owners. It runs inline before first paint, so keep it aligned with both browser stores.
- Search's browser UI never imports the server content source.
- Copy feedback, links, typography, reference-table styling, URL resolution, and content discovery
  are app infrastructure, because they span several surfaces.

## Playground

- `<ExampleBlock>` offers "Open in playground" only when every import is in
  `docs-playground-specifiers.ts`.
- The page creates one session on mount and calls `resync()` for a preview that announced ready
  before the listener attached.
- The page posts `luke-ui-docs:appearance` on a theme change and from `onPreviewReady`, so the
  preview applies the theme before the replayed code renders.

### History and sharing

The URL hash holds the compressed code, so copying the URL shares it. `playground-history.ts` keeps
the editor, the preview, and the browser history entry in agreement:

- An edit rewrites the current entry 300ms after the last change.
- Loading a template is one undoable edit. When the code it replaces is not an unedited template or
  the scratch starter, that code keeps its own entry and the template gets a new one. Back then
  recovers the code, even after a reload.
- Back, Forward, and a changed hash restore the entry's code with a fresh undo history. An entry
  with no usable code opens the default template.

These limits are deliberate:

- Undo is Monaco's own history, so a reload or a move through browser history clears it.
- An edit made in the last 300ms before leaving an entry can be lost.
- Undoing a template load rewrites the template's entry, so Forward no longer recovers the template,
  and two entries in a row can hold the same code.

### Templates

A template is a starting point for one recognisable application task. A component example explains
one behaviour and belongs in `src/examples/` instead.

The Templates button opens a gallery, `template-gallery.tsx`, that searches the templates and groups
them by category. Each card shows the running template as a miniature, so there are no screenshots
to update. `template-preview.tsx` gives each miniature its own React root, because the gallery's
dialog, search field, and list box pass context that would otherwise reach the template's controls.

To add a template:

1. Write its source in `src/playground/templates/`.
2. Add an entry to `templates` in `src/playground/templates.ts` with its name, one-line description,
   category, `?raw` source, and lazy `Preview`. The list order is the gallery order.
3. Check its miniature in the gallery, then load it and check it against the list below.

Prefer a composition that an application needs whole, such as a cart or a member list, to another
form. Leave out a pattern that Luke UI has no component for yet, such as a data table, rather than
filling the gap with custom HTML.

A template must:

- Complete its task with public Luke UI components and theme APIs, and import only modules that the
  Playground can run.
- Handle every state that it can reach, and simulate no network requests, delays, or failures.
- Give its main action a visible result. A link that only changes the hash looks broken, so keep
  those for pages whose job is to link elsewhere.
- Confirm an action that costs money or cannot be reversed, and offer Undo for one that can.
- Move focus somewhere useful when an action removes or disables the control that had it.
- Use the shared sample content, which is set on the severed floor of Lumon Industries from the
  television series _Severance_. When a character speaks, or copy is in quotation marks, use a line
  from the show word for word, checked against a transcript. Do not imitate one. Keep labels and
  buttons plain, so the jokes never hide what a control does. Use `lumon.example` for email
  addresses.
- Work by keyboard and at 375px, in every theme and colour mode.
- Stand alone as code to copy into an application, with no import of a docs helper such as `#docs`.

`scratch-starter.tsx` is the source of **Start from scratch**, in the gallery's footer. It shows the
least code that renders, so these requirements do not apply to it. A first visit opens the sign-in
form, which `playground-page.tsx` imports directly to keep the other sources in the lazy editor
chunk.

`templates.test.ts` compiles and server-renders every template in the list and the scratch starter.
[Testing](../../docs/TESTING.md#docs) covers what the Playground tests leave out.
