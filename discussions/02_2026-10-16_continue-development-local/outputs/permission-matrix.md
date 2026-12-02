# SELL-X permission matrix, for the customer to review (comment 12, point 16)

Date: 2026-12-02. This is how the app works today.

**How to review:**
- Mark any cell that should change: ✅ = allowed, ❌ = not allowed.
- Write extra rules in the notes column.
- Send it back and the changes will be applied.

**How a person's rights are worked out:**
- Two things decide what a person can do:
  - their **role** (owner, admin, manager, finance, sales, marketing, data entry), which decides the **areas** they can open;
  - their **level** (1–6), which decides what they may do **with the data**.
- Admin & IT → Permissions changes a level's data rights for the whole company. A person can also have **personal exceptions** (e.g. no download while on probation).
- **New (comment 12):** someone whose HR record is **inactive** (has left) automatically loses PRINT REPORTS, export and download.
- Owners always have every right.

## 1. Areas: which Home icons a person sees

Since comment 12, icons a person can't use are hidden. Admins still see modules not subscribed (so they can request them) and the ones still to come.

| Area (Home icon) | Owner | Admin | Manager | Finance | Sales | Marketing | Data entry | Notes |
|---|---|---|---|---|---|---|---|---|
| Dashboard | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | |
| Contracts (view) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | Each person sees their own contracts; managers see their team's; "whole company" sees all |
| Contracts (create / edit) | ✅ | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ | |
| Event calendar | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | |
| Activities (plan / log) | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ❌ | |
| CRM (clients) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | |
| Finance | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | |
| HR | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | Basic directory for all. What each person sees inside HR is in section 3 |
| Admin & IT | ✅ | ✅ | ✅ (view) | ❌ | ❌ | ❌ | ❌ | Changing settings is for owners and admins only |
| Contract list: Columns / Save view | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | |
| Operations, Inventory, Marketing, Procurement | Soon | Soon | Soon | — | — | — | — | Not built yet; hidden from everyone except admins |

## 2. Data rights by level (defaults; the company can change them)

| Level | Who | EXPORT Excel | DOWNLOAD documents | PRINT REPORTS | Manage HR records | Notes |
|---|---|---|---|---|---|---|
| 1 | Owner & Admin (IT) | ✅ | ✅ | ✅ | ✅ | |
| 2 | Partners | ✅ | ✅ | ✅ | ✅ | |
| 3 | Directors / top management | ✅ | ✅ | ✅ | ❌ | |
| 4 | Mid-managers | ❌ | ✅ | ✅ | ❌ | |
| 5 | Sales & sales coordinators | ❌ | ❌ | ❌ | ❌ | They view documents in the watermarked on-screen viewer |
| 6 | Data entry | ❌ | ❌ | ❌ | ❌ | |
| — | Anyone whose HR record is inactive (left) | ❌ | ❌ | ❌ | — | Automatic (comment 12) |

**PRINT REPORTS covers:** contracts and proposals in the viewer, the daily report, the weekly plan, the HR employee form, and the browser's own print (Ctrl+P).

**It can't cover** a screenshot or a phone photo of the screen.

## 3. HR: who sees what

| Viewer | Sees | Sees salary | Can change |
|---|---|---|---|
| HR staff (HR right) | Everyone | ✅ | ✅ |
| Level 1–3 | Everyone | Level 3 and above ✅ | ❌ |
| Manager | Their team | ❌ | ❌ |
| Employee | Their own record | Their own | ❌. They "Ask HR to update" |

## Questions for the review
1. Should **mid-managers (level 4)** be allowed to export Excel?
2. Should **sales (level 5)** print their own daily report and weekly plan? Today they can't, because printing follows PRINT REPORTS.
3. Should **managers** open Admin & IT at all, or only owners and admins?
