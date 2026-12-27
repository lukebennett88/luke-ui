Build the notification settings page in `src/app.tsx`. The app already has the Luke UI design system
(`@luke-ui/react`) installed and its stylesheets loaded. Build the interface with it. All the
dependencies you need are installed, so do not add or change any. Change files in `src` only.

The page has the heading "Notification settings" and a form with:

- A "Display name" text field. It is required.
- A "Contact email" text field. It is required.
- A "Weekly digest" setting, off by default. It is a settings row: the title "Weekly digest" and the
  text "A summary of project activity every Monday." sit at the start of the row, and an on/off
  switch sits at the far end of the same row. Clicking the title toggles the switch, and assistive
  technology announces the switch with that title and text.
- A "Save changes" button.

Submitting calls `saveSettings` from `src/save-settings.ts`, which is already written. Do not change
it.

- When `saveSettings` rejects a field, show the message it returns with that field, and move
  keyboard focus to that field's text input so someone can correct it straight away. Keep the values
  they entered.
- When it succeeds, show "Settings saved." on the page and announce it to assistive technology.
- Do not send a request while a required field is empty.
