# 02 — Continue development in a new local session

- **Started:** 2026-10-16 · **Status:** Open

## Request

Complete the remaining development in a new local Claude Code session, so the installed plugins
(UI/UX Pro Max, Magic, Hostinger, Notion, …) can be used.

## Starting point

- Branch `claude/affectionate-sagan-hru2m7`, last commit `aaa5a5a` (CRM database).
- History and decisions: [discussion 01](../01_2026-09-30_platform-build-to-crm-database/discussion.md) and [docs/session-transcript.md](../../docs/session-transcript.md).
- Remaining work: open items listed in discussion 01, [docs/MODULES.md](../../docs/MODULES.md#next-phases) and [docs/ROADMAP.md](../../docs/ROADMAP.md).

## Decisions

- Discussions live in `discussions/` inside the repository (tracked in git); the repository root is not changed.
- `discussions/ALL_DISCUSSIONS.md` keeps every discussion in full; each folder keeps its own part. Rebuilt with `npm run discussions` (2026-10-17).
- Development continues in this session (user chose "Do it here" over a new session).
- First item: **enhance the web UI** using the *UI UX Pro Max* plugin (design guidance) and the *21st.dev Magic* MCP (ready-made components).

## Findings

- UI UX Pro Max recommends Minimalism & Swiss style at dashboard density — close to today's look, so refine rather than redesign.
- Six fixes found: text characters used as icons, small touch targets, 14px mobile text, missing focus rings on links/chips, colour-only states, no loaded fonts.
- All 21st.dev components found are shadcn + Tailwind; the app uses plain CSS tokens. Recommended: use them as reference and port into our CSS (option A).
- Full proposal: [outputs/ui-enhancement-proposal.md](outputs/ui-enhancement-proposal.md).
- **Decision (2026-10-16): option B** — adopt Tailwind + shadcn and install 21st.dev components directly.

## Delivered (option B, step 1)

- Tailwind v4 + shadcn in `apps/web`, with the old stylesheet in a `legacy` cascade layer so existing screens are unchanged.
- shadcn variables mapped to the app's tokens: light/dark, accent colour and Arabic RTL work for new components.
- `npm run ui:add -w apps/web -- <component>` wrapper (fixes a shadcn CLI import quirk in this monorepo).
- First 21st.dev component: *Charts & KPI Cards* (`@uvain/revenue-charts-kpi`, Recharts). The Dashboard KPI tiles now use its `KpiCard`, keeping drill-down, "vs last year" deltas and Arabic text.
- shadcn `button`, `card`, `badge` added for new screens.
- Guide: [docs/UI.md](../../docs/UI.md).
- Checked locally in the browser (demo workspace): Dashboard in light, dark and Arabic; KPI click opens the matching bookings; Bookings page unchanged; no console errors. Typecheck and production build pass.
- Not checked: a full Docker image build.

## Delivered (more animation, 2026-10-17)

Request: "more animated and better interface", plus recommendations.

- Page transitions on every route change; staggered card entrances on the Dashboard; figures count up (21st.dev *Number Ticker*, adapted for money / % / Arabic).
- Home screen: icons pop in one by one, springy hover, and glide into place when an admin rearranges them.
- Dialogs fade and zoom in; loading text replaced by skeleton placeholders (tables, Dashboard, contract page, diary).
- All text-character icons (✕ ⚠ ✓ ⚙︎ ↺ 🎉 ‹ › ▲ ▼) replaced by lucide icons; arrows mirror in Arabic.
- Pages load on demand: first download 565 kB (was 1,061 kB with the new libraries, 598 kB originally).
- Reduced motion respected (motion's MotionConfig + the existing CSS rule).
- Checked in the browser: end states in light, dark, Arabic and phone width; dialog; no new console errors. The motion itself could not be timed in the pane (it runs at about 1 frame per second when the window isn't in front), so smoothness still needs a look by eye.

## Recommendations (not built yet)

1. Toast messages for save / delete (for example *sonner*), with undo for deactivate.
2. Command palette (Ctrl/⌘ K) to jump to any contract, customer or page.
3. Function diary as a 21st.dev / shadcn event calendar with drag-to-reschedule.
4. Monthly performance chart on the 21st.dev `AreaTrend` / `BarCompare`, so all charts share one look.
5. Brand fonts: Inter + Noto Sans Arabic, self-hosted.
6. Empty states with an illustration and a next step ("No contracts yet. Create the first one").
7. Mobile: 16px body text and 44px touch targets; bottom tab bar on phones.
8. Optimistic updates (status changes show instantly, roll back on error).

## Push and deployment (2026-10-17)

- Pushed `d6a5557` to `claude/affectionate-sagan-hru2m7` on GitHub.
- VPS (Hostinger KVM 2, `app.opsaibridge.eu`): Docker projects `saaserp` (/root/SaaSERP) and `goalpace` (/opt/goalpace).
- The Hostinger API can't run commands on the VPS, and its Docker "update" only pulls prebuilt images (this app is built from source), so it can't deploy this app.
- Decision: no SSH key added; the user runs the update in hPanel → VPS → Browser terminal:
  `cd /root/SaaSERP && ./scripts/backup.sh && git pull --ff-only && docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build`
- [ ] Live site checked after the update.

## Template check (2026-10-17)

Checked with [scripts/check-templates.mts](scripts/check-templates.mts), which uses the app's own engine (the same test-fill as an upload):

| File | Placeholders | Result |
|---|---|---|
| `templates/WEDX_Wedding Contract_TOPRINT OK.docx` | 0 | Customer's original blank form; would print empty every time |
| `templates/Wedding Details_Annex.docx` | 0 | Customer's original annex; same |
| `templates/W2025047_Qortuba_2025.10.09_SAMPLE.docx` | 0 | A filled-in client contract (reference only, personal data) |
| `apps/api/templates/standard-contract.docx` | 32 | OK, all known to the app |
| `apps/api/templates/standard-annex.docx` | 24 | OK, all known to the app |

- The copies in Downloads and in the older project folder are the same originals; the WEDX templates prepared in the earlier session (with placeholders) are not on this Mac.
- `templates/` is not ignored by git, so the SAMPLE contract could be committed by mistake.

## WEDX templates prepared (2026-10-17)

Request: turn the WEDX contract and annex into templates with placeholders, keep the layout, and keep `templates/` out of git.

- `/templates/` added to `.gitignore` (customer files and the filled client sample are never committed).
- Built with [scripts/make-wedx-templates.py](scripts/make-wedx-templates.py) into `templates/prepared/` (git-ignored):
  - `WEDX_Wedding_Contract_template.docx`: number box (`# {doc_no}`), date, client name, civil ID, address, phone, venue, guests, weekday + event date, total / down payment / remaining with currency, notes, the services table, and the trust receipt (name, amount, "(اسم العميل)", name and civil ID). Signature lines stay blank.
  - `WEDX_Wedding_Annex_template.docx`: number box, date, address, phone, venue, guests, event date, and the services table (Arabic name, English name, quantity, notes).
  - `WEDX_annex_checklist.txt`: the 31 wedding services, in the "Arabic | English" format to paste under Admin & IT → Templates → annex checklist.
- Unknown values print the original underscores, so they can still be written by hand.
- Tables keep their printed length: new template feature `{#lines_pad_N}` / `{#annex_pad_N}` adds blank rows up to N (contract 7, annex 32). Code in `apps/api/src/lib/docgen.ts`, with a test; API tests 63/63 pass.
- Mixed Arabic/English lines: values are wrapped in direction marks (RLE…PDF; the phone in RLM + LRE…PDF), otherwise English names and phone numbers scramble the Arabic lines. Four variants were compared on rendered PDFs before choosing.
- The form's own date digits are printed in white in the original; the template recolours that slot.
- Checked: filled with English, Arabic and empty sample data through the app's engine and converted to PDF with the production image's LibreOffice; page counts match the originals (contract 2, annex 3); samples in `templates/prepared/samples/`.
- Note: a filled contract runs a little shorter than the blank form (underscores wrapped to two lines), so the last clause and the sales signature line move up to page 1.
- The production Docker image now builds cleanly from the current code (checked locally).
- [ ] Commit, push and deploy (the padding needs the new API on the server; without it the template still works, but the table shrinks to the number of services).
- [ ] Upload both templates (Admin & IT → Templates, business type Weddings, Arabic) and paste the checklist.

## Customer comment 6: header, magenta, name card, Employee ID, company logos (2026-10-17)

**Customer (Melinda), summarised:**
1. The header must not mirror when switching language; everything in it stays in place (logo coming).
2. Highlighted text (e.g. "Contracts" selected in the menu) in **magenta**, the corporate colour.
3. Top of the menu: full name, then **Job title – Employee ID** (e.g. "Melinda Molnar / OWNER - E2021001").
4. Permission level not shown to users; only in the IT module.
5. The Employee ID is the username and user ID, so every action is traceable by it.
6. Upper-left corner: company logo + user's full name. The logo follows the user's company (Wedding → WED-X, …); logos white on black.
7. Colour identity: WED-X and CONF-X black + magenta; DEAL-X dark brown + neon green; REAL-X dark brown + neon orange; SELL-X dark brown + bright turquoise.

**What exists today:** Employee ID (E + hiring year + 4 digits, automatic); company brand colour for the whole workspace; business units (W = WEDX, X = CONFX …) on contracts only. Missing: job title on users, a user's company, logos, sign-in by Employee ID. The role shows in one place (menu header).

**Recommendations:**
1. **Fixed header** in every language: logo + full name on the left, Home · Menu · EN|AR on the right; the menu always opens from the right. Pages below still switch to right-to-left in Arabic.
2. **Company per user** (Admin → Team): each user belongs to one company (business unit). It sets their logo and colours. Users who work for several pick a main one.
3. **Company identity** per business unit (Admin & IT): logo (white-on-black file), dark colour, accent colour. The header shows the logo on its dark colour; highlights (selected menu item, active tab, buttons, links) use the accent. Neon green / orange / turquoise are too light for text on white, so text uses a darker shade of the same colour automatically, and the bright colour stays for fills and underlines.
4. **Menu name card:** full name, then "Job title – E2021001". New *Job title* field under Admin → Team. Role and record scope move to Admin & IT → Team only.
5. **Sign in with Employee ID or email.** Employee IDs repeat across workspaces in a SaaS, so if one matches several workspaces the sign-in asks which (as it already does for email). Email stays for password resets.
6. **Traceability:** the Employee ID is shown next to the name everywhere actions are logged (history, audit log, exports, "on behalf of"). Internally the user's record stays the key, so a later ID correction never breaks the history.

**Questions for the customer:**
1. Employee ID format: today E + year + 4 digits (E20210001). The example has 3 (E2021001). Keep 4, or switch to 3 (max 999 hires per year)?
2. "Real estate employees will see CONFX logo": is Real estate REAL-X, with CONF-X as the group / conferences company?
3. Exact colour codes (hex) for magenta, neon green, neon orange, turquoise and dark brown, or take them from the logo files?
4. Whole header dark (black / dark brown) with the white logo, or a light header with the logo in a dark tile?
5. Owners and admins who manage all companies: group logo (CONF-X) in their header?

**Answers (2026-10-17):**
1. Colour codes: only WED-X and CONF-X for now (to be sent); the others later, so colours must be editable.
2. Employee ID: **3 digits** (E2021001).
3. **CONF-X GROUP is the mother company** of all the others.
4. An Excel with the companies and their activities is coming; logos are coming.
5. **Header stays as it is, no colour change.** Only the logo changes with the theme (light theme: the black version; dark theme: the white version).
6. The logo sits in a **box framed by a thin line in the logo's own colour** (black on light, white on dark), a bit bigger than today's mark, not very big.

**Build now (without logos / colour codes):** fixed header in every language, framed logo box (company code until logos are uploaded), company per user, logo + accent per company with group (CONF-X) fallback, job title, name card "JOB TITLE - E2021001", role hidden outside Admin & IT, 3-digit Employee IDs, sign-in with Employee ID or email, Employee ID next to names in history.

**Delivered (2026-10-17):**
- Header fixed in every language (logo + full name left, buttons right); the menu always opens from the right.
- Framed logo box, black logo on the light theme and white on the dark theme, frame in the same colour; header colours unchanged. Company code shows until a logo is uploaded.
- Admin & IT → Business units: colour (picker or code) and the two logo versions per company; Company tab: the group logo (CONF-X GROUP), shown to users without a company.
- Admin & IT → Team: *Job title* and *Company* per user; the list shows both.
- Menu name card "OWNER - E2026001"; permission level removed from the menu (web and phone).
- Employee IDs now E + year + 3 digits; existing ones converted (E20260001 → E2026001).
- Sign in with the employee ID or the email (web and phone); when an ID exists in several workspaces, the sign-in asks which.
- History, audit trail, documents, deactivations and completed activities show "Name (E2026001)".
- Fixed in passing: updating a user without sending the role reset it to Sales (the web form always sent it, so it never showed).
- Checks: API tests 65/65; web typecheck; checked in the browser (sign-in with an employee ID, header in English and Arabic, light and dark, menu, Admin → Business units). Phone app: files syntax-checked only (its packages aren't installed here).

- Committed and pushed with the combined discussion file (2026-10-17); VPS update pending (migration 010 runs on start).

**Logos received (2026-10-17):** `Wed-x-all-logos.pdf`, `Conf-x-all-logos.pdf`, `Deal-x-all-logos.pdf` (Illustrator sheets with every version).
- Short logos cut out as small vector SVGs with [scripts/make-logo-icons.py](scripts/make-logo-icons.py): WED-X = the TwinFlame (calligraphy + magenta letter, without the WED·X lettering); CONF-X = magenta triangle + black X; DEAL-X = neon-green triangle + dark-brown X. Each in two versions: `-light.svg` (dark ink + accent) and `-dark.svg` (white + accent, made from the coloured one).
- Saved in `templates/logos/` (git-ignored, like all customer files), with the original PDFs.
- Brand colours read from the files: magenta **#EB028D** (WED-X, CONF-X), neon green **#5EC232** (DEAL-X), black #231F20, dark brown #221A13.
- Checked locally: uploaded to the demo companies and the group (CONF-X), shown in the header box in light and dark, and in Admin → Business units.
- Logo box made a bit bigger (44 → 48 px, logo 40 px tall) so the tall TwinFlame reads clearly.
- New: readable shades of the company colour for text (e.g. neon green links become #3D7E21 on white); filled buttons pick black or white text.
- Still missing: REAL-X and SELL-X logos and colours.

**Live site check and setup (2026-10-17):**
- User: "something missing, it's not like the local interface". The live site serves exactly the same build as local (same file fingerprints), every page file loads, and migration 010 is applied with a clean start.
- Differences were setup only: Melinda's personal accent (Navy #1F3A5F) overrode the company colour and was hard to read on the dark theme; no logos, company colours, job titles or companies were set.
- With the user's go-ahead, done in Melinda's signed-in session: removed her personal accent; colours MelindaX (W) and CONFX HOLD (X) #EB028D, DEALX (D) #5EC232; logos (light + dark) for W = WED-X TwinFlame, X = CONF-X, D = DEAL-X, and CONF-X as the group logo; Melinda job title "Owner", company CONFX HOLD.
- Checked live: CONF-X logo in the framed box, menu name card "OWNER - E2026001", magenta highlights, all home icons shown.
- Left to the customer: rename company W "MelindaX" to "WED-X" if wanted; job titles and companies for the other 9 users; REALX, SELLX, AK Signature and Bi-TREND logos and colours.

**Demo workspace on the live site (2026-10-18):**
- Request: share the demo data to create a demo workspace on app.opsaibridge.eu.
- The seed script (`apps/api/scripts/seed.ts`) was unsafe on a live server: it creates a platform operator `admin@platform.test` / `platform12345` and demo users with `demo12345`, both published in the README.
- New safe mode: `SEED_OWNER_EMAIL` + `SEED_OWNER_PASSWORD` + `SEED_WORKSPACE` + `SEED_USER_PASSWORD` fills an existing, approved workspace through the API (owner/admin only). It creates no operator and no other sign-up, refuses a workspace that already has contracts, and needs a staff password of at least 8 characters. The old local-demo mode refuses to run with `NODE_ENV=production`.
- Tested locally: new workspace filled (96 contracts, 7 people, staff sign-in works); refused on a second run, on the existing demo workspace, without a staff password, and in production mode.

**Passwords (2026-10-18):**
- Question: how can a user reset their password? Answer at the time: only an admin can set a new one (Admin & IT → Team); there was no self-service and no email reset (correcting an earlier remark that email "stays for password resets").
- Built: **Change password** under Preferences (current password required; new one 8+ characters, typed twice), recorded in Admin → IT as "Changed own password".
- Built: server command `reset-user-password.js <workspace> <email or employee ID> <password>` for when nobody who could reset it can sign in; recorded as "Password reset on the server". Deactivated users are refused.
- Admin → IT now labels every access-log entry properly (password entries were going to show as "Exported").
- Checks: API tests 66/66; compiled command run locally; the Preferences card tried in the browser (mismatch blocked, change works, old password refused).
- Then asked for "Forgot password?" on the sign-in screen; chose **admins only** (no email).
- Built: **Forgot password?** under the password field (web and phone). The user enters their email or employee ID; every active owner and admin of their workspace gets a bell notification "Name (E…) forgot their password…", whose link opens Admin & IT → Team with that person's form open to set a new password. Same answer whether or not the account exists; repeats within 15 minutes ignored; recorded in Admin → IT as "Asked for a new password". If the requester is the only admin, the page says to contact the SaaSERP provider (server reset command).
- Checks: API tests 67/67; tried in the browser (request sent, owner notified, link opens the right person's form).
- Later, if wanted: reset by email once a sending mailbox is chosen. The phone app has no Change password screen yet.

**Waiting for the customer:** logo files (black and white versions per company), colour codes (WED-X and CONF-X now, the rest later), the companies Excel, and job titles for the users.

## Customer comment 7: data security, permission levels, users screen, corners (2026-10-20)

**Customer, summarised:**
1. Export and attachment download only for people with that permission; others view on screen only. Prevent screenshots / printing for them, or else a strong watermark with their name.
2. Six authority levels, each with defined access: Owner & Admin (IT), Partners, Directors / top management, Mid-managers, Sales & sales coordinators, Data entry (probation, secretaries, interns).
3. Users screen: register with the Employee ID (it is the user ID); show totals of active and disabled users.
4. Check whether straight lines look better than rounded ones for boxes, buttons and visuals.

**Findings:** 7 roles today; the contracts Excel is open to everyone and the CRM Excel isn't blocked on the server; documents and attachments can be saved by anyone who can see the contract; there is no download permission.

**Recommendations and questions:** [outputs/comment-7-security-permissions-proposal.md](outputs/comment-7-security-permissions-proposal.md): a draft permission table for the 6 levels (tick boxes under Admin & IT, enforced by the server); view-only documents as watermarked page images in an in-app viewer (no file to save, printing blocked, every view logged); Android screenshots blocked in the phone app; a tiled name + Employee ID + time watermark; user totals; Employee ID typed from HR with automatic fallback; square or 2–3 px corners (screenshots `outputs/corners-*.jpg`). Browsers can't block screenshots, so the watermark is the deterrent.

**Answers (2026-10-20):**
1. Asked to see the permission table (it is in the proposal file, section 2).
2. **Finance, Marketing and Sales are departments**, with permissions set per department. Download and print rights can differ between two employees in the same department (e.g. juniors, seniors, people on probation), so they must also be settable per person.
3. **Partners are a department** too; each partner can have 2 users with different permissions.
4. Watermark on the **document viewer**. Decide which data is sensitive; consider **redacting sensitive fields** (e.g. contract value) for those who shouldn't see them.
5. **No phone-specific screenshot blocking**; people can use the app in a mobile browser, and the watermark covers it.
6–7. Employee ID changes: **not now**.
8. Corners: **square**.
- Extra comment: screens have a lot of empty space (top right, left side). Fill it or reorganise?

**Status:** answers recorded; plan summarised to the user; **not building until the user confirms** (standing instruction).

**Follow-up (2026-10-20):**
- **Keep the 6 levels** as a "persona category" on each user. **Departments** are needed as well, for the org chart. So each user has: department (org chart) + level 1–6 (persona category) + personal exceptions (e.g. download / print for juniors or people on probation).
- Sensitive-field list: the user will prepare it.
- Empty space: the user will attach the screen. The greeting line ("Good morning, Melinda · Tuesday, 20 October 2026 · MelindaX · figures in KWD") can move into the top toolbar (with the logo, Home and language).

- Screenshot received (Dashboard: greeting at the top, empty space left and right), and the **go-ahead** given (2026-10-20).

**Delivered (2026-10-20):**
- **Square corners** across the platform (avatars, dots, swatches and counters stay round).
- **Greeting in the top bar** ("Good morning, Name · date · company · figures in KWD"); Dashboard and Home start with their content; pages use up to 1800 px; Home icons centred.
- **Users screen:** totals of active users, disabled users and people without a login.
- **Departments** (Admin & IT → Departments; default Management, Sales, Marketing, Finance, Operations, Partners) shown in the Team list and org chart.
- **Level 1–6** per person, set from today's role on update (owners/admins 1, managers seeing all 3, other managers and finance 4, sales and marketing 5, others 6); shown in the Team list and org chart (replacing the old "level 2/3" reporting-depth label).
- **Data rights per level** (Admin & IT → Permissions): export Excel, download documents & files, print documents. Defaults: export 1–3; download and print 1–4. **Personal exceptions** per person (As level / Yes / No). Owners always have all rights; nobody else changes their own.
- **Enforced by the server:** all Excel exports (contracts, CRM, daily report, workspace) and document/file downloads.
- **Watermarked viewer** for everyone ("View"): pages drawn on the server with name · employee ID · date and time; no file for people without download; printing only with the print right; every view logged. Uses pdf.js + @napi-rs/canvas (no system tools needed).
- **Checks:** API tests 69/69 (new: levels, rights, viewer); web typecheck; all 888 Arabic strings; browser: Joumana (level 5) sees View only with her name on each page, the owner's Team totals, Permissions and person form; production Docker image builds and renders pages.
- Note: three older tests assumed sales could export and download; updated to the new defaults (level 5 views only).
- Follow-ups: sensitive-field redaction (waiting for the list); 3 moderate npm audit findings in existing libraries (fast-jwt via @fastify/jwt, uuid via exceljs).

**Phone app viewer (2026-10-20):** done in this session at the user's request.
- `apps/mobile/src/components/viewer.tsx`: full-screen viewer with the watermarked pages from `/api/viewer`, title, page count and the view-only notice; pinch to zoom on iPhone; no save or share.
- `documents.tsx`: people without the download right open documents and files in the viewer (eye icon); people with it open the file as before. Open errors now also show for people who can't edit the contract.
- `rights` added to the phone app's profile type; 4 Arabic strings (162/162 translated).
- Checks: phone app typecheck (packages installed in apps/mobile, lock file unchanged); tried in the phone app's web build at phone size as Joumana (level 5): the sample contract opens with her name on both pages.
- Needs a new phone app build to reach phones.

**Print from the viewer was blank (2026-10-20):**
- User: printing a document showed an empty page (screenshot). Sensitive fields: set aside for now.
- Cause: the print rule hides the app area so only the document prints, but the viewer was drawn inside that area, so it was hidden too.
- Fix: the viewer is drawn directly on the page body (outside the app); printing hides the whole app area; all pages load straight away (not only when scrolled to), so every page is there when printing.
- Checked with the page's print rules applied: both pages print from the top of the sheet with the watermark; without the print right only "Printing is not allowed for this document." prints.

**npm audit fixed (2026-10-20, not committed yet):**
- `@fastify/jwt` 10.2.2 → 10.2.5 (patch release; brings fast-jwt 6.3.5, which fixes expired tokens without `iat` being accepted from the verifier cache).
- `uuid` 8.3.2 → 11.1.1 through an `overrides` entry in the root `package.json`, because exceljs 4.4.0 is the latest release and still asks for uuid 8. exceljs only uses `v4()`, which uuid 11 still provides for `require`. Only exceljs uses uuid.
- Result: `npm audit` shows 0 vulnerabilities; API tests 69/69; typecheck passes; an Excel file with conditional formatting (the code that uses uuid) still writes.

## Customer comment 8: Excel-like contract list, statuses from customer actions (2026-10-23)

**Customer:**
1. On the contracts page, flexibility to choose the column to filter, like a pivot table in Excel.
2. Statuses are changed by hand today; they should follow the customer's actions: ENQ (no offer sent) | TEN (offer sent) | DEF (signed contract / offer) | CXL | LOS | PAID (fully paid).

**Also asked (2026-10-22):** does Hostinger's PHP vulnerability notice affect us? No: the app is Node.js 22, PostgreSQL 16 and Caddy in Docker; no PHP in the repository; the VPS template has none; security updates install automatically.

**Recommendations and questions:** [outputs/comment-8-contracts-pivot-statuses-proposal.md](outputs/comment-8-contracts-pivot-statuses-proposal.md):
- AutoFilter-style filter on every column, a column chooser, saved views, and a pivot view (rows / columns / values with totals, click-through, export with the export right), using TanStack Table.
- Statuses ENQ / TEN / DEF / PAID / CXL / LOS with automatic moves: proposal issued → TEN, signed copy uploaded → DEF, fully paid → PAID (and back), logged in history.
- 6 questions: ACT, signed proposal = DEF?, manual changes, PAID rule, pivot fields, shared views.

Not building until the user confirms (standing instruction).

**Answers (2026-10-24):**
- Item 1 (Excel-like list): **go ahead** with the recommendations; saved views are **personal only**.
- Item 2 (statuses): keep **ACT (Actualised)** = some money received but not the full amount; **PAID** = money received ≥ contract value; **keep manual changes** as well as the automatic moves.
- Resulting flow, to confirm before building: ENQ (no offer) → TEN (offer issued) → DEF (signed contract or offer uploaded) → ACT (partly paid) → PAID (fully paid), CXL / LOS by hand.

**Also sent:** `EMPLOYEE_DB.xlsx` (employee register, attendance sheet, pick-lists) and `EMPLOYEE INFORMATION _ FORM.docx` (joining form). Personal data (civil IDs, passports, salaries): kept out of git. HR proposal: [outputs/employee-hr-module-proposal.md](outputs/employee-hr-module-proposal.md). Phase 1 covers employee records with every form field, document uploads, civil ID / passport expiry alerts, an HR right for pay and other sensitive fields, and a one-time import. Phase 2 adds attendance and leave. 5 questions; not building until confirmed.

**Built (2026-10-24), item 1:** the contract list is now an Excel-like grid (TanStack Table):
- **Filters:** a filter on every column (tick-list with search, or from / to; sort), shown as chips with Clear all.
- **Columns:** a chooser for 29 columns; hidden contract fields never appear.
- **Remembered per person:** the layout and personal saved views are kept in the person's preferences.
- **Pivot:** rows / columns / values, with totals and click-through.
- **Excel:** "Export this view" and "Export pivot" through `POST /reports/table.xlsx` (export right, logged). The full-year workbook stays.
- **Loading:** the list loads up to 5,000 contracts of the chosen year.
- **Code:** `components/ContractGrid.tsx`, `components/ContractPivot.tsx`, `pages/Bookings.tsx`.
- **Checks:** tested in the browser; API tests 70/70.

**Built (2026-10-24), item 2 after the go-ahead:** statuses that follow the customer:
- **Statuses:** ENQ (was INQ) → TEN when an offer or contract is issued (now possible from ENQ) → DEF when a signed contract or proposal is uploaded → ACT when partly paid → PAID when fully paid. Payments, contract value and revenue lines move DEF / ACT / PAID both ways.
- **By hand:** manual changes are kept; only managers move a PAID contract back.
- **Clashes:** an automatic move never double-books a room.
- **Existing data:** migration `012_customer_statuses.sql` renames INQ to ENQ and sets existing DEF / ACT contracts from the money received; locally that gave 21 DEF, 33 ACT and 42 PAID. Old `status=INQ` links and Excel imports still work.
- **Everywhere else:** labels Enquiry / Offer sent / Signed / Actualised / Fully paid in web, phone app and Arabic. Reports, the dashboard, the diary, daily "won" counts, the signed-copy flag (either signed copy counts) and the docs follow.
- **Checks:** API tests 71/71, including a full flow test; checked in the browser.

**Employee / HR module:** go-ahead noted, but its 5 questions need answers before building (salary visibility, alert days, self-service, HR department, phase 1 scope).

**HR answers (2026-10-24):**
- Phase 1 first.
- Salaries: levels 1–3 and the employee.
- Expiry alerts: HR and the employee's manager.
- Employees see their own profile without editing it, and ask HR for changes.
- An HR department: yes.

**Strategy:** SaaSERP becomes modular: Sales & Contracts, HR, Finance, …, each requested per workspace. Modules use each other, with limited capabilities when a workspace lacks one.

**Build plan** (proposal sections 4–5): modules foundation (per-workspace modules, request from Admin & IT, operator grants, server-enforced), then HR phase 1. Waiting for "build it".

**Built (2026-12-02):**
- All five phases are built.
- The user chose logo **option A**.
- Details and checks are in the recommendations file.
- Rollback point: `rollback/2026-12-02-before-comment-12`.

**Open:**
- the WEDX rename on the live data;
- ▾ filters on the other lists;
- the customer's review of the permission matrix.

**Deployed (2026-12-02):**
- `ebc6df2` is live on https://sell-x.co. A backup was taken first: `saaserp-20261202-122013.dump`.
- Migration 018 was applied.
- Checked: the login page shows the SELL-X logo, LOGIN, and the SELL-X tab title. GoalPace is unaffected.

**Built (2026-10-24) after "build it":** see [docs/MODULES-AND-HR.md](../../docs/MODULES-AND-HR.md).
- **Modules:**
  - `tenants.modules` and module requests;
  - Admin & IT → Modules ("Request subscription");
  - operator console *Modules* switches, which notify the workspace owners;
  - enforced on the server; the Home icon shows *Not subscribed* and the menu hides it.
- **HR phase 1:**
  - employee records with every field of the form and the register;
  - access by level: HR right (levels 1–2 + HR department) / level 3 pay / managers their team without pay / employee own read only;
  - documents with expiry dates in the watermarked viewer;
  - expiry alerts at 60 / 30 / 0 days to HR and the manager (every 6 hours);
  - "Ask HR to update" requests;
  - EMPLOYEE_DB.xlsx import, matched on employee ID;
  - printable joining form;
  - an HR department added to every workspace;
  - views logged;
  - Arabic labels.
- **Database:** migration `013_modules_hr.sql`.
- **Checks:** API tests 75/75 (4 new); checked in the browser.

**Feedback on modules (2026-10-24):** Melinda's workspace opened HR and got "no subscription"; it should have HR with **limited** functionality. Clarified model:
- **Contracts** is itself a subscription the customer has.
- Every other module (HR, Finance, …) has **basic functionality without a subscription**.
- The **full module** is requested when the customer needs it.

Proposal: basic vs full per module (below in the chat / proposal section 6). Waiting for go-ahead.

**Built (2026-10-24) after "build it":**
- **Contracts:** now a subscription. Migration 014 renames `sales` to `contracts`, and every existing workspace keeps it. Without it, contract routes are refused and the icons say *Not subscribed*.
- **HR basic, no subscription:**
  - the directory, including sign-ins without a record, plus an org chart;
  - HR edits job fields and work phone / email;
  - full-only data is hidden, not deleted.
- **HR full:** everything from migration 013.
- **Admin & IT → Modules:** shows "without / with a subscription".
- **Operator console:** ticks Contracts, HR (full) and Finance (full).
- **Checks:** tested in the browser on the demo workspace (Contracts only).

## Customer comment 9: contracts list, filters, KPIs, statuses, top bar and login (2026-10-24)

The customer sent 20 comments, possibly written on an older version. Review against the current app: [outputs/comment-9-review.md](outputs/comment-9-review.md). The source Excel is `SALES_Daily Report.xlsx` (SYSTEM sheet).

**Already done (✅):**
- ENQ as the default;
- automatic TEN when an offer is issued;
- status history with date and user;
- Excel-like column filters, column chooser, saved views and pivot (comment 8);
- the greeting moved out of the page (comment 7).

**Partly done (🟡):**
- greeting shortened to first name - company / ID · date;
- pink frame on active filters;
- named filter boxes (CO | BRANCH | STATUS | PERIOD | LOC | PAYMENT | ENQ DT | AM | SOURCE);
- Excel headers;
- default columns with DETAILS;
- follow-up timeline;
- status rules (TEN from an uploaded offer, LOS "specify", CXL from Lost);
- user abbreviation in the history.

**New (🆕):**
- single language button and thin logo frame;
- search next to EXPORT;
- CONTRACTS heading;
- KPI strip;
- folding filters;
- quick filters (events / meetings / follow-ups);
- Y | M | D date filters with numeric months;
- removing "Follow-up due" / "Signed contract missing";
- frozen first column and header;
- login capitals and text.

**Conflicts with earlier decisions (⚠️):** DEF must be **manual** with a signed copy, while today it's automatic on upload. ACT / PAID are not in the new list.

**7 questions:** status rule (DEF manual, keep ACT / PAID?), meaning of Per Company / Branch / Employee, PAYMENT values, the missing "remove these columns" list, login text and product name XSELL ERP, the date-filter picture, freezing the header.

Not building until confirmed (standing instruction).

**Answers from `SALES_Daily Report.xlsx` (2026-10-24):**
- **Statuses:** the PAR STATUS list is ENQ / TEN / DEF / CXL / LOS only. Payment is a separate PAYMENT STATUS list (PAID = fully paid, DP = down payment, INVOICED, TO INVOICE, TO PAY, REJECTED, CANCELED). So ACT / PAID stop being statuses and become the payment status, and the comment 16 status conditions apply.
- **KPIs:** the SYSTEM top row gives TOTAL, DEF and conversion = DEF ÷ TOTAL, following the filters.
- **Columns:** the hidden SYSTEM columns are the ones to remove (REV / COST / margin / profit, commissions and shares, fully paid date, client outstanding, aging).
- **Freezing:** both sheets freeze 2 header rows and 9 columns.
- **Product name:** X-SELL ERP (customer's task list).
- **Still open:** the login replacement sentence and the date-filter picture.

**Built (2026-10-24), go-ahead "use your recommendation" for the two open points.** See the table in the review ([outputs/comment-9-review.md](outputs/comment-9-review.md)). In short:
- **Statuses:** ENQ / TEN / DEF / CXL / LOS with the workbook's conditions:
  - TEN automatic on an offer printed or attached;
  - DEF by hand, with the signed copy required;
  - CXL from any status;
  - LOS reason + specify.
- **Payment:** PAYMENT is separate (DP / PAID automatic, plus Finance's values). Migration 015 moves ACT / PAID to DEF.
- **Contract list:**
  - CONTRACTS heading with the KPI strip;
  - search next to EXPORT;
  - folding FILTERS with quick lines (UPCOMING EVENTS / MEETINGS / FOLLOWUP) and named boxes (CO … SOURCE), pink when active;
  - Y | M | D date filters;
  - Excel column names and default columns, with DETAILS, LAST FOLLOWUP, FEEDBACK and NEXT MEETING;
  - frozen header and first column;
  - opens at the latest contracts.
- **Top bar:** one language box, thin logo frame, "First name - company" / "ID · date".
- **Login:** capitals and the new texts.
- **History:** Date | Status | User code | days.
- **Not yet:** stopping follow-up reminders after DEF / LOS / CXL.

**Change (2026-10-25), from the user:** the **pivot** was removed from the contract list. The column filters, column chooser (show / hide / order) and personal saved views stay. The search box next to EXPORT is now a **free-text search**:
- every word typed must appear somewhere in the contract, in any column, shown or hidden;
- it filters instantly, the KPIs follow it, and it shows as a chip.

**Change (2026-10-25), from the user:** saving a view is now an **admin task**.
- **Company views:** admins save named views (columns, order, sorting, filters) for **everyone**, and mark one as the **standard view** everybody opens the list with (`tenants.contract_views`, migration 016).
- **Everyone else:** other users don't see "Save view". They can pick a company view, and change columns or filters for the moment; their changes aren't saved.
- **Personal saved views:** removed. Only "filters open / folded" is remembered per person.

**Change (2026-10-25), from the user:** the web app font is now **Calibri Light**, as in the customer's Excel files.
- **Where Calibri is missing** (phones, Macs without Office), the open look-alike **Carlito** loads from Google Fonts.
- **Arabic:** Noto Sans Arabic.
- **Size:** the base size went from 14 px to 15 px, because Calibri runs small.
- **Fixed in passing:** the contract table's class name `grid` clashed with Tailwind's `grid` utility, which turned the table into a CSS grid. It is renamed `contract-grid`, so the frozen header and first column now really stay put.
- **Not changed:** the phone app keeps the phone's own font.

**Change (2026-10-25), from the user:**
- **Filters section removed:** the quick lines and the named boxes (CO … SOURCE, Y | M | D dates) are gone.
- **Summary removed:** the KPI boxes next to CONTRACTS are gone.
- **What remains:** the free-text search, the filter funnel in each column header (with chips and Clear all), Columns, the company views, and the totals row at the bottom of the table.
- **"Save view":** it is shown only to owners and admins; other users never see it.
- **"Columns" (2026-10-25):** the column chooser is now owners and admins only too. Other users get the columns of the company's standard view, or of the view they pick.

**Date filter from the sketch (2026-10-25):** the user sent the picture comment 13 referred to: FROM [Y][M][D] over TO [Y][M][D], with drop-downs.
- **Where:** next to the toolbar, for everyone.
- **Which date:** the first box picks the date to filter on (EVENT, ENQUIRY DATE, LAST FOLLOWUP, NEXT MEETING).
- **How the cells work:**
  - months and days are numbers;
  - a year alone covers the whole year (FROM 2024 TO 2025 = 1 Jan 2024 – 31 Dec 2025), and a year + month the whole month;
  - a calendar button picks an exact day.
- **Active:** the box gets the highlight frame and a chip.
- **Column filters:** the funnel on any date column uses the same FROM / TO cells.

## Customer comment 10: contracts list, contract page, top bar, notifications (2026-11-19)

**Customer (13 points):**
1. The edit contract page has a lot of empty space (one field name and value per line).
2. The contract list columns have no clear separation.
3. The columns can't be resized.
4. Notifications should start with their module.
5. The top bar should read name "." company.
6. Headers should take at most 2 lines, with column width following the values.
7. Totals should sit on top of the columns, with the sums of amounts.
8. Every column should have a flexible width, with long text wrapping.
9. The scrollbar should be thinner.
10. Page and row margins should be smaller.
11. The filter icon should be an Excel-like arrow.
12. Logos should sit in a fixed frame, zoomed to fit.
13. One toolbar line, in this order: New contract, search, Export, Columns, view list, Save view.

**Recommendations:** [outputs/comment-10-recommendations.md](outputs/comment-10-recommendations.md).

**6 questions:** who resizes columns, totals content, date filter placement, "·" or ".", compact density by default, short or full module tags.

Not building until confirmed; a rollback point will be taken first.

**Answers (2026-11-19):**
1. **Column widths:** everyone resizes columns, remembered on their device; the admin's saved view sets the starting widths.
2. **Totals row on top:** count, amount sums and PAX, all following the search and filters.
3. **Date filter:** not at the end of the toolbar line. Planned: its own line under the toolbar, above the totals, to confirm.
4. **Separator:** "yes" taken as the recommended middle dot: "Melinda · CONF-X".
5. **Compact by default:** yes.
6. **Module tags:** short tags CON, HR, ADM.
7. **Button (added 2026-11-19):** "NEW CONTRACT" in full capitals.

**Implementation plan, resumable phase by phase:** [outputs/comment-10-implementation-plan.md](outputs/comment-10-implementation-plan.md).
- **Phase 0:** a rollback tag.
- **Phases 1–9:** each phase is committed and ticked on its own: spacing, top bar / logo, notification tags, contract page, toolbar, table, resizing, totals, filter button.
- **Phase 10:** finish.

**Built (2026-11-19) after "build it"**, rollback point `rollback/2026-11-19-before-comment-10`:
- **Spacing:** compact by default with smaller page, card and row spacing; thin scrollbars.
- **Top bar:** "Name · company", and the logo sits in a fixed 120 × 44 frame, scaled to fit.
- **Notifications:** tagged CON / HR / ADM / SYS (migration 017; old ones tagged from their link), on the web and the phone app.
- **Contract page:** fields side by side, up to 3 pairs per row.
- **Contracts toolbar:** one line (CONTRACTS, NEW CONTRACT, search, EXPORT, Columns, views, Save view), with the date filter on its own line.
- **Table:**
  - lines between columns and zebra rows;
  - headers wrap onto 2 lines and columns are as wide as their values;
  - drag a header edge to resize (remembered per device and saved with company views); double-click to fit;
  - totals above the column names, following the filters;
  - square ▾ filter buttons.
- **Checks:** API tests 77/77; checked in the browser as owner and as a sales user.

**Follow-up (2026-11-19), from the user:**
- **"Can't see the buttons":** the preview the user looked at was signed in as a sales user (Joumana), who by design has no EXPORT (no export right), no Columns and no Save view (admins only). Signed in as owner, all six show on one line (they wrap on a narrow screen).
- **Date filter line removed:** every date column already has its own FROM / TO (Y | M | D) filter in its ▾ menu. Rollback point: `rollback/2026-11-19-before-date-line-removal`.
- **Fixed:** a body row could show through between the totals row and the column names while scrolling. The header block now stays in place as one piece.
- **Toolbar layout (2026-11-19):** CONTRACTS sits at the start of the line and the buttons are grouped at its end, in order: NEW CONTRACT, search, EXPORT, Columns, views, Save view (Save view last, at the edge). In Arabic the line mirrors.
- **Arabic title (2026-11-19):** the heading reads **العقود** in Arabic. The "CONTRACTS" key stays English for the Excel sheet name on the import screen, so the heading uses "Contracts" → العقود, shown in capitals in English.
- **Changing words without a code update:**
  - *Pick-list values* (sources, event types, lost reasons …) have their Arabic edited in Admin & IT → Pick-lists.
  - *Screen words* (headings, buttons) live in the app's translation file `apps/web/src/i18n/ar.ts` and change with an update. There's no admin screen for them yet; a "Wording" screen in Admin & IT could be added later.
- **Top bar spacing (2026-11-19):** edges cut to 3 / 6 px, so the logo starts at the page edge with no extra space under it or under the Home button. The boxes are 36 px and the logo frame 40 px, so the bar is 47 px tall.
- **Empty space under the contracts (2026-11-19):** the table's height was a fixed "screen minus 230 px", set for the old, taller header, so about 110 px stayed empty at the bottom. The table now fills down to the bottom of the screen, whatever sits above it (recomputed on resize and when filters change), and the page itself doesn't scroll.
- **One-line rows (2026-11-19):** every contract row is one line high (about 34 px), which replaces comment 10's "long text wraps".
  - Long text is cut with "…" (text columns at most 280 px unless widened) and shows in full on hover, or the column can be dragged wider.
  - "No signed copy" is a ⚠ icon beside the status.
  - DETAILS reads "nationality - name - phone · description" on one line.
  - Rollback point: `rollback/2026-11-19-before-one-line-rows`.

## Customer comment 11: home icons, contract table, date filter, Admin & IT (2026-11-23)

**Customer (12 points):**
1. Home icon titles should be in capitals.
2. Column headers should be centred.
3. "Basic columns" should become "Default columns" inside the Columns window, which also needs Select all.
4. The scrollbar should be the last thing on the page, with no margin below.
5. The totals font should be bigger.
6. Admin & IT → Team should open as a list.
7. "All icons inside must be fixed".
8. The date filter should wait for TO before applying.
9. "Done" should become OK or an icon.
10. PAX UNITS should always take 2 lines.
11. Headers should break into lines exactly as in the Excel.
12. The date-filter years should be in ascending order.

**Recommendations:** [outputs/comment-11-recommendations.md](outputs/comment-11-recommendations.md).

**3 questions:** company views inside the Columns window, the meaning of "icons fixed", and whether TERM DAYS RN takes 3 lines as in the Excel.

Not building until confirmed; a rollback point will be taken first.

**Answers (2026-11-23):**
1. **Views:** company views are picked inside the Columns window (no view list on the toolbar).
2. **Item 7, corrected:** it isn't about icons; **company logos should be bigger** on every page that shows them. Plan: the top-bar logo frame grows from 120 × 40 to **160 × 52 px**, still one fixed frame with the logo scaled to fit, so the bar grows to about 58 px. The previews in Admin & IT keep the same proportions.
3. **TERM DAYS RN:** fixed on 2 lines: "TERM DAYS / RN".

**Built (2026-11-23) after "build it"**, rollback point `rollback/2026-11-23-before-comment-11`:
- **Home and menu:** labels in capitals.
- **Admin & IT → Team:** opens on the list.
- **Logos:** the logo frame is 160 × 52 px (120 × 44 on phones), and the Admin & IT previews are 320 × 104.
- **Contract table:**
  - headers centred, with the Excel SYSTEM line breaks (CONTRACT / ID, HOTEL / LOC, HALL / AREA, PAX / UNITS, RATE / PP | PU, TERM DAYS / RN, MONEY RECEIVED / DP, …); one-line Excel headers stay one line;
  - totals at 14 px bold;
  - the table reaches the bottom of the screen, with no page margin below it.
- **Columns window:**
  - Select all / none (CONTRACT ID always stays);
  - the company views are picked there, and the view list left the toolbar;
  - "Default columns" goes back to the standard view;
  - the button reads OK.
- **Column filters:**
  - dates are applied only with **OK** (FROM and TO can both be chosen first);
  - every filter's "Done" became **OK ✓**;
  - years are listed oldest first (2017 → next year + 2).
- **Checks:** in the browser as owner.
- **Follow-up (2026-11-23):**
  - **Headers:** some, like HALL / AREA, were still at the left, because the header button laid out its text from the start. Every header is now centred.
  - **Top bar order:** Home · language · menu.

**Logos spilling out of their frame (2026-11-23):** the user's screenshot showed the logos in Admin & IT spilling far outside their preview, and the top-bar logo cut off.
- **Cause:** the image's height didn't follow the frame.
- **Fix:** logos are now laid over the frame's inner area, so a large file always fits inside, scaled down without stretching. The previews also shrink on narrow screens.
- **Crop / resize tool, built after "build it":**
  - Choosing a logo file (group or business unit, light or dark) opens **Fit logo**: the logo in the exact frame shape (160 × 52), on its theme's background.
  - Drag to move; zoom with the slider or the mouse wheel; Fit / Fill / Centre buttons.
  - **Save logo** keeps only what is inside the frame, as a 480 × 156 PNG, so it stays sharp. The original file isn't kept, and SVG files become PNG.
  - Rollback point: `rollback/2026-11-23-before-logo-crop`.

## Moving to a new VPS (2026-11-27)

The user wants to leave the current VPS for a cheaper one. Both are Hostinger KVM 2.
- **Hostinger backups can't be used:** a Hostinger backup or snapshot only restores onto the same VPS, so the app's own backups are used instead: the database dump, the uploads archive and `.env`.
- **Practice run first:** the new server is tested at `new.opsaibridge.eu` with real data before the switch.
- **The switch:** stop the old app, take a final backup, restore it on the new server, then point the `app` A record at the new IP.
- **Way back:** a snapshot of the old VPS is taken just before the switch.
- **The user terminates the old VPS** after a few days.
- Step-by-step commands: `outputs/vps-migration-runbook.md`.
- **SSH access (2026-11-27):**
  - The user gave SSH access to both servers through a key made for the move: `~/.ssh/saaserp_migration`.
  - Old server: 179.198.221.35. New server: 2.25.15.157, a KVM 2 running Ubuntu 26.04.
- **GoalPace moves too:** the old server also hosts GoalPace (`trackerapp.opsaibridge.eu`), and the user chose to move both apps.
- **New server prepared (2026-11-27):**
  - Both apps copied, the firewall set up, and both databases restored. Their counts match the old server.
  - SaaSERP runs without Caddy until the switch.
  - Tested through an SSH tunnel.
- **Not done yet:** the switch itself (final backups, DNS for `app` and `trackerapp`, and GoalPace's deploy secret). The old server is untouched and still live.
- **First switch attempt (2026-11-27):** the DNS change didn't take effect at Hostinger, so both apps were restarted on the old server, which is live again. The new server is kept ready. Next time, the final backup is copied first and the DNS change saved after it.
- **Switch completed (2026-11-27):**
  - The user turned the old VPS off, and the DNS was changed through the Hostinger connector: `app` and `trackerapp` → 2.25.15.157.
  - Both sites are live on the new server with valid https.
  - Data is as of 17:11. Anything entered on the old server after about 17:40 is still on its disk.
  - Left to do: GoalPace's GitHub deploy secret (new IP), and removing the migration key after a few days.

## New address: sell-x.co (2026-12-02)

The user bought `sell-x.co` at **Namecheap** and chose it as the app's main address, instead of `app.sell-x.co`.

**DNS:** the user added two A records at Namecheap, `@` and `www`, both → 2.25.15.157. The Hostinger connector can't manage this domain.

**On the server, over SSH:**
- `.env` now has `DOMAIN=sell-x.co`. The app's allowed origin follows it. The previous file is kept as `.env.before-sellx`.
- A new `deploy/sites/redirects.caddy` makes `app.opsaibridge.eu` and `www.sell-x.co` forward permanently to `https://sell-x.co`, keeping the path, so old links still work.
- The app and Caddy were recreated. Let's Encrypt issued the certificates for `sell-x.co` and `www.sell-x.co` straight away.

**Checked:**
- https://sell-x.co answers with a valid certificate, and its sign-in API works.
- Both redirects work.
- GoalPace (`trackerapp.opsaibridge.eu`) is unaffected.

**Mobile app:** the default server is now `https://sell-x.co` in `apps/mobile/app.json`, and in the placeholder in `login.tsx`. This takes effect in the next mobile build. Older builds keep working through the redirect.

**Users:** everyone signs in once on the new address.

**To go back:** restore `.env.before-sellx`, delete `deploy/sites/redirects.caddy`, then run `dc up -d app caddy`.

## Customer comment 12: totals, filters, login, users, print rights, branding (2026-12-02)

The customer sent 18 points.

**Recommendations:** `outputs/comment-12-recommendations.md`. **Nothing is built yet; waiting for answers.**

**Already done** (comments 10 and 11):
- the totals row with count and sums;
- Excel headers, centred;
- capital Home titles;
- Select all;
- OK for date filters.

**New:**
- totals row without a frame, 15 px;
- the ▾ centred under each header;
- every filter applies on OK only;
- DEFAULT SETTINGS in each column filter;
- LOGIN / LOGOUT;
- black EDIT buttons;
- tab title SELL-X;
- search and MERGE for users;
- new users created from the employee record;
- a PRINT REPORTS right, removed for resigned staff;
- unsubscribed icons hidden;
- every table in the contract style;
- Y / M / D number columns for dates;
- an X-SELL logo.

**WEDX missing:** business unit W is named "MelindaX" in the live data.

**Status check against the code** (at the user's request): 6 points already implemented, 8 partly, 8 not yet. The lists are at the top of the recommendations file. The partly done ones include **MERGE**, which today exists only when saving a user clashes with another user.

**Answers (2026-12-02):** the user chose the recommendations:
- Default Settings resets only that column.
- Dates get automatic Y / M / D number columns.
- New users are created from HR employee records.
- Unit W is renamed to WEDX.
- MERGE is for users only.
- **SELL-X** is the single product name.

Waiting for "build it".

**Six questions:**
1. What Default Settings resets.
2. The reason for Y / M / D dates.
3. What the "CRM DB" is.
4. WEDX: rename unit W, or add it as a new unit.
5. Merge users only, or clients too.
6. The single product name.

## Flexible event date: Y / M / D (user request 2026-12-02), built

**Request:** the user can fill only the year, only the month or only the day of the event date. A date picker on the left fills all three at once when the real date is known. The event date is then based on three columns: Y, M and D.

**Plan (the user said "Build it"):**
- **Data:** `event_y`, `event_m`, `event_d` become the real, editable columns (today they are generated from `event_date`). `event_date` is filled automatically only when all three are known and form a real date; otherwise it is empty.
- **Old writers:** the mobile app and the Excel import still send a full date; the database splits it into Y / M / D, so they keep working.
- **Contract form:** `[📅 picker] [Y] [M] [D]`. Picking a date fills all three; any box can be cleared or typed alone. Checks: Y 2000–2100, M 1–12, D 1–31, and a full date must exist (no 31 Feb).
- **Contract list:** EVENT shows what is known, e.g. `2027 | — | —` or `2027 | 03 | —`. Filters and sorting work on Y, M and D, so "all events in 2027" includes those with no day yet.
- **Reports and dashboard:** the period (year / month) uses Y and M even without a day. Things that need an exact day stay on full dates only: the calendar, "events in the next 30 days", ageing and hall booking.
- **Only the event date** changes; the other dates stay as they are.
- A rollback tag first, a migration (019), tests, then a local check.

**Built (2026-12-02), not yet committed or deployed:**
- Rollback point: tag `rollback/2026-12-02-before-flexible-event-date` (pushed).
- `apps/api/migrations/019_flexible_event_date.sql`: `event_y/m/d` are plain columns now, backfilled from `event_date`; a trigger keeps `event_date` = the full date only when Y, M and D make a real day, and splits a full `event_date` sent by older writers.
- `apps/api/src/lib/eventDate.ts`: the same rule in the API (31 Feb gives a 400), plus `PERIOD_YEAR` / `PERIOD_MONTH` for the list filters and the dashboard. A year-only contract counts in that year's totals but in no month.
- Contract numbers use the event year (D2027001 for a year-only 2027 contract).
- Excel export: EVENT Y, EVENT M, EVENT D columns after EVENT DATE. The Excel import keeps a partly filled Y / M / D.
- Web form: `components/EventDateInput.tsx`, [📅] [Y ▾] [M ▾] [D ▾]; the day list follows the month (28 for Feb 2027).
- Contract list: EVENT shows `2027 | 03 | —`; the FROM / TO filter treats a partial date as its whole year or month; sorting by Y, M, D.
- Contract page, client page, finance lists and documents show the partial date too (documents: `—/03/2027`).
- Tests: 78 / 78 pass (new test for partial dates, 31 Feb, year / month filters).
- Checked locally: year only → saved, shown `2027 | — | —`; calendar → 2027 / 3 / 14 filled at once; day cleared → list shows `2027 | 03 | —`. A local test contract "Year-only test" (D2027001) was left in the demo data.
- Not changed: the mobile app still sends a full date (it is split into Y / M / D); its lists show nothing for a partial date.

**Deployed to sell-x.co (2026-12-02):** commit `21726c5`. A backup was taken first (`saaserp-20261202-142213.dump` plus uploads); migration 019 was applied on start. Live check: 197 contracts, 121 with a full event date, all 121 split into Y / M / D with no mismatch; the site answers and serves the new form.

**Follow-up request (2026-12-02):** the EVENT filter should work like the form: pick only a year, only a month or only a day, or a full date from the calendar. Today the filter's M stays locked until Y is picked, and D until M.

**Plan:**
- EVENT filter, top row: `MATCH [📅] [Y ▾] [M ▾] [D ▾]`, each optional and independent. M = 3 alone gives every March event in any year; D = 14 alone gives every 14th; the calendar fills all three.
- A contract matches when every part picked is equal to its own part. A contract missing that part doesn't match (a year-only 2027 contract isn't in "March").
- FROM / TO stays below for periods (e.g. 2026-03 to 2026-06), unchanged.
- OK applies it, as with every filter; the filter chip reads e.g. "EVENT: M 3".
- Only the EVENT column; the other date columns keep FROM / TO.

**Built (2026-12-02, the user said "Build it"):**
- Rollback point: tag `rollback/2026-12-02-before-event-match-filter` (pushed).
- `components/DateRange.tsx`: `EventDateFilter` = a MATCH row (Y, M, D and calendar, none locked) above the FROM / TO rows.
- `components/ContractGrid.tsx`: the range filter value can carry `match`; a contract passes when each picked part equals its own; the chip reads e.g. "EVENT Y | M | D: M 3".
- Checked locally: M = 3 alone gave 7 of 97, the March 2026 events plus the 2027 contract with `2027 | 03 | —`.

**Deployed to sell-x.co (2026-12-02):** commit `a45738f`, after a backup (`saaserp-20261202-143914.dump` plus uploads). No database change. The app is up, the site answers, and the live contract-list file contains the MATCH filter.

## Contract list: scrollbar room, lower header, NEW CONTRACT title (user request 2026-12-02)

**Request:** the right scrollbar of the contract list had a lot of empty room beside it; the block on top of the columns (totals and column names) was too tall; the new contract window should say "NEW CONTRACT".

**Built** (`apps/web/src/styles.css`, `pages/Bookings.tsx`):
- The list's card reaches the window's right edge, so its scrollbar sits at the edge with no gap (it ended 23 px short before).
- Totals row 34 → 22 px; column names 68 → 57 px (tighter line height and padding, ▾ 18 → 14 px high, still under the name).
- The new contract window's title: "NEW CONTRACT".
- Checked locally at 1400 × 860.

**Deployed to sell-x.co (2026-12-02):** commit `5e1b95b`, after a backup (`saaserp-20261202-150334.dump` plus uploads). No database change; the app is up and the live files contain the new styles and title.

## Contract list: fixed first column line, centred totals (user request 2026-12-02)

**Request:** when scrolling the columns sideways, the fixed first column (CONTRACT ID) looked mixed with the columns sliding under it; it needs a line on its right. The totals sat right on top of the column names; they should be in the middle of their row.

**Built** (`apps/web/src/styles.css`):
- CONTRACT ID (header, totals and every row) has a solid line on its right plus a light shadow, so it reads as a fixed column. It works in both light and dark themes.
- The totals row is 28 px with its figures centred vertically (it was 22 px with the figures at the bottom).
- Checked locally: scrolled 400 px sideways, the line stays and the columns pass under it.

**Deployed to sell-x.co (2026-12-02):** commit `1d750d8`, after a backup (`saaserp-20261202-153820.dump` plus uploads). No database change; the app is up and the live styles contain the change.

**Follow-up (2026-12-02):** the figures were centred in their own row, but the card's 10 px padding sat above that row, so there were about 15 px above the figures and 5 px below. Now the card has no top padding over the table and the totals row (34 px) holds all the room, so there are 11 px above the figures and 11 px below. Deployed to sell-x.co (2026-12-02): commit `00ac830`, after a backup (`saaserp-20261202-154736.dump` plus uploads).

**Follow-up (2026-12-02):** the first column's line should be the same thin line as the other columns, and the table had too much room on its left. Now its line is the normal 1 px column line (no thick line, no shadow). The table starts at the window's left edge, as it does on the right; it was 23 px in. Checked locally, both at rest and scrolled sideways. Deployed to sell-x.co (2026-12-02): commit `bc0f3b8`, after a backup (`saaserp-20261202-161103.dump` plus uploads).

## Contract list: EVENT DATE as three columns Y | M | D (user request 2026-12-02), built

**Request:** like the new contract form, the event date in the list should be 3 columns under an EVENT DATE group, so the list can be filtered by the year column, the month column or the day column.

**Plan (the user said "Build it"):**
- The one "EVENT Y | M | D" column becomes three side-by-side columns: **Y**, **M**, **D**, under a shared **EVENT DATE** heading. The heading goes in the totals line above them (it has no totals there), so the header doesn't get taller.
- Each has its own ▾ tick-list filter, as in Excel: the years, the months 1–12, the days 1–31, plus (blank) for "not known yet".
- **Y** ▾ also keeps the FROM / TO period boxes; the MATCH row is removed, since the three columns now do that job.
- Sorting: Y sorts by the whole date (Y, then M, then D), M by month, D by day.
- The three are in the standard view where EVENT is now. Saved views that had the old EVENT column get the three instead (its filter is dropped).
- The Excel export already has EVENT Y / M / D. The separate report columns "Y" and "Y | M" (enquiry date when there's no event date) stay as they are.

**Built (2026-12-02):**
- Rollback point: tag `rollback/2026-12-02-before-event-ymd-columns` (pushed).
- `components/ContractGrid.tsx`: columns `event_y`, `event_m`, `event_d` (labels EVENT Y / M / D, headers Y / M / D, group EVENT DATE), tick-list filters in number order; Y also has FROM / TO (filter value `{ list, range }`) and sorts by the whole date.
- `pages/Bookings.tsx`: the EVENT DATE heading spans the group in the totals line; saved views with the old `event_date` column get the three columns in its place (sort moved to Y, old filter dropped); `?sort=event_date` links sort by Y.
- `components/DateRange.tsx`: the MATCH filter from earlier today is removed.
- Checked locally: M = 3 → 7 of 97 (incl. the 2027 contract with no day), chip "EVENT M: 3"; Y ▾ lists 2025 (25), 2026 (70), 2027 (2) and FROM 2026-11 TO 2027 → 14 of 97; sorting by Y goes year, month, day.

**Deployed to sell-x.co (2026-12-02):** commit `5278fe2`, after a backup (`saaserp-20261202-161845.dump` plus uploads). No database change; the app is up and the live contract-list file contains the new columns.

**Follow-up (2026-12-02):** EVENT DATE should be in the column-header row, not the totals line; and every header's first line should start at the top, with every ▾ on one bottom line, whether the header has 1 line or 2.
- EVENT DATE is now the first header line of the group, written once over its middle column (M), with Y / M / D as the second line. It passes under the fixed first column when scrolling.
- All header labels are top-aligned and every ▾ is pinned to the bottom of its header (measured: all labels start at the same top, all ▾ end on the same line).
- The totals line has no heading any more.
- Checked locally. Deployed to sell-x.co (2026-12-02): commit `b2d7cca`, after a backup (`saaserp-20261202-171324.dump` plus uploads).

**Follow-up (2026-12-02):** the column headers should have the same dark background as the CONTRACTS / NEW CONTRACT bar. They now use the page background (`--bg`, #0d0d0d in dark; the light theme's page colour in light) instead of the lighter grey (#232322). Deployed to sell-x.co (2026-12-02): commit `7f95b35`, after a backup (`saaserp-20261202-171731.dump` plus uploads).

## Customer comment (2026-12-04): contract form in two groups, reviewed

**Request:** NEW CONTRACT and edit contract start with two single-column groups of 6 lines. GROUP 1: COMPANY, BRANCH, STATUS, EVENT DATE | DEADLINE (Y | M | D), HOTEL | LOCATION, HALL | AREA. GROUP 2: PAX | UNITS, RATE PP | PU, TERM | DAYS | RN, TOTAL CONTRACT VALUE, PAYMENT RECEIVED with a category (Deposit, 2nd Pay, 3rd Pay, 4th Pay, Last Pay, Full), CREDIT FACILITY.

**Status:** most fields exist and only move. Missing or partial: COMPANY (new contracts only), STATUS (not in the form), DEADLINE (unclear), PAYMENT RECEIVED in the form, with its categories.

Review, recommended layout, recommendations and 5 questions: `outputs/contract-form-groups-2026-12-04.md`.

**Answers (2026-12-04):** 1 COMPANY read-only on edit (OK); 2 STATUS a drop-down; 3 DEADLINE is the event date; 4 ignore payment for now; 5 other fields in a new group for now. Field titles exactly as received, in capitals. Plan in the same file.

**Built and deployed to sell-x.co (2026-12-04, commit `dd80499`, backup `saaserp-20261203-212009.dump` first):** GROUP 1 / GROUP 2 as title | field lines in a wide window; COMPANY read-only on edit; STATUS drop-down (ENQ only when new; allowed moves on edit, with reasons for LOS / CXL; server rules apply); OTHER DETAILS group for the rest; no payment field. Rollback point `rollback/2026-12-04-before-contract-form-groups`. Details and checks in `outputs/contract-form-groups-2026-12-04.md`.

**Follow-up (2026-12-04), deployed to sell-x.co (commit `eed2eb9`, backup `saaserp-20261204-125350.dump` first):**
- **Contract list:** the column headers are framed above and below by the same 1 px line as the search box and buttons of the CONTRACTS bar (it was 2 px below only).
- **Contract form:** titles on top of each field, and every field title in capitals.
- **Totals row:** exactly as tall as the search box, on any screen, font or spacing setting. It is measured from the search box (`--bar-h`), not fixed at 34 px. Tested with the search box at 29.75, 33.75 and 47.75 px; the totals row matched each time.

### Customer comment (2026-12-04, after testing): NEW CONTRACT form in four groups

The customer sent new groups:
- **GROUP 1 · CONTRACT DETAILS:** now also has PAX, RATE and TERM; EVENT DATE | DELIVERY DT.
- **GROUP 2 · PAYMENT DETAILS:** payment deadline, payments with type, method and bank, credit facility and fee, outstanding, aging, TEAM COMM 1 / 2 and SHARE 1 / 2.
- **GROUP 3 · CLIENT DETAILS:** name, phone with country code and mobile, CATEGORY (Badu, Hathar, Corporate), country and nationality, SERIAL #, Instagram, email, address, source, AM.
- **GROUP 4 · ACTIVITY:** enquiry date, log activity date, TODO, lost reason.

**Layout:** groups 1–3 side by side, group 4 below.

The review, recommended layout and 12 questions are in `outputs/contract-form-4-groups-2026-12-04.md`. **Waiting for answers; nothing built.**

**Answers 1–7 (2026-12-04):**
- DELIVERY DT is the event date.
- PAYMENT DEADLINE yes, with an overdue flag.
- Payment types: Deposit, Instalment, Full.
- Credit facility Yes / No, with the fee shown.
- Deadline = delivery date − 4 days, or + 25 days with credit facility.
- Commission and share as a % or an amount.
- Two phone numbers, each with its own country code.

The plan so far, and the open questions 8–14, are in the same file. **Not built.**

**Answers 8–14 (2026-12-04):**
- CATEGORY is a pick-list for now; later it moves into the CRM segment.
- SERIAL # is renamed ALIAS (free text).
- LOG ACTIVITY + TODO is a planned follow-up.
- LOST REASON always shows in GROUP 4, enabled only for LOS.
- The other fields stay in OTHER DETAILS.
- The main PAYMENT DEADLINE is automatic; each instalment is recorded by hand.
- AGING counts from the payment deadline.

The final plan is in the same file. **Waiting for "build it".**

**Built locally (2026-12-04), not deployed:**
- **Database:** migration 020 adds the payment deadline (automatic), payment type, % or amount on commission and share lines, client country codes, alias and category (new pick-list). AGING now counts from the payment deadline.
- **Form:** groups 1–3 side by side, group 4 below, then OTHER DETAILS. The payment, commission / share lines and planned follow-up are saved with the contract.
- **Elsewhere:** the contract page, the Payments tab, Finance, the contract list (PAYMENT DEADLINE column) and the Excel export are updated.
- **Checks:** API tests 79 / 79; checked in the browser at 1440 px and 375 px.
- **Rollback point:** `rollback/2026-12-04-before-contract-form-4-groups`.

Details are in `outputs/contract-form-4-groups-2026-12-04.md`.

**Deployed to sell-x.co (2026-12-04, commit `fbbd9fa`):**
- Backup `saaserp-20261204-184808.dump` taken first; migration 020 applied.
- 121 contracts have a payment deadline.
- The 37 existing payments became Instalment (none were down payments).
- 233 client numbers got +965.
- 44 signed contracts are past their payment deadline.

**Follow-up (2026-12-04): STATUS selectable on a new contract.** Deployed to sell-x.co (commit `4f7ba8c`, backup `saaserp-20261204-190940.dump` first; no database change).
- ENQ is the default; TEN, DEF, LOS and CXL can also be chosen.
- TEN / DEF ask for the offer or signed copy in the form, attached on save. LOS / CXL ask for their reason.
- The contract is created as ENQ, then the file is attached and the status set with the usual rules.

## Local test setup used

- Docker Desktop started; `docker compose up -d db` (Postgres on port 5433), migrations 008–009 applied and demo data seeded.
- The old `app` container was stopped to free port 4000 for the dev API (`docker compose up -d app` restarts it).
- `apps/api/.env` created from the example (git-ignored), pointing at port 5433.
- `.claude/launch.json` added with `api` and `web` dev servers.

## Open items

- [x] Agree the first piece of work — UI enhancement (2026-10-16).
- [x] UI enhancement proposal approved — option B (2026-10-16).
- [ ] Next 21st.dev pieces: Function diary / event calendar, then the Monthly performance chart (AreaTrend / BarCompare).
- [x] Replace text-character icons with lucide-react icons (2026-10-17).
- [ ] Mobile: 16px body text and 44px touch targets; focus rings on links and chips.
- [x] Code-split pages to win back the bundle size (2026-10-17).

## Where things go

Deliverables in `outputs/`, any scripts in `scripts/`, and this file updated as the discussion goes.
