import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import { Event, Registration, Announcement, Notification } from '@/lib/models';
import { getCurrentUser } from '@/lib/auth';
import { sendEmail } from '@/lib/notifications';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: eventId } = await context.params;
    await dbConnect();

    const announcements = await Announcement.find({ eventId })
      .sort({ createdAt: -1 })
      .populate('createdBy', 'name');

    return NextResponse.json({ announcements }, { status: 200 });
  } catch (error: any) {
    console.error('Fetch announcements error:', error);
    return NextResponse.json({ error: 'Failed to fetch announcements' }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'organizer') {
      return NextResponse.json({ error: 'Unauthorized. Organizers only.' }, { status: 403 });
    }

    const { id: eventId } = await context.params;
    await dbConnect();

    // Check if event exists and organizer matches
    const event = await Event.findById(eventId);
    if (!event) {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }

    if (event.organizerId.toString() !== user._id.toString()) {
      return NextResponse.json({ error: 'Forbidden. You do not own this event.' }, { status: 403 });
    }

    const { title, content } = await req.json();

    if (!title || !content) {
      return NextResponse.json({ error: 'Title and content are required.' }, { status: 400 });
    }

    // Create Announcement
    const announcement = await Announcement.create({
      eventId: event._id,
      title,
      content,
      createdBy: user._id,
      createdAt: new Date(),
    });

    // Fetch all registrations
    const registrations = await Registration.find({ eventId: event._id }).populate('userId', 'email name');

    // Send notifications
    for (const reg of registrations) {
      const attendee = reg.userId as any;
      if (attendee) {
        // 1. Create in-app Notification
        await Notification.create({
          userId: attendee._id,
          title: `Announcement: ${title}`,
          message: `A new announcement was posted in "${event.title}": ${content.substring(0, 100)}...`,
          read: false,
          createdAt: new Date(),
        });

        // 2. Send email via Resend
        await sendEmail({
          to: attendee.email,
          subject: `[Announcement] ${event.title}: ${title}`,
          html: `
            <div style="font-family: sans-serif; background-color: #0A0A0A; color: #FAFAFA; padding: 2rem; border-radius: 8px;">
              <h2 style="color: #FFFFFF; font-size: 1.5rem;">New Announcement from ${event.title}</h2>
              <h3 style="color: #A1A1AA; font-size: 1.1rem; border-bottom: 1px solid #232323; padding-bottom: 0.5rem;">${title}</h3>
              <p style="color: #FAFAFA; line-height: 1.6; font-size: 0.95rem;">${content}</p>
              <br/>
              <p style="font-size: 0.8rem; color: #A1A1AA; border-top: 1px solid #232323; padding-top: 1rem;">
                Sent by Strot Platform. You received this because you registered for this event.
              </p>
            </div>
          `,
        });
      }
    }

    return NextResponse.json(
      { message: 'Announcement posted and notifications sent successfully', announcement },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Post announcement error:', error);
    return NextResponse.json({ error: error.message || 'Failed to post announcement' }, { status: 500 });
  }
}
