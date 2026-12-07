# Changelog

## 0.6.0

### Added

- `vb-datepicker` — themed calendar dropdown (`[(value)]` as ISO `YYYY-MM-DD`), month navigation, keyboard support, optional `min` / `max` / `locale`, works with `vb-form-field`.
- Overlay glass tokens (`--vb-color-surface-overlay-glass`, stronger glass inset / overlay shadow) for frosted panels.

### Changed

- Select, menu, and datepicker panels portal to `document.body` with flip positioning so they escape `backdrop-filter` containing blocks.
- `vb-menu` uses translucent glass fill, blur + saturate, dual rim, glass hover/divider, and softer overlay shadow.
- Chat message bubbles use denser frosted glass instead of opaque overlay.
- Card folder tabs: active tab covers the body top border; stronger inactive hover.
- `vb-toggle` restyled for the glass theme (frosted track, solid white thumb, primary on-state).
- Shell nested nav: quieter active-path ancestors; denser skeleton contrast; chatbot article frost.

## 0.5.0

### Added

- `vb-form-field` — shared label / hint / error shell for form controls.
- `vb-drawer` — side panel overlay with enter/exit motion and focus trap.
- `vb-list-toolbar` — search / filters / actions row for data lists.
- `vb-page-header`, `vb-breadcrumb`, `vb-skeleton`, `vb-content-reveal` — layout chrome and loading placeholders.
- `vb-menu`, `vb-confirm-dialog`, `vb-search-field` — actions menu, confirm popup, and search control.
- Motion tokens (`--vb-motion-*`, `--vb-ease-*`) and toast/alert dismiss leave animations.
- Frosted glass theme tokens: canvas glow, shell header/nav/main surfaces, blur/rim helpers, `prefers-reduced-transparency` fallbacks.

### Changed

- Peer dependencies target Angular / Material / CDK `^22.3.0`.
- Light and dark themes share a green brand accent; dark stage uses cool ink slate glass instead of violet.
- Cards, overlays, menus, select panels, and app shell consume glass surface / border / blur tokens.

## 0.4.1

### Added

- `vb-chatbot`: `[roleOptions]` for multiple `@` role personas (at most one attached; legacy `[roleOption]` still merges).

## 0.4.0

### Added

- `vb-tree-page-picker` — nested page tree (`VbTreePageNode` at any depth) with optional `filterable` search.
- `vb-hint` — inline hint with optional icon tone.
- `vb-chatbot` composer: `@` mention menu grouped into Roles / Sources; optional `roleOption`; at most one role chip, always leftmost.
- Content-editable composer so chips sit inline and typed text wraps around them; field grows with content.
- App shell sidenav: nested levels use a guide rail, muted tint, and quieter typography.

### Changed

- Chatbot attachments wrap with the draft; placeholder hides when chips are present.

### Fixed

- Composer close-chip hover no longer stretches the chip height.
- Tree picker row height stays stable while filtering.

## 0.3.0

### Added

- `vb-chatbot` enriched RAG sources: `VbChatbotSource.fragments`, `citeIndex`, `score`; multi-fragment source cards.
- Collapsible sources list via `sourcesCollapsible` / `sourcesCollapsedByDefault` / `sourcesSummaryLabel`.
- Inline `[n]` citation markers in markdown (`citationMarkersEnabled`) with hover highlight against matching source chips.
- Public helpers: `vbChatbotWrapCitationMarkers`, `vbChatbotParseCiteIndexesFromTitle`, `vbChatbotFormatSourceScore`, `vbChatbotDefaultSourcesSummary`.

### Fixed

- Citation marker styles apply to `[innerHTML]` markdown (encapsulation pierce); markers use theme primary text color and `cursor: pointer`.

## 0.2.2

### Fixed

- `vb-card` with `tabs`: project body content reliably (single `ng-content`), show bordered card surface only under the tab row.
- Tabbed card layout: tabs render above the card frame (`display: contents` host + internal stack), no gap between tabs and body, active tab merges with the body top edge.
- `vb-tab` on card: rectangular folder style with top radius only; exclude `.vb-tab` from global Material `button` border-radius overrides.
- Align `marked` dependency to `^18.0.4`.

## 0.2.1

### Fixed

- Publish follow-up patch release after `0.2.0` was already published.
- Align published `marked` dependency with the monorepo (`^18.0.4`, was `^17.0.0`).

## 0.2.0

### Added

- `vb-alert` — inline alerts with `tone` (`neutral` | `info` | `success` | `warn` | `error`), optional `title`, `dismissible`, and `dismiss` output.
- `vb-empty-state` — `title`, optional `description`, `iconClass`; actions via `ng-content` with `[vbEmptyActions]`.
- `vb-radio-group` — native radio list with `[(value)]`, `options`, optional `legend`, `layout`, `name`.
- `vb-slider` — linear / exponential scale, optional value input (exported from public API).
- `vb-toast-stack` + `VbToastStackService` — timed toasts, timer bar, pause on hover, append to `document.body`, `insetTopClearance` for toolbars, `position` corners.
- `vb-chatbot`: like/dislike on completed assistant replies (`feedback` on `VbChatbotMessage`, `(messageFeedback)` output).
- `vb-chatbot`: markdown rendering for completed assistant replies (`markdownEnabled`), copy to clipboard, auto-scroll and scroll-to-latest button (`autoScrollEnabled`).
- `vb-tab`, `vb-tabs`, `vb-sticky-tabs-section` — tab UI with optional sticky header in a rounded section shell.
- `vb-card`: optional `tabs` / `[(tabValue)]` with sticky tab row and scrollable body (`tabBodyMaxHeight`).

### Changed

- `vb-chatbot`: optional `textureGrid` with `textureBackdrop`; message area uses grid texture (no vignette) when enabled.

### Fixed

- `vb-empty-state`: spacing between projected action buttons (`::ng-deep` + `display: contents` on `[vbEmptyActions]`).
