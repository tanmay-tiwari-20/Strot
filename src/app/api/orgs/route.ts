import dbConnect from '@/lib/db';
import { Organization } from '@/lib/models';
import { getCurrentUser } from '@/lib/auth';
import { safeUrl } from '@/lib/events';
import { newCode, replyError, slugFrom } from '@/lib/event-server';

export async function GET() {
  try {
    await dbConnect();
    const orgs = await Organization.find().select('name slug logo description website followers').sort('name').lean();
    return Response.json({ organizations: orgs.map(({ followers, ...org }) => ({ ...org, followerCount: followers?.length ?? 0 })) });
  } catch (error) {
    console.error('List community calendars:', error);
    return replyError('Could not load calendars.', 500);
  }
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (user?.role !== 'organizer') return replyError('Enable hosting to create a calendar.', 403);
  try {
    const body = await req.json();
    const name = typeof body?.name === 'string' ? body.name.trim().slice(0, 100) : '';
    if (!name) return replyError('Enter a community name.');
    const website = safeUrl(body.website);
    const logo = safeUrl(body.logo);
    if ((body.website && !website) || (body.logo && !logo)) return replyError('Use HTTP or HTTPS links for the website and logo.');
    const description = typeof body.description === 'string' ? body.description.trim().slice(0, 2500) : '';
    const base = slugFrom(name, 'community');
    const slug = await Organization.exists({ slug: base }) ? base + '-' + newCode(4).toLowerCase() : base;
    const org = await Organization.create({ name, slug, description, website, logo, ownerId: user._id, members: [user._id], followers: [user._id] });
    return Response.json({ org }, { status: 201 });
  } catch (error) {
    console.error('Create community calendar:', error);
    return replyError('Could not create the calendar.', 500);
  }
}
