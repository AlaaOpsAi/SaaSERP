-- Customer comment 2026-12-04 (after testing): the contract form in four groups.
--   GROUP 2 · PAYMENT DETAILS: PAYMENT DEADLINE (automatic), payment TYPE, TEAM COMM / SHARE as % or amount,
--                              AGING counted from the payment deadline.
--   GROUP 3 · CLIENT DETAILS:  two numbers each with a country code, CATEGORY, ALIAS.

-- PAYMENT DEADLINE: 4 days before the delivery (event) date, or 25 days after it with credit facility.
-- Only when the full event date is known. Stored generated columns are worked out after the BEFORE
-- trigger that sets event_date from Y / M / D.
ALTER TABLE bookings ADD COLUMN payment_deadline date
  GENERATED ALWAYS AS (CASE WHEN event_date IS NULL THEN NULL
                            WHEN credit_facility THEN event_date + 25
                            ELSE event_date - 4 END) STORED;
COMMENT ON COLUMN bookings.payment_deadline IS 'PAYMENT DEADLINE: event (delivery) date − 4 days, or + 25 days with credit facility. Automatic.';

-- Payment TYPE: Deposit, Instalment or Full. Existing down payments are deposits, other receipts instalments.
ALTER TABLE payments ADD COLUMN pay_type text NOT NULL DEFAULT 'INSTALMENT' CHECK (pay_type IN ('DEPOSIT', 'INSTALMENT', 'FULL'));
UPDATE payments SET pay_type = 'DEPOSIT' WHERE kind = 'deposit';
COMMENT ON COLUMN payments.pay_type IS 'Payment TYPE of the contract form: DEPOSIT, INSTALMENT or FULL.';

-- TEAM COMM / SHARE: a % (of net profit, or of what remains after commission) or a fixed amount.
ALTER TABLE booking_payouts ALTER COLUMN pct DROP NOT NULL;
ALTER TABLE booking_payouts ADD COLUMN fixed_amount numeric(14,3) CHECK (fixed_amount >= 0);
ALTER TABLE booking_payouts ADD CONSTRAINT booking_payouts_pct_or_amount CHECK ((pct IS NULL) <> (fixed_amount IS NULL));
COMMENT ON COLUMN booking_payouts.fixed_amount IS 'A fixed amount instead of a % (pct is then empty).';

-- Client: two numbers, each with its own country code; ALIAS (free text); CATEGORY (pick-list client_category).
ALTER TABLE contacts
  ADD COLUMN phone_cc text,
  ADD COLUMN mobile2_cc text,
  ADD COLUMN alias text,
  ADD COLUMN category text;
UPDATE contacts SET phone_cc = '+965' WHERE phone IS NOT NULL;
UPDATE contacts SET mobile2_cc = '+965' WHERE mobile2 IS NOT NULL;
COMMENT ON COLUMN contacts.phone_cc IS 'Country code of the first number (e.g. +965).';
COMMENT ON COLUMN contacts.mobile2_cc IS 'Country code of the second number.';
COMMENT ON COLUMN contacts.alias IS 'ALIAS: free text, e.g. another phone number or an Instagram ID.';
COMMENT ON COLUMN contacts.category IS 'CATEGORY: lookup code from client_category (Badu, Hathar, Corporate).';

