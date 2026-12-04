# Customer comment (2026-12-04, after testing): NEW CONTRACT form in four groups

Date: 2026-12-04 · Status: **live on sell-x.co (commit `fbbd9fa`); rollback point `rollback/2026-12-04-before-contract-form-4-groups`**

## What the customer asked

The customer wants four groups.
- **Layout:** GROUP 1, 2 and 3 side by side, each one column; GROUP 4 underneath.
- **Titles:** in capitals, as written.

| GROUP 1 · CONTRACT DETAILS | GROUP 2 · PAYMENT DETAILS | GROUP 3 · CLIENT DETAILS |
|---|---|---|
| COMPANY | TOTAL CONTRACT VALUE | CLIENT FIRST NAME \| FAMILY NAME |
| BRANCH | PAYMENT DEADLINE | PHONE NUMBER \| COUNTRY CODE \| MOBILE NUMBER |
| STATUS | PAYMENT DATE \| TYPE \| AMOUNT | CATEGORY (Badu, Hathar, Corporate) |
| EVENT DATE \| DELIVERY DT · Y \| M \| D | PAYMENT METHOD \| BANK ACCOUNT | COUNTRY \| NATIONALITY |
| HOTEL \| LOCATION | CREDIT FACILITY \| FEE APPLIES | SERIAL # \| INSTAGRAM |
| HALL \| AREA | OUTSTANDING KWD | CLIENT EMAIL |
| PAX \| UNITS | AGING | ADDRESS DETAILS |
| RATE PP \| PU | TEAM COMM 1 | SOURCE |
| TERM \| DAYS \| RN | TEAM COMM 2 | AM |
| | SHARE 1 | |
| | SHARE 2 | |

**GROUP 4 · ACTIVITY** (below the three):
- **ENQUIRY DATE:** today by default, and can be changed.
- **LOG ACTIVITY (DATE)**
- **TODO:** a text note saying what needs doing, or the target of the meeting or follow-up.
- **LOST REASON**

## Each line against the app today (live, `eed2eb9`)

### GROUP 1: CONTRACT DETAILS

| Line | Today | What changes |
|---|---|---|
| COMPANY, BRANCH, STATUS, HOTEL, HALL | ✅ GROUP 1 | Nothing |
| EVENT DATE \| DELIVERY DT | ✅ The title is "EVENT DATE \| DEADLINE" | Title only (question 1) |
| PAX, RATE, TERM | ✅ In GROUP 2 | Move to GROUP 1 |

### GROUP 2: PAYMENT DETAILS

| Line | Today | What changes |
|---|---|---|
| TOTAL CONTRACT VALUE | ✅ GROUP 2 | Nothing |
| PAYMENT DEADLINE | ❌ No such date | **New field** (question 2) |
| PAYMENT DATE \| TYPE \| AMOUNT | Partly. On the contract page only ("Record down payment"). TYPE is only "down payment" or "finance receipt" | Into the form, with types (question 3) |
| PAYMENT METHOD \| BANK ACCOUNT | Partly. Both are saved on each payment, with pick-lists (BANK, CASH, KNET, CHEQUE; bank accounts) | Into the form, with the payment |
| CREDIT FACILITY \| FEE APPLIES | ✅ A tick box, "CF cost applies" | Question 4 |
| OUTSTANDING KWD | ✅ Worked out on signed contracts (value − money received) | Shown read-only |
| AGING | ✅ Days since the event until fully paid | Shown read-only (question 5) |
| TEAM COMM 1 / 2, SHARE 1 / 2 | Partly. Contract page → Payments & payouts, as many lines as wanted, finance right only | Four fixed lines in the form (question 6) |

### GROUP 3: CLIENT DETAILS

| Line | Today | What changes |
|---|---|---|
| FIRST NAME \| FAMILY NAME, CLIENT EMAIL, INSTAGRAM, ADDRESS DETAILS | ✅ Client details section | Move into GROUP 3 |
| PHONE NUMBER \| COUNTRY CODE \| MOBILE NUMBER | One phone box in the form. The client record also has a 2nd mobile and a landline. No country code | Question 7 |
| CATEGORY (Badu, Hathar, Corporate) | ❌ The client record has a "segment" from the CRM workbook, but not these values | **New pick-list** (question 8) |
| COUNTRY \| NATIONALITY | One box "Country / nationality". The client record has both | Two boxes |
| SERIAL # | ? | Question 9 |
| SOURCE, AM | ✅ In OTHER DETAILS | Move to GROUP 3 |

