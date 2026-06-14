'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Calendar, MapPin, Search, Grid, List, Globe, Navigation } from 'lucide-react';

export default function EventsDirectory() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedFormat, setSelectedFormat] = useState('all'); // all, online, in-person
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/events');
      const data = await res.json();
      if (data.events) {
        setEvents(data.events);
      }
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

    const matchesFormat =
      selectedFormat === 'all' ||
      (selectedFormat === 'online' && event.isOnline) ||
      (selectedFormat === 'in-person' && !event.isOnline);

    return matchesSearch && matchesType && matchesFormat;
  });

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div className="container" style={{ paddingTop: '3rem', paddingBottom: '5rem', flexGrow: 1 }}>
      <div style={{ marginBottom: '2.5rem' }}>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 850, letterSpacing: '-0.04em' }}>Explore Events</h1>
        <p style={{ color: 'var(--muted)', marginTop: '0.5rem' }}>Find hacker hangouts, web workshops, and community meetups near you.</p>
      </div>

      <div className="events-layout">
        {/* Sidebar Filters */}
        <aside className="events-sidebar">
          <div>
            <h3 style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--muted)', letterSpacing: '0.08em', marginBottom: '1rem', fontWeight: 700 }}>Category</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
              {['all', 'meetup', 'hackathon', 'ctf', 'workshop', 'webinar', 'conference'].map((t) => (
                <button
                  key={t}
                  onClick={() => setSelectedType(t)}
                  style={{
                    textAlign: 'left',
                    padding: '0.5rem 0.75rem',
                    borderRadius: '10px',
                    fontSize: '0.875rem',
                    backgroundColor: selectedType === t ? 'var(--accent-soft)' : 'transparent',
                    color: selectedType === t ? 'var(--brand)' : 'var(--muted)',
                    fontWeight: selectedType === t ? 600 : 400,
                    transition: 'all 0.15s ease',
                    border: selectedType === t ? '1px solid rgba(59, 91, 255, 0.25)' : '1px solid transparent',
                  }}
                >
                  <span style={{ textTransform: 'capitalize' }}>{t === 'all' ? 'All Types' : `${t}s`}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--muted)', letterSpacing: '0.08em', marginBottom: '1rem', fontWeight: 700 }}>Format</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
              {[
                { value: 'all', label: 'All Formats' },
                { value: 'online', label: 'Online / Virtual' },
                { value: 'in-person', label: 'In Person' },
              ].map((f) => (
                <button
                  key={f.value}
                  onClick={() => setSelectedFormat(f.value)}
                  style={{
                    textAlign: 'left',
                    padding: '0.5rem 0.75rem',
                    borderRadius: '10px',
                    fontSize: '0.875rem',
                    backgroundColor: selectedFormat === f.value ? 'var(--accent-soft)' : 'transparent',
                    color: selectedFormat === f.value ? 'var(--brand)' : 'var(--muted)',
                    fontWeight: selectedFormat === f.value ? 600 : 400,
                    transition: 'all 0.15s ease',
                    border: selectedFormat === f.value ? '1px solid rgba(59, 91, 255, 0.25)' : '1px solid transparent',
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main>
          {/* Toolbar */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            padding: '0.75rem 1rem',
            borderRadius: '14px',
            marginBottom: '2rem',
            flexWrap: 'wrap',
            gap: '1rem',
            boxShadow: 'var(--shadow-sm)'
          }}>
            <div style={{ position: 'relative', flexGrow: 1, maxWidth: '400px' }}>
              <Search size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
              <input
                type="text"
                placeholder="Search by title, location or keywords..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="form-control"
                style={{ paddingLeft: '2.5rem', width: '100%', height: '38px', fontSize: '0.85rem', borderRadius: '9999px' }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <button
                onClick={() => setViewMode('grid')}
                style={{
                  padding: '0.45rem',
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: viewMode === 'grid' ? 'var(--accent-soft)' : 'transparent',
                  color: viewMode === 'grid' ? 'var(--brand)' : 'var(--muted)',
                  border: viewMode === 'grid' ? '1px solid rgba(59, 91, 255, 0.25)' : '1px solid transparent',
                  transition: 'all 0.15s ease',
                }}
              >
                <Grid size={16} />
              </button>
              <button
                onClick={() => setViewMode('list')}
                style={{
                  padding: '0.45rem',
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: viewMode === 'list' ? 'var(--accent-soft)' : 'transparent',
                  color: viewMode === 'list' ? 'var(--brand)' : 'var(--muted)',
                  border: viewMode === 'list' ? '1px solid rgba(59, 91, 255, 0.25)' : '1px solid transparent',
                  transition: 'all 0.15s ease',
                }}
              >
                <List size={16} />
              </button>
            </div>
          </div>

          {/* Results Grid/List */}
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '300px', gap: '1rem' }}>
              <div className="spinner" />
              <span style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>Retrieving directory...</span>
            </div>
          ) : filteredEvents.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '5rem 0', border: '1px dashed var(--border-strong)', borderRadius: '16px', background: 'var(--fill)' }}>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>No matching events</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>Try adjusting your filters or search criteria.</p>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="event-grid">
              {filteredEvents.map((event, idx) => (
                <motion.div
                  key={event._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: Math.min(idx * 0.04, 0.2) }}
                >
                  <Link href={`/events/${event.slug}`} className="event-card" style={{ opacity: 1 }}>
                    <div className="event-banner-wrapper">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={event.banner} alt={event.title} className="event-banner-img" />
                    </div>
                    <div className="event-card-content">
                      <div className="event-card-meta">
                        <span className={`badge badge-${event.type}`}>{event.type}</span>
                        <span>{event.organizationId ? event.organizationId.name : 'Personal'}</span>
                      </div>
                      <h3 className="event-card-title">{event.title}</h3>
                      <div className="event-card-organizer" style={{ display: 'flex', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--muted)' }}>
                        {event.isOnline ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}><Globe size={12} /> Online</span>
                        ) : (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}><Navigation size={12} /> {event.location.split(',')[0]}</span>
                        )}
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
          ) : (
            // List View
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {filteredEvents.map((event, idx) => (
                <motion.div
                  key={event._id}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: Math.min(idx * 0.04, 0.2) }}
                >
                  <Link href={`/events/${event.slug}`} style={{
                    display: 'flex',
                    background: 'var(--card)',
                    border: '1px solid var(--border)',
                    borderRadius: '16px',
                    overflow: 'hidden',
                    transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                    boxShadow: 'var(--shadow-sm)',
                    opacity: 1,
                  }} className="event-list-item-hover">
                    <div style={{ width: '200px', height: '120px', flexShrink: 0, backgroundColor: '#EAEEF6' }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={event.banner} alt={event.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                    <div style={{ padding: '1.25rem 1.5rem', flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <h3 style={{ fontSize: '1.1rem', fontWeight: 750 }}>{event.title}</h3>
                          <span className={`badge badge-${event.type}`} style={{ alignSelf: 'flex-start' }}>{event.type}</span>
                        </div>
                        <p style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: '0.25rem' }}>
                          Organized by {event.organizationId ? event.organizationId.name : event.organizerId?.name}
                        </p>
                      </div>

                      <div style={{ display: 'flex', gap: '2rem', fontSize: '0.8rem', color: 'var(--muted)', marginTop: '0.5rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                          <Calendar size={14} />
                          <span>{formatDate(event.startDate)}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                          <MapPin size={14} />
                          <span>{event.isOnline ? 'Online / Virtual' : event.location}</span>
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
              <style jsx>{`
                .event-list-item-hover:hover {
                  border-color: rgba(59, 91, 255, 0.4) !important;
                  transform: translateX(4px);
                  box-shadow: 0 8px 25px rgba(59, 91, 255, 0.12);
                }
                @media (max-width: 560px) {
                  .event-list-item-hover { flex-direction: column; }
                  .event-list-item-hover > div:first-child { width: 100% !important; height: 160px !important; }
                }
              `}</style>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
