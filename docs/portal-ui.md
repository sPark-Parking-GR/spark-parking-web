# Portal UI — the shared design system for in-shell pages

> **The rule.** Every page inside the dashboard shell is composed **only** from the portal
> primitives: the `pt-` classes in `src/app/portal/*.css` and the components in
> `src/components/portal/` plus the shared ones listed below. Pages and page families add
> **no CSS and no class namespace of their own**. If something is missing, add it as a
> **generic** primitive to `src/app/portal/` / `src/components/portal/` (named for what it is,
> not for the page that needed it), document it here, and use it. One source of truth.

Styles read only the tokens below; never hard-code a colour, font size, duration or z-index.
Layout reacts to the content column's width with `@container content (...)`, not the viewport.
Every page, profile and overview included, is built from these primitives: there is no page
stylesheet anywhere, and `src/app/portal/` is the only place a dashboard class is defined. It
is one file per primitive, imported by `portal/index.css` in cascade order: a new file goes at
the end unless it has to sit before something it must not override.

`globals.css` holds only the global base: element resets, font setup, scrollbars, the base checkbox,
the spinner, the shell tooltip, the page-transition cover and the one reduced-motion block. The
logged-out pages (login, register, forgot / reset password, invite, mobile reset, 404) are built
from the same primitives: see "Logged-out surface" below.

## Tokens

One source: `vendor/ui/src/tokens.ts` (`@spark/ui`). `tokenCss()` (`vendor/ui/src/css.ts`) turns it
into custom properties that `src/app/layout.tsx` inlines in `<head>`; no stylesheet declares a
token. Two tiers:

- **Primitives** (theme-independent)
  - Palette `--c-<name>` (`--c-white`, `--c-sky`, …) and alpha steps `--c-<name>-<pct>`
    (`--c-black-60` is black at 60%). Use them directly only for colours that never follow the
    theme (shadows, brand glows, the white map controls); otherwise use a semantic token.
  - Spacing `--space-1|2|4|6|8` (4–32px); radius `--r-sm|md|lg|xl|pill` (12, 14, 18, 20, 999px).
  - Type `--fs-2xs|xs|sm|md|base|lg|xl|2xl|3xl` = 11, 12, 13, 14, 15, 16, 20, 28, 40px. Fluid
    display headings keep their `clamp()`.
  - Motion `--dur-fast|base|slow` 120 / 220 / 300ms (state changes), `--dur-enter` 380ms
    (entrances, exits, panes), `--dur-long` 650ms and `--dur-xlong` 1.2s (staged entrances, drawn
    charts), `--dur-loop` 2.2s (ambient loops), `--dur-stagger` 60ms (per-item delay step),
    `--dur-spin` 0.7s, `--dur-fade` 300ms; easings `--ease-base`, `--ease-spring`, `--ease-out`.
  - Z-index `--z-below|base|raised|above` (-1 to 2, inside a component), `--z-sticky` 5,
    `--z-header` 20, `--z-overlay` 35 (scrim), `--z-drawer` 40, `--z-toast` 80, `--z-modal` 100,
    `--z-popover` 120, `--z-tooltip` 1000, `--z-cover` 9999.
- **Semantic** (one value per theme)
  - Portal, unprefixed: `--bg --side --card --card-2 --line --line-hi --hover --fg --muted
--dim`, `--pri --pri-2 --pri-deep --pri-text --pri-soft --ring --glow --glow-op`, `--good
--warn --bad` (each + `-bg`), `--tag-blue|violet|green|amber|cyan` (each + `-bg`), `--skel
--skel-hi --shadow --input --input-line --input-hover --hero-glow --hero-glow-2 --scheme`.
  - `--login-*`: the logged-out pages (same roles: `-bg -fg -muted -dim -accent -card -input …`).
  - `--base-*`: the base element styles in `globals.css` (html/body, `.input`, checkbox, tooltip).
  - `login-` and `base-` exist only because those surfaces still differ from the portal in light
    mode; they are the ones to fold into the portal set. Only `portal/auth-skin.css`, `auth.css`
    and the base checkbox in `globals.css` read them.

**Theme switching.** Dark values sit on `:root`; `@media (prefers-color-scheme: light)` applies
the light set to `:root:not([data-theme="dark"])`, and `:root[data-theme="light"]` applies it
explicitly. So dark is the default, the system's light preference applies when no choice was
made, and an explicit `html[data-theme]` always wins. No stylesheet has a theme selector: a value
that differs by theme is a semantic token. `.dashboard-shell` and `.pt-layer` set
`color-scheme: var(--scheme)`; `.pt-layer` stays on portaled dialogs and popovers for the base
type, colour and button reset.

**Reduced motion.** The token sheet sets every `--dur-*` except `spin` and `fade` to 0.01ms. The
one `@media (prefers-reduced-motion: reduce)` block in `globals.css` stops loops after one pass
(spinners excepted), keeps the auth entrance and exit as `--dur-fade` opacity fades, and holds
skeletons and decorative pulses still. Any duration written as a token is covered.

**Adding a token.** Prefer an existing one. A primitive goes into its scale in `tokens.ts`; a
semantic token goes into both `dark` and `light` (TypeScript requires every key in both, and
`src/lib/tokens.test.ts` checks the generated sheet). A new palette colour is named for the
colour, a semantic token for its role. `pnpm run dev` / `build` rebuild `vendor/ui` first.

## Route pattern

Every route has three files. The head is rendered in all three so nothing jumps.