### GROUP 4: ACTIVITY

| Line | Today | What changes |
|---|---|---|
| ENQUIRY DATE | ✅ Today by default, changeable (Follow-up details) | Move to GROUP 4 |
| LOG ACTIVITY (DATE) + TODO | Not in the form. Activities are planned on the contract page or in Activities | **New in the form** (question 10) |
| LOST REASON | Shown under STATUS only when STATUS is LOS | Question 11 |

**Not in the four groups:**
- contract name (required today), event type, design, manual revenue and cost, PAYMENT status;
- request description and notes, decision due, client feedback.

See question 12.

## Recommended layout

```
┌ GROUP 1 · CONTRACT DETAILS ┐ ┌ GROUP 2 · PAYMENT DETAILS ┐ ┌ GROUP 3 · CLIENT DETAILS ┐
│ COMPANY                    │ │ TOTAL CONTRACT VALUE      │ │ CLIENT FIRST NAME | FAMILY│
│ BRANCH                     │ │ PAYMENT DEADLINE  [date]  │ │ PHONE | CODE | MOBILE     │
│ STATUS                     │ │ PAYMENT DATE|TYPE|AMOUNT  │ │ CATEGORY  [Badu ▾]        │
│ EVENT DATE | DELIVERY DT   │ │ METHOD | BANK ACCOUNT     │ │ COUNTRY | NATIONALITY     │
│ HOTEL | LOCATION           │ │ CREDIT FACILITY | FEE     │ │ SERIAL # | INSTAGRAM      │
│ HALL | AREA                │ │ OUTSTANDING KWD  (auto)   │ │ CLIENT EMAIL              │
│ PAX | UNITS                │ │ AGING            (auto)   │ │ ADDRESS DETAILS           │
│ RATE PP | PU               │ │ TEAM COMM 1 [person][%]   │ │ SOURCE                    │
│ TERM | DAYS | RN           │ │ TEAM COMM 2 [person][%]   │ │ AM                        │
│                            │ │ SHARE 1     [name][%]     │ │                           │
│                            │ │ SHARE 2     [name][%]     │ │                           │
└────────────────────────────┘ └───────────────────────────┘ └───────────────────────────┘
┌ GROUP 4 · ACTIVITY ─────────────────────────────────────────────────────────────────────┐
│ ENQUIRY DATE [date]   LOG ACTIVITY [date]   TODO [ text …                ]   LOST REASON │
└─────────────────────────────────────────────────────────────────────────────────────────┘
  OTHER DETAILS (contract name, event type, design, …) below, until the customer places them.
```

- **Titles:** on top of each field, in capitals, as written.
- **Group names:** as written, "GROUP 1 · CONTRACT DETAILS" and so on.
- **Window:** wider (about 1280 px) so three columns fit.
- **Smaller screens:** on a tablet, two columns, then the third below. On a phone, one under the other.

## Recommendations and questions

1. **EVENT DATE | DELIVERY DT**
   - **Recommendation:** one date with a new title. Earlier the customer said the DEADLINE is the event date.
   - **Question:** is DELIVERY DT the same date as the event, or a separate delivery or set-up day?
2. **PAYMENT DEADLINE**
   - **Recommendation:** a new date, the date by which the client must pay in full.
   - **Question:** should a contract past this date and not fully paid be flagged overdue (red in the contract list, and in the daily report)?
3. **PAYMENT DATE | TYPE | AMOUNT, with METHOD | BANK ACCOUNT**
   - Earlier the customer said "ignore payment for now"; it's back, so we take it as wanted now.
   - **Recommendation for a new contract:** one payment line. Saving the contract records it, the same as "Record down payment" today.
   - **Recommendation on edit:** the payments already received are listed, with "+ Add payment" for the next one.
   - **Recommendation for TYPE:** Deposit, 2nd Pay, 3rd Pay, 4th Pay, Last Pay, Full (from their first comment). The next type is suggested automatically.
   - **Question:** are these TYPE values right? And should only people with the money-received right see and enter this, as today?
