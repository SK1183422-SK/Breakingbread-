-- SQLite / Cloudflare D1 reference schema. Times are UTC Unix seconds.
-- The Worker supplies opaque IDs, validates versioned JSON and executes command batches.
CREATE TABLE sites (
    id TEXT PRIMARY KEY NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    kind TEXT NOT NULL CHECK (kind IN ('consultancy', 'cafe')),
    display_name TEXT NOT NULL
) STRICT;

CREATE TABLE staff (
    id TEXT PRIMARY KEY NOT NULL,
    access_subject TEXT NOT NULL UNIQUE,
    is_owner INTEGER NOT NULL DEFAULT 0 CHECK (is_owner IN (0, 1)),
    enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1))
) STRICT;

CREATE TABLE site_grants (
    staff_id TEXT NOT NULL REFERENCES staff(id),
    site_id TEXT NOT NULL REFERENCES sites(id),
    role TEXT NOT NULL CHECK (role IN ('editor', 'publisher')),
    PRIMARY KEY (staff_id, site_id, role)
) STRICT;

CREATE TABLE media_assets (
    id TEXT PRIMARY KEY NOT NULL,
    site_id TEXT NOT NULL REFERENCES sites(id),
    object_key TEXT NOT NULL UNIQUE,
    mime_type TEXT NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp', 'image/avif')),
    alt_text TEXT NOT NULL,
    created_at INTEGER NOT NULL
) STRICT;

-- A release contains a site's pages, optional menu, media references and scene settings.
CREATE TABLE site_drafts (
    site_id TEXT PRIMARY KEY NOT NULL REFERENCES sites(id),
    edit_version INTEGER NOT NULL CHECK (edit_version > 0),
    payload TEXT NOT NULL CHECK (json_valid(payload)),
    updated_by TEXT NOT NULL REFERENCES staff(id),
    updated_at INTEGER NOT NULL
) STRICT;

CREATE TABLE site_releases (
    site_id TEXT NOT NULL REFERENCES sites(id),
    revision INTEGER NOT NULL CHECK (revision > 0),
    payload TEXT NOT NULL CHECK (json_valid(payload)),
    published_by TEXT NOT NULL REFERENCES staff(id),
    created_at INTEGER NOT NULL,
    PRIMARY KEY (site_id, revision)
) STRICT;

CREATE TRIGGER immutable_release BEFORE UPDATE ON site_releases
BEGIN
    SELECT RAISE(ABORT, 'published content is immutable');
END;

CREATE TABLE live_releases (
    site_id TEXT PRIMARY KEY NOT NULL,
    revision INTEGER NOT NULL,
    FOREIGN KEY (site_id, revision) REFERENCES site_releases(site_id, revision)
) STRICT;

-- Signed-off quotes can be linked to any of the three sites. Public pages
-- display only approved text copied into a published content revision.
CREATE TABLE testimonials (
    id TEXT PRIMARY KEY NOT NULL,
    site_id TEXT NOT NULL REFERENCES sites(id),
    quote TEXT NOT NULL CHECK (length(trim(quote)) BETWEEN 1 AND 2000),
    attribution TEXT NOT NULL,
    permission_note TEXT NOT NULL,
    state TEXT NOT NULL CHECK (state IN ('draft', 'approved', 'withdrawn')),
    updated_by TEXT NOT NULL REFERENCES staff(id),
    updated_at INTEGER NOT NULL,
    CHECK (state <> 'approved' OR (length(trim(permission_note)) > 0 AND length(trim(attribution)) > 0))
) STRICT;
CREATE INDEX testimonials_by_site ON testimonials(site_id,state);

CREATE TABLE audit_log (
    id TEXT PRIMARY KEY NOT NULL,
    site_id TEXT REFERENCES sites(id),
    staff_id TEXT REFERENCES staff(id),
    action TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    details_json TEXT NOT NULL CHECK (json_valid(details_json)),
    created_at INTEGER NOT NULL
) STRICT;

CREATE INDEX audit_by_entity ON audit_log(entity_id, created_at);
