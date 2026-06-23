// Quick MongoDB connection check. Run: node scripts/db-ping.mjs
import { readFileSync } from 'node:fs';
import mongoose from 'mongoose';

// Minimal .env.local loader (avoids adding a dependency)
try {
  const env = readFileSync(new URL('../.env.local', import.meta.url), 'utf8');
  for (const line of env.split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) {
      let val = m[2].trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[m[1]]) process.env[m[1]] = val;
    }
  }
} catch {
  console.error('Could not read .env.local');
  process.exit(1);
}

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error('MONGODB_URI is not set.');
  process.exit(1);
}

const masked = uri.replace(/(mongodb\+srv:\/\/[^:]+:)[^@]+(@)/, '$1****$2');
console.log('Connecting to:', masked);

const start = Date.now();
try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  const admin = mongoose.connection.db.admin();
  await admin.ping();
  const cols = await mongoose.connection.db.listCollections().toArray();
  console.log(`\n✅ Connected in ${Date.now() - start}ms`);
  console.log(`   Database: ${mongoose.connection.name}`);
  console.log(`   Collections (${cols.length}): ${cols.map((c) => c.name).join(', ') || '(none yet)'}`);
  await mongoose.disconnect();
  process.exit(0);
} catch (e) {
  console.error(`\n❌ Connection failed after ${Date.now() - start}ms`);
  console.error(`   ${e.name}: ${e.message}`);
  process.exit(1);
}