```tsx
// page.tsx (server)
export default async function Page() {
  const t = await getTranslations('bookings')
  return (
    <div className="pt-page">
      <PageHeader title={t('title')} description={t('description')} actions={…} />
      …
    </div>
  )
}

// loading.tsx — skeletons mirror the loaded layout block for block
export default async function Loading() {
  const t = await getTranslations('bookings')
  return (
    <PageLoading title={t('title')} description={t('description')}>
      <Toolbar><Skeleton width={280} height={40} radius={12} /></Toolbar>
      <TableSkeleton rows={8} columns={6} />
    </PageLoading>
  )
}

// error.tsx
'use client'
export default function BookingsError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('bookings')
  return <RouteError reset={reset} title={t('title')} description={t('description')} />
}
```

Section-level failures inside a page use `<ErrorState onRetry={…} />` (inset under a card
head), not the route boundary.

## Components

| Import                                               | Use                                                                                                                              |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `@/components/PageHeader`                            | `title`, `description`, `actions`, `titleAccessory`, `crumbs={[{label,href}, …, {label}]}` (the trail; also the phone back link) |
| `@/components/portal/PageLoading`                    | loading.tsx body: busy page, header progress line, sr "Loading…"                                                                 |
| `@/components/portal/RouteError`                     | error.tsx body: head + amber card + Try again (refresh + reset); `errorTitle` names what failed                                  |
| `@/components/portal/Card`                           | `Card` (`index` = rise stagger), `CardHead`, `IconTile`                                                                          |
| `@/components/portal/TableCard`                      | card + optional flat head + horizontally scrolling table body                                                                    |
| `@/components/portal/Toolbar`                        | search / filters / toggles row, `count` pushed right                                                                             |
| `@/components/portal/Tabs`                           | URL tabs: pills for filters, `line` for sections of one record                                                                   |
| `@/components/portal/Segmented`                      | single-choice control with sliding thumb (client); an option may be `disabled` with a tooltip `hint`                             |
| `@/components/portal/FacilitySelect`                 | picks one of the operator's car parks via `?facilityId=`, keeps the query, drops `resetParams` on a switch (client)              |
| `@/components/portal/StatusPill`                     | `tone`, `icon` or `dot`/`pulse`, `size="sm"`                                                                                     |
| `@/components/portal/KeyValueGrid`                   | `items={[{label,value,wide?}]}`, `columns={2\|3}`                                                                                |
| `@/components/portal/Field`                          | label + control + error + help; `describedBy(id,{help,error})`                                                                   |
| `@/components/portal/SaveFooter`                     | editor save bar: status, Discard, Save; sticky on phones when dirty                                                              |
| `@/components/portal/Notice`                         | inline banner, `tone` info/good/warn/bad                                                                                         |
| `@/components/portal/LockedFeature`                  | upsell card for a section the plan lacks: blurred placeholder, `title`, `pitch`, `UpgradeLink` (see below)                       |
| `@/components/ratings/StarRating`                    | `pt-stars`: five stars filled to a fractional `value`, value as accessible name                                                  |
| `@/components/portal/StateBlock`                     | dashed empty/error panel, `variant` inset/card/bare                                                                              |
| `@/components/portal/ErrorState`                     | StateBlock tone error + optional retry; `snug` = 38px button for small cards                                                     |
| `@/components/portal/Toast`                          | `useToast()` → `{ show(text, tone?) }`; the shell mounts one `ToastProvider`, nothing renders a toast itself                     |
| `@/components/portal/LoadingFlag`                    | lights the shell's header progress line while mounted                                                                            |
| `@/components/EmptyState`                            | `title`, `message`, `icon`, `variant` card/inset, `action`                                                                       |
| `@/components/StatCard`                              | KPI tile; `tone`, `hint` (info tooltip), `href`, `trend`, `warn`                                                                 |
| `@/components/Pagination`                            | `skip/take/total/buildHref`, `sticky`                                                                                            |
| `@/components/SearchInput`                           | debounced `?q=` search; resets `skip`                                                                                            |
| `@/components/ViewToggle`                            | table / map `?view=`                                                                                                             |
| `@/components/Modal`                                 | dialog; children use `.pt-modal__text`, `.pt-modal__foot`                                                                        |
| `@/components/Skeleton`                              | `Skeleton`, `FieldSkeleton`, `CardHeadSkeleton`, `EditorSectionSkeleton`, `TableSkeleton`, `StatCardSkeleton`, `ListSkeleton`    |
| `@/components/FieldInfo`, `Spinner`, `FloatingInput` | info tooltip button, spinner, floating-label input (auto-skinned in `.pt-page`)                                                  |
| `@/components/PasswordField`                         | `FloatingInput` + show/hide toggle + caps-lock hint; its `.field` wrapper is skinned in `.pt-page`                               |
| `@/components/portal/Stepper`                        | generic step indicator (`steps`, zero-based `current`, pre-translated labels); `--steps` sets the column count                   |
| `@/components/StepIndicator`                         | three-step indicator of the password-change flow (also on the reset-password page)                                               |
| `@/components/BookingStatusBadge`                    | booking status to `StatusPill` (one tone/icon table for every booking surface; pass the label)                                   |

Prefer the component when one exists; use the classes directly for one-off arrangements.

## Class catalogue

**Base** `pt-page` (page wrapper, 20px gap — required on every migrated page), `pt-sr`
(visually hidden), `pt-muted` `pt-dim` `pt-small` `pt-num` (tabular, 600) `pt-mono` `pt-trunc`.

**Layout** `pt-stack` (column, `--gap`), `pt-cluster` (wrapping row), `pt-between`
(space-between row), `pt-grow`, `pt-split` (300px rail + content, one column < 980px),
`pt-split--end` (content + 340px rail), `pt-col` (column of cards), `pt-sticky` (rail sticks;
static < 980px), `pt-row2` (2fr/1fr, < 1080 stacked), `pt-halves` (1fr/1fr, < 860 stacked),
`pt-cards` (auto-fill item cards, `--min` default 280px), `pt-media` (framed image/video,
`--ar`), `pt-media--map` (fixed height `--h`, 320 max on phones).

