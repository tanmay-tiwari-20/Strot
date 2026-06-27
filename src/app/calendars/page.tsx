'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Search, Users, Calendar as CalendarIcon } from 'lucide-react';

export default function CalendarsDirectory() {
  const [orgs, setOrgs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchOrgs();
  }, []);

  const fetchOrgs = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/orgs');
      const data = await res.json();
      if (data.orgs) setOrgs(data.orgs);
    } catch (e) {
      console.error('Error fetching calendars:', e);
    } finally {
      setLoading(false);
    }
  };

  const filtered = orgs.filter((org) => {
    const q = searchTerm.toLowerCase();
    return (
      org.name.toLowerCase().includes(q) ||
      (org.description || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="container" style={{ paddingTop: '2.5rem', paddingBottom: '5rem', flexGrow: 1 }}>
      <div style={{ marginBottom: '1.75rem' }}>
        <h1 style={{ fontSize: '2.2rem', fontWeight: 800, letterSpacing: '-0.04em' }}>Discover Calendars</h1>
        <p style={{ color: 'var(--muted)', marginTop: '0.35rem', fontSize: '0.95rem', maxWidth: '560px' }}>
          Browse community calendars, follow the ones you love, and stay updated on every meetup,
          hackathon, and workshop they host.
        </p>
      </div>

      {/* Search */}
      <div className="discover-search" style={{ marginBottom: '2.25rem' }}>
        <Search size={17} />
        <input
          type="text"
          placeholder="Search calendars by name or topic..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="form-control"
        />
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '240px', gap: '1rem' }}>
          <div className="spinner" />
          <span style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>Loading calendars...</span>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem 1rem', border: '1px dashed var(--border)', borderRadius: '12px', background: 'var(--fill)' }}>
          <CalendarIcon size={36} style={{ color: 'var(--muted)', marginBottom: '0.75rem' }} />
          <h3 style={{ fontSize: '1rem', marginBottom: '0.25rem' }}>No calendars found</h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
            {searchTerm ? 'Try a different search term.' : 'Calendars created by organizers will appear here.'}
          </p>
        </div>
      ) : (
        <div className="calendar-card-grid">
          {filtered.map((org, idx) => (
            <motion.div
              key={org._id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: Math.min(idx * 0.04, 0.3) }}
            >
              <Link href={`/calendars/${org.slug}`} className="calendar-card">
                <div className="calendar-card-cover" style={{ backgroundImage: org.coverImage ? `url(${org.coverImage})` : undefined, backgroundSize: 'cover', backgroundPosition: 'center' }} />
                <div className="calendar-card-body">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={org.logo} alt={org.name} className="calendar-card-avatar" />
                  <h3 className="calendar-card-name">{org.name}</h3>
                  <p className="calendar-card-desc">{org.description || 'A community calendar on Strot.'}</p>
                  <div className="calendar-card-footer">
                    <span className="calendar-card-meta">
                      <Users size={13} /> {org.followers?.length || 0} followers
                    </span>
                    <span className="btn btn-secondary btn-sm">View calendar</span>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