4. **CREDIT FACILITY | FEE APPLIES**
   - **Today:** one tick box. The fee is the company's CF %, set in Admin.
   - **Recommendation:** keep the tick box. Next to it, show the fee it adds (e.g. "2 % · 120.000 KWD").
   - **Question:** or should FEE APPLIES be a second tick box, or a fee amount typed per contract?
5. **AGING**
   - **Today:** days from the event date until fully paid.
   - **Question:** should it count from the PAYMENT DEADLINE instead (days overdue)?
6. **TEAM COMM 1 / 2, SHARE 1 / 2**
   - **Recommendation:** four fixed lines; each is a name and a %, with the amount shown next to it.
     - TEAM COMM: a person picked from the team.
     - SHARE: a name typed in (partner).
   - **Same sums as today:**
     - commission = net profit × %;
     - share = (net profit − commission) × %.
   - **The contract page:** it still shows them, with Mark paid.
   - **Visibility:** only people with the finance right see these four lines, as today. Sales staff without it won't see them.
   - **Question:** a % (as today) or an amount? And are two of each always enough?
7. **PHONE NUMBER | COUNTRY CODE | MOBILE NUMBER**
   - **Recommendation:** PHONE NUMBER is the landline; COUNTRY CODE (default +965) and MOBILE NUMBER are the mobile.
   - **Question:** is that right, or are they two mobiles?
8. **CATEGORY**
   - **Recommendation:** a new pick-list with Badu, Hathar and Corporate. Admin can add more.
   - **Question:** is it the same as "segment" from the CRM workbook, or separate?
9. **SERIAL #**
   - **Question:** what is it?
     - the automatic client number (C-00001);
     - the Civil ID;
     - or a number they type themselves?
10. **LOG ACTIVITY (DATE) + TODO**
    - **Recommendation:** saving the contract creates a follow-up in Activities for the AM, on that date, with the TODO as its text. It then shows in the AM's plan and reminders.
    - **On edit:** shows the next open activity, and a new date + TODO adds another one.
    - **Question:** is that the meaning, or is LOG ACTIVITY the date something was already done?
11. **LOST REASON**
    - **Recommendation:** always shown in GROUP 4, enabled only when STATUS is LOS (and then required), with the "specify" text.
    - **CXL:** the cancellation reason stays under STATUS.
12. **Fields not in the four groups**
    - **Recommendation:** keep them in OTHER DETAILS below GROUP 4 until the customer decides.
    - **Question:** contract name is required today. Should it stay required, or be filled automatically (e.g. client name + event type)?

## Build notes, for later

- **Database change (backup first):**
  - payment deadline on the contract;
  - category and country code on the client;
  - payment types;
  - maybe a delivery date.
- **Rollback point:** a rollback tag before building.
- **Check locally before deploy:** new and edit, with each user level.

## Answers (2026-12-04, from the user)

1. **DELIVERY DT:** the event date. One date, titled "EVENT DATE | DELIVERY DT".
2. **PAYMENT DEADLINE:** yes. It is the date the client must have paid in full; a contract past it and not fully paid is flagged overdue.
3. **Payment TYPE:** Deposit, Instalment, Full.
4. **CREDIT FACILITY:** Yes / No, with the fee it adds shown next to it.
5. **PAYMENT DEADLINE is worked out from the delivery (event) date:**
   - credit facility **No** → 4 days **before** the delivery date;
   - credit facility **Yes** → 25 days **after** the delivery date.
6. **TEAM COMM / SHARE:** sometimes a %, sometimes an amount.
7. **Phone:** two numbers, each with its own country code; either can be a landline or a mobile.

Questions 8–12 are not answered yet.

## Plan so far (not built; waiting for answers 8–12 and "build it")

**GROUP 1 · CONTRACT DETAILS:**
- COMPANY, BRANCH, STATUS;
- EVENT DATE | DELIVERY DT [📅][Y][M][D] (title change only);
- HOTEL | LOCATION, HALL | AREA;
- PAX | UNITS, RATE PP | PU, TERM | DAYS | RN.

**GROUP 2 · PAYMENT DETAILS:**
- **TOTAL CONTRACT VALUE**
- **PAYMENT DEADLINE:**
  - filled automatically: delivery date − 4 days, or + 25 days when credit facility is Yes;
  - shown only once the full event date (Y, M and D) is known; otherwise "—";
  - changes when the event date or credit facility changes.
