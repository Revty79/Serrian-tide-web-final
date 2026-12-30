-- Retain Better Auth identities and credentials. No session or user rows are replaced.
CREATE TABLE member_profile (
  user_id text PRIMARY KEY REFERENCES "user" ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','disabled','pending')),
  bio text NOT NULL DEFAULT '' CHECK (length(bio)<=500),
  avatar bytea CHECK (octet_length(avatar) BETWEEN 1 AND 262144),
  show_badge boolean NOT NULL DEFAULT true,
  animations boolean NOT NULL DEFAULT true,
  reduced boolean NOT NULL DEFAULT false,
  hints boolean NOT NULL DEFAULT true,
  invitations boolean NOT NULL DEFAULT true,
  seen text[],
  last_login timestamptz
);
CREATE INDEX profile_status ON member_profile(status);
CREATE TABLE membership_plan (
  id text PRIMARY KEY,
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 40),
  description text NOT NULL CHECK (length(btrim(description)) BETWEEN 1 AND 500),
  badge text NOT NULL CHECK (length(btrim(badge)) BETWEEN 1 AND 32),
  campaigns integer CHECK (campaigns BETWEEN 0 AND 1000000),
  worlds integer CHECK (worlds BETWEEN 0 AND 1000000),
  benefits text[] NOT NULL,
  publishing boolean NOT NULL,
  subscribable boolean NOT NULL,
  active boolean NOT NULL DEFAULT true,
  CHECK (id <> 'player' OR (active AND NOT subscribable AND (campaigns IS NULL OR campaigns >= 1))),
  CHECK (id <> 'ascendant' OR NOT subscribable),
  CHECK (active OR NOT subscribable)
);
CREATE UNIQUE INDEX plan_display ON membership_plan(lower(name));
-- NULL means unlimited. Benefits describe approved capabilities for future features.
INSERT INTO membership_plan(id,name,description,badge,campaigns,worlds,benefits,publishing,subscribable) VALUES
 ('player','Player','Free access to play and host your own Campaign.','Player',1,0,'{play,characters,community,extras}',false,false),
 ('god','G.O.D.','Room for more adventures and a reusable World.','G.O.D.',3,1,'{play,characters,community,extras}',false,true),
 ('creator','Creator','More room to build, with publishing eligibility for authorized creations.','Creator',7,3,'{play,characters,community,extras}',true,true),
 ('ascendant','Ascendant','Complimentary lifetime membership awarded by the Website Owner.','Ascendant',NULL,7,'{play,characters,community,extras}',true,false)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE membership_term (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL REFERENCES "user" ON DELETE CASCADE,
  plan text NOT NULL REFERENCES membership_plan,
  source text NOT NULL CHECK(source IN ('free','development','complimentary','lifetime','subscription')),
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz,
  cancel_at_end boolean NOT NULL DEFAULT false,
  closed_at timestamptz,
  granted_by text REFERENCES "user" ON DELETE SET NULL,
  reason text NOT NULL,
  external_ref text UNIQUE,
  CHECK (ends_at IS NULL OR ends_at > starts_at),
  CHECK (NOT cancel_at_end OR ends_at IS NOT NULL),
  CHECK (source NOT IN ('subscription','complimentary') OR ends_at IS NOT NULL),
  CHECK ((source='subscription') = (external_ref IS NOT NULL)),
  CHECK ((source='free') = (plan='player')),
  CHECK (source<>'free' OR (ends_at IS NULL AND closed_at IS NULL)),
  CHECK (plan<>'ascendant' OR source='lifetime'),
  CHECK (source<>'lifetime' OR ends_at IS NULL)
);
CREATE UNIQUE INDEX base_membership ON membership_term(user_id) WHERE source='free';
CREATE UNIQUE INDEX current_grant ON membership_term(user_id) WHERE source<>'free' AND closed_at IS NULL;
CREATE INDEX membership_accounts ON membership_term(plan,user_id);
CREATE INDEX membership_history ON membership_term(user_id,starts_at DESC);

CREATE VIEW effective_membership AS
 SELECT DISTINCT ON (user_id) * FROM membership_term
 WHERE closed_at IS NULL AND starts_at<=statement_timestamp() AND (ends_at IS NULL OR ends_at>statement_timestamp())
 ORDER BY user_id,(source='free'),starts_at DESC;

