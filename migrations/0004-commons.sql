-- Public display and contact policy are optional. Identity, artwork and access remain account-owned.
CREATE TABLE community_preferences (
  member text PRIMARY KEY REFERENCES "user",
  availability text NOT NULL DEFAULT 'Online' CHECK (availability IN ('Online','Away','Do Not Disturb','Invisible','Offline')),
  audience text NOT NULL DEFAULT 'Friends' CHECK (audience IN ('Everyone','Friends','Nobody')),
  direct text NOT NULL DEFAULT 'Friends' CHECK (direct IN ('Everyone','Friends','Nobody')),
  requests boolean NOT NULL DEFAULT true,
  alerts boolean NOT NULL DEFAULT true,
  publish boolean NOT NULL DEFAULT false,
  portrait boolean NOT NULL DEFAULT false,
  badge boolean NOT NULL DEFAULT false
);
CREATE TABLE community_presence (
  lease uuid PRIMARY KEY, member text NOT NULL REFERENCES "user",
  session_id text NOT NULL REFERENCES session ON DELETE CASCADE, expires timestamptz NOT NULL
);
CREATE INDEX presence_members ON community_presence(member,expires);
CREATE INDEX presence_expiry ON community_presence(expires);
CREATE INDEX presence_sessions ON community_presence(session_id);
CREATE TABLE community_friend (
  first_id text REFERENCES "user", second_id text REFERENCES "user",
  sender text NOT NULL REFERENCES "user", accepted boolean NOT NULL DEFAULT false,
  changed timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(first_id,second_id), CHECK(first_id<second_id AND sender IN (first_id,second_id))
);
CREATE INDEX friend_second ON community_friend(second_id,first_id);
CREATE TABLE community_block (
  member text REFERENCES "user", other text REFERENCES "user", created timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(member,other), CHECK(member<>other)
);
CREATE INDEX block_other ON community_block(other,member);
CREATE VIEW community_separated AS SELECT member,other FROM community_block
  UNION ALL SELECT other,member FROM community_block;

CREATE TABLE community_room (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scope text NOT NULL CHECK(scope IN ('global','direct','campaign','session')),
  title text NOT NULL CHECK(length(title) BETWEEN 1 AND 64),
  description text NOT NULL DEFAULT '' CHECK(length(description)<=240),
  position integer NOT NULL DEFAULT 0,
  posting text NOT NULL DEFAULT 'Members' CHECK(posting IN ('Members','Announcers','Moderators','Closed')),
  archived boolean NOT NULL DEFAULT false,
  first_id text REFERENCES "user", second_id text REFERENCES "user", parent_ref text,
  created timestamptz NOT NULL DEFAULT now(),
  CHECK(CASE WHEN scope='direct' THEN first_id IS NOT NULL AND second_id IS NOT NULL AND first_id<second_id
    ELSE first_id IS NULL AND second_id IS NULL END),
  CHECK((scope IN ('campaign','session'))=(parent_ref IS NOT NULL)),
  UNIQUE(first_id,second_id)
);
CREATE UNIQUE INDEX public_room_title ON community_room(lower(title)) WHERE scope='global';
CREATE INDEX direct_recipient ON community_room(second_id);
CREATE INDEX room_context ON community_room(scope,parent_ref);
INSERT INTO community_room(scope,title,description,position,posting) VALUES
 ('global','General','Meet other members and share what you’re playing.',10,'Members'),
 ('global','Looking for Group','Find players or a seat at a table.',20,'Members'),
 ('global','Game Discussions','Talk about games, rules and play styles.',30,'Members'),
 ('global','World Building','Share ideas for settings, maps and lore.',40,'Members'),
 ('global','Help and Questions','Ask the community for a hand.',50,'Members'),
 ('global','Announcements','News and updates from Serrian Tide.',60,'Announcers');

CREATE TABLE community_message (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  room uuid NOT NULL REFERENCES community_room, author text NOT NULL REFERENCES "user",
  request uuid NOT NULL, body text NOT NULL CHECK(length(body) BETWEEN 1 AND 1000),
  created timestamptz NOT NULL DEFAULT clock_timestamp(), edited timestamptz,
  removed timestamptz, removed_by text REFERENCES "user", reply bigint,
  UNIQUE(author,request), UNIQUE(room,id), FOREIGN KEY(room,reply) REFERENCES community_message(room,id),
  CHECK((removed IS NULL)=(removed_by IS NULL))
);
CREATE INDEX room_history ON community_message(room,id DESC);
CREATE INDEX recent_sends ON community_message(author,created DESC);
CREATE TABLE community_revision (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  message bigint NOT NULL REFERENCES community_message, actor text NOT NULL REFERENCES "user",
  previous text NOT NULL, operation text NOT NULL CHECK(operation IN ('edit','remove','moderate')),
  changed timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX message_revisions ON community_revision(message,id);
CREATE TABLE community_reader (
  member text REFERENCES "user", room uuid REFERENCES community_room,
  last_read bigint NOT NULL DEFAULT 0, muted boolean NOT NULL DEFAULT false,
  hidden boolean NOT NULL DEFAULT false, PRIMARY KEY(member,room)
);
CREATE TABLE community_notice (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, member text NOT NULL REFERENCES "user",
  kind text NOT NULL CHECK(kind IN ('direct','request','accepted','mention','reply','moderation')),
  sender text REFERENCES "user", room uuid REFERENCES community_room, message bigint,
  detail text, created timestamptz NOT NULL DEFAULT clock_timestamp(), seen boolean NOT NULL DEFAULT false,
  FOREIGN KEY(room,message) REFERENCES community_message(room,id)
);
CREATE INDEX notice_index ON community_notice(member,id DESC);
CREATE INDEX unseen_index ON community_notice(member,id) WHERE NOT seen;
CREATE TABLE community_report (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, reporter text NOT NULL REFERENCES "user",
  subject text NOT NULL REFERENCES "user", message bigint REFERENCES community_message,
  evidence text, reason text NOT NULL CHECK(length(reason) BETWEEN 3 AND 500),
  created timestamptz NOT NULL DEFAULT clock_timestamp(), reviewer text REFERENCES "user",
  resolution text, resolved timestamptz,
  CHECK(reporter<>subject AND (message IS NULL)=(evidence IS NULL))
);
CREATE INDEX pending_reports ON community_report(id) WHERE resolved IS NULL;
CREATE INDEX reporter_rate ON community_report(reporter,created);
CREATE TABLE community_restriction (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  member text NOT NULL REFERENCES "user", actor text NOT NULL REFERENCES "user",
  reason text NOT NULL, created timestamptz NOT NULL DEFAULT clock_timestamp(),
  expires timestamptz, restored timestamptz, restorer text REFERENCES "user",
  CHECK(actor<>member AND (restored IS NULL)=(restorer IS NULL))
);
CREATE INDEX restricted_member ON community_restriction(member,expires) WHERE restored IS NULL;

-- Keep the one protected administrative role comprehensive. No custom role or assignment changes.
WITH changed AS (
  UPDATE staff_role SET permissions=permissions||ARRAY['community.rooms','community.announce','community.moderate',
    'community.reports','community.restrict','community.history'] WHERE protected RETURNING id,permissions
)
INSERT INTO admin_event(action,resource,reason,previous,resulting,success)
 SELECT 'role.extend',id::text,'Phase 2A community tools for Administrator',to_jsonb(permissions[1:14]),to_jsonb(permissions),true FROM changed;
