export const eventTypes = {
  hackathon: 'Hackathon',
  meetup: 'Meetup',
  workshop: 'Workshop',
  ctf: 'CTF',
  webinar: 'Webinar',
  conference: 'Conference',
} as const;

export type EventType = keyof typeof eventTypes;
export type EventStatus = 'draft' | 'review' | 'published' | 'completed';
export type RegistrationStatus = 'pending' | 'approved' | 'rejected';

export type Round = {
  id: string;
  name: string;
  description: string;
  deadline: string;
  opensAt?: string;
  acceptsSubmissions?: boolean;
};
export type RegistrationField = {
  label: string;
  type: 'text' | 'textarea' | 'checkbox' | 'url';
  required: boolean;
};
export type Calendar = {
  _id: string;
  name: string;
  slug: string;
  logo?: string;
  description?: string;
  website?: string;
  followerCount?: number;
};
export type EventSummary = {
  _id: string;
  title: string;
  slug: string;
  type: EventType;
  summary?: string;
  description: string;
  banner?: string;
  status: EventStatus;
  startDate: string;
  endDate: string;
  registrationDeadline?: string;
  location: string;
  isOnline: boolean;
  teamSize?: number;
  capacity: number;
  registrationCount?: number;
  requiresApproval?: boolean;
  rounds: Round[];
  registrationForm: RegistrationField[];
  tracks?: { name: string; description: string }[];
  prizes?: string;
  organizerId?: { name: string };
  organizationId?: Calendar;
  reviewNote?: string;
  views?: number;
  certificatesIssuedAt?: string;
  resultsPublishedAt?: string | null;
  winnerIds?: string[];
  referrals?: { code: string; label: string; visits: number }[];
};
export type Member = { _id: string; name: string; email?: string };
export type Team = { _id: string; name: string; inviteCode?: string; members: Member[] };
export type Registration = {
  _id: string;
  status: RegistrationStatus;
  track?: string;
  entryCode?: string;
  checkedInAt?: string;
  referralCode?: string;
  responses?: Record<string, string>;
};
export type Submission = {
  _id: string;
  roundId: string;
  githubUrl?: string;
  demoUrl?: string;
  feedback?: string;
  score?: number;
  teamId?: { name: string; members?: Member[] };
};
export type Announcement = { _id: string; title: string; content: string; createdAt: string };
export type EventDetails = {
  event: EventSummary;
  viewer: { name: string; email: string } | null;
  userRegistration: Registration | null;
  userTeam: Team | null;
  submissions: Submission[];
  ownSubmissions: Submission[];
  announcements: Announcement[];
  canManage: boolean;
};

type EventWindow = {
  status: EventStatus;
  startDate: string | Date;
  endDate: string | Date;
  registrationDeadline?: string | Date;
};

export const publicStatuses = ['published', 'completed'] as const;
export const isPublicEvent = (status: EventStatus) => status === 'published' || status === 'completed';
export const isCompetition = (type: EventType) => type === 'hackathon' || type === 'ctf';

export function eventPhase(event: EventWindow, now = Date.now()) {
  if (!isPublicEvent(event.status)) return event.status;
  if (event.status === 'completed' || new Date(event.endDate).getTime() <= now) return 'past';
  return new Date(event.startDate).getTime() <= now ? 'live' : 'upcoming';
}

export function registrationOpen(
  event: EventWindow & { capacity?: number; registrationCount?: number },
  now = Date.now()
) {
  return event.status === 'published' && eventPhase(event, now) !== 'past'
    && new Date(event.registrationDeadline || event.endDate).getTime() > now
    && (!event.capacity || (event.registrationCount ?? 0) < event.capacity);
}

export function submissionOpen(round: { opensAt?: string | Date; deadline: string | Date; acceptsSubmissions?: boolean }, now = Date.now()) {
  return round.acceptsSubmissions !== false && new Date(round.deadline).getTime() > now
    && (!round.opensAt || new Date(round.opensAt).getTime() <= now);
}

export function dateLabel(date: string | Date, includeTime = false) {
  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    ...(includeTime && { timeStyle: 'short' }),
  }).format(new Date(date));
}

export function eventDates(event: Pick<EventSummary, 'startDate' | 'endDate'>) {
  const start = new Date(event.startDate);
  const end = new Date(event.endDate);
  return start.toDateString() === end.toDateString() ? dateLabel(start) : dateLabel(start) + ' – ' + dateLabel(end);
}

export function eventSummary(event: Pick<EventSummary, 'description' | 'summary'>) {
  return event.summary || event.description.replace(/[*#]/g, '').split('\n').find(line => line.trim())?.slice(0, 180) || '';
}

export function safeUrl(value: unknown) {
  if (typeof value !== 'string' || !value.trim()) return '';
  try {
    const parsed = new URL(value);
    return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : '';
  } catch {
    return '';
  }
}

export function signInPath(destination: string) {
  return '/login?redirect=' + encodeURIComponent(destination);
}

export function safeDestination(value: string | undefined, fallback: string) {
  return value?.startsWith('/') && !value.startsWith('//') && !value.includes('\\') ? value : fallback;
}
