import mongoose, { Schema, Document, Model } from 'mongoose';

// User Schema
export interface IUser extends Document {
  name: string;
  email: string;
  password?: string; // Hashed password for simple auth
  image?: string;
  role: 'organizer' | 'user';
  canReviewEvents?: boolean;
  bio?: string;
  socialLinks?: {
    twitter?: string;
    github?: string;
    website?: string;
  };
  createdAt: Date;
}

const UserSchema = new Schema<IUser>({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String },
  image: { type: String, default: '' },
  role: { type: String, enum: ['organizer', 'user'], default: 'user' },
  canReviewEvents: Boolean,
  bio: { type: String, default: '' },
  socialLinks: {
    twitter: { type: String, default: '' },
    github: { type: String, default: '' },
    website: { type: String, default: '' },
  },
  createdAt: { type: Date, default: Date.now },
});

// Organization Schema
export interface IOrganization extends Document {
  name: string;
  slug: string;
  logo?: string;
  description?: string;
  website?: string;
  socialLinks?: {
    twitter?: string;
    github?: string;
  };
  followers: mongoose.Types.ObjectId[];
  members: mongoose.Types.ObjectId[];
  ownerId?: mongoose.Types.ObjectId;
  admins?: mongoose.Types.ObjectId[];
  createdAt: Date;
}

const OrganizationSchema = new Schema<IOrganization>({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  logo: { type: String, default: '' },
  description: { type: String, default: '' },
  website: { type: String, default: '' },
  socialLinks: {
    twitter: { type: String, default: '' },
    github: { type: String, default: '' },
  },
  followers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  members: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  ownerId: { type: Schema.Types.ObjectId, ref: 'User' },
  admins: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  createdAt: { type: Date, default: Date.now },
});

// Custom registration field schema
interface IRegistrationField {
  label: string;
  type: 'text' | 'textarea' | 'checkbox' | 'url';
  required: boolean;
}

// Custom round schema for hackathons
interface IRound {
  id: string;
  name: string;
  description: string;
  deadline: Date;
  opensAt?: Date;
  acceptsSubmissions?: boolean;
}

// Event Schema
export interface IEvent extends Document {
  title: string;
  slug: string;
  description: string;
  banner?: string;
  summary?: string;
  tracks?: { name: string; description: string }[];
  prizes?: string;
  registrationDeadline?: Date;
  requiresApproval?: boolean;
  teamSize?: number;
  reviewNote?: string;
  resultsPublishedAt?: Date | null;
  certificatesIssuedAt?: Date;
  winnerIds?: mongoose.Types.ObjectId[];
  referrals?: { code: string; label: string; visits: number }[];
  views?: number;
  type: 'meetup' | 'hackathon' | 'ctf' | 'workshop' | 'webinar' | 'conference';
  organizerId: mongoose.Types.ObjectId;
  organizationId?: mongoose.Types.ObjectId;
  startDate: Date;
  endDate: Date;
  location: string;
  isOnline: boolean;
  capacity: number;
  registrationForm: IRegistrationField[];
  rounds: IRound[];
  status: 'draft' | 'review' | 'published' | 'completed';
  createdAt: Date;
}

const EventSchema = new Schema<IEvent>({
  title: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  description: { type: String, required: true },
  banner: { type: String, default: '' },
  summary: String,
  tracks: [{ name: { type: String, required: true }, description: String }],
  prizes: String,
  registrationDeadline: Date,
  requiresApproval: Boolean,
  teamSize: Number,
  reviewNote: String,
  resultsPublishedAt: Date,
  certificatesIssuedAt: Date,
  winnerIds: [{ type: Schema.Types.ObjectId, ref: 'Submission' }],
  referrals: [{ code: String, label: String, visits: { type: Number, default: 0 } }],
  views: Number,
  type: {
    type: String,
    enum: ['meetup', 'hackathon', 'ctf', 'workshop', 'webinar', 'conference'],
    required: true,
  },
  organizerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization' },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  location: { type: String, required: true },
  isOnline: { type: Boolean, default: false },
  capacity: { type: Number, default: 100 },
  registrationForm: [
    {
      label: { type: String, required: true },
      type: { type: String, enum: ['text', 'textarea', 'checkbox', 'url'], required: true },
      required: { type: Boolean, default: false },
    },
  ],
  rounds: [
    {
      id: { type: String, required: true },
      name: { type: String, required: true },
      description: { type: String, default: '' },
      deadline: { type: Date, required: true },
      opensAt: Date,
      acceptsSubmissions: Boolean,
    },
  ],
  status: {
    type: String,
    enum: ['draft', 'review', 'published', 'completed'],
    default: 'published',
  },
  createdAt: { type: Date, default: Date.now },
});

