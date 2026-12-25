CREATE TABLE IF NOT EXISTS aos_collections (
  id text NOT NULL,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL,
  revision bigint NOT NULL DEFAULT 0,
  schema_version integer NOT NULL DEFAULT 1,
  document jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);

CREATE INDEX IF NOT EXISTS aos_collections_user_updated_idx ON aos_collections(user_id, updated_at DESC);
