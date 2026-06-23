// Verify seeded data directly against Atlas. Run: node scripts/db-verify.mjs
import { readFileSync } from 'node:fs';
import mongoose from 'mongoose';

try {
  const env = readFileSync(new URL('../.env.local', import.meta.url), 'utf8');
  for (const line of env.split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) {
      let v = m[2].trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
      if (!process.env[m[1]]) process.env[m[1]] = v;
    }
  }
} catch { console.error('no .env.local'); process.exit(1); }

await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
const db = mongoose.connection.db;

const cols = await db.listCollections().toArray();
console.log(`Database: ${mongoose.connection.name}`);
console.log(`Collections: ${cols.map((c) => c.name).sort().join(', ')}\n`);

for (const name of cols.map((c) => c.name).sort()) {
  const count = await db.collection(name).countDocuments();
  console.log(`  ${name.padEnd(16)} ${count}`);
}

// Spot-check a couple of cross-references resolve
console.log('\nSpot checks:');
const events = db.collection('events');
const byType = await events.aggregate([{ $group: { _id: '$type', n: { $sum: 1 } } }, { $sort: { _id: 1 } }]).toArray();
console.log('  event types:', byType.map((t) => `${t._id}=${t.n}`).join(', '));

const regs = db.collection('registrations');
const byStatus = await regs.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }, { $sort: { _id: 1 } }]).toArray();
console.log('  reg statuses:', byStatus.map((s) => `${s._id}=${s.n}`).join(', '));

const graded = await db.collection('submissions').countDocuments({ score: { $gt: 0 } });
console.log('  graded submissions:', graded);

const unread = await db.collection('notifications').countDocuments({ read: false });
console.log('  unread notifications:', unread);

const organizers = await db.collection('users').countDocuments({ role: 'organizer' });
const usersN = await db.collection('users').countDocuments({ role: 'user' });
console.log(`  users: ${organizers} organizers, ${usersN} attendees`);

await mongoose.disconnect();
process.exit(0);
