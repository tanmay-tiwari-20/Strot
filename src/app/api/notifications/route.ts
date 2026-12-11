import { Types } from 'mongoose';
import { Notification } from '@/lib/models';
import { getCurrentUser } from '@/lib/auth';
import { replyError } from '@/lib/event-server';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return replyError('Sign in to see notifications.', 401);
  try {
    const notifications = await Notification.find({ userId: user._id }).sort('-createdAt').limit(50).lean();
    return Response.json({ notifications });
  } catch (error) {
    console.error('Notifications:', error);
    return replyError('Could not load notifications.', 500);
  }
}

export async function PUT(req: Request) {
  const user = await getCurrentUser();
  if (!user) return replyError('Sign in to update notifications.', 401);
  try {
    const { notificationId } = await req.json();
    if (notificationId && (typeof notificationId !== 'string' || !Types.ObjectId.isValid(notificationId))) return replyError('Invalid notification.');
    await Notification.updateMany({ userId: user._id, read: false, ...(notificationId && { _id: notificationId }) }, { $set: { read: true } });
    return Response.json({ ok: true });
  } catch (error) {
    console.error('Mark notifications read:', error);
    return replyError('Could not update notifications.', 500);
  }
}