- **PAYMENT DATE | TYPE | AMOUNT** and **PAYMENT METHOD | BANK ACCOUNT:**
  - TYPE is Deposit, Instalment or Full;
  - on a new contract: one payment line, recorded when the contract is saved;
  - on edit: the payments received are listed, with "+ Add payment";
  - only for people allowed to record money received, as today.
- **CREDIT FACILITY:** Yes / No, with the fee shown (company CF % and the amount).
- **OUTSTANDING KWD:** read-only, worked out.
- **AGING:** read-only.
- **Overdue:** past the deadline and not fully paid shows red, in the form, the contract list and the daily report.
- **TEAM COMM 1 / 2, SHARE 1 / 2:**
  - each line is a name and **% or amount** (a switch per line), with the resulting amount shown;
  - % works as today: commission from net profit, share from what remains after commission;
  - finance right only;
  - the contract page and Finance → Commission & shares keep working, and show amount lines too.

**GROUP 3 · CLIENT DETAILS:**
- CLIENT FIRST NAME | FAMILY NAME;
- **NUMBER 1:** [code ▾ +965][number], and **NUMBER 2:** [code ▾][number], each with its own code; either can be a mobile or a landline;
- CATEGORY, COUNTRY | NATIONALITY, SERIAL # | INSTAGRAM, CLIENT EMAIL, ADDRESS DETAILS, SOURCE, AM.

**GROUP 4 · ACTIVITY:** ENQUIRY DATE, LOG ACTIVITY (DATE) + TODO, LOST REASON.

**Database change, with a backup and a rollback tag first:**
- payment deadline (worked out, but stored so the list and reports can sort and filter it);
- payment type on each payment (existing payments: down payment → Deposit, finance receipt → Instalment);
- % or amount on commission and share lines;
- country code on both client numbers (existing numbers default to +965).

## Still open (questions 8–12, and two new ones)

8. **CATEGORY:** a new pick-list (Badu, Hathar, Corporate), or the CRM workbook's "segment"?
9. **SERIAL #:** the automatic client number (C-00001), the Civil ID, or a number they type?
10. **LOG ACTIVITY + TODO:** a follow-up planned for that date (recommended), or a record of something already done?
11. **LOST REASON:** always shown in GROUP 4, usable only when STATUS is LOS (recommended)?
12. **Other fields** (contract name, event type, design, notes…): keep them in OTHER DETAILS below GROUP 4? Should contract name stay required, or be filled automatically?
13. **PAYMENT DEADLINE:** always automatic, or automatic with the option to change it by hand on a contract?
14. **AGING:** count the days **past the payment deadline** (recommended, now that the deadline exists), or keep it from the event date as today?

## Answers 8–14 (2026-12-04, from the user)

8. **CATEGORY:** a pick-list for now (Badu, Hathar, Corporate). Later it moves into the CRM segment.
9. **SERIAL #:** renamed **ALIAS**. Free text: a phone number, an Instagram ID or anything else.
10. **LOG ACTIVITY + TODO:** a follow-up planned for that date, for now.
11. **LOST REASON:** yes. Always shown in GROUP 4, usable only when STATUS is LOS.
12. **Other fields:** yes. They stay in OTHER DETAILS below GROUP 4; contract name stays as today.
13. **PAYMENT DEADLINE:** the main one is automatic. Each instalment has its own record, entered by hand.
14. **AGING:** counted from the PAYMENT DEADLINE.

## Final plan (waiting for "build it")

**Layout:**
- GROUP 1, 2 and 3 side by side; GROUP 4 below; OTHER DETAILS last.
- Titles on top, in capitals, exactly as written. Group names as written.
- Window about 1280 px. Tablet: 2 + 1 columns. Phone: stacked.

**GROUP 1 · CONTRACT DETAILS:**
- COMPANY, BRANCH, STATUS;
- EVENT DATE | DELIVERY DT;
- HOTEL | LOCATION, HALL | AREA;
- PAX | UNITS, RATE PP | PU, TERM | DAYS | RN.

**GROUP 2 · PAYMENT DETAILS:**
- **TOTAL CONTRACT VALUE**
- **PAYMENT DEADLINE:** automatic, read-only.
  - Credit facility No: delivery date − 4 days. Credit facility Yes: delivery date + 25 days.
  - "—" until Y, M and D are all known.