**Page head** `pt-phead` › `pt-phead__text` › `pt-crumbs` (see Breadcrumbs below), `pt-phead__title` › `h1` (display
font) + accessory, `p`; `pt-phead__actions`. Under 640px actions go full width. A period picker
(`Segmented`) plus `pt-refresh` (› `pt-refresh__text` "Updated just now" + `pt-ibtn`; the text
hides under 640px) sit directly in the actions, as `PeriodControl` does.

**Card** `pt-card` (+ `pt-rise` with `style={{'--i': n}}`), `pt-card--hover`, `--clip`,
`--pad` (18px, for tiles). Head: `pt-chead` (ruled, `--fs-lg` title) or `pt-chead pt-chead--flat`
(overview style, same size), children `pt-tile`, `pt-chead__grow` › `h2`/`h3` + `p`,
`pt-chead__actions`. Body `pt-cbody`. Foot `pt-cfoot` (+ `--dirty`) › `pt-cstat`
(`pt-cstat__dot`), `pt-btns`. `pt-sec` gives anchor targets scroll margin.

**Tones** add `pt-t-{pri|blue|violet|green|amber|cyan|good|warn|bad|neutral}` to `pt-tile`,
`pt-pill`, `pt-badge`, `pt-note`, or an `li` of `pt-timeline`.

**Tile** `pt-tile` (40px) / `pt-tile--sm` (36px) / `pt-tile--plain` (card-2, ringed).

**Buttons** `pt-btn` (secondary) + `--pri` `--ghost` (brand outline) `--quiet` (text)
`--danger` (solid red) `--danger-soft` `--ok` (success flash); sizes `--sm` (32) default (40)
`--lg` (46); `--block`. Busy: `aria-busy="true"` + `<Spinner />`. A link styled as a button is
`<Link className="pt-btn …">`; a disabled one is a `<span className="pt-btn" aria-disabled="true">`.
Icon buttons `pt-ibtn` (36) / `--sm` (32) / `--bad` hover; always `aria-label` + `data-tooltip`.
Links: `pt-link` (arrow "View all →"), `pt-tlink` (inline text link or text button).
Tap-target modifiers for a link-styled button that stands alone in a card: `pt-link--tap`,
`pt-tlink--tap` (40px). `pt-btn--snug` is a 38px button, for retry buttons in small state panels.

**Pills** `pt-pill pt-t-*` (26px), `--sm`, `--strong`; `pt-pill__dot` (`--pulse` for live);
`pt-badge` (count), `pt-plate` (licence plate tag).

**Toolbar** `pt-toolbar` › `pt-search` (from `SearchInput`), `pt-select`, `pt-seg`,
`pt-count`. Filters are `<select className="pt-select">` with an `aria-label`.

**Segmented / tabs** `pt-seg` › `button[aria-pressed]` + `pt-seg__thumb`; `pt-seg--icons`
(labels hide < 480); `pt-mseg` (mini icon toggle, e.g. chart/table). `pt-tabs` › `pt-tab`
with `aria-current="page"` (links) or `role="tab" aria-selected` (client tabs);
`pt-tabs--line` underlined.

**Media overlay** inside `pt-media`: `pt-media__overlay` (centred message covering the media, for
"starting" / error states) and `pt-media__frame` (viewfinder box with a dimmed surround).

**Table** inside a card: `pt-tblwrap` › `table.pt-tbl`. Cells: `pt-r` (right), `pt-num`,
`pt-wrap` (allow wrapping), `pt-c-min`, `pt-c-opt` (optional column, dropped under 1024px),
`pt-c-actions` (› `pt-cluster` of `pt-btn--sm` /
`pt-ibtn`), `pt-r` (right-aligned **and tabular-nums**: use it on every money, count and date column, head and cells), `pt-ref` (first-column link, bold), `pt-cell-sub` (second line). `pt-tbl--rows`
makes the whole row click through to the `pt-ref` link. `pt-tbl--stack` turns rows into
labelled cards under 760px: give every `td` a `data-label` (the column name; omit on the first
and actions cells). `pt-tbl--swap` hides the table under 760px and shows the `ul.pt-list` right
after it instead (a different row layout, not stacked cells). Long tables without `--stack`
scroll sideways.

**List rows** `ul.pt-list` › `li` › `pt-list__ic`, `pt-list__main` › `pt-list__title` (may be
a link) + `pt-list__sub`, `pt-list__end`. **Timeline** `ol.pt-timeline` › `li` › `b` + `small`.

**Key-value** `dl.pt-kv` (`--2`, `--3`) › `pt-kv__item` (`--wide`) › `dt` + `dd`.

**Forms** `pt-form` (18px column), `pt-grid2` / `pt-grid3` (collapse < 720 / < 900), `pt-fwrap`
(a control with its message and help lines, for controls that carry their own label),
`pt-span` (full row), `pt-field` › `pt-label` (`pt-req`, `FieldInfo`), `pt-input`
(`input`, `textarea`), `pt-select`, `pt-affix` (› `pt-input` + `<span>€</span>`; `--pre`),
`pt-help`, `pt-msg pt-msg--err|--warn|--ok`, `pt-counter`. Invalid = `aria-invalid="true"`;
read-only = `readOnly` (dashed). `fieldset.pt-fieldset` › `legend.pt-label`. Checkbox / radio:
`label.pt-check` › `input` + text. Switch: `<input type="checkbox" role="switch"
className="pt-switch">` (inside a `pt-check` label). `FloatingInput` is skinned automatically
inside `pt-page` / `pt-layer`; use it for identity-style fields (name, email), `pt-input` for
dense editors. A read-only `FloatingInput` gets the dashed read-only skin; `pt-trail` is its
44px trailing slot (lock icon, action).

