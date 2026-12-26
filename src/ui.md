# User Interface
This document addresses the conventions and patterns to use for user interface 
development in this codebase.

## Forms
All forms should be build using `form-field` components.  This approach reduces business 
logic in controllers.

When you want to have a custom field that has different semantics from existing field 
types, create a new `Field Component`, deriving from the base `FieldComponent` class.

## Buttons
For actions alongside form controls that add, remove, or reset what the user is
editing, use a Lattice button (`ltc-button`) with `variant="outline"`. Choose the `color` by effect.
Use `success` for adding a card part, `danger` for removing a card face or deleting
a mechanic, and `warning` for resetting defaults. Match the size to the surrounding
controls and use Lattice’s built-in interaction styles.

## Dialogs
Only use dialogs (`ltc-dialog`) for extremely simple inputs, like yes/no, and single text
field prompts.  When you need any greater complexity, use the modalSystem and a
component that extends the base Modal class.

## Visibility
Hide and show elements using the native `hidden` attribute (`element.hidden = true` /
`false`) rather than inline `style.display`. `src/main.css` enforces
`[hidden] { display: none !important; }` globally so it works consistently on web
components and flex/grid containers.

## Status and errors
Do not use inline status messages (such as `<small role="status">` or `<output role="status">` in flow layout) anywhere in the application. They shift layout, are easy to miss, and linger until the view changes.

Report messages using the appropriate pattern:

- Use bottom-right toasts via `toast` (`toast.info`, `toast.success`, `toast.warning`, `toast.error` from `src/ui/systems/toastSystem.js`) for transient action feedback (such as autodetect results or non-blocking save errors). Toasts stay out of flow layout and auto-dismiss.
- Show significant errors, such as a failed action or a failure that prevents the view from loading, with `dialog.alert` (see `src/ui/systems/dialogSystem.md`).
- When results cannot be produced, say so where the results would appear, in place of the list or tree. For example, show "The extension registry could not be reached" in the extension tree's empty state.
- Put persistent counts and summary progress in a status bar below the results, like the card list's. Report filtered counts as `Showing 21 / 56 extensions`.
- Reserve `cm-floating-status` (lower-left) for project persistence (`Saving...` / `Saved`).

## TODO

- Move default padding out of modals and other dynamic content providers. Let
  consumers opt in with an inner wrapper such as `modal-content`, so banners and
  other full-width content can reach the container edges.