- **Payments:** PAYMENT DATE | TYPE | AMOUNT, then PAYMENT METHOD | BANK ACCOUNT.
  - TYPE is Deposit, Instalment or Full.
  - Each instalment is its own record, entered by hand.
  - New contract: one line, recorded on save. Edit: the list, plus "+ Add payment".
  - Only for people allowed to record money received.
- **CREDIT FACILITY:** Yes / No, with the fee shown.
- **OUTSTANDING KWD:** read-only.
- **AGING:** days past the payment deadline while not fully paid, read-only. Shows 0 before the deadline.
- **Overdue** (past the deadline, not fully paid): red in the form, the contract list and the daily report.
- **TEAM COMM 1 / 2, SHARE 1 / 2:** name + % or amount, with the resulting amount shown. Finance right only.

**GROUP 3 · CLIENT DETAILS:**
- CLIENT FIRST NAME | FAMILY NAME;
- NUMBER 1 and NUMBER 2, each [country code][number];
- CATEGORY (pick-list, editable in Admin);
- COUNTRY | NATIONALITY;
- **ALIAS | INSTAGRAM** (ALIAS is free text);
- CLIENT EMAIL, ADDRESS DETAILS, SOURCE, AM.

**GROUP 4 · ACTIVITY:**
- **ENQUIRY DATE:** today by default, changeable.
- **LOG ACTIVITY (DATE) + TODO:** saving creates a planned follow-up for the AM.
  - On edit: the next open follow-up is shown, and a new date + TODO adds another one.
- **LOST REASON + specify:** enabled and required only when STATUS is LOS.

**OTHER DETAILS:** contract name (required, as today), event type, design, manual revenue / cost, PAYMENT status, notes, decision due, client feedback.

**Database change** (backup and rollback tag first):
- payment deadline on the contract (worked out by the database);
- payment type on payments: existing down payment → Deposit, receipt → Instalment;
- % or amount on commission and share lines;
- country code on both numbers (existing: +965);
- alias and category on the client;
- a category pick-list.
- Aging moves to "days past the payment deadline". This changes the AGING column, the reports and the Excel export.

**Also updated:** the contract page, Finance (commission and shares, receivables), the Excel export, the Arabic titles, and the API tests.

## Built (2026-12-04, the user said "Build it"); not deployed yet

**Rollback point:** `rollback/2026-12-04-before-contract-form-4-groups` (pushed).

**Database: migration `020_contract_form_groups.sql`.**
- **`bookings.payment_deadline`:** worked out by the database. Event date − 4 days, or + 25 days with credit facility; empty until the full date is known.
- **`payments.pay_type`:** DEPOSIT, INSTALMENT or FULL. Existing down payments became Deposit, other receipts Instalment.
- **`booking_payouts.fixed_amount`:** a line is a % or a fixed amount, never both.
  - Commission = net profit × % + fixed amounts.
  - Share = (net profit − commission) × % + fixed amounts.
- **`contacts`:** `phone_cc`, `mobile2_cc` (existing numbers set to +965), `alias`, `category`.
  - New pick-list **Client categories** (Badu, Hathar, Corporate), editable in Admin → Lists.
- **AGING:** now the days past the payment deadline while not fully paid; 0 before it.

**API:**
- New and edit contract also save, in the same step:
  - the payment line (money-received right, never by someone covering);
  - TEAM COMM / SHARE (finance right; paid lines are never changed);
  - the planned follow-up (LOG ACTIVITY + TODO → a follow-up in Activities for the AM, at 10:00 that day).
- The contract carries `payment_deadline` and `overdue`.
- "Record down payment" and finance's "Record payment" take a TYPE.
- The Excel export gains PAYMENT DEADLINE, ALIAS and CATEGORY; its payout text shows fixed amounts.

**Form:**
- **Layout:** GROUP 1 · CONTRACT DETAILS, GROUP 2 · PAYMENT DETAILS and GROUP 3 · CLIENT DETAILS side by side (window 1320 px). GROUP 4 · ACTIVITY below, then OTHER DETAILS.
- **Titles:** on top, in capitals.
- **Smaller screens:** a tablet shows 2 + 1 columns; a phone shows one under the other.
- **GROUP 2:**
  - PAYMENT DEADLINE is read-only, and red with "Overdue" when it has passed and the contract isn't fully paid.
  - Payments already received are listed above the new payment line. The next TYPE is suggested: Deposit first, then Instalment.
  - CREDIT FACILITY is Yes / No, with the fee (company CF %, and the amount on a saved contract).
  - OUTSTANDING KWD and AGING are read-only.
  - TEAM COMM 1 / 2 (a person) and SHARE 1 / 2 (a name), each with % or KWD and the resulting amount. They map to the first two commission and share lines of the contract.
