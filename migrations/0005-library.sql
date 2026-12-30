-- Private revision store. Never cascade through a saved dependency.
CREATE TABLE library_record (
 id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 kind text NOT NULL CHECK(kind IN ('skills','races','creatures','derived-abilities','inventory','equipment','art')),
 owner text NOT NULL REFERENCES member_profile(user_id),
 official boolean NOT NULL DEFAULT false,
 head integer NOT NULL DEFAULT 1,
 archived boolean NOT NULL DEFAULT false,
 created timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX library_owner ON library_record(owner,kind);
CREATE TABLE library_asset (
 owner text NOT NULL REFERENCES member_profile(user_id),
 digest text NOT NULL,
 official boolean NOT NULL,
 bytes bytea NOT NULL,
 PRIMARY KEY (owner,official,digest)
);
CREATE TABLE library_revision (
 record integer NOT NULL REFERENCES library_record,
 rev integer NOT NULL CHECK(rev>0),
 author text NOT NULL REFERENCES member_profile(user_id),
 request uuid NOT NULL,
 fingerprint text NOT NULL,
 saved timestamptz NOT NULL DEFAULT now(),
 name text NOT NULL,
 body jsonb NOT NULL,
 digest text,
 PRIMARY KEY(record,rev),
 UNIQUE(author,request)
);
ALTER TABLE library_record ADD FOREIGN KEY(id,head) REFERENCES library_revision DEFERRABLE INITIALLY DEFERRED;
CREATE TABLE library_link (
 record integer NOT NULL, rev integer NOT NULL, field text NOT NULL,
 target integer NOT NULL, version integer NOT NULL,
 PRIMARY KEY(record,rev,field),
 FOREIGN KEY(record,rev) REFERENCES library_revision,
 FOREIGN KEY(target,version) REFERENCES library_revision,
 CHECK(record<>target)
);
CREATE INDEX library_usage ON library_link(target,version);
CREATE TABLE library_access (
 record integer NOT NULL REFERENCES library_record,
 member text NOT NULL REFERENCES member_profile(user_id),
 mode text NOT NULL CHECK(mode IN ('view','edit','use','redistribute')),
 PRIMARY KEY(record,member)
);
CREATE FUNCTION retain_library_version() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Historical library data is immutable'; END $$;
CREATE TRIGGER immutable_revision BEFORE UPDATE OR DELETE ON library_revision FOR EACH ROW EXECUTE FUNCTION retain_library_version();
CREATE TRIGGER immutable_link BEFORE UPDATE OR DELETE ON library_link FOR EACH ROW EXECUTE FUNCTION retain_library_version();
CREATE TRIGGER immutable_asset BEFORE UPDATE OR DELETE ON library_asset FOR EACH ROW EXECUTE FUNCTION retain_library_version();
