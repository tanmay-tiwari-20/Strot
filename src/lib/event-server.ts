import { randomBytes } from 'node:crypto';
import { Types } from 'mongoose';
import { Event, Registration } from './models';
import { eventTypes, safeUrl, type EventType, type RegistrationField, type Round } from './events';

export function newCode(bytes = 5) {
  return randomBytes(bytes).toString('hex').toUpperCase();
}

export function slugFrom(value: string, fallback: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || fallback;
}

export function replyError(error: string, status = 400) {
  return Response.json({ error }, { status });
}

export type EventInput = {
  title: string;
  description: string;
  summary?: string;
  banner?: string;
  type: EventType;
  organizationId?: Types.ObjectId;
  location: string;
  isOnline: boolean;
  startDate: Date;
  endDate: Date;
  registrationDeadline?: Date;
  capacity: number;
  teamSize: number;
  requiresApproval: boolean;
  registrationForm: RegistrationField[];
  rounds: (Omit<Round, 'deadline' | 'opensAt'> & { deadline: Date; opensAt?: Date })[];
  tracks: { name: string; description: string }[];
  prizes?: string;
};

function cleanText(value: unknown, max: number) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function getDate(value: unknown) {
  if (typeof value !== 'string' || !value) return;
  const date = new Date(value);
  if (Number.isFinite(date.getTime())) return date;
}

export function readEventInput(body: Record<string, unknown>): EventInput | string {
  const title = cleanText(body.title, 120);
  const description = cleanText(body.description, 20000);
  const type = cleanText(body.type, 30);
  const location = cleanText(body.location, 250) || (body.isOnline === true ? 'Online' : '');
  const startDate = getDate(body.startDate);
  const endDate = getDate(body.endDate);
  const registrationDeadline = getDate(body.registrationDeadline);
  const banner = safeUrl(body.banner);
  const capacity = Number(body.capacity ?? 100);
  const teamSize = Number(body.teamSize ?? 4);
  if (!title || !description || !location || !Object.hasOwn(eventTypes, type)) return 'Enter a title, event type, description, and location.';
  if (!startDate || !endDate || endDate <= startDate) return 'The event must end after it starts.';
  if (body.registrationDeadline && (!registrationDeadline || registrationDeadline > endDate)) return 'Registration must close by the event end.';
  if (body.banner && !banner) return 'Use an HTTP or HTTPS cover image URL.';
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 100000) return 'Capacity must be between 1 and 100,000.';
  if (!Number.isInteger(teamSize) || teamSize < 1 || teamSize > 20) return 'Team size must be between 1 and 20.';
  if (body.organizationId && (typeof body.organizationId !== 'string' || !Types.ObjectId.isValid(body.organizationId))) return 'Choose a valid community calendar.';

  const registrationForm: RegistrationField[] = [];
  const fields = ['text', 'textarea', 'checkbox', 'url'] as const;
  for (const field of (Array.isArray(body.registrationForm) ? body.registrationForm.slice(0, 20) : [])) {
    const label = cleanText(field?.label, 120);
    if (!label || label.startsWith('$') || label.includes('.') || ['__proto__', 'prototype', 'constructor'].includes(label)
      || !fields.includes(field?.type) || registrationForm.some(item => item.label === label)) {
      return 'Each registration question needs a unique label and a valid response type.';
    }
    registrationForm.push({ label, type: field.type, required: field.required === true });
  }

  const rounds: EventInput['rounds'] = [];
  for (const round of (Array.isArray(body.rounds) ? body.rounds.slice(0, 20) : [])) {
    const id = cleanText(round?.id, 64);
    const name = cleanText(round?.name, 120);
    const deadline = getDate(round?.deadline);
    const opensAt = getDate(round?.opensAt);
    if (!id || !name || !deadline || deadline < startDate || deadline > endDate
      || (round?.opensAt && (!opensAt || opensAt >= deadline))
      || rounds.some(item => item.id === id)) return 'Each schedule item needs a unique name and a deadline within the event.';
    rounds.push({ id, name, deadline, opensAt, description: cleanText(round.description, 1600), acceptsSubmissions: round.acceptsSubmissions !== false });
  }
  const tracks: EventInput['tracks'] = [];
  for (const track of (Array.isArray(body.tracks) ? body.tracks.slice(0, 12) : [])) {
    const name = cleanText(track?.name, 120);
    if (!name || tracks.some(item => item.name === name)) return 'Give every track a unique name.';
    tracks.push({ name, description: cleanText(track?.description, 1600) });
  }

  return {
    title, description, summary: cleanText(body.summary, 220), type: type as EventType, location, startDate, endDate,
    organizationId: body.organizationId ? new Types.ObjectId(body.organizationId as string) : undefined,
    isOnline: body.isOnline === true, banner, registrationDeadline, capacity, teamSize,
    requiresApproval: body.requiresApproval === true, registrationForm, rounds, tracks, prizes: cleanText(body.prizes, 1500),
  };
}

export async function registrationCounts(eventIds: Types.ObjectId[]) {
  if (!eventIds.length) return new Map<string, number>();
  const rows = await Registration.aggregate<{ _id: Types.ObjectId; count: number }>([
    { $match: { eventId: { $in: eventIds }, status: 'approved' } },
    { $group: { _id: '$eventId', count: { $sum: 1 } } },
  ]);
  return new Map(rows.map(row => [String(row._id), row.count]));
}

export async function trackEventVisit(eventId: Types.ObjectId, referral?: string | null) {
  await Event.updateOne({ _id: eventId }, { $inc: { views: 1 } });
  if (referral && /^[A-Z0-9]{10}$/.test(referral)) {
    await Event.updateOne({ _id: eventId, 'referrals.code': referral }, { $inc: { 'referrals.$.visits': 1 } });
  }
}
