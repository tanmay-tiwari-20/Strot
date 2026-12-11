import Link from 'next/link';
import { Empty } from '@/components/Interface';

export default function NotFound() {
  return <div className="shell section">
    <Empty title="This page is unavailable" action={<Link href="/events" className="button button-primary">Browse events</Link>}>Explore what’s coming up on Strot.</Empty>
  </div>;
}