CREATE OR REPLACE VIEW booking_finance WITH (security_invoker = true) AS
WITH items AS (
  SELECT booking_id,
         sum(quantity * unit_price) AS revenue,
         sum(quantity * unit_cost)  AS cost,
         count(*)                   AS n
  FROM booking_items GROUP BY booking_id
), paid AS (
  SELECT booking_id, sum(amount) AS paid, max(paid_on) AS last_paid_on
  FROM payments GROUP BY booking_id
), pay AS (
  SELECT booking_id,
         coalesce(sum(pct) FILTER (WHERE kind = 'commission'), 0)          AS commission_pct,
         coalesce(sum(pct) FILTER (WHERE kind = 'share'), 0)               AS share_pct,
         coalesce(sum(fixed_amount) FILTER (WHERE kind = 'commission'), 0) AS commission_fixed,
         coalesce(sum(fixed_amount) FILTER (WHERE kind = 'share'), 0)      AS share_fixed
  FROM booking_payouts GROUP BY booking_id
), base AS (
  SELECT b.id AS booking_id, b.tenant_id, b.status, b.payment_deadline, b.fully_paid_date,
         CASE WHEN coalesce(i.n, 0) > 0 THEN i.revenue ELSE coalesce(b.manual_revenue, 0) END AS revenue,
         CASE WHEN coalesce(i.n, 0) > 0 THEN i.cost    ELSE coalesce(b.manual_cost, 0)    END AS cost,
         b.contract_value,
         b.credit_facility,
         t.fixed_cost_pct, t.credit_facility_pct,
         coalesce(p.paid, 0) AS paid,
         p.last_paid_on,
         coalesce(pay.commission_pct, 0) AS commission_pct,
         coalesce(pay.share_pct, 0) AS share_pct,
         coalesce(pay.commission_fixed, 0) AS commission_fixed,
         coalesce(pay.share_fixed, 0) AS share_fixed
  FROM bookings b
  JOIN tenants t ON t.id = b.tenant_id
  LEFT JOIN items i ON i.booking_id = b.id
  LEFT JOIN paid p  ON p.booking_id = b.id
  LEFT JOIN pay     ON pay.booking_id = b.id
), calc AS (
  SELECT base.*,
         revenue - cost AS gross_margin,
         (revenue - cost) * fixed_cost_pct AS fixed_cost,
         CASE WHEN credit_facility THEN (revenue - cost) * credit_facility_pct ELSE 0 END AS cf_cost,
         coalesce(contract_value, revenue) AS billable
  FROM base
), net AS (
  SELECT calc.*,
         gross_margin - fixed_cost - cf_cost AS net_profit
  FROM calc
), comm AS (
  SELECT net.*, net_profit * commission_pct + commission_fixed AS commission_total
  FROM net
)
SELECT booking_id, tenant_id, status,
       round(revenue, 3)                       AS revenue,
       round(cost, 3)                          AS cost,
       round(gross_margin, 3)                  AS gross_margin,
       CASE WHEN revenue = 0 THEN NULL ELSE round(gross_margin / revenue, 4) END AS margin_pct,
       contract_value,
       CASE WHEN contract_value IS NULL THEN NULL ELSE round(revenue - contract_value, 3) END AS diff,
       round(fixed_cost, 3)                    AS fixed_cost,
       round(cf_cost, 3)                       AS cf_cost,
       round(net_profit, 3)                    AS net_profit,
       round(commission_total, 3)              AS commission,
       round((net_profit - commission_total) * share_pct + share_fixed, 3) AS shares,
       round(paid, 3)                          AS paid,
       CASE WHEN status IN ('DEF') THEN round(billable - paid, 3) ELSE 0 END AS outstanding,
       -- AGING (answer 14): days past the payment deadline until fully paid; 0 before the deadline.
       CASE WHEN status NOT IN ('DEF') OR payment_deadline IS NULL THEN 0
            ELSE greatest(0, coalesce(fully_paid_date, current_date) - payment_deadline) END AS aging_days,
       last_paid_on
FROM comm;

DROP VIEW booking_payout_amounts;
CREATE VIEW booking_payout_amounts WITH (security_invoker = true) AS
SELECT po.*,
       round(CASE WHEN po.fixed_amount IS NOT NULL THEN po.fixed_amount
                  WHEN po.kind = 'commission' THEN f.net_profit * po.pct
                  ELSE (f.net_profit - f.commission) * po.pct END, 3) AS amount
FROM booking_payouts po
JOIN booking_finance f ON f.booking_id = po.booking_id;
COMMENT ON VIEW booking_payout_amounts IS 'booking_payouts with the amount of each commission or share: the fixed amount, or the % of net profit (commission) / of what remains after commission (share).';
