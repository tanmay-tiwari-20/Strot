import { Types } from 'mongoose';
import { getCurrentUser } from '@/lib/auth';
import { Organization, User } from '@/lib/models';
import { calendarOwner } from '@/lib/hosting';
import { replyError } from '@/lib/event-server';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await getCurrentUser();
  if (!viewer) return replyError('Sign in to manage this calendar.', 401);
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return replyError('Calendar not found.', 404);

  try {
    const calendar = await Organization.findById(id);
    if (!calendar) return replyError('Calendar not found.', 404);
    const ownerId = String(calendarOwner(calendar));
    const canEdit = ownerId === String(viewer._id);
    const isAdmin = calendar.admins?.some(admin => String(admin) === String(viewer._id));
    if (!canEdit && !isAdmin) return replyError('Calendar admin access is required.', 403);
    const members = await User.find({ _id: { $in: calendar.members } }).select('name email').sort('name').lean();
    return Response.json({
      canEdit,
      members: members.map(member => ({
        ...member,
        role: String(member._id) === ownerId ? 'owner' : calendar.admins?.some(admin => String(admin) === String(member._id)) ? 'admin' : 'member',
      })),
    });
  } catch (error) {
    console.error('Calendar members:', error);
    return replyError('Could not load calendar members.', 500);
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await getCurrentUser();
  if (!viewer) return replyError('Sign in to manage this calendar.', 401);
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return replyError('Calendar not found.', 404);
  try {
    const calendar = await Organization.findById(id);
    if (!calendar) return replyError('Calendar not found.', 404);
    const ownerId = String(calendarOwner(calendar));
    if (ownerId !== String(viewer._id)) return replyError('Only the calendar owner can change roles.', 403);
    const body = await req.json();
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!email || !['admin', 'member', 'remove'].includes(body?.role)) return replyError('Enter an account email and role.');
    const member = await User.findOne({ email }).collation({ locale: 'en', strength: 2 }).select('_id');
    if (!member) return replyError('Ask this person to create a Strot account first.', 404);
    if (String(member._id) === ownerId) return replyError('The owner role cannot be changed.', 409);
    const target = member._id;
    await Organization.updateOne({ _id: id }, body.role === 'remove'
      ? { $pull: { members: target, admins: target } }
      : body.role === 'admin'
        ? { $addToSet: { members: target, admins: target } }
        : { $addToSet: { members: target }, $pull: { admins: target } });
    return Response.json({ ok: true });
  } catch (error) {
    console.error('Change calendar membership:', error);
    return replyError('Could not update the calendar member.', 500);
  }
}
