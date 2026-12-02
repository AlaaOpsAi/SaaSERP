-- Customer comment 12: contract dates also stored as Y, M and D numbers. They are generated
-- from the real date (picked on the calendar or typed), so they can never disagree with it;
-- sorting, ageing and the calendar keep using the date itself.
ALTER TABLE bookings
  ADD COLUMN event_y smallint GENERATED ALWAYS AS (extract(year FROM event_date)::smallint) STORED,
  ADD COLUMN event_m smallint GENERATED ALWAYS AS (extract(month FROM event_date)::smallint) STORED,
  ADD COLUMN event_d smallint GENERATED ALWAYS AS (extract(day FROM event_date)::smallint) STORED,
  ADD COLUMN end_y smallint GENERATED ALWAYS AS (extract(year FROM end_date)::smallint) STORED,
  ADD COLUMN end_m smallint GENERATED ALWAYS AS (extract(month FROM end_date)::smallint) STORED,
  ADD COLUMN end_d smallint GENERATED ALWAYS AS (extract(day FROM end_date)::smallint) STORED,
  ADD COLUMN inquiry_y smallint GENERATED ALWAYS AS (extract(year FROM inquiry_date)::smallint) STORED,
  ADD COLUMN inquiry_m smallint GENERATED ALWAYS AS (extract(month FROM inquiry_date)::smallint) STORED,
  ADD COLUMN inquiry_d smallint GENERATED ALWAYS AS (extract(day FROM inquiry_date)::smallint) STORED,
  ADD COLUMN last_followup_y smallint GENERATED ALWAYS AS (extract(year FROM last_followup_date)::smallint) STORED,
  ADD COLUMN last_followup_m smallint GENERATED ALWAYS AS (extract(month FROM last_followup_date)::smallint) STORED,
  ADD COLUMN last_followup_d smallint GENERATED ALWAYS AS (extract(day FROM last_followup_date)::smallint) STORED,
  ADD COLUMN next_followup_y smallint GENERATED ALWAYS AS (extract(year FROM next_followup_date)::smallint) STORED,
  ADD COLUMN next_followup_m smallint GENERATED ALWAYS AS (extract(month FROM next_followup_date)::smallint) STORED,
  ADD COLUMN next_followup_d smallint GENERATED ALWAYS AS (extract(day FROM next_followup_date)::smallint) STORED,
  ADD COLUMN fully_paid_y smallint GENERATED ALWAYS AS (extract(year FROM fully_paid_date)::smallint) STORED,
  ADD COLUMN fully_paid_m smallint GENERATED ALWAYS AS (extract(month FROM fully_paid_date)::smallint) STORED,
  ADD COLUMN fully_paid_d smallint GENERATED ALWAYS AS (extract(day FROM fully_paid_date)::smallint) STORED;

COMMENT ON COLUMN bookings.event_y IS 'Event date year (generated from event_date).';
