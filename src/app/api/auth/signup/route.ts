import dbConnect from '@/lib/db';
import { User } from '@/lib/models';
import { hashPassword, setSessionCookie } from '@/lib/auth';
import { replyError } from '@/lib/event-server';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = typeof body?.name === 'string' ? body.name.trim().slice(0, 80) : '';
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    const role = body?.role ?? 'user';
    if (!name || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6 || Buffer.byteLength(password) > 72) {
      return replyError('Enter a name, valid email, and a password of at least six characters and up to 72 bytes.');
    }
    if (role !== 'organizer' && role !== 'user') return replyError('Choose an account type.');
    await dbConnect();
    if (await User.findOne({ email }).collation({ locale: 'en', strength: 2 }).select('_id')) return replyError('An account with that email already exists.', 409);
    const user = await User.create({ name, email, role, password: await hashPassword(password) });
    await setSessionCookie({ userId: String(user._id), email, role });
    return Response.json({ user: { id: String(user._id), name, email, role } }, { status: 201 });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) return replyError('An account with that email already exists.', 409);
    console.error('Create account:', error);
    return replyError('Could not create your account.', 500);
  }
}
