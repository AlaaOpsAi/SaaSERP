# Customer comment 12: totals, filters, login, users, print rights, branding

Date: 2026-12-02 · Status: **built (2026-12-02); rollback point `rollback/2026-12-02-before-comment-12`**

The live app (https://sell-x.co, version `ead9834`) already has comments 10 and 11. Several points below repeat things that are already done. They are marked so the customer can check them on the live app.

## Status check against the code (2026-12-02)

**Already implemented. Nothing to do; the customer can check them on the live app:**

| # | Point | Where it is in the app |
|---|---|---|
| 1a | Count of filtered contracts, plus KWD totals of Q, R, S, above the header, bold, following every filter | Contract list totals row: "n of total" plus TOTAL CONTRACT VALUE, MONEY RECEIVED DP and CASH TO COLLECT (comment 10) |
| 2a | Header names broken exactly like the Excel, text centred | Comment 11 |
| 3 | Home page icon titles in capitals | Comment 11 (the menu too) |
| 4a | Select All in the column filter | Top of every value list |
| 8a | OK instead of Done; the date filter waits for OK | Comment 11 |
| 16a | Hide the icons for areas the person has no rights to | Home shows only the areas the person's rights allow |

**Partly implemented. The rest still needs building:**

| # | Point | Done | Missing |
|---|---|---|---|
| 1b | Totals "without any frame" | Bold totals row | It still has a tinted background and cell borders |
| 2b | Arrow in the middle **under** the text | The ▾ is next to the text | Centre it under the text |
| 4b | Default Settings | "Default columns" in the Columns window | A button **inside each column filter** |
| 6 | Totals font slightly bigger | 12 → 14 px (comment 11) | 15 px |
| 8b | Range filters wait for OK | Dates only | Number ranges and value lists still apply at once |
| 12 | Print restricted per person | A per-user "Print documents" right, for contracts and proposals only | Rename it PRINT REPORTS and cover the daily report, week plan and HR form; remove it automatically for resigned staff |
| 13 | MERGE duplicate users | Merge exists, but **only** when saving a user clashes with another's email or initials | A standalone **MERGE** button: pick two users and choose the correct one |
| 16b | Hide icons the person can't use | Areas without rights are hidden | Unsubscribed modules still show "Not subscribed"; the permission matrix still needs reviewing |

**Not implemented yet:** 5 (all tables in the contract style), 7 (LOGIN / LOGOUT, centred button), 9 (Y / M / D in the database), 11a (new user from the employee record), 14 (user search), 15 (black EDIT button), 17 (X-SELL logo), 18 (tab title SELL-X).

**Not code:**
- 10 is "later".
- 11b, WEDX missing, is data: business unit W is named "MelindaX".

## Details

| # | Comment | Today | Recommendation |
|---|---|---|---|
| 1 | POINT #51: when a filter is active, count the filtered contracts and total the KWD cash columns Q, R, S. Show the totals above the header row with no frame, only bold figures, as in the Excel | **Already done (comment 10/11):** a totals row on top shows "n of total" contracts and the sums of TOTAL CONTRACT VALUE (Q), MONEY RECEIVED DP (R) and CASH TO COLLECT (S), bold, and updates with every filter and search | Remove the frame: no cell borders and no background, only the bold figures, like the Excel. |
| 2 | Header names exactly as the Excel; text centred; arrow in the middle under the text | **Already done:** Excel line breaks and centred headers. The ▾ sits to the right of the text | Put the ▾ centred **under** the header text. |
| 3 | All Home page icon titles in capitals | **Already done (comment 11)** | — |
| 4 | Column filter: add Select All, plus a **Default Settings** button inside the filter | **Already done:** Select all is at the top of every value list. Default columns is in the Columns window | Add a **DEFAULT SETTINGS** button to every column filter. It puts that column back to the company's standard view: its standard filter and sort, or none. See question 1. |
| 5 | Every table follows the CONTRACT table style | Only the contract list has it | Use the contract table's design for the other lists: Clients, Team / users, Employees (HR), Daily report, Venues, Pick-lists. That means capital Excel-style headers, ▾ filters with OK, one-line rows, the totals row where there are amounts, and a sticky header. Built in phases, one list at a time. |
| 6 | Totals line slightly bigger font | 14 px bold (raised from 12 in comment 11) | 15 px bold. |
| 7 | Sign-in: put the button in the middle; rename it LOGIN / LOGOUT | The sign-in button spans the whole width. The menu says "Sign out" | The page title and button say **LOGIN**, with the button centred at a normal width. The menu says **LOGOUT**. In Arabic: تسجيل الدخول / تسجيل الخروج. |
| 8 | Filter button OK instead of Done; date and range filters wait for OK | **Done for dates.** Number ranges and value lists still apply at once | **Every** filter applies only on OK, as in Excel: dates, number ranges and value lists. Closing without OK changes nothing. |
| 9 | Store dates in 3 database columns, Y, M and D as numbers, even when picked on the calendar | Each date is one date field | See question 2. **Recommended:** keep the real date field, because sorting, the calendar, ageing and reports depend on it. The database then **automatically stores Y, M and D as number columns** next to each date, so exports and reports have them. If the reason is that some events have only a year or month known, that needs its own small change (question 2). |
| 10 | Display: gap and header | — | **Later**, as the customer says. Noted. |
| 11a | Register new users with the main details from the "CRM DB" | A user is typed in by hand | See question 3. **Recommended:** a new user is created **from the employee record** (HR). Pick the employee, and their name, employee ID, company, department, level and manager fill in by themselves. |
| 11b | WEDX missing from the Company list | In the company's business units, code **W** is named "**MelindaX**", so no "WEDX" appears | **Data, not code:** in Admin & IT → Business units, rename W to "WEDX", or add WEDX if it should be a separate unit. Confirm which (question 4). |
| 12 | Personal exception: printing, even on screen, restricted, e.g. for resigned people. Rename PRINT DOC to PRINT REPORTS | A per-user "Print documents" right covers contracts and proposals. Daily report, week plan and HR form print for everyone | Rename the right **PRINT REPORTS**, covering **every** print button (documents, daily report, week plan, HR forms). Where it's off, the print buttons are hidden and the browser's print shows "Printing is not allowed". A person marked **resigned** in HR loses print, export and download automatically. Note: no website can stop a screenshot or a phone photo of the screen. |
| 13 | MERGE button for duplicate users; choose which one is correct | No merge | Admin only: in Team, tick two users → **MERGE** → choose the one to keep. All contracts, activities, follow-ups, notifications and history move to that user. The other is **deactivated, not deleted**, and the merge is recorded in the audit log. See question 5. |
| 14 | Search bar for user details | No search on Team | A search box on Team: name, employee ID, email, phone, department, company. |
| 15 | EDIT must be a proper button: capitals, black box, thin white frame | A small plain "Edit" button | Every **EDIT** button: capitals, black background, white text, thin white frame. The same style everywhere: contract, documents, HR. |
| 16 | Permission levels to review. Hide the icons a person has no access to | Icons for areas without permission are already hidden. Modules the company **doesn't subscribe to** show "Not subscribed" | Hide those too for everyone except admins, so people see only what they can use. **Review:** we prepare a one-page permission matrix (levels × areas × actions) for the customer to mark up. |
| 17 | A designed logo for the ERP name X-SELL | Text only | We design 3 logo options (SVG, light and dark versions) for the customer to choose. See question 6 about the name. |
| 18 | The browser tab title "SaaSERP · Events & Catering Sales": leave only SELL-X | That title | Tab title **SELL-X**, plus the same name on the sign-in page and the phone home-screen icon. |

## Questions
1. **Default Settings in a column filter:** should it reset **only that column** to the standard view, or the **whole table** (all filters, sorting and columns), like the Columns window's Default columns?
2. **Dates as Y / M / D:** what is the main need?
   - (a) Y, M and D as number columns for exports and reports. **Recommended**, done automatically next to the real date.
   - (b) Allow a contract whose event has **only a year, or a year and month**, with no exact day yet.
   - (c) Both.
3. **"CRM DB" for new users:** is that the **employee database** (HR, from EMPLOYEE_DB.xlsx), or another system?
4. **WEDX:** rename business unit W ("MelindaX") to **WEDX**, or keep MelindaX and add WEDX as a separate unit with its own letter?
5. **Merge:** for duplicate **users** (staff accounts) only, or also for duplicate **clients**?
6. **Product name:** the sign-in page says **X-SELL ERP**, the domain is **sell-x.co**, the tab title asked for is **SELL-X**, and the logo asked for is **X-SELL**. Which single name should be used everywhere?

## Suggested phases (after "build it")
1. **Quick changes:** 1, 2, 6, 7, 8, 15 and 18, plus 11b (data).
2. **Filters and users:** 4, 14, 13 and 11a.
3. **Rights:** 12 and 16, after the permission matrix is reviewed.
4. **Other tables:** 5, one list at a time.
5. **Data and branding:** 9 and 17.

## Answers (2026-12-02): the user chose the recommendations
1. **DEFAULT SETTINGS** resets **only that column**: its filter and sort go back to the company's standard view. The whole table still has Default columns in the Columns window.
2. **Dates:** (a). Keep the real date. The database automatically adds Y, M and D number columns next to each contract date. No partial dates.
3. **"CRM DB"** = the **HR employee database**. A new user is created from an employee record.
4. **WEDX:** rename business unit **W** from "MelindaX" to **WEDX**, done during the build with the user's OK, since it is live data.
5. **MERGE:** for staff **users** only.
6. **Product name:** **SELL-X** everywhere, matching the domain sell-x.co: tab title, sign-in page ("NEW TO SELL-X?"), the logo and the phone icon.

## Built (2026-12-02)

**Phase 1: quick changes**
- **Totals row:** no frame or fill, 15 px bold.
- **Filter arrow:** the ▾ is centred under the header text.
- **Filters:** every filter (dates, number ranges, value lists) applies only on **OK**.
- **Login page:**
  - **LOGIN** title and a centred **LOGIN** button;
  - "NEW TO SELL-X?";
  - the SELL-X logo (option A) above.
- **LOGOUT:** in the menu.
- **EDIT buttons:** black with a thin white frame, in capitals, everywhere.
- **Name:**
  - tab title **SELL-X**, with an X icon;
  - the mobile app is named SELL-X.

**Phase 2: filters and users**
- **DEFAULT SETTINGS** in every column filter: that column's filter and sort go back to the company's standard view.
- **Team:**
  - a search box over name, initials, email, employee ID, job title, department and company;
  - a **MERGE** button: pick two users and choose the correct one.
- **Merge** (from the button and from the email/initials clash):
  - the duplicate is now **deactivated, not deleted**;
  - its email and initials are freed;
  - its employee record moves to the kept user;
  - the merge is written to the access log.
- **Add user:** "From employee record (HR)". It fills name, email, job title, hiring date, company and department, links the HR record, and keeps the same employee ID.

**Phase 3: rights**
- **PRINT REPORTS** (the right was named "Print documents") now covers:
  - contracts and proposals;
  - the daily report and weekly plan;
  - the HR form;
  - the browser's own print (Ctrl+P), which shows a notice instead of the page.
- **People who have left:** a person whose HR record is inactive automatically loses print, export and download.
- **Home icons:** people who aren't admins no longer see unsubscribed modules or "Soon" icons.
- **Permission matrix:** `outputs/permission-matrix.md` is ready for the customer's review.

**Phase 4: other tables**
- **Done:** every other list has the contract table's look: column lines, bold centred capital headers, zebra rows, one-line rows.
- **Still to do:** ▾ filters on the other lists come later, one list at a time.

**Phase 5: data and branding**
- **Dates:** migration 018 adds Y / M / D number columns, generated from each contract date (event, end, enquiry, last and next follow-up, fully paid).
- **Logo:**
  - 3 SELL-X designs are in `outputs/sellx-logos/`;
  - the user chose **option A**, now on the login page (`SellxLogo.tsx`).

**Not done:**
- Renaming business unit W to WEDX on the live server is waiting for the user's OK.
- Point 10 stays "later".
- The logo's letters are still live text. For print use, they should be turned into outlines by a designer.

**Checked:**
- **Tests:** 77/77 API tests pass, including the new migration.
- **In the local app:**
  - a value filter changed nothing until OK (96 → 90);
  - DEFAULT SETTINGS went back to 96;
  - the totals row has no frame;
  - the ▾ sits under the headers;
  - user search works;
  - the EDIT style is black with a white frame;
  - no console errors.