**KPI** `pt-kpis` (`data-count={n}`, responsive 5→6-col→2) › `StatCard` /
`pt-card pt-kpi` › `pt-kpi__top` (`pt-tile--sm`, `pt-kpi__lbl`, `pt-info`), `pt-kpi__val`,
`pt-kpi__sub` (`--warn`), `pt-kpi__bar > i`; `pt-kpi--err`; `pt-kpi__link` (stretched link).

**Notes** `pt-note pt-t-*` › svg + `pt-note__body` (`b` + `p`). **Panel** (dashed action row)
`pt-panel` (`--good`, `--warn`) › `pt-panel__text` + one `pt-btn`.

**Identity card** `pt-card pt-idc` › `pt-idc__cover`, `pt-idc__in` › `pt-avatar` +
`pt-idc__text` (`b`, `small`, `pt-pill`), optional `pt-kv`, `pt-callout`, `pt-lnav` (section
links, `aria-current`). Put it in the rail of `pt-split`, wrapped in `pt-sticky`.
`b.pt-idc__fallback` dims a name that is only the email; add `pt-bump` to the avatar to replay
a pop when its initials change; `pt-idc__cover--sk` and `pt-avatar--sk` are the skeleton
variants.

**Callout** `pt-callout pt-t-warn` (any tone) › svg + `div` (`b`, `p`, a `pt-link`): a titled
hint with an action at the edge of a card, roomier than a `pt-note`.

**States** `pt-state` (`--inset` under a card head, `--err`) › `pt-state__ic` (`--sm`), `b`,
`p`, `pt-btn`; `pt-statecard` (a card that is only a state). **Skeletons** `pt-sk` (block) /
`pt-sk--inline`, `pt-sk-stack`, `pt-sk-rows` › `pt-sk-row`, `pt-sk-steps` (row of step
placeholders) and `pt-sk-pane` (a 520px pane placeholder). **Modal** `pt-modal__text`,
`pt-modal__foot`. **Toast** from `useToast`. **Pager** `pt-pager` (`--sticky`).

**Steps** (a flow that spans cards or pages) `pt-steps` › `ol.pt-steps__list` › `li.pt-step`
(`--done` `--cur` `--todo`) › `pt-step__dot` / `pt-step__text` / `pt-step__line`, `p.pt-steps__cap`
("Step 2 of 3", shown when the indicator is narrow); use the `Stepper` primitive (`StepIndicator` is its three-step password flavour).
`pt-panes` › `pt-pane` (`--forward` / `--back` slide in from that side; `h3`, `p.pt-lead`) shows
one step's content at a time; `pt-cluster--loose` is a wrapping button row (10px 16px gap) and
`pt-tile pt-tile--halo` a 64px icon tile with a pulsing ring, for a waiting state.
`pt-panel--spaced` adds the top margin a panel needs below a form. **Strength** `pt-strength`
(`data-s` 1–4) › `pt-strength__bars > i` ×4 + `pt-strength__row`; `ul.pt-rules` › `li` (`pt-rules__ok`).

**Notes, extras** `pt-note--shake` (error that appears after a submit) and `pt-note--leaving`
(collapses out; remove on `animationend`); `pt-note__actions` › `pt-note__action` (inline link or text
button under the note text, `--neutral` for the foreground colour). `pt-msg--muted` / `pt-msg--center`
for a quiet centred status line. `pt-check--sm` (13px label, no min height) and `pt-check--top` (box
aligned to the first line of a wrapping label). `pt-ulink` (underlined link in the text colour),
`pt-linkrow` (small links separated by dots). `pt-sr` is the one visually-hidden recipe, for inputs too.

**Floating input** `pt-float` › `pt-float__icon`, `pt-float__input` (`--trailing`), `pt-float__label`,
`pt-float__ok` (`--on`), `pt-float__toggle` (`--text`); use `FloatingInput` / `PasswordField`.
**Strength** also has `pt-strength--inline`: the same markup as the segmented meter, drawn as four thin
segments with the level at the right edge (`PasswordLengthMeter` without `segmented`).
**Viewer** `dialog.pt-layer.pt-viewer` › `pt-viewer__head` (`pt-viewer__title`, `pt-viewer__open`, a
`pt-ibtn pt-ibtn--sm` close), `iframe.pt-viewer__frame`: a native dialog showing a document
(`LegalDocLink`).

**Charts** a card body `pt-cbody pt-cbody--chart` holds `pt-chart` (the plot box; `is-dim` fades
it) with an `svg` inside: `pt-chart__gl` (`is-base`) grid lines, `pt-chart__line` (`is-draw` traces
it in; set `--len`), `pt-chart__area`, `pt-chart__xh` + `pt-chart__dot` (hover), `text` for labels;
`pt-chart__tip` is the hover tooltip and `pt-chart__empty` the empty overlay. `pt-chart__line--2` / `--3` colour a second and third series; `ul.pt-chart__key` above the plot names them in the same order. `pt-tblbox` is the
same data as a small bordered scrolling table. Skeleton: `pt-chart__sk-y` / `-bars` / `-x`.
Gradient `<stop>`s take `pt-stop-deep` / `pt-stop-pri2` instead of a literal `stopColor`.
**Meters** `ul.pt-meters` rows of label, `pt-meter` track and value; `pt-meters--labelled` widens the label column for words. `pt-list__title--wrap` lets a list row's title wrap as a sentence. The shell header's `ds-ibtn` can carry a `ds-ibtn__badge` count (the alerts bell).
**Gauge** `pt-cbody pt-cbody--center` centres a figure: `pt-gauge` (half-circle `svg` with
`pt-gauge__trk` + `pt-gauge__val`, `pt-gauge__trk--idle` while loading, `pt-gauge__num` › `b` +
`small`) beside or above `pt-side` › `pt-cap` (icon + caption line) + `pt-legend` (`i`, `i.is-free`).

