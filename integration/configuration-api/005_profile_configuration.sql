-- Personal configuration is additive and safe to apply repeatedly. It never
-- changes the shared workbook or existing roster/collection documents.
CREATE TABLE IF NOT EXISTS profile_configuration (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  personal jsonb NOT NULL,
  revision bigint NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
