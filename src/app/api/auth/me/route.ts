import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  return Response.json({
    user: user ? { _id: String(user._id), name: user.name, email: user.email, role: user.role, canReviewEvents: !!user.canReviewEvents } : null,
  });
}
