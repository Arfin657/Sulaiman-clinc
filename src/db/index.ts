import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema.ts';

const { Pool } = pg;

const getDatabaseConnectionString = (): string => {
  const candidates = [
    process.env.DATABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY,
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  ];
  
  let rawStr = "";
  for (const val of candidates) {
    if (val && (val.startsWith("postgres://") || val.startsWith("postgresql://"))) {
      rawStr = val;
      break;
    }
  }

  if (!rawStr) return "";

  try {
    const protocolMatch = rawStr.match(/^(postgres(?:ql)?:\/\/)/);
    if (!protocolMatch) return rawStr;
    const protocol = protocolMatch[1];
    const rest = rawStr.substring(protocol.length);

    const lastAtIdx = rest.lastIndexOf('@');
    if (lastAtIdx === -1) return rawStr;

    const creds = rest.substring(0, lastAtIdx);
    const hostPart = rest.substring(lastAtIdx + 1);

    const colonIdx = creds.indexOf(':');
    if (colonIdx === -1) return rawStr;

    const username = creds.substring(0, colonIdx);
    const password = creds.substring(colonIdx + 1);

    const encodedPassword = password.includes('%') ? password : encodeURIComponent(password);
    return `${protocol}${username}:${encodedPassword}@${hostPart}`;
  } catch (e) {
    return rawStr;
  }
};

export const createPool = () => {
  const connectionString = getDatabaseConnectionString();
  return new Pool({
    connectionString,
    connectionTimeoutMillis: 15000,
  });
};

const pool = createPool();

pool.on('error', (err) => {
  
});

export const db = drizzle(pool, { schema });
