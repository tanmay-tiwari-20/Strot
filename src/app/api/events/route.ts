import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import { Event } from '@/lib/models';
import { getCurrentUser } from '@/lib/auth';

// Utility helper to create a URL slug from title
function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w ]+/g, '')
    .replace(/ +/g, '-');
}

export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type');
    const search = searchParams.get('search');
    const orgSlug = searchParams.get('orgSlug');
    const filter: any = { status: 'published' };

    if (type && type !== 'all') {
      filter.type = type;
    }

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } },
      ];
    }

    let events = await Event.find(filter)
      .sort({ startDate: 1 })
      .populate('organizerId', 'name image')
      .populate('organizationId', 'name slug logo');

    // Filter by organization slug client-side or database-side if populating
    if (orgSlug) {
      events = events.filter(
        (event: any) => event.organizationId?.slug === orgSlug
      );
    }

    return NextResponse.json({ events }, { status: 200 });
  } catch (error: any) {
    console.error('Fetch events error:', error);
    return NextResponse.json({ error: 'Failed to fetch events' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'organizer') {
      return NextResponse.json({ error: 'Unauthorized. Organizers only.' }, { status: 403 });
    }

    await dbConnect();
    const data = await req.json();
    const {
      title,
      description,
      banner,
      type,
      organizationId,
      startDate,
      endDate,
      location,
      isOnline,
      capacity,
      registrationForm,
      rounds,
    } = data;

    if (!title || !description || !type || !startDate || !endDate || !location) {
      return NextResponse.json(
        { error: 'Required fields missing: title, description, type, startDate, endDate, location' },
        { status: 400 }
      );
    }

    const baseSlug = generateSlug(title);
    let slug = baseSlug;
    let counter = 1;
    while (await Event.findOne({ slug })) {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    const newEvent = await Event.create({
      title,
      slug,
      description,
      banner: banner || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&h=450&fit=crop&q=80',
      type,
      organizerId: user._id,
      organizationId: organizationId || undefined,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      location,
      isOnline: !!isOnline,
      capacity: Number(capacity) || 100,
      registrationForm: registrationForm || [],
      rounds: rounds || [],
      status: 'published',
      createdAt: new Date(),
    });

    return NextResponse.json({ message: 'Event created successfully', event: newEvent }, { status: 201 });
  } catch (error: any) {
    console.error('Create event error:', error);
    return NextResponse.json({ error: error.message || 'Failed to create event' }, { status: 500 });
  }
}
