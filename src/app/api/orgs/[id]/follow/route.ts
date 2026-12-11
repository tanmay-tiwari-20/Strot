import { Types } from 'mongoose';
import { getCurrentUser } from '@/lib/auth';
import { Organization } from '@/lib/models';
import { replyError } from '@/lib/event-server';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await getCurrentUser();
  if (!viewer) return replyError('Sign in to follow this calendar.', 401);
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return replyError('Calendar not found.', 404);

  try {
    const body = await req.json().catch(() => null);
    const shouldFollow = typeof body?.follow === 'boolean' ? body.follow
      : !await Organization.exists({ _id: id, followers: viewer._id });
    const org = await Organization.findByIdAndUpdate(id, shouldFollow
      ? { $addToSet: { followers: viewer._id } }
      : { $pull: { followers: viewer._id } }, { new: true }).select('followers').lean();
    return org ? Response.json({ isFollowing: shouldFollow, followerCount: org.followers.length }) : replyError('Calendar not found.', 404);
  } catch (error) {
    console.error('Follow calendar:', error);
    return replyError('Could not update your follow.', 500);
  }
}