// Registration Schema
export interface IRegistration extends Document {
  eventId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  teamId?: mongoose.Types.ObjectId;
  status: 'pending' | 'approved' | 'rejected';
  responses: Map<string, string>;
  track?: string;
  entryCode?: string;
  checkedInAt?: Date;
  referralCode?: string;
  createdAt: Date;
}

const RegistrationSchema = new Schema<IRegistration>({
  eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  teamId: { type: Schema.Types.ObjectId, ref: 'Team' },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'approved' }, // Meetups default approved, hackathons can require approval
  responses: { type: Map, of: String },
  track: String,
  entryCode: String,
  checkedInAt: Date,
  referralCode: String,
  createdAt: { type: Date, default: Date.now },
});

// Team Schema
export interface ITeam extends Document {
  name: string;
  eventId: mongoose.Types.ObjectId;
  leaderId: mongoose.Types.ObjectId;
  inviteCode?: string;
  members: mongoose.Types.ObjectId[];
  createdAt: Date;
}

const TeamSchema = new Schema<ITeam>({
  name: { type: String, required: true },
  eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
  leaderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  inviteCode: String,
  members: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  createdAt: { type: Date, default: Date.now },
});

// Submission Schema
export interface ISubmission extends Document {
  eventId: mongoose.Types.ObjectId;
  teamId: mongoose.Types.ObjectId;
  roundId: string;
  githubUrl?: string;
  demoUrl?: string;
  files: string[];
  score?: number;
  feedback?: string;
  createdAt: Date;
}

const SubmissionSchema = new Schema<ISubmission>({
  eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
  teamId: { type: Schema.Types.ObjectId, ref: 'Team', required: true },
  roundId: { type: String, required: true },
  githubUrl: { type: String, default: '' },
  demoUrl: { type: String, default: '' },
  files: [{ type: String }],
  score: { type: Number, default: 0 },
  feedback: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

// Announcement Schema
export interface IAnnouncement extends Document {
  eventId: mongoose.Types.ObjectId;
  title: string;
  content: string;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
}

const AnnouncementSchema = new Schema<IAnnouncement>({
  eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
  title: { type: String, required: true },
  content: { type: String, required: true },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now },
});

// Notification Schema
export interface INotification extends Document {
  userId: mongoose.Types.ObjectId;
  title: string;
  message: string;
  read: boolean;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

// Export compilation models safely for hot reloading
export const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
export const Organization: Model<IOrganization> = mongoose.models.Organization || mongoose.model<IOrganization>('Organization', OrganizationSchema);
export const Event: Model<IEvent> = mongoose.models.Event || mongoose.model<IEvent>('Event', EventSchema);
export const Registration: Model<IRegistration> = mongoose.models.Registration || mongoose.model<IRegistration>('Registration', RegistrationSchema);
export const Team: Model<ITeam> = mongoose.models.Team || mongoose.model<ITeam>('Team', TeamSchema);
export const Submission: Model<ISubmission> = mongoose.models.Submission || mongoose.model<ISubmission>('Submission', SubmissionSchema);
export const Announcement: Model<IAnnouncement> = mongoose.models.Announcement || mongoose.model<IAnnouncement>('Announcement', AnnouncementSchema);
export const Notification: Model<INotification> = mongoose.models.Notification || mongoose.model<INotification>('Notification', NotificationSchema);
