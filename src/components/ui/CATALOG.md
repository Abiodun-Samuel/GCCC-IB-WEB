# UI component catalog

Read this before creating any UI component. Keep it current: one entry per shared component
in `web/src/components/ui/`, in alphabetical order.

Entry format:

## ComponentName
- Purpose: one line
- Props and variants: key props only
- Example: `<ComponentName variant="primary">Save</ComponentName>`

## Alert
- Purpose: a message box (Nurvimo's soft alert): a very soft tinted box with a tinted border, text in the tone's colour, small type and a 16px icon. Always an icon and words, never colour alone.
- Props and variants: `variant` (`info` | `success` | `warning` | `error`), `title` (text-ui, medium), `children` (text-caption), `action` (a control at the end, such as "Try again"), `className`, `ref` (on the box). Error uses `role="alert"`; the others `role="status"`.
- Example: `<Alert variant="error" title="We couldn't load your numbers." action={<Button size="sm" onClick={retry}>Try again</Button>} />`

## AuthCard
- Purpose: the card on the public pages (sign-in, passwords, joining), after Nurvimo's AuthCardShell: a bordered card with a soft shadow and a thin blue line along the top, the page's h1 and a line under it, the content, and an optional footer line. Names the tab and focuses the heading like PageHeader.
- Props and variants: `title`, `description`, `footer`, `children`; `icon` (a node above the heading, such as an IconBadge), `align` (`start`, or `center` for whole-screen messages) and `width` (`wide` lets PageLayout widen to 672px, for a long form); other props go to the card.
- Example: `<AuthCard title="Welcome back" description="Choose your church, then sign in with your email and password."><SignInForm … /></AuthCard>`
- `AuthQuestionSkeleton({ title })` (AuthCard/AuthQuestionSkeleton.jsx): an emailed link's question while the link is checked: the card with its heading, two lines of words and a button (stopping emails, unsubscribing from the newsletter).

## Avatar
- Purpose: a person's initials on our blue gradient, beside their name (decorative, `aria-hidden`).
- Props and variants: `name`, `size` (`xs` | `sm` | `md`), `className`. `initialsOf(name)` gives the two letters.
- `src`: the person's photo (a signed link); shown round, falling back to the initials if it can't load. Sizes `xs` | `sm` | `md` | `lg` (80px, profile pages) | `xl` (96px, the person's page, phase R).
- `loading`: `lazy` in long lists (the people and Members lists), so a photo loads only near the screen.
- Example: `<Avatar name={me.account.name} size="xs" />`

## BackLink
- Purpose: the small "← List" link above a page opened from a list (2C item 14), read as "Back to List". PageHeader draws it from `back`; a person's page draws it above its banner.
- Props and variants: `to`, `label` (where it goes), `state` (router state, say the list's filters), `tone` (`page`; `feature` on our navy, as in PageHero).
- Example: `<BackLink to="/dashboard/first-timers" label="First timers" />`

## Badge
- Purpose: a short status label as a soft pill. Always words; a status badge also carries its icon.
- Props and variants: `tone` (`neutral` | `brand` | `success` | `warning` | `danger`), `size` (`xs` | `sm` default | `md`), `icon` (a lucide component, shown before the words), `children`, `className`. The status maps (`ACCOUNT_STATUS`, `CHURCH_STATUS`) hold each status's label, tone and icon.
- Example: `<Badge tone="success" icon={CircleCheck}>Active</Badge>`

## BirthdayField
- Purpose: "Date of birth" as a day and a month side by side, and with `withYear` an optional year. Use it on forms built with React Hook Form; the fields are `birth_day`, `birth_month` and `birth_year`.
- Props and variants: `control`, `label`, `optional`, `withYear`.
- Example: `<BirthdayField control={control} label="Date of birth" optional withYear />`

## BrandMark
- Purpose: a logo on a white rounded tile (white in both themes; logos are drawn for white): the church's own logo, or the GCCC mark (named for the church) when it has none (WebP with a PNG fallback). Until it's known which, and until the logo's picture has downloaded, a pulsing block of its height holds its place on the same tile, so the mark never shows first and then changes.
- Props and variants: `name` (the church, for the alt text), `logoUrl` (optional), `loading` (pass it while the church's details are on their way: `useChurchProfile().isPending`), `size` (`xs` 28px in table cells | `sm` 36px in the header | `md` for the public pages), `className`.
- Example: `<BrandMark name={church?.name ?? APP_NAME} logoUrl={church?.logo_url} loading={profile.isPending} size="sm" />`
- `LogoPicture` (same folder) is the picture and its block without the tile, for a logo drawn another way (the website's header).

## Button
- Purpose: every button in the app (Nurvimo's look: lifts on hover and presses in, animated, and still under reduced motion).
- Props and variants: `variant` (`primary` | `secondary` | `soft` | `ghost` | `danger` | `feature` and `feature-outline` for buttons on the dark feature banners), `size` (`lg` 44px, for calls to action such as the homepage's | `md` 38px | `sm` 34px | `xs` 30px | `icon` a 38px square (`CONTROL_SQUARE`, the header controls' size) with a `size-5` icon, named with `aria-label`; at least 42px on touch screens; owner 2026-12-12), `loading`, plus native button props. Defaults to `type="button"`. `buttonClasses(variant, size)` gives the look to other elements. Heights and the focus ring come from `controlSize.js` (`CONTROL_HEIGHT`, `TOUCH_HEIGHT`, `CONTROL_SQUARE_SM` for a tool inside a field, `FOCUS_RING`, `FOCUS_OUTLINE`, `FIELD_LOOK`), which fields share, so a field and the button beside it line up.
- Example: `<Button type="submit" loading={mutation.isPending}>Save</Button>`

## Card
- Purpose: a flat white (dark: charcoal) bordered card on the grey canvas.
- Props and variants: compound `Card`, `Card.Header`, `Card.Body`; each takes native props and `className`.
- Example: `<Card><Card.Header>Logo</Card.Header>…</Card>`

## ChartFigure
- Purpose: a chart with its caption and its numbers (phase G). Chart.js draws it on a canvas loaded after the page (`ChartCanvas`, lazily), named by a one-line summary; "Show the numbers" opens a real table of every value, so nothing is read from colour or the canvas alone. Colours come from the `--chart-1`…`--chart-4` tokens (validated with the dataviz palette) and follow dark mode. A line runs on past labels where its series has no value (`null`), so two services held on different days each keep a line. The numbers' box takes focus, so a wide table scrolls from the keyboard. With no data it says `empty` instead; `ChartFigureSkeleton({ title, horizontal, icon })` has the figure's shape while the numbers load: its caption, the chart's box (taller for horizontal bars) and the numbers' row.
- Props and variants: `title`, `summary`, `kind` (`line` | `bar`), `labels`, `series` ([{ label, values }]), `labelHeading` (the table's first column), `horizontal` (bars), `empty`, `icon` (the round brand icon by the caption, design A).
- Example: `<ChartFigure title="Unit sizes" kind="bar" horizontal labelHeading="Unit" labels={['Prayer']} series={[{ label: 'Members', values: [12] }]} summary="Prayer is the largest: 12 members." empty="No units yet." />`

## CompactStats
- Purpose: a few small numbers inside a panel, each under its label, as a list named for them (email health, Trends). Smaller than StatTile, for a panel rather than a page.
- Props and variants: `label` (names the list), `stats` ([{ label, value, warn }]; `warn` shows the number in the warning colour), `className` (the grid's columns at each width); `CompactStatsSkeleton({ count, className })`, a tile per number in the same grid.
- Example: `<CompactStats label="The last 7 days" className="grid-cols-2 sm:grid-cols-4" stats={[{ label: 'Sent', value: '12' }, { label: 'Failed', value: '2', warn: true }]} />`

## Checkbox
- Purpose: a tick box with a label that can wrap (react-aria), its error linked to the box. For yes/no confirmations such as consent; use Switch for settings.
- Props and variants: `children` (the label), `isSelected`, `isIndeterminate` (some of what it stands for is ticked: a dash in place of the tick), `onChange(bool)`, `error`, `name`, `isDisabled`, `ref` (lands on the box). Bound to a form: `CheckboxField`. `TickBox` is the box alone, for a react-aria `Checkbox` with no words beside it (a photo's, on Website photos).
- Example: `<Checkbox isSelected={agreed} onChange={setAgreed} error={errors.consent?.message}>They agreed to be contacted</Checkbox>`

## CheckboxGroup
- Purpose: tick any number of a few options (react-aria), each on a tile that can say in a second line what it means; the group's error is linked to every box. For one of them use RadioGroup; for a long list, a Select with `selectionMode="multiple"`. In `Checkbox/CheckboxGroup.jsx`, which also exports the tiles' grid (`CHOICES_GRID`) for a skeleton.
- Props and variants: `label`, `options` (`{ value, label, description }[]`), `value` (an array), `onChange(values)`, `error`, `ref` (lands on the first box, so a form can focus the group).
- Example: `<CheckboxGroup label="Who it goes to" options={GROUPS} value={field.value} onChange={field.onChange} error={error?.message} />`

## ConfirmDialog
- Purpose: asks before an action; shows loading while it runs and closes when it finishes (stays open if it throws).
- Props and variants: `title`, `message`, `confirmLabel`, `cancelLabel` (the way out, when "Cancel" would read as the action), `tone` (`default` | `danger`), `onConfirm` (may return a promise), `isOpen`, `onOpenChange`, and optional `confirmationText`: the action stays disabled until that text is typed exactly (for example a church's name before deleting it). Uses `role="alertdialog"`.
- Example: `<ConfirmDialog title="Deactivate Ada?" message="She won't be able to sign in." confirmLabel="Deactivate" tone="danger" onConfirm={() => deactivate.mutateAsync()} isOpen={open} onOpenChange={setOpen} />`

## Container
- Purpose: the dashboard's one centred column, up to 80rem (`max-w-7xl`), with the page gutters (16, 24, then 32px). The signed-in frame puts every page and the footer in it, so pages don't set their own width; they fill it with their own grid.
- Props and variants: native div props and `className`.
- Example: `<Container className="py-6"><Outlet /></Container>`

## CopyField
- Purpose: something to take elsewhere (a key, an address): a read-only field, chosen whole on focus, with Copy beside it (below it when narrow) and a toast.
- Props and variants: `label` (also names the button, "Copy Key"), `value`, `hint`.
- Example: `<CopyField label="Webhook address" value={settings.reports.address} />`

## DatePicker
- Purpose: a date field (react-aria): type day, month and year (UK order) or pick from a calendar. Plain 'YYYY-MM-DD' strings in and out; use it instead of native date inputs (react.md).
- Props and variants: `label`, `value` ('YYYY-MM-DD' or null), `onChange(iso|null)`, `minValue`, `maxValue` (limit typing and the calendar), `error`, `isRequired`, `optional` (adds a "Clear {label}" button while a date is chosen), `hint` (under the field, linked as its description), `name`, `ref` (lands on the calendar button). Bound to a form: `DateField`.
- Example: `<DatePicker label="Date reached" value={day} onChange={setDay} maxValue={today} />`

## DropdownMenu
- Purpose: a button that opens a menu of actions (react-aria): arrow keys move, Enter picks, Escape closes. Nurvimo's raised menu panel.
- Props and variants: `trigger` (the button's content), `triggerLabel` (names an icon-only button; include any visible text), `items` (`[{ id, label, icon, tone ('default' | 'danger'), disabled, onAction }]`; `disabled` greys a row that can't be chosen now, with a label that says why, and the keyboard passes over it), `triggerClassName`. The menu is named after its button. `MENU_PANEL_CLASSES` gives other header menus the same panel.
- `sections` (`{ id, title, items }[]`) instead of `items`: titled groups with a rule between them (react-aria MenuSection + Header); an empty section is left out; section ids must not repeat item ids.
- Example: `<DropdownMenu trigger="Options" items={[{ id: 'out', label: 'Sign out', tone: 'danger', icon: LogOut, onAction: signOut }]} />`

## EmptyState
- Purpose: what to show when a list is empty, and what to do next: a centred card with a haloed icon.
- Props and variants: `title` (an h2), `description`, `action`, `icon` (lucide, default `Inbox`).
- Example: `<EmptyState icon={UsersRound} title="No teams yet" description="Teams group workers who follow up together." action={<Button>Add a team</Button>} />`

## ErrorState
- Purpose: why something couldn't load, with "Try again". Shows the offline message when offline, the API's message and "Reference: {requestId}" when there is one, otherwise "Something went wrong.".
- Props and variants: `error`, `onRetry`. Its heading is "This couldn't load".
- Example: `<ErrorState error={query.error} onRetry={query.refetch} />`

## FeatureBanner
- Purpose: the dark banner at the top of a home page (Nurvimo's upsell banner without the photo): eyebrow, title, line and actions on the feature colour with a soft blue glow; a region named by its title.
- Props and variants: `icon` (for the eyebrow), `eyebrow`, `title` (an h2), `description`, `actions` (Buttons or Links with the `feature` / `feature-outline` variants).
- Example: `<FeatureBanner icon={Sparkles} eyebrow="Grow your team" title="Share your join link" description="…" actions={<Button variant="feature">Copy join link</Button>} />`

## FeatureGlow
- Purpose: the soft blue light on a dark feature banner: a glow from the top right and a blurred circle low on the right. Decoration (`aria-hidden`, under the content).
- Props and variants: none. Put it first inside a `relative isolate overflow-hidden` box on `bg-feature` (FeatureBanner and a person's banner use it).
- Example: `<section className="relative isolate overflow-hidden rounded-control bg-feature …"><FeatureGlow />…</section>`

## FileUpload
- Purpose: choosing a file to upload: a labelled group with the current image (or the chosen file's name), a "Choose image" / "Choose file" button (React Aria `FileTrigger`) and Remove. Presentational; the caller checks and uploads the file.
- Props and variants: `label`, `labelVisible` (default true; false keeps the label for screen readers only, under a card header that already says it), `kind` (`image` | `file`), `accept` (MIME types), `onSelect(file)`, `hint`, `error`, `previewUrl` and `previewAlt` (images), `fileName` (files), `onRemove` (shows Remove while there's a preview), `isUploading`, `className`.
- `preview` (node): replaces the image box shown for `previewUrl` (the round photo on My profile).
- Example: `<FileUpload label="Logo" accept={['image/png']} previewUrl={church.logo_url} previewAlt="GCCC Ojodu logo" onSelect={upload} onRemove={confirmRemove} />`; a spreadsheet: `<FileUpload kind="file" label="People file" accept={SHEET_TYPES} fileName={file?.name} onSelect={setFile} />`

## FormControls
- Purpose: the shared controls wired to React Hook Form (label, control, hint, error, focus on error), so forms don't repeat the wiring.
- Props and variants: `TextField` (`label`, `hint`, `error`, `registration` = `register('x')`, plus input props); `SelectField` (`control`, `name`, `label`, `options`, `selectionMode`, `onChange`: told of each choice after the field takes it, when one field fills in another), `RadioField` (`control`, `name`, `label`, `options`); `SwitchField`, `CheckboxField` (`control`, `name`, `label`; `CheckboxField` also takes `isDisabled`, for a tick box that can't be used here); `DateField` (`control`, `name`, `label`, `minValue`, `maxValue`, `optional`, `hint`; the value is 'YYYY-MM-DD'); `NumberStepperField` (`control`, `name`, `label`, `minValue`, `maxValue`, `optional`, `hint`; a number or null).
- Example: `<SelectField control={control} name="role" label="Role" options={ROLE_OPTIONS} />`
- `PhoneField` and `WhatsappField` (`FormControls/PhoneFields.jsx`, phase O; import them from there): `PhoneField({ control, name, countryCode, label = 'Phone', optional, autoComplete })` takes the number the local way, shows the country's own example as the hint ("For example, 0802 123 4567. From another country? Start with + and the country code.") and tidies it when you leave it ("0803 123 4567"); send it with `toE164`. `WhatsappField({ control, name, sameName, countryCode })`: a tick ("This is my WhatsApp number too"), on to begin with, and a PhoneField for the WhatsApp number only when it's unticked; ticking again empties it. Send no WhatsApp number while `sameName` is true. Example: `<PhoneField control={control} name="phone" countryCode={church.country_code} />` then `<WhatsappField control={control} name="whatsapp" sameName="whatsapp_same" countryCode={church.country_code} />`.
- `TextField`/`TextAreaField` (`FormControls/TextFields.jsx`), `RadioField` (`FormControls/RadioField.jsx`) and `SelectField` (`FormControls/SelectField.jsx`) also have modules of their own: import them from there on a public page, so it doesn't load the date picker and the select.

## FormError
- Purpose: a form's error that isn't about one field (403, 429, server or network), as an alert. A 429 says when to try again (from Retry-After); a server error shows its reference. It scrolls itself into view when it appears (on a phone it sits above the form, out of sight).
- Props and variants: `error` (whatever the request threw, or null), `className`. Field errors (422) go on the fields with `applyServerErrors`.
- Example: `<FormError error={formError} />`

## FormSection
- Purpose: a titled group of form fields (a fieldset named by its title): the round brand icon badge, the title and an optional line under it, then the fields in a grid; groups after the first are set off by a rule.
- Props and variants: `title`, `description`, `icon` (lucide), `columns` (`1` | `2` default | `3`: two from 640px, three from 1280px), `children`, `className`. A field that should span the row wraps itself in `sm:col-span-2`.
- Example: `<FormSection title="Address" icon={MapPin} columns={3}>{fields}</FormSection>`

## FormField
- Purpose: a label, hint and error around one control, with the ids linked.
- Props and variants: `label`, `hint`, `error`, `required`, `children(field)` where `field` is `{ inputId, describedBy, invalid }`.
- Shared error look: `FormField/FieldErrorText.jsx` (`FIELD_ERROR_CLASSES` + `<FieldErrorText>`) is used by FormField, Select and RadioGroup so every field error matches.
- `optional` (FormField, RadioGroup, Select, DatePicker, and the FormControls wrappers) adds a quiet " (optional)" to the label via `FormField/OptionalMark.jsx`; it is part of the field's name.
- Example: `<FormField label="Email" error={errors.email?.message}>{(f) => <Input id={f.inputId} aria-describedby={f.describedBy} invalid={f.invalid} {...register('email')} />}</FormField>`

## Greeting
- Purpose: a home page's h1, "Good morning, Ada" by the viewer's local time, with a line under it; names the tab "Home" and takes focus like PageHeader. Long words wrap.
- Props and variants: `firstName` (as the person gave it; use `firstNameOf(person)` from `@/lib/format/format`), `subtitle`.
- Example: `<Greeting firstName={firstNameOf(me.account)} subtitle={`Here’s how ${me.church.name} is doing.`} />`

## HandoverFields
- Purpose: who takes someone's open people when they stop working with people (an account deactivated, someone leaving the Follow-up unit): one person, or shared across everyone who gets new first timers. Inside a React Hook Form form with fields `handover` and `hand_people_to`; `@/lib/forms/handover` has the schema, defaults, body and takers.
- Props and variants: `control`, `handover` (the watched choice), `takers` (`{ value, label }[]`), `takersLoading`.
- Example: `<HandoverFields control={control} handover={handover} takers={handoverTakers(accounts.data ?? [], member.id)} takersLoading={accounts.isPending} />`

## Honeypot
- Purpose: a public form's field that people never see or hear (`sr-only`, `aria-hidden`, out of the tab order): bots fill it in, and the server drops what they send. Every public form has one.
- Props and variants: `registration` (`register('website')`, the name the API checks).
- Example: `<Honeypot registration={register('website')} />`

## IconBadge
- Purpose: an icon on a soft tinted square or circle beside a label (decorative, `aria-hidden`).
- Props and variants: `icon` (a lucide component), `tone` (`primary` | `success` | `warning` | `danger` | `neutral` | `feature` for dark feature panels | `brand`, the one round icon by a card's or section's title: Panel, FormSection, SettingsSection, ChartFigure, design A), `shape` (`square` | `round`), `size` (`sm` 36px | `md` 44px | `lg` 56px), `className`.
- Example: `<IconBadge icon={CalendarClock} tone="primary" />`

## InfoRow
- Purpose: one labelled fact in a details list (`<dl>`), with a small decorative icon beside it (a person's contact card, a message's summary).
- Props and variants: `icon`, `term`, `children` (the value), `variant`: `plain` (a small grey icon by the term, the value under it), `chip` (the icon on a 32px blue square beside the term and the value; a person's page), `feature` (the same on the dark feature panels; a person's banner). The markup is a div holding just the `<dt>` and `<dd>` in every look.
- Example: `<dl className="flex flex-col gap-4"><InfoRow icon={Mail} term="Email">{person.email}</InfoRow></dl>`

## Input
- Purpose: a text input with the field look shared by every field (`FIELD_LOOK` in `controlSize.js`): the buttons' height, a light border, the focus colour as the focus border; 14px text (`text-control`), and 16px (15px placeholders) on touch screens, so iOS doesn't zoom. Works with React Hook Form's `register`.
- Props and variants: native input props plus `invalid`. `controlClasses(invalid)` gives the look to textareas.
- Example: `<Input id={f.inputId} type="email" autoComplete="email" {...register('email')} />`

## InsertImageDialog
- Purpose: puts a picture in an email (phase B, spec 17.4), opened by the editor's Picture button: tabs "Upload" (choose or drop a file; it uploads on Insert) and "Uploaded" (the library), a "Describe the picture" field (the `alt`), and Insert. An upload that fails says why and keeps the dialog open. Lives in `RichTextEditor/`; pages give it pictures through RichTextEditor's `images`.
- Props and variants: `isOpen`, `onOpenChange`, `images` (a `PictureSource`: `upload(file)` resolving to `{ url, width }` or rejecting with an Error saying why, `renderLibrary({ selected, onSelect })`, `accept` (MIME types for the picker)), `onInsert({ url, width, alt })`.
- Example: `<InsertImageDialog isOpen={open} onOpenChange={setOpen} images={images} onInsert={(picture) => { insert(picture); setOpen(false); }} />`

## Link
- Purpose: a link inside the app, inline or with a button's look.
- Props and variants: `to`, `variant` (`inline`; `feature`, in words on our navy; `button`), `buttonVariant` and `buttonSize` (any Button variant and size, when `variant="button"`), plus router Link props.
- Example: `<Link to="/dashboard/join-requests" variant="button" buttonVariant="feature-outline">Join requests</Link>`

## Modal
- Purpose: a dialog over the page (react-aria): traps focus, closes on Escape or the close button. Blurred backdrop, raised panel with a header strip; a bottom sheet on phones.
- Props and variants: `title`, `isOpen`, `onOpenChange`, `children`, `role` (`dialog` | `alertdialog`), `size` (`default`, or `full` for something large like a photo: the whole screen on a phone, above it up to 1024px wide and the screen's height less the backdrop's 16px edge, its body a flex column that fills the panel; phase R), `className`.
- Example: `<Modal title="Add an account" isOpen={open} onOpenChange={setOpen}>…</Modal>`

## NameFields
- Purpose: a person's first and last name (ADR 0012), side by side from 640px and stacked on phones, for any form that asks for a name.
- Props and variants: `register`, `errors`, `autoComplete` (true for the person's own name: given-name and family-name; off by default, for someone else's). Validate with `personNameFields('their' | 'your')` from `@/lib/forms/schemas`.
- Example: `<NameFields register={register} errors={errors} />`

## NotFoundState
- Purpose: a page for something that isn't there (an account, a person, a unit): an icon badge, the page's heading (h1), why it might be missing, and the way back, centred on the page (2F item 1). For an empty list inside a page, use EmptyState; for an address the app doesn't know, the StatusCard in NotFoundPage.
- Props and variants: `icon`, `title`, `description`, `action` (`{ to, label }`).
- Example: `<NotFoundState icon={UsersRound} title="Unit not found" description="It may have been deleted, or the link is wrong." action={{ to: '/units', label: 'Back to units' }} />`

## NumberStepper
- Purpose: a whole number to type or step with − and + (react-aria NumberField), 44px with a mouse or a finger, for counting at the door (phase M, the service counts). The arrow keys step it; an emptied field reports null; numbers are grouped ("1,200").
- Props and variants: `label`, `value` (number or null), `onChange(number|null)`, `minValue` (default 0), `maxValue`, `error`, `hint` (linked as its description), `optional`, `name`, `ref` (on the input). The buttons are named "Decrease {label}" and "Increase {label}". Bound to a form: `NumberStepperField`.
- Example: `<NumberStepper label="Men" value={men} onChange={setMen} maxValue={20000} />`

## PageHeader
- Purpose: a signed-in page's one h1, with its icon medallion and a one-line description, actions on the right from 640px (below on phones), over a rule; sets the tab title and moves focus to the heading on later pages. Every signed-in page passes an icon and a description.
- Props and variants: `title`, `description`, `actions`, `icon` (lucide; a 44px IconBadge, phones included).
- `back` (`{ to, label, state? }`): a small "← label" link (BackLink) above the title for a page opened from a list; read as "Back to label".
- Example: `<PageHeader icon={Users} title="Accounts" description="Everyone who can sign in to this church, and the invitations waiting." actions={<Button>Add an account</Button>} />`

## PageBanner
- Purpose: the top of a page about one thing (design A): a person, a unit, an event, a message, a form response, a member's sign-in. The back link above a navy feature panel with its glow: the picture (a round icon, or `media` such as a person's photo), the title as the page's h1 (names the tab, takes focus), a line under it, labels, the actions (grouped as "Actions"), then one to four facts (`InfoRow variant="feature"`) in as many columns. A region named by its title. `PageBannerSkeleton` mirrors it: the same parts, a word for the h1 until the name is known, pills, a block per button and the facts' terms over value blocks. Unlike PageHeader it has no margin of its own: put it first in the page's `flex flex-col gap-6` column, loading and loaded.
- Props and variants: `title`, `subtitle`, `icon`, `media`, `labels`, `actions` (Buttons and Links in the `feature` / `feature-outline` variants), `facts` ([{ key, icon, term, value }]), `back` ({ to, label, state }). Skeleton: `labels` (a count), `actions` (each block's width and place classes), `facts` ([{ key, icon, term }]).
- Example: `<PageBanner title={unit.name} subtitle="Unit" icon={UsersRound} back={{ to: '/dashboard/units', label: 'Units' }} actions={<Button variant="feature">Add a member</Button>} facts={[{ key: 'members', icon: UsersRound, term: 'Members', value: 12 }]} />`

## PageHero
- Purpose: the top of each of the website's inner pages (ADR 0068): the page's h1 and a line under it on our navy, in both themes, with room above and below. The church's mark stands faint behind, on the right, its thin waves fading out before the words; they roll in once, slowly. A long title (over 32 characters) takes a smaller size. Put it first in the page's `<main id="main">`, full width, with a `PageBody` under it. Every page is the same width (`PAGE_WIDTH` in `pageWidth.js`), as is the website's footer. Not for the dashboard (PageHeader, PageBanner) or the sign-in cards.
- Props and variants: `title`, `intro`, `back` (`{ to, label }`, read as "Back to label"), `loading` (a block for the title until it's known), `children` (what belongs with the title, such as a sermon's day; links there are `Link variant="feature"`).
- Example: `<main id="main"><PageHero title="Contact us" intro="…" /><PageBody>…</PageBody></main>`

## PageBody
- Purpose: the rest of a page of the website, in line with its PageHero. Lives in `PageHero/`.
- Props and variants: `className` (the page's own grid, or other padding), `children`.
- Example: `<PageBody className="grid gap-10 lg:grid-cols-3">…</PageBody>`

## Pagination
- Purpose: Previous and Next for a paginated list; hidden when there is one page.
- Props and variants: `meta` (Laravel's `{ current_page, last_page }`), `onPageChange(page)`.
- Example: `<Pagination meta={data.meta} onPageChange={setPage} />`

## Panel
- Purpose: a titled block on a home page (Nurvimo's home panel) or a person's page: round icon (from 640px), title, description, optional aside link or button, content and footer. A region named by its title. With a description, the words keep 16rem and the aside wraps below them in a narrow space; a title alone keeps its aside beside it.
- Props and variants: `icon` (the round `brand` IconBadge, `feature` on the dark panel), `title` (an h2; any node, so a skeleton can put a `Skeleton as="span"` bar in it), `description`, `aside`, `footer`, `tone` (`light` card | `feature` dark panel with the blue glow), `children`, `className` (merged onto the region: a sticky preview, a grid span).
- Example: `<Panel tone="feature" icon={UserPlus} title="Waiting for approval" aside={<Link to="/dashboard/join-requests">All requests</Link>}>…</Panel>`

## PasswordInput
- Purpose: a password input with a show/hide toggle.
- Props and variants: Input's props; `noun` when it holds something else ("key": Show key, Hide key).
- `SecretField({ label, noun, hint, error, registration })` (PasswordInput/SecretField.jsx): a service's key or password in a form, never filled in by the browser: say in `hint` that an empty field keeps the saved one (Email settings, the newsletter's mailbox).
- Example: `<PasswordInput id={f.inputId} autoComplete="current-password" {...register('password')} />`

## PersonCell
- Purpose: a person in a table cell: avatar, name (a link when `to` is given) and email under it; in a column marked `wrap: true`, long emails break rather than widen the table.
- Props and variants: `name`, `email`, `to`, `note` (a word after a name that isn't a link, such as "(you)", left out of the initials).
- `avatarUrl`: their photo, if any; it loads lazily, as lists hold many (phase R). Mark the column `avatar: true` so its TableSkeleton draws the circle.
- `state`: the link's history state, say the list to go back to (phase O).
- Example: `cell: (member) => <PersonCell name={member.name} email={member.email} to={personPath(member)} state={{ from: listPath }} />`

## PhotoButton
- Purpose: a photo you press (the gallery's wall, the small photos in its viewer), named by its photo's words. The one plain button on the website's own pages; every other button is `Button`.
- Props and variants: `label` (the photo's words, its accessible name), `className` (its size and focus ring), `children` (the photo, its own `alt` empty), and native button props.
- Example: `<PhotoButton label={photo.description ?? 'Photo 3'} onClick={open} className="size-14"><Photo photo={photo} alt="" sizes="3.5rem" /></PhotoButton>`

## PictureChoices
- Purpose: pick one picture from a grid of thumbnails, each named by its file (a react-aria radio group, so arrow keys move the choice). Presentational: the caller loads the pictures. `PictureChoicesSkeleton` is the same grid while they load.
- Props and variants: `label` (the group's name), `pictures` (`{ id, url, thumbnailUrl, name, width }[]`), `selected` (matched by `url`), `onSelect(picture)`. `PictureChoicesSkeleton()` draws six.
- Example: `isPending ? <PictureChoicesSkeleton /> : <PictureChoices label="Uploaded pictures" pictures={pictures} selected={selected} onSelect={onSelect} />`

## ProgressBar
- Purpose: how far along something is, as a labelled bar (react-aria `ProgressBar`, so it carries `role="progressbar"` and its value); the label shows above the bar.
- Props and variants: `label` (shown, and the bar's accessible name), `value`, `max`.
- Example: `<ProgressBar label={`Step ${index + 1} of ${steps.length}`} value={index + 1} max={steps.length} />`

## QrCode
- Purpose: a QR code drawn as an SVG from its grid (the API's `rows`, one string of 0s and 1s per row), with the standard 4-square quiet zone; black on white in both themes (`fill-qr-ink`, `fill-qr-paper`) so phones can scan it from the screen. Scales to its width.
- Props and variants: `rows`, `title` (the image's accessible name), `className`. The matching files come from `qrSvgMarkup(rows)` and `qrPngBlob(rows)` in `@/lib/files/qrFiles`.
- Example: `<QrCode rows={form.qr.rows} title="QR code for GCCC Ojodu's first-timer form" className="w-48" />`

## RadioGroup
- Purpose: pick one of a few options (react-aria); arrow keys move the choice. A horizontal row wraps onto the next line on a narrow screen.
- Props and variants: `label`, `options` (`{ value, label }[]`), `value`, `onChange`, `error`, `orientation`.
- Example: `<RadioGroup label="Gender" options={GENDERS} value={field.value} onChange={field.onChange} />`

## RecipientChips
- Purpose: people chosen for something, each with a remove button (moved from messages in round C2): who a message goes to, who gets a notice. Removing one moves focus to the next remove button.
- Props and variants: `label` (names and heads the list; `To` by default), `recipients` (`{ id, name, detail?, problem?, has_email? }[]`; `detail` is said beside the name, `problem` is why they won't get it, `has_email: false` adds "No email address"), `onRemove(id)`.
- Example: `<RecipientChips label="Chosen people" recipients={people} onRemove={takeOff} />`

## RelativeTime
- Purpose: when something happened, as "3 days ago", with the full date and time (in the church's time zone) on hover, in a `<time datetime>`.
- Props and variants: `iso` (nothing shows without one), `timeZone`.
- Example: `<RelativeTime iso={account.last_sign_in_at} timeZone={church.timezone} />`

## ResultDialog
- Purpose: what came of doing something to several people at once, when it didn't work for all of them: each group under its heading, by name, with why. When it worked for all, use a toast.
- Props and variants: `title`, `groups` (`[{ title, items: [{ id, name, note }] }]`; an empty one isn't shown), `isOpen`, `onClose`.
- Example: `<ResultDialog title="2 members joined Choir" groups={[{ title: 'Couldn’t join', items: skipped }]} isOpen={result !== null} onClose={close} />`

## RichTextEditor
- Purpose: formatted text for an email (TipTap), with a toolbar: Bold, Italic, Underline, Heading, Bulleted list, Numbered list, Quote, Link and (with `images`) Picture. Links must be `https://`, `http://` or `mailto:`. With `readOnly` it shows stored HTML safely, rebuilt through the editor's schema with no raw HTML, for previews and sent messages. It's a heavy library, so use it only on lazy-loaded pages.
- Props and variants: `label`, `value` (HTML), `onChange(html)`, `hint`, `error`, `readOnly`, `insertables` (`{ label, value }[]`, an Insert menu such as placeholders), `images` (a `PictureSource`, see InsertImageDialog: adds Picture to the toolbar, and uploads picture files pasted or dropped into the text; pictures in HTML pasted from elsewhere are left out, since only uploaded ones can go in an email; a picture is at most 600px wide), `className`. Read-only, it shows pictures with their descriptions.
- Example: `<RichTextEditor label="Message" value={body} onChange={setBody} insertables={PLACEHOLDER_OPTIONS} images={images} error={errors.body_html?.message} />` (`const images = useEditorImages();` in a messages page)

## RoleBadge
- Purpose: someone's role as words with an icon.
- Props and variants: `role` (`admin` | `worker` (shown as Member) | `super_admin`), `className`. It is an `xs` Badge.
- Example: `<RoleBadge role={me.account.role} />`

## RowActions
- Purpose: a table row's actions: a small ⋯ button (named for its row) that opens a DropdownMenu; draws nothing without actions.
- Props and variants: `label` ("Actions for Ada Okafor"), `items` (DropdownMenu items), or `sections` (titled groups, as DropdownMenu's) when a row has many actions.
- Example: `{ key: 'actions', header: 'Actions', cell: (row) => <RowActions label={`Actions for ${row.name}`} items={items} /> }`

## SearchInput
- Purpose: a search box with a Search button (UI polish round 2): nothing is searched while typing; Search or Enter sends the trimmed text, and Clear (×) empties the box and searches for everything. Put it inside the page's `role="search"` area.
- Props and variants: `label` (shown above, like the filters beside it), `placeholder`, `defaultValue`, `onSearch(value)`, `className`.
- Example: `<SearchInput label="Search accounts" placeholder="Name or email" onSearch={(value) => { setSearch(value); setPage(1); }} />`

## SegmentBar
- Purpose: a short count as a row of segments, the first ones filled (a first timer's stage of seven, their visits of five). Decoration (`aria-hidden`): words beside it always say the count.
- Props and variants: `total`, `filled` (kept between 0 and `total`), `tone` (`primary` | `success` | `neutral` for a count on hold), `className`. Each segment has `data-segment`, the filled ones `data-filled`.
- Example: `<SegmentBar total={5} filled={visits} tone="success" />`

## Select
- Purpose: pick one from a list, or several (react-aria), keyboard friendly; use with a Controller. With more than 4 options a search box ("Search <label>") sits above them and takes focus when the list opens; it narrows the list as you type, accents and case aside, and says "Nothing matches" when nothing does (phase O). Past 100 options the rows are virtualized.
- Props and variants: `ref` (pass the Controller's `field.ref` so errors can focus it), `label`, `options` (`{ value, label }[]`), `value`, `onChange`, `selectionMode` (`single`, the default, or `multiple`: the value is an array and the button lists every choice; who does a booking), `error`, `placeholder`, `isDisabled`.
- Example: `<Select ref={field.ref} label="Role" options={ROLES} value={field.value} onChange={field.onChange} />`

## Skeleton
- Purpose: loading placeholders that mirror what they stand in for (components.md, "Loading states"); never a generic stack of lines.
- Props and variants:
  - `Skeleton({ className, as })`: one block sized by `className`; `as="span"` for a bar inside a heading or a line of words, where a div isn't allowed;
  - `TableSkeleton({ columns, rows = 5, caption, captionVisible, selectable })`: the same Table with its real headers (pass the table's `columns`) and a block per cell, scrolling sideways like it; `captionVisible` when the table shows its caption, `selectable` when it has tick boxes, `toolbar` for the bar on top (`<SelectionBarSkeleton />`); a primary column with `avatar: true` (a name with its face) gets the face's 28px circle (`data-skeleton-avatar`, phase R);
  - `Skeleton({ control })`: `control="md"` or `"sm"` makes a block a button or field's height with a mouse and on touch (`CONTROL_BLOCK`); size its width with `className`.
  - `TextSkeleton({ widths, bar = 'h-3.5', className })`: a paragraph, a bar for each line it will have (`widths`, a width class each), in lines of the text's own height (`className`: its size and leading), so nothing under it moves when it comes. Spans, so it can stand inside a paragraph;
  - `FormSkeleton({ fields = 3, columns = 1, button = true })`: a label over a field-height block (`Skeleton control="md"`: 38px, 42px on touch) per field, in the form's grid, then the button; `button={false}` for a form drawn in parts;
  - `InfoCardSkeleton({ title, rows = 3, icon, variant = 'plain' })`: a card of InfoRows (icon, term line, value line per row). Without `title` the card has no header, for a card whose heading sits outside it (a settings section). With `icon` it is a Panel with that round icon by its title, as the loaded card is; `variant="chip"` draws the chip's 32px square on each row.
- Example: `if (accounts.isPending) return <TableSkeleton columns={columns} rows={6} />;`

## SelectionBar
- Purpose: the top of a table whose rows can be ticked (Table's `toolbar`): a box for everything on the page, over the rows' own, and once anything is ticked, how many, Clear and what to do with them. As tall ticked as not on one line, so the rows don't move; where there's no room the buttons share the width below. When the ticks go, the buttons go too, and the keyboard's place moves to the box: untick only once every dialog a button opened is closed. `SelectionBarSkeleton` is its shape while the list loads.
- Props and variants: `label` ("Selected forms"), `onPage` (`none`, `some` or `all`, from `tickedOnPage(rows, isTicked)`), `onSelectPage(on)`, `allLabel` (the box's words when it isn't "Select all on this page"), `selected` (how many in words, "3 forms", or null for none), `onClear`, `children` (the buttons, size `sm`, the likeliest first), `standalone` (a box of its own, over lists that aren't one table: Notifications).
- Example: `<SelectionBar label="Selected forms" onPage={tickedOnPage(rows, isTicked)} onSelectPage={selectPage} selected={ids.size ? formsCount(ids.size) : null} onClear={clear}><Button size="sm">Delete</Button></SelectionBar>`

## SettingsSection
- Purpose: one part of a settings-style page: its title (h2) and a line about it, then its content (usually a Card). From 1280px the text takes a third of the width and the content two thirds; stacked below. A region named by its title.
- Props and variants: `title`, `description`, `icon` (the round brand icon by its title, design A), `children`, `className`, `id` (for a link to it, `/dashboard/profile#email-notifications`); `layout` (`beside`, or `stacked` to keep a table under the text at the whole width).
- Example: `<SettingsSection title="Logo" description="Shown in emails."><Card>…</Card></SettingsSection>`

## SkipLink
- Purpose: "Skip to main content", the keyboard's first stop, off screen until focused; jumps to `main#main`. In every frame with a header (the signed-in app, the homepage).
- Props and variants: none.
- Example: `<SkipLink />` as the frame's first child.

## SocialIcon
- Purpose: a network's own mark (Google, Facebook, Instagram, YouTube, X, TikTok; Simple Icons paths, CC0) or a globe for a website, as decoration beside the network's name.
- Props and variants: `network` (the API's code: `website`, `google`, `facebook`, `instagram`, `youtube`, `x`, `tiktok`; anything else draws nothing), `className` (size it, e.g. `size-4`). Fills with the text colour.
- Example: `<SocialIcon network="instagram" className="size-4" />`

## Spinner
- Purpose: a loading indicator that says what is loading.
- Props and variants: `label` (required, read out), `className`.
- Example: `<Spinner label="Loading accounts" />`

## StatusStrip
- Purpose: how something on the page stands, as a strip with a coloured left edge (design A; first the Welcome strip): an icon in the state's tone, a title and words, and an action that wraps below them on a phone. With `label` a named region (read when reached, not on each refresh); without, a status message (`role="status"`, `alert` for `danger`), standing in for a page-level Alert. Never colour alone: the icon and the words say the state.
- Props and variants: `tone` (`info` | `success` | `warning` | `danger` | `neutral`), `icon`, `title`, `children` (the words; alone, the strip's one line), `action`, `label`, `className`.
- Example: `<StatusStrip tone="success" icon={CircleCheck}>The scheduler last ran a minute ago.</StatusStrip>`

## StatusScreen
- Purpose: a whole-screen message when no page can show (the account can't load, a page crashed): the church's mark over a StatusCard, centred across and down at every width, like the loading screen. `StatusCard` (same folder, same props) is the card alone, for a page inside PageLayout (the unknown address).
- Props and variants: `icon`, `tone` (`danger` default, `warning`, `primary`, `neutral`), `title`, `description`, `note` (a small line such as "Reference: …"), `children` (the actions: stacked full width on phones, side by side from 640px).
- Example: `<StatusScreen icon={TriangleAlert} title="We couldn’t load your account" description={message} note={`Reference: ${id}`}><Button onClick={retry}>Try again</Button></StatusScreen>`

## StatBand
- Purpose: a row of StatTiles in Nurvimo's grid (1, then 2 from 640px, 4 from 1280px) with a caption; a named region that can take focus (after "Try again"); `StatBandSkeleton` while loading.
- Props and variants: `label` (names the region), `caption`, `children` (StatTiles), `ref`; `StatBandSkeleton({ count = 4 })`.
- Example: `<StatBand ref={target} label="Your church's numbers" caption="As of just now"><StatTile … /></StatBand>`

## StatTile
- Purpose: one number on a home page: icon and uppercase label, the value, a hint, a footer line; with `to` the whole card links to its page.
- Props and variants: `icon`, `tone` (IconBadge tones), `label`, `value` (numbers get thousands grouped), `hint`, `foot`, `footTone` (`neutral` | `warning` | `danger`), `to`. Use inside a StatBand (it renders a dt/dd pair). `StatTileSkeleton` matches its size.
- Example: `<StatTile icon={Users} label="Can sign in" value={12} hint="Members who sign in to this app" foot="2 invitations waiting" to="/dashboard/members?account=active" />`

## Switch
- Purpose: an on/off setting (react-aria, `role="switch"`).
- Props and variants: `label`, `isSelected`, `onChange`, `isDisabled`.
- `description` (phase Q): a line under the label, read out as the switch's description, for what the label alone doesn't say. `SwitchField` passes it on.
- Example: `<Switch label="Receives new first timers" isSelected={on} onChange={setOn} />`

## Table
- Purpose: a data table in a card, the same table at every width (phase O: no stacked cards on phones). The card scrolls sideways when the table is wider than the screen; while it does, it's a region named by the caption with a tab stop, so a keyboard can scroll it. Cells stay on one line, the first column included.
- Props and variants: `caption`, `columns` (`[{ key, header, cell, primary, wrap }]`: `primary` bolds the column that names the row; `wrap` lets a long-text column (a note, an address) wrap at 16rem or wider), `rows`, `rowKey`, `captionVisible`, `selection` (`{ selectedKeys, onChange, rowLabel, isSelectable }`: a tick box first in each row), `toolbar` (the bar on top of the card, SelectionBar's place; it stays put while the table scrolls), `scrollStop` (default true; TableSkeleton passes false, as a stand-in hidden from screen readers mustn't take a tab stop).
- Example: `<Table caption="Members" columns={columns} rows={members} rowKey={(m) => m.id} />`

## Tabs
- Purpose: tabs (react-aria) in Nurvimo's segmented-control look: arrow keys move, the chosen tab is filled.
- Props and variants: `label`, `items` (`[{ id, label, content }]`), `selectedKey`, `onSelectionChange`, `fill` (two to four tabs share the full width, their words wrapping, so they all show on a small phone; the public forms page uses it).
- `TabLabel` (`{ label, count, noun }`, Tabs/TabLabel.jsx): a tab's words with a count, read as "Mine, 3 followed up"; nothing at 0.
- Example: `<Tabs label="Church lists" items={[{ id: 'current', label: 'Churches', content: list }]} />`

## Textarea
- Purpose: a multi-line text box with the fields' look (`controlClasses`), three lines tall, resizable vertically. Bound to a form with `TextAreaField` in FormControls (label, hint, error).
- Props and variants: native textarea props plus `invalid`, `rows` (default 3).
- Example: `<TextAreaField label="Prayer request" error={errors.prayer_request?.message} registration={register('prayer_request')} />`

## Toast
- Purpose: short confirmations in a polite live region, under the header on the right: a raised card with a coloured left edge, gone after 5 s or when dismissed.
- Props and variants: `ToastProvider` at the app root; `useToast()` gives `success(message)` and `error(message)`.
- Example: `toast.success('Account saved')`
