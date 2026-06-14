'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Globe, Users, Calendar, MapPin, ArrowRight } from 'lucide-react';

export default function OrgProfilePage() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [following, setFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [followLoading, setFollowLoading] = useState(false);

  useEffect(() => {
    fetchOrgProfile();
  }, [slug]);

  const fetchOrgProfile = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/orgs/by-slug/${slug}`);
      if (!res.ok) {
        throw new Error('Organization not found');
      }
      const json = await res.json();
      setData(json);
      setFollowing(json.isFollowing);
      setFollowerCount(json.stats.followerCount);
    } catch (e) {
      console.error(e);
      router.push('/events');
    } finally {
      setLoading(false);
    }
  };

  const handleFollow = async () => {
    if (!data) return;
    try {
      setFollowLoading(true);
      const res = await fetch(`/api/orgs/${data.org._id}/follow`, {
        method: 'POST',
      });
      const result = await res.json();
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      if (res.ok) {
        setFollowing(result.isFollowing);
        setFollowerCount(result.followerCount);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setFollowLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1rem' }}>
        <div className="spinner" style={{ width: '40px', height: '40px' }} />
        <span style={{ fontSize: '0.9rem', color: 'var(--muted)' }}>Retrieving organization...</span>
      </div>
    );
  }

  const { org, events, stats } = data;

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div style={{ flexGrow: 1, paddingBottom: '6rem' }}>
      {/* Top Organization Header */}
      <section style={{
        padding: '5rem 0 3.5rem 0',
        backgroundColor: 'var(--surface)',
        borderBottom: '1px solid var(--border)',
      }}>
        <div className="container">
          <div style={{ display: 'flex', gap: '2.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
            {/* Logo */}
            {org.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={org.logo}
                alt={org.name}
                style={{ width: '100px', height: '100px', borderRadius: '12px', objectFit: 'cover', border: '1px solid var(--border)' }}
              />
            )}
            
            {/* Info */}
            <div style={{ flexGrow: 1, minWidth: '300px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <h1 style={{ fontSize: 'clamp(1.8rem, 5vw, 2.5rem)', fontWeight: 820, letterSpacing: '-0.04em' }}>{org.name}</h1>

                <button
                  onClick={handleFollow}
                  disabled={followLoading}
                  className={`btn ${following ? 'btn-secondary' : 'btn-primary'}`}
                  style={{ fontSize: '0.85rem', padding: '0.5rem 1.5rem' }}
                >
                  {following ? 'Following' : 'Follow'}
                </button>
              </div>

              <p style={{ color: 'var(--muted)', marginTop: '0.75rem', fontSize: '1rem', maxWidth: '650px' }}>{org.description}</p>

              {/* Social Links & Web links */}
              <div style={{ display: 'flex', gap: '1.25rem', marginTop: '1.25rem', color: 'var(--muted)', fontSize: '0.85rem' }}>
                {org.website && (
                  <a href={org.website} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }} className="nav-link">
                    <Globe size={14} /> Website
                  </a>
                )}
                {org.socialLinks?.twitter && (
                  <a href={`https://twitter.com/${org.socialLinks.twitter}`} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }} className="nav-link">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-twitter"><path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"/></svg> Twitter
                  </a>
                )}
                {org.socialLinks?.github && (
                  <a href={`https://github.com/${org.socialLinks.github}`} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }} className="nav-link">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-github"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/></svg> GitHub
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Cards Row */}
      <section style={{ paddingTop: '2.5rem' }}>
        <div className="container">
          <div className="stats-grid">
            <div className="stat-card">
              <span className="stat-label">Total Events</span>
              <div className="stat-value">{stats.eventCount}</div>
            </div>
            <div className="stat-card">
              <span className="stat-label">Followers</span>
              <div className="stat-value">{followerCount}</div>
            </div>
            <div className="stat-card">
              <span className="stat-label">Active Members</span>
              <div className="stat-value">{stats.memberCount}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Events hosted */}
      <section style={{ paddingTop: '2.5rem' }}>
        <div className="container">
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.5rem' }}>Events hosted by {org.name}</h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--muted)', marginBottom: '2rem' }}>Browse upcoming meetups, workshops, and hackathons hosted by this community.</p>

          {events.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem 0', border: '1px dashed var(--border)', borderRadius: '8px' }}>
              <p style={{ fontSize: '0.9rem', color: 'var(--muted)' }}>No events listed yet.</p>
            </div>
          ) : (
            <div className="event-grid">
              {events.map((event: any, idx: number) => (
                <motion.div
                  key={event._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.05 }}
                >
                  <Link href={`/events/${event.slug}`} className="event-card">
                    <div className="event-banner-wrapper">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={event.banner} alt={event.title} className="event-banner-img" />
                    </div>
                    <div className="event-card-content">
                      <div className="event-card-meta">
                        <span className={`badge badge-${event.type}`}>{event.type}</span>
                        <span style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                          <Users size={12} /> {event.capacity} Max
                        </span>
                      </div>
                      <h3 className="event-card-title">{event.title}</h3>
                      <div className="event-card-footer" style={{ marginTop: 'auto' }}>
                        <div className="event-card-date">
                          <Calendar size={14} />
                          <span>{formatDate(event.startDate)}</span>
                        </div>
                        <div className="event-card-location">
                          <MapPin size={14} />
                          <span>{event.isOnline ? 'Virtual' : 'In-person'}</span>
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
