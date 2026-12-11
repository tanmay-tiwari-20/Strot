import dbConnect from '@/lib/db';
import { Event, Organization } from '@/lib/models';
import { getCurrentUser } from '@/lib/auth';
import { publicStatuses } from '@/lib/events';
import { newCode, readEventInput, registrationCounts, replyError, slugFrom } from '@/lib/event-server';
import { managedCalendars } from '@/lib/hosting';
import type { FilterQuery } from 'mongoose';
import type { IEvent } from '@/lib/models';

export async function GET(req: Request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type');
    const search = searchParams.get('search')?.trim().slice(0, 180);
    const orgSlug = searchParams.get('orgSlug');
    const filter: FilterQuery<IEvent> = { status: { $in: publicStatuses } };

    if (type && type !== 'all') filter.type = type;
    if (search) {
      const pattern = new RegExp(search.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: pattern }, { description: pattern }, { location: pattern }];
    }
    if (orgSlug) {
      const org = await Organization.findOne({ slug: orgSlug }).select('_id');
      if (!org) return Response.json({ events: [] });
      filter.organizationId = org._id;
    }

    const events = await Event.find(filter).sort('startDate')
      .select('-reviewNote -referrals -views')
      .populate('organizerId', 'name image').populate('organizationId', 'name slug logo').lean();
    const counts = await registrationCounts(events.map(event => event._id));
    return Response.json({
      events: events.map(event => ({ ...event, registrationCount: counts.get(String(event._id)) ?? 0 })),
    });
  } catch (error) {
    console.error('Fetch events:', error);
    return replyError('Could not load the events.', 500);
  }
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'organizer') return replyError('Start hosting to create an event.', 403);
  try {
    const body = await req.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) return replyError('Enter your event details.');
    const input = readEventInput(body);
    if (typeof input === 'string') return replyError(input);
    if (input.organizationId && !await Organization.exists({ _id: input.organizationId, ...managedCalendars(user._id) })) {
      return replyError('Choose a calendar you manage.', 403);
    }
    const base = slugFrom(input.title, 'event');
    const slug = await Event.exists({ slug: base }) ? base + '-' + newCode(4).toLowerCase() : base;
    const event = await Event.create({ ...input, slug, organizerId: user._id, status: 'draft', resultsPublishedAt: null });
    return Response.json({ message: 'Draft saved.', event }, { status: 201 });
  } catch (error) {
    console.error('Create event:', error);
    return replyError('Could not save the draft.', 500);
  }
}
