const pg = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const getConnectionString = () => {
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

const pool = new pg.Pool({
  connectionString: getConnectionString()
});

async function main() {
  const client = await pool.connect();
  try {
    const userId = "SULAIMAN007";
    const password = "Sulaiman007";
    const res = await client.query('SELECT * FROM users WHERE user_id ILIKE $1', [userId]);
    const user = res.rows[0];
    if (!user) {
      console.log("User not found");
      return;
    }
    const isValid = await bcrypt.compare(password, user.password_hash);
    console.log("Password valid:", isValid);
    console.log("Role:", user.role);
    console.log("User details:", user);
  } catch(e) {
    console.error(e);
  } finally {
    client.release();
    pool.end();
  }
}

main();
