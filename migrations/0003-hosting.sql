-- USD minor units. Decimal GB = 1,000,000,000 bytes. Preserve manual grants as issued.
ALTER TABLE membership_plan ADD COLUMN monthly_cents integer CHECK(monthly_cents>=0),
 ADD COLUMN annual_cents integer CHECK(annual_cents>=0),
 ADD COLUMN storage_bytes bigint CHECK(storage_bytes>=0);
UPDATE membership_plan SET monthly_cents=499,annual_cents=4999,storage_bytes=10000000000 WHERE id='god';
UPDATE membership_plan SET monthly_cents=999,annual_cents=9999,storage_bytes=25000000000 WHERE id='creator';
UPDATE membership_plan SET storage_bytes=2000000000 WHERE id='player';
UPDATE membership_plan SET storage_bytes=50000000000,worlds=9 WHERE id='ascendant';
ALTER TABLE membership_plan ADD CONSTRAINT plan_rates CHECK (
 (id IN ('player','ascendant') AND monthly_cents IS NULL AND annual_cents IS NULL) OR
 (id NOT IN ('player','ascendant') AND monthly_cents IS NOT NULL AND annual_cents IS NOT NULL));

ALTER TABLE allowance_grant DROP CONSTRAINT allowance_grant_resource_check,
 DROP CONSTRAINT allowance_grant_quantity_check, ALTER COLUMN quantity TYPE bigint;
ALTER TABLE allowance_grant ADD CONSTRAINT manual_quantity CHECK
 ((resource IN ('worlds','campaigns') AND quantity BETWEEN 1 AND 1000000) OR
  (resource='storage' AND quantity BETWEEN 1 AND 1000000000000000));

CREATE TABLE hosting_product (
 resource text PRIMARY KEY CHECK(resource IN ('campaigns','worlds','storage')),
 monthly_cents integer NOT NULL CHECK(monthly_cents>=0),
 units bigint NOT NULL CHECK(units BETWEEN 1 AND 1000000000000000),
 active boolean NOT NULL DEFAULT true,
 CHECK(resource='storage' OR units=1)
);
INSERT INTO hosting_product(resource,monthly_cents,units) VALUES
 ('campaigns',299,1),('worlds',499,1),('storage',99,5000000000) ON CONFLICT DO NOTHING;
CREATE TABLE hosting_term (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 reference text NOT NULL UNIQUE,
 user_id text NOT NULL REFERENCES "user" ON DELETE CASCADE,
 resource text NOT NULL REFERENCES hosting_product,
 quantity integer NOT NULL CHECK(quantity BETWEEN 1 AND 1000000),
 source text NOT NULL CHECK(source IN ('development','complimentary','subscription')),
 starts_at timestamptz NOT NULL DEFAULT now(),
 ends_at timestamptz NOT NULL,
 cancel_at_end boolean NOT NULL DEFAULT false,
 closed_at timestamptz,
 actor text REFERENCES "user" ON DELETE SET NULL,
 reason text NOT NULL CHECK(length(btrim(reason)) BETWEEN 3 AND 300),
 CHECK(ends_at>starts_at)
);
CREATE INDEX hosting_user ON hosting_term(user_id,resource,ends_at) WHERE closed_at IS NULL;
CREATE VIEW active_hosting AS
 SELECT t.*,p.units,p.units::numeric*t.quantity AS effective
 FROM hosting_term t JOIN hosting_product p USING(resource)
 WHERE t.closed_at IS NULL AND t.starts_at<=statement_timestamp() AND t.ends_at>statement_timestamp();

-- A license carries one non-fungible hosting right for the same edition.
CREATE TABLE world_license (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 reference text UNIQUE NOT NULL,
 user_id text NOT NULL REFERENCES "user" ON DELETE CASCADE,
 world_key text NOT NULL CHECK(length(btrim(world_key)) BETWEEN 1 AND 120),
 license_key text NOT NULL CHECK(length(btrim(license_key)) BETWEEN 1 AND 120),
 source text NOT NULL CHECK(source IN ('development','complimentary','purchase')),
 granted_at timestamptz NOT NULL DEFAULT now(),
 granted_by text REFERENCES "user" ON DELETE SET NULL,
 reason text NOT NULL CHECK(length(btrim(reason)) BETWEEN 3 AND 300),
 reversed_at timestamptz,
 reversal_ref text UNIQUE,
 reversed_by text REFERENCES "user" ON DELETE SET NULL,
 reversal_reason text,
 CHECK ((reversed_at IS NULL)=(reversal_reason IS NULL))
);
CREATE UNIQUE INDEX dedicated_world ON world_license(user_id,world_key) WHERE reversed_at IS NULL;
CREATE FUNCTION keep_licensed_world() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF ROW(NEW.user_id,NEW.world_key,NEW.license_key,NEW.reference,NEW.source)
      IS DISTINCT FROM ROW(OLD.user_id,OLD.world_key,OLD.license_key,OLD.reference,OLD.source)
 THEN RAISE EXCEPTION 'A dedicated World license cannot be transferred'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER fixed_licensed_world BEFORE UPDATE ON world_license FOR EACH ROW EXECUTE FUNCTION keep_licensed_world();