**Motion** `pt-rise` + `--i` stagger (`--dur-stagger` steps). Reduced motion is handled
centrally (see Tokens): skeletons hold still, spinners keep turning.

## Page anatomies

**List page** — `pt-page` › `PageHeader` (primary action in `actions`) › optional
`pt-kpis` of `StatCard` › `Toolbar` (`SearchInput`, filter `pt-select`s / `Tabs`,
`ViewToggle`, `count`) › `TableCard` with `table.pt-tbl.pt-tbl--stack` (or `pt-cards` of
`Card`s for card views, `pt-media--map` for the map view) › `Pagination`. Empty list: an
`EmptyState variant="inset"` inside the `TableCard`, or the default card variant on its own
(say whether filters caused it, and offer a clear-filters `action`).

```tsx
<TableCard label={t('title')}>
  <table className="pt-tbl pt-tbl--stack pt-tbl--rows">
    <thead>
      <tr>
        <th scope="col">{t('cols.ref')}</th>…
        <th scope="col" className="pt-r">
          {t('cols.amount')}
        </th>
        <th scope="col">
          <span className="pt-sr">{t('cols.actions')}</span>
        </th>
      </tr>
    </thead>
    <tbody>
      {items.map((b) => (
        <tr key={b.id}>
          <td className="pt-ref">
            <Link href={`/dashboard/bookings/${b.id}`}>{b.ref}</Link>
            <span className="pt-plate">{b.plate}</span>
          </td>
          <td data-label={t('cols.facility')}>{b.facility}</td>
          <td data-label={t('cols.amount')} className="pt-r pt-num">
            {money(b)}
          </td>
          <td data-label={t('cols.status')}>
            <StatusPill tone="good" dot pulse>
              {t('status.active')}
            </StatusPill>
          </td>
          <td className="pt-c-actions">
            <div className="pt-cluster">…</div>
          </td>
        </tr>
      ))}
    </tbody>
  </table>
</TableCard>
```

**Detail page** — `pt-page` › `PageHeader crumbs={[{ label: listTitle, href: list }, { label: recordName }]}`
`titleAccessory={<StatusPill …/>}` `actions={…}` › `pt-split` › rail (`pt-sticky` ›
identity/summary card: `pt-idc`, or a `Card` with `KeyValueGrid`) + `pt-col` of section
`Card`s (`CardHead` with tile + title + sub, `pt-cbody` › `KeyValueGrid` / table / list).
Record sections that are separate routes use `Tabs line`.

**Editor page** — `pt-page` › `PageHeader crumbs=…` › `<form>` › `pt-col` of section `Card`s
(`CardHead` icon + title + sub; `pt-cbody pt-form` › `pt-grid2` of `Field`s) ›
last card ends with `<SaveFooter dirty pending justSaved onDiscard />`. Save success →
`useToast().show(…)`; save failure → `<Notice tone="bad" role="alert">` in the body with a
retry. Simulators / previews sit in the `pt-split--end` rail.

```tsx
<Card index={1} labelledBy="tariff-basics">
  <CardHead
    titleId="tariff-basics"
    icon={<Tags size={20} strokeWidth={1.8} />}
    tone="violet"
    title={t('basics.title')}
    sub={t('basics.sub')}
  />
  <div className="pt-cbody pt-form">
    <div className="pt-grid2">
      <Field id="name" label={t('name')} error={errors.name} help={t('nameHelp')}>
        <input
          id="name"
          name="name"
          className="pt-input"
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={describedBy('name', { help: true, error: errors.name })}
        />
      </Field>
    </div>
  </div>
  <SaveFooter dirty={dirty} pending={pending} justSaved={flash} onDiscard={reset} />
</Card>
```

**Modal** — `<Modal title=… open onClose>` › `p.pt-modal__text` › fields › `<div
className="pt-modal__foot">` with `pt-btn` Cancel then the primary (`--pri`, or `--danger` for
destructive) action.

## Status tone mapping

Pick by meaning, consistently across the app:

| Meaning                                          | Tone             | Pill decoration      |
| ------------------------------------------------ | ---------------- | -------------------- |
| Live / in progress (checked in, active session)  | `good`           | `dot pulse`          |
| Healthy / done well (published, active, paid)    | `good`           | `Check`              |
| Scheduled / confirmed / informational            | `blue`           | `Check` or none      |
| Waiting on someone (pending, invited, review)    | `warn`           | `Clock`              |
| Failed / cancelled / suspended / rejected        | `bad`            | `X`                  |
| Finished / archived / expired / draft / disabled | `neutral`        | `CheckCheck` or none |
| Role or plan labels                              | `pri` / `violet` | none                 |

Icon tiles in card heads and KPIs use the category tones (`blue` facilities, `violet`
tariffs/plans, `green` bookings, `amber` money, `cyan` occupancy/capacity); `good`/`warn`/`bad`
are for status only. Lucide icons: 20px in card tiles, 19 in KPI tiles, 16 in buttons, 13
(strokeWidth 2.4) in pills; strokeWidth 1.8 elsewhere; always `aria-hidden="true"`.

## i18n

Every visible string and every `aria-label` comes from `messages/en.json` + `el.json` (same
keys, `pnpm run check:i18n`). Page copy lives in the page family's namespace; shared chrome
strings (pagination, search, view toggle, close, retry, save bar, loading) live in `portal.*`
and the components already use them — do not pass English literals.

Format every number, money amount and date with the portal formatters, the one place the
app locale becomes an Intl tag (`en` is en-IE, `el` is el-GR; `src/lib/dashboard-format.ts`):
`useDashboardFormatters()` in components, `await getDashboardFormatters()` in async server code.
They offer `number`, `percent`, `money(cents, currency)`, `dateTime(value, options)` and the chart
helpers. Never construct `Intl.*` with a literal locale or use `toFixed` for display; helpers such
as `formatBookingDate(iso, format)` take the formatters as their last argument.

