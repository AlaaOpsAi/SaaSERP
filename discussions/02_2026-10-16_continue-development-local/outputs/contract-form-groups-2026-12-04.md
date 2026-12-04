# Customer comment (2026-12-04): NEW CONTRACT / EDIT form in two groups

Date: 2026-12-04 · Status: **live on sell-x.co (commit `dd80499`); rollback point `rollback/2026-12-04-before-contract-form-groups`**

## What the customer asked

The new-contract and edit-contract form should start with two groups, each a single column of 6 lines.

| GROUP 1 | GROUP 2 |
|---|---|
| COMPANY | PAX \| UNITS |
| BRANCH | RATE PP \| PU |
| STATUS | TERM \| DAYS \| RN |
| EVENT DATE \| DEADLINE · Y \| M \| D | TOTAL CONTRACT VALUE |
| HOTEL \| LOCATION | PAYMENT RECEIVED, with a category: Deposit, 2nd Pay, 3rd Pay, 4th Pay, Last Pay, Full |
| HALL \| AREA | CREDIT FACILITY |

## Status check against the form today (live, `7f95b35`)

The form today is one grid, 3 to 4 fields per line, in this order: Contract name, Company, Branch, Event date, Hotel, Hall, Pax, Rate, Term, Event type, Design, Source, Account manager, Total contract value, Credit facility, Manual revenue / cost, Payment status.

| Line | In the form today? | What changes |
|---|---|---|
| COMPANY | Partly: shown on **new** contracts only, and only when there is more than one company | Always shown in group 1 (see question 1 for edits) |
| BRANCH | ✅ | Moves to group 1 |
| STATUS | ❌ Not in the form. New contracts start as ENQ; TEN / DEF / LOS / CXL come from the buttons and conditions on the contract page | Shown in group 1 (see question 2) |
| EVENT DATE · Y \| M \| D | ✅ Calendar plus Y / M / D (2026-12-02) | Moves to group 1 |
| DEADLINE | Unclear: "Decision due" is in the Follow-up group | See question 3 |
| HOTEL \| LOCATION | ✅ | Moves to group 1 |
| HALL \| AREA | ✅ | Moves to group 1 |
| PAX \| UNITS | ✅ | Moves to group 2 |
| RATE PP \| PU | ✅ | Moves to group 2 |
| TERM \| DAYS \| RN | ✅ | Moves to group 2 |
| TOTAL CONTRACT VALUE | ✅ | Moves to group 2 |
| PAYMENT RECEIVED + category | Partly: only on the contract page ("Record down payment"); each payment is either a down payment or a finance receipt; no 2nd / 3rd / 4th / Last / Full | In the form, with the category list (see question 4) |
| CREDIT FACILITY | ✅ Tick box | Moves to group 2 |

## Recommended layout

```
┌ GROUP 1 ──────────────────────────┐ ┌ GROUP 2 ──────────────────────────┐
│ COMPANY            [W · MelindaX ▾]│ │ PAX | UNITS         [      ]      │
│ BRANCH             [           ▾] │ │ RATE PP | PU        [      ]      │
│ STATUS             ENQ (Enquiry)  │ │ TERM | DAYS | RN    [      ]      │
│ EVENT DATE | DEADLINE [📅][Y][M][D]│ │ TOTAL CONTRACT VALUE [      ]     │
│ HOTEL | LOCATION   [           ▾] │ │ PAYMENT RECEIVED [amount][Deposit▾]│
│ HALL | AREA        [           ▾] │ │ CREDIT FACILITY     [✓]           │
└───────────────────────────────────┘ └───────────────────────────────────┘
  Contract name, event type, design, source, account manager, manual revenue / cost,
  payment status: in a third group below ("Other details"), then Follow-up and Client as today.
```

- Labels in capitals, as the customer wrote them, one field per line, label on the left.
- On a phone the two groups sit one under the other.

## Recommendations

1. **COMPANY on edit:** read-only on an existing contract. The contract number (e.g. W2026014) is made from the company, so changing it would mean a new number. On new contracts it is a drop-down, always shown.
2. **STATUS:** read-only in the form, showing the current status (new = ENQ). The status rules stay as they are: offer sent → TEN, signed copy → DEF, Lost / Cancel with a reason, all from the contract page buttons.
3. **DEADLINE:** we read "EVENT DATE | DEADLINE" as one line: the event date is the deadline the work is done by. So no new field. If the customer means a separate deadline (e.g. the client must decide by), it is the existing "Decision due" date, and it would move next to the event date.
4. **PAYMENT RECEIVED:**
   - On a **new** contract: an amount, a category (default Deposit) and the date (default today); saving the contract records it as a payment.
   - On **edit**: the payments already received are listed (amount · category · date), with "+ Add payment" for the next one. The next category is suggested: Deposit → 2nd Pay → 3rd Pay → 4th Pay → Last Pay.
   - **Full** = a single payment of the whole amount.
   - Each payment keeps its category. The contract page, the PAYMENT column (DP / PAID) and the Excel export show it.
   - Money received stays for whoever has the money-received right, as today.
5. Only the form changes. The contract list, the contract page and the reports stay as they are, apart from showing the payment category.