- **GROUP 3:**
  - Two numbers, each with its own country code (default +965, with a list of common codes).
  - CATEGORY, COUNTRY | NATIONALITY, ALIAS | INSTAGRAM, CLIENT EMAIL, ADDRESS DETAILS, SOURCE, AM.
- **GROUP 4:**
  - ENQUIRY DATE, LOG ACTIVITY (DATE) + TODO (each required once the other is filled).
  - LOST REASON, enabled only when STATUS changes to LOS (with "specify").
  - The next open follow-up is shown under GROUP 4.

**Elsewhere:**
- **Contract page:** PAYMENT DEADLINE (with Overdue) and AGING; both numbers with codes, category, country, nationality and alias.
- **Payments tab:** a TYPE column.
- **Commission & shares:** % or amount.
- **Finance → Commission & shares:** shows "Fixed" for amount lines.
- **Contract list:** a PAYMENT DEADLINE column (red when overdue), available under Columns.
- **Arabic:** titles for every new field.

**Checked:**
- **API tests:** 79 / 79 pass, including a new test for the deadline (with and without credit facility), aging, payment type, % and amount lines, edit / remove, and the follow-up.
- **Local, in the browser (1440 px), on the test contract:**
  - the deadline showed 10 Mar 2027 for an event on 14 Mar 2027;
  - one save recorded a Deposit of 250, TEAM COMM 1 Ahmad 5 %, SHARE 1 "Partner A" 40 KWD fixed, both numbers (+965 / +966), category Hathar, alias, and a follow-up on 10 Dec at 10:00;
  - reopening showed the saved lines, and the next payment type was Instalment.
- **Phone (375 px):** one column, no sideways scrolling.

## Deployed to sell-x.co (2026-12-04, commit `fbbd9fa`)

**Before:** backup `saaserp-20261204-184808.dump` plus uploads (server clock UTC).

**Result:**
- Migration 020 applied; the app is up and the live build contains the new form.
- **Live data after the migration:**
  - The 121 contracts with a full event date have a payment deadline; the other 76 have none until their date is complete.
  - All 37 existing payments were receipts (none recorded as down payments), so all became **Instalment**. Any that were really deposits can be changed by finance.
  - All 233 client numbers got +965.
  - Client categories (Badu, Hathar, Corporate) were added for each company.
  - 44 signed contracts are past their payment deadline. Those not fully paid now show as overdue, and their AGING counts from the deadline.

## Follow-up (2026-12-04, from the user): STATUS selectable on a new contract

**Request:** a new contract's STATUS was locked to ENQ. It should default to ENQ, with the option to choose another status.

**Choice (the user):** all statuses, with the document uploaded in the form.

**Built and deployed to sell-x.co (commit `4f7ba8c`, backup `saaserp-20261204-190940.dump` first; no database change):**
- **New contract:** STATUS offers ENQ (default), TEN, DEF, LOS and CXL.
  - **TEN:** asks for **OFFER SENT (FILE)**, the offer that was sent (PDF or picture, up to 15 MB, required).
  - **DEF:** asks for **SIGNED COPY (FILE)**, the client's signed offer or contract.
  - **LOS:** asks for the LOST REASON in GROUP 4 (required) and the specify text.
  - **CXL:** asks for the cancellation reason.
- **On save:**
  1. The contract is created as ENQ.
  2. The file is attached (as an offer, or as a signed contract).
  3. The status is set with the same rules as the contract page's buttons (e.g. a room clash on DEF).
- **If step 3 is refused:** the contract stays as Enquiry, a message says why, and its page opens.
- **Edit:** unchanged (the current status and the allowed moves).

**Checked locally:**
- A new contract chosen as DEF with a PDF opened as **Signed**, with the signed copy under Documents (1).
- All five statuses are offered; the file line appears for TEN and DEF.