## Tests

Each family adds a `*.test.tsx` next to its components (vitest + Testing Library, jsdom,
`NextIntlClientProvider` with `messages/en.json`, `vi.mock('next/navigation')`, see
`src/components/portal/Portal.test.tsx`). Query by role and accessible name, not by class.
Cover: loaded / empty / error states (retry calls the right refetch), filters and pagination
hrefs, dirty → discard → save → saved flow in editors, dialogs (open, Escape, confirm), and
any role-dependent rendering. Existing tests must keep passing.

## Additions

`badgeTone(variant)` (`portal/tone.ts`) maps legacy `ok|warn|bad|neutral` badge variants onto
`StatusPill` tones. `portal.clearFilters` is the shared label for the clear-filters `action` of
a filtered empty list.

`pt-card--active` marks the selected / current card of a set (brand ring), `pt-card--fill`
makes a card stretch so the last child of its `pt-cbody` sits at the bottom in equal-height
grids (plan cards), `pt-figure` (› `small` for the unit) is a headline number such as a price.
`Segmented` also drives URL-backed period pickers: call `router.push` in `onChange`
(`DateRangeControl`). The `pt-kpi__bar > i` meter takes a dynamic `width` and serves as a
`role="progressbar"` for coverage/usage bars.

## Additions: confirm dialogs and reason fields

`TextareaField` (`@/components/portal/TextareaField`): label + `pt-input` textarea; `invalid` +
`invalidMessage` show as an error only after the person has typed or left the field, so a
confirm dialog does not open on a red message. `Notice` bodies may hold a `<b>` + `<ul>`
(blocker / warning / effect lists) and a `label.pt-check` (acknowledge box). Confirm dialogs: body
`p.pt-modal__text`, optional `Notice tone="bad" role="alert"` for a failed action, then
`pt-modal__foot` with `pt-btn` Cancel and the confirm (`pt-btn--danger` when destructive, `--pri`
otherwise; pending = `disabled` + `aria-busy` + `<Spinner size={15} />`). A `pt-cfoot` with only a
`pt-btns` pushes it right, for cards whose action is not a save (assign, override).

## Shared building blocks added by the team / invites family

- `@/components/portal/DataTable` — `DataTable<T>`: `TableCard` (`title` + `id`, or just `label`) + stacked-row
  `pt-tbl` from a `columns` array (`id`, `header`, `cell`, `kind: 'primary' | 'actions' | 'num' | 'date'`,
  `sort`); `empty` renders a `StateBlock` (with an optional `action`) instead of the table, and a page that
  draws its own empty state omits it. `linked` makes the whole row click through. Server-component
  friendly; the sort pieces below are the only client code in it. See "Sortable tables".
- `@/components/portal/LockedFeature` — generic stand-in for any plan-gated section (ratings insights
  today, business insights next). Props: `titleId`, `title`, `pitch` (what the plan adds, one or two
  sentences), optional `upgradeLabel`, `preview` (decorative placeholder, never real data; defaults to
  blurred meter rows) and `index`. The preview is `aria-hidden` and `inert`; the control is
  `UpgradeLink`, which says "contact sPark" while billing is off. Render it when the entitlement is
  missing instead of the section, and hide any write controls.
- `pt-stars` / `pt-feed` (`portal/rating.css`) — star rating (`--fill` is the filled percent) and a
  list of posts (head, body, nested `pt-feed__reply`); built for reviews but not tied to them.
- `@/components/portal/ConfirmDialog` — confirm pattern for resend / revoke / remove: copy, optional
  controls (`children`), `notice`, Cancel + confirm (`tone` pri | danger). Confirms through
  `onConfirm` + `pending`; while `pending` it cannot be dismissed. Drive it with `useConfirmAction`.
- `@/components/InviteFormCard` — form card (head, `notices`, two-column fields, submit) for any
  "send an invite" form; `@/components/InviteStatusPill` — PENDING / ACCEPTED / EXPIRED / REVOKED pill.

- `@/components/portal/DetailSkeleton` — loading shape of a detail page: identity-card rail
  (`facts` key/value rows) beside `sections` section cards. Put it inside `PageLoading` with `back`.

## Additions: editor form pieces

`EditorForm` (`portal/EditorForm`): the editor `<form className="pt-col">` with the save-failure
`Notice` and a "fix before saving" issue list above the section cards. `NullableNumberField`: number
input plus a checkbox that switches it off (Unlimited / No discount). `SwitchField`: labelled
`pt-switch` with info + help. `CheckboxGroup`: `fieldset.pt-fieldset` of `pt-check` options.
`EditorSkeleton`: section cards of field rows ending in the save bar, for an editor's loading.tsx.

## Additions: pricing-style editors and pickers

`NumberStepper` (`portal/NumberStepper`): `– value +` for small bounded numbers (`id` for a `Field`
label, `label` names the buttons, `step`/`min`/`max`/`formatValue`). `pt-repeat` › `pt-repeat__row`
(`pt-field`s + a trailing `pt-ibtn pt-ibtn--bad`; `pt-field--wide` for a wider field) is an editable
list with an "add" `pt-btn pt-btn--sm` under it. `pt-chips` › `pt-chip[aria-pressed]` toggles short
options such as weekdays. `pt-tbl--grid` (inside `pt-tblwrap`) is a table of inputs with a sticky
`th[scope=row]`; `pt-affix pt-affix--pre` keeps the unit in the cell. `dl.pt-sum` (`div` › `dt` + `dd`,
`pt-sum__total` last) is a receipt-style summary. `SwitchField` takes `disabled`.

`DateTimePicker` (`pickers/DateTimePicker`, `mode` date | time | datetime, string values, `id` for a
`Field` label): a `pt-input pt-pick` trigger plus a portalled `pt-layer pt-popover` holding `pt-cal`
(calendar) and `pt-timecols`. Chrome strings live in `portal.picker`; dates follow the active locale.

