import dbConnect from '@/lib/db';
import { User } from '@/lib/models';
import { comparePassword, setSessionCookie } from '@/lib/auth';
import { replyError } from '@/lib/event-server';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    if (!email || email.length > 254 || !password || password.length > 1000) return replyError('Enter your email and password.');
    await dbConnect();
    const user = await User.findOne({ email }).collation({ locale: 'en', strength: 2 });
    if (!user?.password || !await comparePassword(password, user.password)) return replyError('Email or password is incorrect.', 401);
    const session = { userId: String(user._id), email: user.email, role: user.role };
    await setSessionCookie(session);
    return Response.json({ user: { id: session.userId, name: user.name, email: session.email, role: session.role } });
  } catch (error) {
    console.error('Sign in:', error);
    return replyError('Could not sign in. Try again.', 500);
  }
}
