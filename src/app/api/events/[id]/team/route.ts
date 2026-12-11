import { Types } from 'mongoose';
import { getCurrentUser } from '@/lib/auth';
import { Event, Notification, Registration, Team } from '@/lib/models';
import { eventPhase, isCompetition } from '@/lib/events';
import { newCode, replyError } from '@/lib/event-server';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return replyError('Sign in to join a team.', 401);
  const { id: eventId } = await params;
  if (!Types.ObjectId.isValid(eventId)) return replyError('Event not found.', 404);
  try {
    const [event, registration] = await Promise.all([
      Event.findById(eventId),
      Registration.findOne({ eventId, userId: user._id, status: 'approved' }),
    ]);
    if (!event || event.status !== 'published' || !isCompetition(event.type)) return replyError('Teams are unavailable for this event.', 404);
    if (eventPhase(event) === 'past') return replyError('This event has ended.', 409);
    if (!registration) return replyError('An approved registration is required.', 403);
    if (registration.teamId) return replyError('You already have a team.', 409);

    const body = await req.json();
    const size = event.teamSize ?? 4;
    const teamName = typeof body?.teamName === 'string' ? body.teamName.trim().slice(0, 80) : '';
    const code = typeof body?.teamId === 'string' ? body.teamId.trim() : '';
    const createsTeam = body?.action === 'create';
    if (!createsTeam && body?.action !== 'join') return replyError('Choose a team action.');
    if (createsTeam && !teamName) return replyError('Give your team a name.');
    if (!createsTeam && !code) return replyError('Enter a team invite code.');
    if (createsTeam && await Team.findOne({ eventId, name: teamName }).collation({ locale: 'en', strength: 2 }).select('_id')) {
      return replyError('That team name is taken.', 409);
    }
    const invite = [
      { inviteCode: code.toUpperCase() },
      ...(Types.ObjectId.isValid(code) ? [{ _id: code, inviteCode: { $exists: false } }] : []),
    ];
    const team = createsTeam
      ? await Team.create({ name: teamName, eventId, leaderId: user._id, members: [user._id], inviteCode: newCode(4) })
      : await Team.findOneAndUpdate({
        eventId, $or: invite, members: { $ne: user._id }, $expr: { $lt: [{ $size: '$members' }, size] },
      }, { $addToSet: { members: user._id } }, { new: true });
    if (!team) return replyError('That team code is invalid or the team is full.', 409);

    const saved = await Registration.updateOne({ _id: registration._id, status: 'approved', teamId: null }, { $set: { teamId: team._id } });
    if (!saved.modifiedCount) {
      if (createsTeam) await Team.deleteOne({ _id: team._id, members: [user._id] });
      else await Team.updateOne({ _id: team._id }, { $pull: { members: user._id } });
      return replyError('Your registration changed. Refresh to see your team.', 409);
    }

    await Notification.create({
      userId: user._id, title: createsTeam ? 'Team created' : 'Team joined',
      message: 'You are part of ' + team.name + ' for ' + event.title + '.',
    }).catch(error => console.error('Team notification:', error));
    return Response.json({ team }, { status: createsTeam ? 201 : 200 });
  } catch (error) {
    console.error('Team:', error);
    return replyError('Could not update your team.', 500);
  }
}