## Additions: lists with selection, comboboxes, meters, map overlays (facilities)

`pt-bulk` (› `pt-bulk__count`, `pt-bulk__actions`, `pt-bulk__clear`; `role="toolbar"`) is the sticky
selection bar above a list or table; a `label.pt-check` in a `th` keeps the head's type, and a row with
a checked box tints. `pt-cardlink` on a card's title link stretches it over the whole card (use with
`pt-card--hover pt-card--clip`; `CardHead` `actions` stay clickable above it). `pt-combo` › `input` +
`ul.pt-combo__list` › `li.pt-combo__opt[aria-selected]` (+ `small`) is a text input with a floating
option list. `pt-meter` (› `i` with `--from` / `--to` percentages) is a filled range track, `ul.pt-meters`
rows are label · track · value. Over a `pt-media--map`: `pt-mapchip` (`--top`, `--bl`), `pt-mapctl` ›
`pt-mapbtn` (fixed white, like Google's own controls), `pt-card pt-mapcard` popup, and `pt-pin` (colour from a
`pt-t-*` tone; `--count` for clusters).

## Feedback contract, unsaved-changes guard, optimistic toggles

**Toasts are portal-wide.** `DashboardShell` mounts one `ToastProvider` (`portal/Toast`); call
`useToast().show(text, 'good' | 'bad')` from anywhere in the shell. The toast outlives the
button or dialog that raised it, so a revoked row can unmount and still be acknowledged. Do not
render a toast inside a page.

**Every confirm dialog follows one contract**, implemented by `useConfirmAction({ run,
successMessage, onSuccess?, redirectsOnSuccess? })` (`portal/useConfirmAction`) and spread onto
`ConfirmDialog` with `{...action.dialogProps}` (`open`, `onClose`, `onConfirm`, `pending`,
`notice`); the trigger calls `action.openDialog()`.

- `run` resolves to `{ ok: true }` (the dialog closes and `successMessage` toasts, then `onSuccess`
  runs, e.g. `router.refresh()`), `{ ok: true, warning }` (success with a caveat, e.g. resent but
  not delivered: stays open under a warn `Notice`, no toast) or `{ ok: false, error }` (stays open
  under the error `Notice`; `error` may be a node, e.g. text plus an upgrade link).
- Cancel, Escape and the backdrop do nothing while pending.
- A server action that ends in `redirect()` on success sets `redirectsOnSuccess`: the redirect is
  the success signal (a redirect to `/login` is not) and still reaches the router.
- Bulk buttons that skip a dialog call `useToast().show(…)` themselves on success.

**Unsaved changes.** `useUnsavedChangesGuard(dirty)` (`portal/useUnsavedChangesGuard`) returns the
"Leave without saving?" dialog; render it inside the editor. While `dirty` it prompts on reload /
tab close, catches same-origin link clicks anywhere in the shell (sidebar, tab bar, `PageHeader`
back link) and the browser Back button; Stay keeps the editor, Leave continues. Pass
`dirty && !pending` so the guard steps aside while a save is in flight, and it disarms by itself
once saving or Discard clears `dirty`. Every `SaveFooter` editor passes `onDiscard`.

**Optimistic toggles.** A switch that round-trips to a server action flips at once with
`useOptimistic` inside the `startTransition` that awaits the action, rolls back by itself when the
transition ends without committing the new value, and reports a refusal with `show(…, 'bad')`
(`BillingFlagToggle`, `PublishFacilityToggle`, the crawl switch in `IngestionPanel`). Destructive
and multi-step actions are never optimistic.

## Sortable tables, breadcrumbs, numeric columns, guided empty states

**Sortable tables.** A `DataTable` column opts in with `sort: { value: (row) => string | number | null,
firstDir? }`; its head becomes a button (`pt-sort`) inside the `th` (`SortHeader`) with `aria-sort` on the `th`, a
chevron for the direction, and under 760px, where the heads are hidden, one "Sort by" select (`pt-sortbar`) above the
stacked rows (`SortSelect`, column x direction). The sort lives in the URL as `?sort=<column id>&dir=asc|desc`
next to the filters and is written with `router.replace` (`useUrlSort`); every change drops `skip`. Clicking
a new column starts at `firstDir` (ascending unless set; dates use `desc`), clicking it again flips it,
and a click that lands back on `sort.default` (or, with no default, a third click) removes the params.
`sort.default` is the order the rows already arrive in: it reads as active while the params are absent and
does not reorder anything. Text compares naturally (`10` after `2`, case-insensitive), numbers numerically,
empty values stay last either way. Two sortable tables on one page rename the params with `sort.params`.

- **Only sort a table that holds the full result set.** `DataTable` then reorders the rows it was given
  (`SortedBody`, client side). A list the API pages gets no `sort` at all (bookings, users, mobile users,
  facilities, trash, approvals): sorting one page would pass a local order off as a global one, and the API
  has no sort parameter. A list the page loads whole and slices itself (tariffs) sorts in the page before the
  slice and tells the table `sort={{ presorted: true }}`; the helpers (`parseSort`, `sortRows` in
  `portal/sort.ts`) are plain functions for that, see `components/tariff-sort.ts`.
- Hand-rolled tables use the same pieces: `SortHeader` for the `th`, `SortSelect` above the table.

**Breadcrumbs.** `PageHeader crumbs` is a tuple of ancestors (`{ label, href }`) ending with the current page
(`{ label }`, which may be a `Skeleton` while the record loads); it renders `nav.pt-crumbs[aria-label] › ol.pt-crumbs__list` with
`aria-current="page"` on the last item. Under 640px the list collapses to one `pt-back` link to the
second-to-last crumb, derived from the same array, so a page never passes a separate back link. Use it on
every record, editor and "new" page, in `loading.tsx` and `error.tsx` too (`PageLoading`, `RouteError`
take `crumbs`). Parent labels are the list's own title; `portal.breadcrumbs.unavailable` stands in for a
record that failed to load.

