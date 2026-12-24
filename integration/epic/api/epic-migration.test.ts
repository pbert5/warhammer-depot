import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('Epic armies have replay-safe, profile-scoped storage', async () => {
  const file = new URL('../migrations/010_epic_armies.sql', import.meta.url);
  const sql = await readFile(file, 'utf8');
  assert.match(sql, /CREATE TABLE IF NOT EXISTS epic_armies/i);
  assert.match(sql, /PRIMARY KEY \(user_id, id\)/i);
  assert.match(sql, /user_id uuid NOT NULL REFERENCES users\(id\) ON DELETE CASCADE/i);
  assert.match(sql, /revision bigint NOT NULL DEFAULT 0/i);
  assert.match(sql, /CREATE INDEX IF NOT EXISTS \w+ ON epic_armies\(user_id, updated_at DESC\)/i);
  assert.doesNotMatch(sql, /DROP |TRUNCATE |DELETE FROM/i);
});
