'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Calendar, MapPin, Search, Sparkles, ArrowRight, Globe, Users, Laptop, Rocket, Wrench, Shield, Video, Mic } from 'lucide-react';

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
    <div style={{ flexGrow: 1, paddingBottom: '5rem', backgroundColor: 'var(--background)' }}>
      {/* Hero */}
      <section className="hero">
        <div className="container">
          <div style={{ maxWidth: '680px' }}>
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
              Community events <br />
              <span className="text-gradient">start here.</span>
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
                Create Event
              </Link>
              <a href="#events-section" className="btn btn-secondary btn-lg">
                Explore Events
              </a>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Explore by Category */}
      <section style={{ padding: '1.5rem 0' }}>
        <div className="container">
          <div className="section-head">
            <h2 className="section-title">Explore by Category</h2>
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

      {/* Featured Calendars */}
      {organizations.length > 0 && (
        <section style={{ padding: '2rem 0' }}>
          <div className="container">
            <div className="section-head">
              <h2 className="section-title">Featured Calendars</h2>
              <p className="section-sub">Discover and follow community calendars to stay updated.</p>
            </div>
            
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: '1.25rem',
              marginTop: '1rem'
            }}>
              {organizations.map((org) => (
                <div
                  key={org._id}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: '12px',
                    padding: '1.25rem',
                    backgroundColor: 'var(--surface)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={org.logo}
                        alt={org.name}
                        style={{ width: '42px', height: '42px', borderRadius: '8px', objectFit: 'cover', border: '1px solid var(--border)' }}
                      />
                      <div>
                        <h3 style={{ fontSize: '0.95rem', fontWeight: 700 }}>{org.name}</h3>
                        <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
                          {org.followers?.length || 0} followers
                        </span>
                      </div>
                    </div>
                    <p style={{ fontSize: '0.8rem', color: 'var(--muted)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', minHeight: '2.4rem' }}>
                      {org.description || 'No description available.'}
                    </p>
                  </div>
                  
                  <div style={{ marginTop: '1.25rem', display: 'flex', gap: '0.5rem' }}>
                    <Link href={`/orgs/${org.slug}`} className="btn btn-secondary btn-sm" style={{ flexGrow: 1 }}>
                      View Calendar
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Directory / Events list */}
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
              {selectedType === 'all' ? 'All Events' : categories.find((c) => c.value === selectedType)?.label}
            </h2>
            <p className="section-sub">Explore tech meetups, code sprints, and cybersecurity challenges.</p>
          </div>

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '200px', gap: '1rem' }}>
              <div className="spinner" />
              <span style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>Loading events...</span>
            </div>
          ) : filteredEvents.length === 0 ? (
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {filteredEvents.map((event, idx) => {
                const startDate = new Date(event.startDate);
                const startMonth = startDate.toLocaleDateString('en-US', { month: 'short' });
                const startDay = startDate.toLocaleDateString('en-US', { day: 'numeric' });
                const formattedTime = startDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

                return (
                  <motion.div
                    key={event._id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: Math.min(idx * 0.04, 0.25) }}
                  >
                    <Link href={`/events/${event.slug}`} className="event-row">
                      <div className="event-row-date">
                        <span className="event-row-month">{startMonth}</span>
                        <span className="event-row-day">{startDay}</span>
                      </div>

                      {event.banner && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={event.banner} alt="" className="event-row-image" />
                      )}

                      <div className="event-row-info">
                        <span className="event-row-time">
                          {formattedTime} • {event.organizationId ? event.organizationId.name : `By ${event.organizerId?.name}`}
                        </span>
                        <h3 className="event-row-title">{event.title}</h3>
                        <div className="event-row-meta">
                          <span className={`badge badge-${event.type}`}>{event.type}</span>
                          <span className="event-row-meta-item">
                            <MapPin size={12} style={{ color: 'var(--muted)', display: 'inline' }} />
                            <span>{event.isOnline ? 'Online' : event.location.split(',')[0]}</span>
                          </span>
                        </div>
                      </div>

                      <div className="event-row-action">
                        <span className="btn btn-secondary btn-sm">View</span>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
