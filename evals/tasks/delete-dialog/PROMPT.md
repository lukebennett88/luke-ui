Build the project page in `src/app.tsx`. The app already has the Luke UI design system
(`@luke-ui/react`) installed and its stylesheets loaded. Build the interface with it. All the
dependencies you need are installed, so do not add or change any. Change files in `src` only.

The page has the heading "Website redesign" and a "Delete project" button. The button does not
delete anything by itself. It opens a confirmation:

- Its title is "Delete Website redesign?".
- Its message is "This removes the project and its files for everyone. This cannot be undone."
- It offers "Cancel" and "Delete".
- Cancelling, or pressing Escape, closes it without deleting and returns keyboard focus to the
  "Delete project" button.

Confirming calls `deleteProject` from `src/delete-project.ts`, which is already written and can take
a few seconds. Do not change it.

- It must not be possible to start a second deletion while one is running.
- If it fails, keep the confirmation open, show "The project could not be deleted." in it, announce
  the message to assistive technology, and let someone try again.
- If it succeeds, close the confirmation and show "Project deleted." on the page.
