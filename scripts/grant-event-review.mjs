import mongoose from 'mongoose';

const email = process.argv[2]?.trim().toLowerCase();
if (!email || !process.env.MONGODB_URI) {
  console.error('Usage: node --env-file=.env.local scripts/grant-event-review.mjs reviewer@example.com');
  process.exit(1);
}

try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  const result = await mongoose.connection.collection('users').updateOne({ email }, { $set: { canReviewEvents: true } }, {
    collation: { locale: 'en', strength: 2 },
  });
  if (result.matchedCount) console.log('Event review enabled for ' + email + '.');
  else { console.error('Create the reviewer account in Strot first.'); process.exitCode = 1; }
} finally {
  await mongoose.disconnect();
}
