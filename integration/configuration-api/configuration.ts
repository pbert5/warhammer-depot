import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Pool } from 'pg';
import { initialPersonal, validatePersonal } from './configuration-schema.js';

type ProfileLookup = (req: IncomingMessage) => Promise<string>;

const etag = (revision: number): string => `"${revision}"`;

const send = (res: ServerResponse, status: number, value: unknown, tag: string) => {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    etag: tag,
    'cache-control': 'no-store'
  });
  res.end(JSON.stringify(value));
};

const error = (res: ServerResponse, status: number, message: string) => {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store'
  });
  res.end(JSON.stringify({ error: message }));
};

const readBody = async (req: IncomingMessage): Promise<unknown> => {
  let body = '';
  let size = 0;
  const decoder = new TextDecoder();
  for await (const chunk of req) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
    size += bytes.byteLength;
    if (size > 1_000_000) throw Object.assign(new Error('request too large'), { status: 413 });
    body += decoder.decode(bytes, { stream: true });
  }
  body += decoder.decode();
  try {
    return JSON.parse(body || '{}');
  } catch {
    throw Object.assign(new Error('invalid JSON'), { status: 400 });
  }
};

export const handleProfileConfiguration = async (
  req: IncomingMessage,
  res: ServerResponse,
  pool: Pool,
  requestProfile: ProfileLookup
): Promise<boolean> => {
  if (req.url?.split('?')[0] !== '/api/profile-configuration') return false;
  const userId = await requestProfile(req);
  const result = await pool.query(
    'SELECT personal, revision FROM profile_configuration WHERE user_id = $1',
    [userId]
  );
  const stored = result.rows[0];
  const personal = stored ? validatePersonal(stored.personal) : initialPersonal;
  const revision = stored ? Number(stored.revision) : 0;
  const currentTag = etag(revision);

  if (req.method === 'GET') {
    send(res, 200, personal, currentTag);
    return true;
  }
  if (req.method !== 'PUT') {
    error(res, 405, 'method not allowed');
    return true;
  }
  const supplied = req.headers['if-match'];
  if (!supplied) {
    error(res, 428, 'if-match is required');
    return true;
  }
  if (supplied === '*' || supplied !== currentTag) {
    error(res, 412, 'stale revision');
    return true;
  }
  const candidate = validatePersonal(await readBody(req));
  const updated =
    revision === 0
      ? await pool.query(
          `INSERT INTO profile_configuration(user_id, personal, revision)
         VALUES ($1, $2, 1) ON CONFLICT (user_id) DO NOTHING RETURNING revision`,
          [userId, candidate]
        )
      : await pool.query(
          `UPDATE profile_configuration SET personal = $2, revision = revision + 1, updated_at = now()
       WHERE user_id = $1 AND revision = $3 RETURNING revision`,
          [userId, candidate, revision]
        );
  if (!updated.rowCount) {
    error(res, 412, 'stale revision');
    return true;
  }
  const nextTag = etag(Number(updated.rows[0].revision));
  send(res, 200, candidate, nextTag);
  return true;
};
