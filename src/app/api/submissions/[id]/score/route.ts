import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import { Submission, Team, Notification } from '@/lib/models';
import { getCurrentUser } from '@/lib/auth';

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'organizer') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { id: submissionId } = await context.params;
    const { score, feedback } = await req.json();

    if (score === undefined || score < 0 || score > 100) {
      return NextResponse.json({ error: 'Score must be a number between 0 and 100' }, { status: 400 });
    }

    await dbConnect();

    const submission = await Submission.findById(submissionId).populate('eventId');
    if (!submission) {
      return NextResponse.json({ error: 'Submission not found' }, { status: 404 });
    }

    const event = submission.eventId as any;
    if (event.organizerId.toString() !== user._id.toString()) {
      return NextResponse.json({ error: 'Forbidden. You do not own this event.' }, { status: 403 });
    }

    submission.score = Number(score);
    submission.feedback = feedback || '';
    await submission.save();

    // Notify team members
    const team = await Team.findById(submission.teamId);
    if (team) {
      for (const memberId of team.members) {
        await Notification.create({
          userId: memberId,
          title: 'Project Evaluated',
          message: `Your submission for "${event.title}" has been graded. Score: ${score}/100.`,
          read: false,
          createdAt: new Date(),
        });
      }
    }

    return NextResponse.json({ message: 'Submission scored successfully', submission }, { status: 200 });
  } catch (error: any) {
    console.error('Score submission error:', error);
    return NextResponse.json({ error: error.message || 'Failed to score submission' }, { status: 500 });
  }
}
