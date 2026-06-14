'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Calendar, MapPin, Search, Sparkles, ArrowRight, Globe, Users } from 'lucide-react';

export default function Home() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('all');

  const categories = [
    { value: 'all', label: 'All Events' },
    { value: 'meetup', label: 'Meetups' },
    { value: 'hackathon', label: 'Hackathons' },
    { value: 'workshop', label: 'Workshops' },
    { value: 'ctf', label: 'CTFs' },
    { value: 'webinar', label: 'Webinars' },
  ];

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/events');
      const data = await res.json();
      if (data.events) setEvents(data.events);
    } catch (e) {
      console.error('Error fetching events:', e);
    } finally {
      setLoading(false);
    }
  };

  const filteredEvents = events.filter((event) => {
    const matchesSearch =
      event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      event.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      event.location.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = selectedType === 'all' || event.type === selectedType;
    return matchesSearch && matchesType;
  });

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      weekday: 'short',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  return (
    <div style={{ flexGrow: 1, paddingBottom: '5rem' }}>
      {/* Hero */}
      <section className="hero luma-glow-bg">
        <div className="container" style={{ maxWidth: '820px' }}>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="hero-eyebrow"
          >
            <Sparkles size={13} style={{ color: 'var(--brand)' }} /> The operating system for tech communities
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.08 }}
            className="hero-title"
          >
            Host. <span className="text-gradient">Gather.</span> Build.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.16 }}
            className="hero-sub"
          >
            Strot is where developer communities run meetups, hackathons, and workshops —
            discovery, registration, teams, and announcements in one place.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.24 }}
            className="hero-actions"
          >
            <Link href="/dashboard" className="btn btn-primary btn-lg">
              Create Event <ArrowRight size={16} />
            </Link>
            <Link href="/events" className="btn btn-secondary btn-lg">
              Explore Events
            </Link>
          </motion.div>

          {/* Trust strip */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.36 }}
            style={{
              display: 'flex', justifyContent: 'center', flexWrap: 'wrap',
              gap: '2.5rem', marginTop: '3.5rem',
              color: 'var(--muted)', fontSize: '0.85rem',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Calendar size={15} style={{ color: 'var(--brand)' }} /> {events.length || '—'} live events
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Users size={15} style={{ color: 'var(--brand)' }} /> Built for college & dev communities
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Globe size={15} style={{ color: 'var(--brand)' }} /> Online & in-person
            </span>
          </motion.div>
        </div>
      </section>

      {/* Directory */}
      <section style={{ paddingTop: '3rem' }}>
        <div className="container">
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            flexWrap: 'wrap', gap: '1rem', paddingBottom: '1.75rem', marginBottom: '2rem',
            borderBottom: '1px solid var(--border)',
          }}>
            <div className="pill-row">
              {categories.map((cat) => (
                <button
                  key={cat.value}
                  onClick={() => setSelectedType(cat.value)}
                  className={`pill ${selectedType === cat.value ? 'active' : ''}`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div style={{ position: 'relative', width: '100%', maxWidth: '300px' }}>
              <Search size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
              <input
                type="text"
                placeholder="Search events..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="form-control"
                style={{ paddingLeft: '2.5rem', borderRadius: '9999px', height: '42px', fontSize: '0.85rem' }}
              />
            </div>
          </div>

          <div className="section-head">
            <h2 className="section-title">
              {selectedType === 'all' ? 'All Events' : categories.find((c) => c.value === selectedType)?.label}
            </h2>
            <p className="section-sub">Explore developer meetups, coding hackathons, and security CTFs.</p>
          </div>

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '220px', gap: '1rem' }}>
              <div className="spinner" />
              <span style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>Loading events...</span>
            </div>
          ) : filteredEvents.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '5rem 1rem', border: '1px dashed var(--border-strong)', borderRadius: '18px', background: 'var(--fill)' }}>
              <Calendar size={40} style={{ color: 'var(--muted)', marginBottom: '1rem' }} />
              <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>No events found</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>Try resetting the filters or check back later.</p>
              {events.length === 0 && (
                <Link href="/api/seed?force=true" className="btn btn-secondary btn-sm mt-4">
                  Seed Database with Demo Data
                </Link>
              )}
            </div>
          ) : (
            <div className="event-grid">
              {filteredEvents.map((event, idx) => (
                <motion.div
                  key={event._id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: Math.min(idx * 0.05, 0.3) }}
                >
                  <Link href={`/events/${event.slug}`} className="event-card">
                    <div className="event-banner-wrapper">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={event.banner} alt={event.title} className="event-banner-img" />
                    </div>
                    <div className="event-card-content">
                      <div className="event-card-meta">
                        <span className={`badge badge-${event.type}`}>{event.type}</span>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {event.organizationId ? event.organizationId.name : `By ${event.organizerId?.name}`}
                        </span>
                      </div>
                      <h3 className="event-card-title">{event.title}</h3>
                      <div className="event-card-organizer" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem' }}>
                        <span>{event.isOnline ? 'Online' : event.location.split(',')[0]}</span>
                      </div>
                      <div className="event-card-footer">
                        <div className="event-card-date">
                          <Calendar size={14} />
                          <span>{formatDate(event.startDate)}</span>
                        </div>
                        <div className="event-card-location">
                          <MapPin size={14} />
                          <span>{event.isOnline ? 'Virtual' : 'Physical'}</span>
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
