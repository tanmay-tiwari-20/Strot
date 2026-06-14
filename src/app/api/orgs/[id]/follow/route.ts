import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import { Organization } from '@/lib/models';
import { getCurrentUser } from '@/lib/auth';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized. Please login.' }, { status: 401 });
    }

    const { id: orgId } = await context.params;
    await dbConnect();

    const org = await Organization.findById(orgId);
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
    }

    const isFollowing = org.followers.includes(user._id as any);

    if (isFollowing) {
      // Unfollow
      org.followers = org.followers.filter(id => id.toString() !== user._id.toString());
    } else {
      // Follow
      org.followers.push(user._id as any);
    }

    await org.save();

    return NextResponse.json(
      {
        message: isFollowing ? 'Unfollowed organization' : 'Followed organization',
        isFollowing: !isFollowing,
        followerCount: org.followers.length,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Follow API error:', error);
    return NextResponse.json({ error: error.message || 'Failed to update follow status' }, { status: 500 });
  }
}