INSERT INTO member_profile(user_id) SELECT id FROM "user" ON CONFLICT DO NOTHING;
INSERT INTO membership_term(user_id,plan,source,reason)
 SELECT id,'player','free','Default membership' FROM "user" ON CONFLICT DO NOTHING;
CREATE FUNCTION initialize_member() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO member_profile(user_id) VALUES (NEW.id);
 INSERT INTO membership_term(user_id,plan,source,reason) VALUES(NEW.id,'player','free','Default membership');
 RETURN NEW;
END $$;
CREATE TRIGGER member_defaults AFTER INSERT ON "user" FOR EACH ROW EXECUTE FUNCTION initialize_member();

CREATE FUNCTION session_admission() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 UPDATE member_profile SET last_login=clock_timestamp() WHERE user_id=NEW."userId" AND status='active';
 IF NOT FOUND THEN RAISE EXCEPTION 'Inactive account'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER admit_session BEFORE INSERT ON session FOR EACH ROW EXECUTE FUNCTION session_admission();

CREATE TABLE allowance_grant (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  user_id text NOT NULL REFERENCES "user" ON DELETE CASCADE,
  resource text NOT NULL CHECK(resource IN ('worlds','campaigns')),
  quantity integer NOT NULL CHECK(quantity BETWEEN 1 AND 1000000),
  source text NOT NULL CHECK(source IN ('development','complimentary','correction','purchase')),
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz,
  actor text REFERENCES "user" ON DELETE SET NULL,
  reason text NOT NULL CHECK(length(btrim(reason)) BETWEEN 3 AND 300),
  reversed_at timestamptz,
  reversed_by text REFERENCES "user" ON DELETE SET NULL,
  reversal_reason text,
  reversal_ref text UNIQUE,
  CHECK ((reversed_at IS NULL)=(reversal_reason IS NULL)),
  CHECK (ends_at IS NULL OR ends_at>starts_at),
  CHECK (source<>'purchase' OR ends_at IS NULL)
);
CREATE INDEX allowance_account ON allowance_grant(user_id,resource,ends_at);

CREATE TABLE website_owner (
  singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
  user_id text NOT NULL UNIQUE REFERENCES "user" ON DELETE RESTRICT,
  assigned_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE owner_request (
  user_id text PRIMARY KEY REFERENCES "user" ON DELETE CASCADE,
  session_id text NOT NULL REFERENCES session ON DELETE CASCADE,
  request_id uuid UNIQUE NOT NULL DEFAULT gen_random_uuid(),
  expires_at timestamptz NOT NULL DEFAULT now()+interval '10 minutes'
);
CREATE TABLE staff_role (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 48),
  description text NOT NULL CHECK (length(btrim(description)) BETWEEN 1 AND 400),
  permissions text[] NOT NULL DEFAULT '{}',
  protected boolean NOT NULL DEFAULT false,
  retired boolean NOT NULL DEFAULT false,
  CHECK (NOT protected OR NOT retired)
);
CREATE UNIQUE INDEX single_administrator ON staff_role(protected) WHERE protected;
CREATE UNIQUE INDEX role_display ON staff_role(lower(name));
INSERT INTO staff_role(name,description,permissions,protected) VALUES
 ('Administrator','Delegated account operations. Only the Website Owner may assign this role.',
 '{admin.enter,users.read,users.detail,users.email,users.manage,plans.read,plans.assign,plans.manage,slots.read,slots.manage,roles.read,roles.assign,audit.read,overview.read}',true)
 ON CONFLICT DO NOTHING;
CREATE TABLE staff_assignment (
  user_id text REFERENCES "user" ON DELETE CASCADE,
  role_id uuid REFERENCES staff_role ON DELETE RESTRICT,
  assigned_by text REFERENCES "user" ON DELETE SET NULL,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(user_id,role_id)
);
CREATE INDEX role_members ON staff_assignment(role_id);
CREATE TABLE admin_event (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  occurred_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  actor text REFERENCES "user" ON DELETE SET NULL,
  target text REFERENCES "user" ON DELETE SET NULL,
  action text NOT NULL,
  resource text,
  reason text NOT NULL,
  previous jsonb,
  resulting jsonb,
  success boolean NOT NULL
);
CREATE INDEX event_time ON admin_event(occurred_at DESC);
CREATE INDEX event_target ON admin_event(target,id DESC);
CREATE INDEX event_actor ON admin_event(actor,id DESC);
CREATE INDEX event_action ON admin_event(action,id DESC);
