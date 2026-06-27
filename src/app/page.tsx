'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Calendar, MapPin, Search, ArrowRight, Users, Laptop, Rocket, Wrench, Shield, Video, Mic } from 'lucide-react';

export default function Home() {
  const [events, setEvents] = useState<any[]>([]);
  const [organizations, setOrganizations] = useState<any[]>([]);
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
    fetchOrganizations();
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

  const fetchOrganizations = async () => {
    try {
      const res = await fetch('/api/orgs');
      const data = await res.json();
      if (data.orgs) setOrganizations(data.orgs);
    } catch (e) {
      console.error('Error fetching orgs:', e);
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

  // Group filtered events by calendar day for the Luma-style timeline
  const sortedEvents = [...filteredEvents].sort(
    (a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
  );
  const groupedByDay = sortedEvents.reduce((acc: Record<string, any[]>, event) => {
    const d = new Date(event.startDate);
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    (acc[key] = acc[key] || []).push(event);
    return acc;
  }, {});

  const dayLabel = (dateStr: string) => {
    const d = new Date(dateStr);
    const today = new Date();
    const tomorrow = new Date();
    tomorrow.setDate(today.getDate() + 1);
    const sameDay = (a: Date, b: Date) =>
      a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
    if (sameDay(d, today)) return 'Today';
    if (sameDay(d, tomorrow)) return 'Tomorrow';
    return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
  };

  const featuredCalendars = organizations.slice(0, 6);

  return (
    <div style={{ flexGrow: 1, paddingBottom: '5rem', backgroundColor: 'var(--background)' }}>
      {/* Hero — clean, no glow */}
      <section className="hero">
        <div className="container">
          <div style={{ maxWidth: '700px' }}>
            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="hero-title"
            >
              Community events <br />
              <span className="text-gradient">start here.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="hero-sub"
            >
              Strot is where developer communities run meetups, hackathons, and workshops.
              Set up a calendar, post events, and grow your community — all in one place.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="hero-actions"
            >
              <Link href="/dashboard" className="btn btn-primary btn-lg">
                Create Event
              </Link>
              <Link href="/calendars" className="btn btn-secondary btn-lg">
                Explore Calendars
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Featured Calendars */}
      {featuredCalendars.length > 0 && (
        <section style={{ padding: '2rem 0' }}>
          <div className="container">
            <div className="flex-between section-head" style={{ marginBottom: '0.5rem' }}>
              <div>
                <h2 className="section-title">Featured Calendars</h2>
                <p className="section-sub">Follow community calendars and never miss an event.</p>
              </div>
              <Link href="/calendars" className="nav-link" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontWeight: 600, fontSize: '0.85rem' }}>
                View all <ArrowRight size={14} />
              </Link>
            </div>

            <div className="calendar-card-grid">
              {featuredCalendars.map((org, idx) => (
                <motion.div
                  key={org._id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: Math.min(idx * 0.05, 0.3) }}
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
                        <span className="btn btn-secondary btn-sm">View</span>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Browse by Category */}
      <section style={{ padding: '1.5rem 0' }}>
        <div className="container">
          <div className="section-head">
            <h2 className="section-title">Browse by Category</h2>
            <p className="section-sub">Find the right event type for your learning and network style.</p>
          </div>

          <div className="category-grid">
            {[
              { value: 'meetup', label: 'Meetups', icon: Laptop },
              { value: 'hackathon', label: 'Hackathons', icon: Rocket },
              { value: 'workshop', label: 'Workshops', icon: Wrench },
              { value: 'ctf', label: 'CTFs', icon: Shield },
              { value: 'webinar', label: 'Webinars', icon: Video },
              { value: 'conference', label: 'Conferences', icon: Mic },
            ].map((cat) => (
              <button
                key={cat.value}
                onClick={() => {
                  setSelectedType(cat.value);
                  document.getElementById('events-section')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="category-card"
              >
                <cat.icon size={22} style={{ marginBottom: '0.65rem', color: 'var(--muted)' }} />
                <span className="category-card-name">{cat.label}</span>
                <span className="category-card-count">
                  {events.filter((e) => e.type === cat.value).length} events
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Upcoming events — date-grouped timeline */}
      <section id="events-section" style={{ paddingTop: '2.5rem' }}>
        <div className="container">
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            flexWrap: 'wrap', gap: '1rem', paddingBottom: '1.25rem', marginBottom: '1.75rem',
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

            <div style={{ position: 'relative', width: '100%', maxWidth: '280px' }}>
              <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
              <input
                type="text"
                placeholder="Search events..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="form-control"
                style={{ paddingLeft: '2.25rem', borderRadius: '8px', height: '38px', fontSize: '0.85rem' }}
              />
            </div>
          </div>

          <div className="section-head">
            <h2 className="section-title">
              {selectedType === 'all' ? 'Upcoming Events' : categories.find((c) => c.value === selectedType)?.label}
            </h2>
            <p className="section-sub">Explore tech meetups, code sprints, and cybersecurity challenges.</p>
          </div>

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '200px', gap: '1rem' }}>
              <div className="spinner" />
              <span style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>Loading events...</span>
            </div>
          ) : sortedEvents.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem 1rem', border: '1px dashed var(--border)', borderRadius: '12px', background: 'var(--fill)' }}>
              <Calendar size={36} style={{ color: 'var(--muted)', marginBottom: '0.75rem' }} />
              <h3 style={{ fontSize: '1rem', marginBottom: '0.25rem' }}>No events found</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>Try resetting the filters or check back later.</p>
              {events.length === 0 && (
                <Link href="/api/seed?force=true" className="btn btn-secondary btn-sm mt-4">
                  Seed Database with Demo Data
                </Link>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {Object.values(groupedByDay).map((dayEvents, groupIdx) => {
                const first = dayEvents[0];
                const d = new Date(first.startDate);
                return (
                  <div className="timeline-day" key={groupIdx}>
                    <div className="timeline-date">
                      <div className="timeline-date-day">{dayLabel(first.startDate)}</div>
                      <div className="timeline-date-weekday">{d.toLocaleDateString('en-US', { weekday: 'long' })}</div>
                    </div>

                    <div className="timeline-events">
                      {dayEvents.map((event, idx) => {
                        const start = new Date(event.startDate);
                        const time = start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
                        return (
                          <motion.div
                            key={event._id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.3, delay: Math.min(idx * 0.03, 0.2) }}
                          >
                            <Link href={`/events/${event.slug}`} className="timeline-card">
                              <div className="timeline-card-info">
                                <span className="timeline-card-time">
                                  {time} • {event.organizationId ? event.organizationId.name : `By ${event.organizerId?.name}`}
                                </span>
                                <h3 className="timeline-card-title">{event.title}</h3>
                                <div className="timeline-card-meta">
                                  <span className={`badge badge-${event.type}`}>{event.type}</span>
                                  <span className="event-row-meta-item">
                                    <MapPin size={12} style={{ color: 'var(--muted)' }} />
                                    {event.isOnline ? 'Online' : event.location.split(',')[0]}
                                  </span>
                                </div>
                              </div>

                              {event.banner && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={event.banner} alt="" className="timeline-card-img" />
                              )}
                            </Link>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