**Numeric columns.** `kind: 'num'` (money, counts) and `kind: 'date'` right-align head and cells; every
`pt-r` cell is tabular-nums. `num` adds the `pt-num` weight. KPI values (`pt-kpi__val`), `pt-figure` and
`pt-sum` are already tabular.

**Guided empty states.** `StateBlock` / `EmptyState` / `DataTable empty` take `action`: a
`pt-btn pt-btn--pri pt-btn--sm` link or button, shown only when the person can take it (reuse the page's own
permission or headroom flag, as the header button does). An empty list that is filtered offers
clear-filters instead. `FocusTargetButton` (`portal/FocusTargetButton`) is the action for a list whose
create form is on the same page: it focuses the form's first field (`lib/invite-field-ids.ts` names them).

## Command palette (header search)

`CommandPalette` (`portal/CommandPalette`, mounted once by `TopBar` with the role-filtered nav items) is the
header's search pill (`.ds-search`, ≥ 1100px) and icon button (`.ds-search-btn`), and opens on Ctrl/⌘+K or
`/` outside a text field. It is the shared `Modal` (`wide`; a full-screen sheet under 560px) holding
`pt-palette` › `pt-palette__field` (the `role="combobox"` input) › `pt-palette__results` › `[role=listbox]` of
`[role=group]`s (`pt-palette__head`) of `a.pt-palette__opt[role=option]` (`pt-palette__ic`, `pt-palette__main`
› label + `small`, `pt-palette__enter`), then `p.pt-palette__note[role=status]` and the key hints
`pt-palette__foot`. Focus stays on the input (`aria-activedescendant`); Tab is trapped in the dialog and
focus returns to the opener on close.

- **Pages** are the nav items plus the profile; **Actions** (`paletteActionsFor` in
  `CommandPaletteEntries.ts`) are links to existing new/invite pages, each shown only when its list page is
  in the viewer's nav (the same gate the target page applies). No palette entry mutates anything.
- **Records** come from the `searchPaletteRecords` server action (`lib/palette-actions.ts`): Zod-checked
  query (trimmed, 2–80 chars), role re-checked from the session, existing list endpoints through `apiFetch`,
  at most 5 per kind, only `id`, `label`, `sub`, `href`. Operator admins search their facilities; the
  platform tier searches facilities and, with `platform:tenant.read`, operators; accounts need
  `identity:user.read`, so only super admins get them. The client asks only when the nav holds one of those
  list pages, after 200ms, and drops replies to older queries.
- Every result is a real link, opened with a click (Enter clicks the active option), so an armed
  `useUnsavedChangesGuard` intercepts it like any other link. Never navigate from the palette with
  `router.push`. Strings live in `portal.palette`.

## Logged-out surface

`main.pt-auth` (`portal/auth.css`) is the page of every route outside the dashboard shell: the
ambient glow, a split layout from 900px (`pt-auth__hero` with the occupancy grid beside
`pt-auth__panel`), a centred card from 600px and a bare full-height column below. `AuthShell` renders
the frame: `pt-auth__layout` › `__hero` (`__headline`, `__lead`, `__occ` › `__cell--taken|free|held`)

- `__panel` › `__stack` › `__brand` (`__lockup`, `__wordmark`, `__tagline`), `__card` (`--exiting`;
  `__title`, `__context`) and the `pt-linkrow` legal footer. `isExiting` adds the `--exiting` modifiers.
  Inside a card: `pt-auth__form` (one column; `pt-auth__item` staggers its children in, `pt-auth__step`
  with `--forward` / `--back` slides a login step), `pt-auth__links` (centred small links, `--row`,
  `__back`), `pt-auth__who` (signed-in-as row, `__avatar`, `__email`, `__who-change`),
  `pt-auth__recents` (`-title`, `-list`, `__recent`, `__pick`, `__forget`), `pt-auth__status`
  (`AuthStatusPanel`: `__status-icon`, `--ok|--warn`), `pt-auth__tips` (`--links`, `__doc`),
  `pt-auth__consent` (framed `LegalConsent`), `pt-auth__remember`, `pt-auth__signout`, `pt-auth__crest`.

**Same primitives, other skin.** The controls on these pages are the portal ones: `pt-btn pt-btn--pri
pt-btn--lg pt-btn--block` (`--ok` for "done", `--ghost` for the outlined one), `pt-note` +
`pt-t-bad|warn|good` (`AuthBanner`, `AuthNote`), `pt-msg`, `pt-help`, `pt-fwrap`, `pt-float`,
`pt-check`, `pt-tlink`, `pt-strength`, `pt-steps`. Under `.pt-auth` they read the `--login-*` /
`--base-*` tokens (48px buttons with the brand glow, the dark input, the tone triplets), all in
`portal/auth-skin.css`. Markup is identical on both surfaces; add a rule there, never a second class.
When `login-` / `base-` fold into the portal set, that file is deleted.

## Additions: secrets shown once (two-step verification)

`portal/secret.css`: `pt-qr` frames a QR code (`QrCode` renders it from `uqr`'s module matrix as
plain SVG) on a white quiet zone in every theme, because scanners need the contrast; `pt-secret` is
a key to type by hand (monospace, `user-select: all`, breaks anywhere); `pt-codes` is an `<ol>` of
one-time codes, two to a row. `RecoveryCodesPanel` composes `pt-codes` with copy and download
buttons; `TwoStepSetup` composes the whole enrolment (QR, key, code field, then the codes) and is
used by both the forced enrolment page and the profile card. On the logged-out surface their skin
comes from `auth-skin.css`, like every other primitive there.