## Questions for the customer

1. **COMPANY:** may it be changed on an existing contract? We recommend not, because the contract number comes from it.
2. **STATUS:** should it be read-only in the form, or a drop-down? A drop-down would still have to follow the status rules, e.g. DEF needs the signed copy.
3. **DEADLINE:** is it the event date itself, or a separate date? If separate, is it the existing "Decision due"?
4. **PAYMENT RECEIVED:**
   - Should it be entered on a **new** contract too, or only when editing?
   - Is the date of each payment needed?
   - What does **Full** mean: one payment of the whole amount, or the payment that completes the total?
5. **Other fields:** may contract name, event type, design, source, account manager and the rest go in a third group under these two?

## Answers (2026-12-04, from the user)

1. COMPANY: OK, read-only on an existing contract.
2. STATUS: a drop-down list.
3. DEADLINE is the event date.
4. Ignore PAYMENT RECEIVED for now.
5. The other fields are still being worked on, so they go in a new group for now.

Also: field titles exactly as the customer wrote them, in capitals.

## Plan (the user said "Build it")

**GROUP 1**, one column:
- **COMPANY:** a drop-down on a new contract, always shown. Read-only on an existing contract.
- **BRANCH**
- **STATUS:** a drop-down, following the status rules.
  - **New contract:** ENQ only, since every new lead starts as ENQ (customer comment 9).
  - **Existing contract:** the current status plus the moves allowed from it, as on the contract page's buttons.
  - **LOS or CXL:** the reason drop-down (and the "specify" text for LOS) appears under it.
  - **On save:** the fields are saved first, then the status change. If a condition isn't met (e.g. DEF needs the signed copy), the message shows and the form stays open.
- **EVENT DATE | DEADLINE:** [📅] [Y] [M] [D], as today.
- **HOTEL | LOCATION**
- **HALL | AREA**

**GROUP 2**, one column: **PAX | UNITS**, **RATE PP | PU**, **TERM | DAYS | RN**, **TOTAL CONTRACT VALUE**, **CREDIT FACILITY**. No PAYMENT RECEIVED for now.

**New group, "OTHER DETAILS":** contract name, event type, design, source, account manager, manual revenue / cost, payment status, as they are today until the customer decides.

**Then:** Follow-up details and Client details, unchanged.

**Labels:** the titles exactly as written (COMPANY, BRANCH, STATUS, EVENT DATE | DEADLINE, HOTEL | LOCATION, HALL | AREA, PAX | UNITS, RATE PP | PU, TERM | DAYS | RN, TOTAL CONTRACT VALUE, CREDIT FACILITY), with Arabic translations. Label on the left and field on the right, one per line; on a phone the groups stack.

**Process:** a rollback tag first, then a local check of new and edit, including a status change.

## Built (2026-12-04)

**Files:**
- `apps/web/src/components/BookingForm.tsx`: GROUP 1 and GROUP 2 as two columns of title | field lines, then OTHER DETAILS, Follow-up and Client.
- `apps/web/src/pages/BookingDetail.tsx`: the edit window saves the fields, then the STATUS change.
- `apps/web/src/styles.css`, `apps/web/src/i18n/ar.ts`: layout and Arabic titles.

**Behaviour:**
- **Titles:** exactly as received, in capitals.
- **Windows:** the new and edit contract windows are wide (1080 px), so both groups fit side by side.
- **COMPANY:** a drop-down on a new contract. On an existing one it is read-only (e.g. "D · DEAL-X Global"), with a tooltip saying why.
- **STATUS on a new contract:** ENQ only, shown but locked.
- **STATUS on edit:** the current status plus the allowed moves.
  - LOS shows Lost reason (required) and Specify.
  - CXL shows Cancellation reason.
  - The server's rules apply; e.g. DEF without a signed copy shows "Attach the signed offer or contract before marking it Signed", and the window stays open.
- **CREDIT FACILITY:** a tick box with "CF cost applies".
- **PAYMENT RECEIVED:** not added (answer 4).
- **On a phone:** the groups stack and each title sits above its field.

**Checked locally:**
- All 11 titles show in order.
- DEF was refused with the message.
- LOS without a reason was blocked; with a reason, it was saved and the contract shows Lost. It was then put back to Enquiry.
- At 375 px wide: no sideways scrolling, and Y / M / D are readable.

**Deployed to sell-x.co:** commit `dd80499`, after a backup (`saaserp-20261203-212009.dump` plus uploads; the server clock is UTC). No database change. The app is up and the live build contains the new form.

## Follow-up (2026-12-04, from the user)

**Request:** titles on top of each field (like ENQUIRY DATE) instead of on the left, and every field title always in capitals.

**Built and deployed (commit `eed2eb9`):**
- In GROUP 1 and GROUP 2 the title now sits above its field; the two columns stay side by side.
- Every field title in the contract form (GROUP 1 / 2, OTHER DETAILS, Follow-up, Client) shows in capitals. Only the titles change case: typed and chosen values stay as they are. Arabic is unaffected.
- The section headings ("Contract & payment details", "Follow-up details", "Client details") are not field titles and were left as they are.
