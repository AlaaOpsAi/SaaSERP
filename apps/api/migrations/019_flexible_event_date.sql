-- Flexible event date (user request 2026-12-02): the event date is three editable columns,
-- Y, M and D, and any of them may be filled alone (e.g. only the year while the client decides).
-- event_date stays as the full date: it is set automatically when Y, M and D are all known and
-- empty otherwise, so the calendar, ageing and "next 30 days" keep working on real dates only.
-- Old writers (mobile app, Excel import) still send event_date; it is split into Y / M / D.
ALTER TABLE bookings DROP COLUMN event_y, DROP COLUMN event_m, DROP COLUMN event_d;
ALTER TABLE bookings
  ADD COLUMN event_y smallint CHECK (event_y BETWEEN 2000 AND 2100),
  ADD COLUMN event_m smallint CHECK (event_m BETWEEN 1 AND 12),
  ADD COLUMN event_d smallint CHECK (event_d BETWEEN 1 AND 31);

UPDATE bookings SET event_y = extract(year FROM event_date), event_m = extract(month FROM event_date),
                    event_d = extract(day FROM event_date)
 WHERE event_date IS NOT NULL;

CREATE FUNCTION bookings_event_parts() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  parts_changed boolean;
BEGIN
  IF TG_OP = 'INSERT' THEN
    parts_changed := NEW.event_y IS NOT NULL OR NEW.event_m IS NOT NULL OR NEW.event_d IS NOT NULL;
  ELSE
    parts_changed := (NEW.event_y, NEW.event_m, NEW.event_d) IS DISTINCT FROM (OLD.event_y, OLD.event_m, OLD.event_d);
    IF NOT parts_changed AND NEW.event_date IS NOT DISTINCT FROM OLD.event_date THEN
      RETURN NEW;
    END IF;
  END IF;

  IF parts_changed THEN
    -- Y / M / D win: the full date exists only when all three are known and form a real day.
    IF NEW.event_y IS NOT NULL AND NEW.event_m IS NOT NULL AND NEW.event_d IS NOT NULL THEN
      IF NEW.event_d > extract(day FROM (make_date(NEW.event_y, NEW.event_m, 1) + interval '1 month - 1 day')) THEN
        RAISE EXCEPTION 'The event date %-%-% does not exist', NEW.event_y, NEW.event_m, NEW.event_d
          USING ERRCODE = '22008';
      END IF;
      NEW.event_date := make_date(NEW.event_y, NEW.event_m, NEW.event_d);
    ELSE
      NEW.event_date := NULL;
    END IF;
  ELSE
    NEW.event_y := extract(year FROM NEW.event_date);
    NEW.event_m := extract(month FROM NEW.event_date);
    NEW.event_d := extract(day FROM NEW.event_date);
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER bookings_event_parts BEFORE INSERT OR UPDATE ON bookings
  FOR EACH ROW EXECUTE FUNCTION bookings_event_parts();

CREATE INDEX bookings_event_ym_idx ON bookings (tenant_id, event_y, event_m);

COMMENT ON COLUMN bookings.event_y IS 'Event year; may be known alone. With M and D it sets event_date.';
COMMENT ON COLUMN bookings.event_m IS 'Event month (1-12); may be known alone.';
COMMENT ON COLUMN bookings.event_d IS 'Event day (1-31); may be known alone.';
COMMENT ON COLUMN bookings.event_date IS 'Full event date, set from Y / M / D when all three are known; the calendar and ageing basis.';
