import { getCurrentUser, setSessionCookie } from '@/lib/auth';
import { User } from '@/lib/models';
import { replyError } from '@/lib/event-server';

export async function POST() {
  try {
    const user = await getCurrentUser();
    if (!user) return replyError('Sign in to start hosting.', 401);
    if (user.role !== 'organizer') {
      await User.updateOne({ _id: user._id }, { $set: { role: 'organizer' } });
      await setSessionCookie({ userId: String(user._id), email: user.email, role: 'organizer' });
    }
    return Response.json({ ok: true });
  } catch (error) {
    console.error('Start hosting:', error);
    return replyError('Could not enable hosting.', 500);
  }
}
