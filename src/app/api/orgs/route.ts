import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import { Organization } from '@/lib/models';
import { getCurrentUser } from '@/lib/auth';

function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w ]+/g, '')
    .replace(/ +/g, '-');
}

export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    const orgs = await Organization.find({}).sort({ name: 1 });
    return NextResponse.json({ orgs }, { status: 200 });
  } catch (error: any) {
    console.error('Fetch organizations error:', error);
    return NextResponse.json({ error: 'Failed to fetch organizations' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'organizer') {
      return NextResponse.json({ error: 'Unauthorized. Organizers only.' }, { status: 403 });
    }

    await dbConnect();
    const { name, description, website, twitter, github, logo } = await req.json();

    if (!name) {
      return NextResponse.json({ error: 'Organization name is required.' }, { status: 400 });
    }

    const baseSlug = generateSlug(name);
    let slug = baseSlug;
    let counter = 1;
    while (await Organization.findOne({ slug })) {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    const org = await Organization.create({
      name,
      slug,
      logo: logo || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&h=150&fit=crop&q=80',
      description: description || '',
      website: website || '',
      socialLinks: {
        twitter: twitter || '',
        github: github || '',
      },
      members: [user._id],
      followers: [user._id],
      createdAt: new Date(),
    });

    return NextResponse.json({ message: 'Organization created successfully', org }, { status: 201 });
  } catch (error: any) {
    console.error('Create organization error:', error);
    return NextResponse.json({ error: error.message || 'Failed to create organization' }, { status: 500 });
  }
}
