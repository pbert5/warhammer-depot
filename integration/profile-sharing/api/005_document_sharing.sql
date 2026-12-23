BEGIN;

CREATE TABLE IF NOT EXISTS document_shares (
  owner_profile_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('rosters', 'collections')),
  document_id text NOT NULL,
  scope text NOT NULL DEFAULT 'private' CHECK (scope IN ('private', 'all', 'selected')),
  access text NOT NULL DEFAULT 'edit' CHECK (access IN ('edit', 'view')),
  revision bigint NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_profile_id, kind, document_id)
);

CREATE TABLE IF NOT EXISTS document_share_members (
  owner_profile_id uuid NOT NULL,
  kind text NOT NULL,
  document_id text NOT NULL,
  grantee_profile_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  access text NOT NULL DEFAULT 'edit' CHECK (access IN ('edit', 'view')),
  PRIMARY KEY (owner_profile_id, kind, document_id, grantee_profile_id),
  FOREIGN KEY (owner_profile_id, kind, document_id)
    REFERENCES document_shares(owner_profile_id, kind, document_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS document_shares_document_idx
  ON document_shares(kind, document_id);
CREATE INDEX IF NOT EXISTS document_share_members_grantee_idx
  ON document_share_members(grantee_profile_id, kind, document_id);

COMMIT;
