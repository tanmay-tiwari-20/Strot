'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Calendar, MapPin, Search } from 'lucide-react';

export default function EventsDirectory() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedFormat, setSelectedFormat] = useState('all'); // all, online, in-person

  const categories = [
    { value: 'all', label: 'All Events' },
    { value: 'meetup', label: 'Meetups' },
    { value: 'hackathon', label: 'Hackathons' },
    { value: 'ctf', label: 'CTFs' },
    { value: 'workshop', label: 'Workshops' },
    { value: 'webinar', label: 'Webinars' },
    { value: 'conference', label: 'Conferences' },
  ];

  const formats = [
    { value: 'all', label: 'All Formats' },
    { value: 'in-person', label: 'In Person' },
    { value: 'online', label: 'Virtual' },
  ];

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
      weekday: 'short',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  return (
    <div className="container" style={{ paddingTop: '2.5rem', paddingBottom: '5rem', maxWidth: '820px', flexGrow: 1 }}>
      <div style={{ marginBottom: '2.5rem' }}>
        <h1 style={{ fontSize: '2.2rem', fontWeight: 800, letterSpacing: '-0.04em' }}>Discover Events</h1>
        <p style={{ color: 'var(--muted)', marginTop: '0.35rem', fontSize: '0.95rem' }}>
          Find hacker hangouts, web workshops, and community meetups near you.
        </p>
      </div>

      {/* Filters Toolbar */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', marginBottom: '2.25rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <div className="pill-row" style={{ flexGrow: 1 }}>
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
          
          <div style={{ position: 'relative', width: '100%', maxWidth: '240px' }}>
            <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
            <input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-control"
              style={{ paddingLeft: '2rem', height: '34px', fontSize: '0.82rem', borderRadius: '8px' }}
            />
          </div>
        </div>

        <div className="pill-row">
          {formats.map((f) => (
            <button
              key={f.value}
              onClick={() => setSelectedFormat(f.value)}
              className={`pill ${selectedFormat === f.value ? 'active' : ''}`}
              style={{ padding: '0.3rem 0.75rem', fontSize: '0.75rem' }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Events List */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '240px', gap: '1rem' }}>
          <div className="spinner" />
          <span style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>Retrieving directory...</span>
        </div>
      ) : filteredEvents.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem 1rem', border: '1px dashed var(--border)', borderRadius: '12px', background: 'var(--fill)' }}>
          <Calendar size={36} style={{ color: 'var(--muted)', marginBottom: '0.75rem' }} />
          <h3 style={{ fontSize: '1rem', marginBottom: '0.25rem' }}>No events found</h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>Try adjusting your filters or search terms.</p>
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
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: Math.min(idx * 0.03, 0.2) }}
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
                        <MapPin size={12} style={{ color: 'var(--muted)' }} />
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
  );
}
