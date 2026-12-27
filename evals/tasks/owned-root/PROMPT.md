Build the project page in `src/app.tsx`. The app already has the Luke UI design system
(`@luke-ui/react`) installed and its stylesheets loaded. Build the interface with it. All the
dependencies you need are installed, so do not add or change any. Change files in `src` only.

The page has the heading "Projects" and one project card with, from top to bottom:

- The project's name, "Website redesign", as a heading one level below the page heading.
- The text "12 of 20 tasks complete".
- A link with the text "Open project" to `/projects/42`.

The card is tracked by the app's analytics. Render it with `TrackedSection` from
`src/tracked-section.tsx`, with the tracking id `project-card` and the label "Website redesign". The
component is already written. Do not change it.

The analytics overlay outlines the element that `TrackedSection` renders, so that element must be
the card itself: it has the padding, the background, the rounded corners, and the vertical spacing
between the three items, which are its direct children. Do not add a wrapper element inside it or
around it to draw the card. Use the design system's tokens for the card's appearance.
