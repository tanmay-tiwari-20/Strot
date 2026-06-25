'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Globe, Users, Calendar as CalendarIcon, MapPin, Search, Plus, ChevronLeft, ChevronRight, X, Heart } from 'lucide-react';

export default function OrgProfilePage() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [following, setFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [followLoading, setFollowLoading] = useState(false);

  // Calendar interactive states
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [selectedCity, setSelectedCity] = useState('All');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchVal, setSearchVal] = useState('');
  const [activeSubTab, setActiveSubTab] = useState<'upcoming' | 'past'>('upcoming');

  // Submit suggestion modal states
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [suggTitle, setSuggTitle] = useState('');
  const [suggDesc, setSuggDesc] = useState('');
  const [suggDate, setSuggDate] = useState('');
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [suggestSuccess, setSuggestSuccess] = useState(false);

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

  const handleSuggestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSuggestLoading(true);
    setTimeout(() => {
      setSuggestLoading(false);
      setSuggestSuccess(true);
      setTimeout(() => {
        setShowSubmitModal(false);
        setSuggestSuccess(false);
        setSuggTitle('');
        setSuggDesc('');
        setSuggDate('');
      }, 1500);
    }, 1000);
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1rem' }}>
        <div className="spinner" style={{ width: '40px', height: '40px' }} />
        <span style={{ fontSize: '0.9rem', color: 'var(--muted)' }}>Retrieving organization...</span>
      </div>
    );
  }

  const { org, events = [], stats } = data;

  // Derive unique cities
  const cities = ['All', ...Array.from(new Set(events.map((event: any) => {
    return event.isOnline ? 'Virtual' : event.location.split(',')[1]?.trim() || event.location.split(',')[0]?.trim();
  }).filter(Boolean) as string[]))];

  // Month calculations
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay();
  const monthName = currentDate.toLocaleString('default', { month: 'long' });

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
    setSelectedDay(null);
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
    setSelectedDay(null);
  };

  const getEventsForDay = (day: number) => {
    return events.filter((e: any) => {
      const d = new Date(e.startDate);
      return d.getFullYear() === year && d.getMonth() === month && d.getDate() === day;
    });
  };

  const filteredEvents = events.filter((event: any) => {
    const eventDate = new Date(event.startDate);
    const now = new Date();

    // Upcoming / Past filter
    if (activeSubTab === 'upcoming' && eventDate < now) return false;
    if (activeSubTab === 'past' && eventDate >= now) return false;

    // City filter
    if (selectedCity !== 'All') {
      const city = event.isOnline ? 'Virtual' : event.location.split(',')[1]?.trim() || event.location.split(',')[0]?.trim();
      if (city !== selectedCity) return false;
    }

    // Search filter
    if (searchVal) {
      const match =
        event.title.toLowerCase().includes(searchVal.toLowerCase()) ||
        event.description.toLowerCase().includes(searchVal.toLowerCase()) ||
        event.location.toLowerCase().includes(searchVal.toLowerCase());
      if (!match) return false;
    }

    // Interactive calendar selected day filter
    if (selectedDay !== null) {
      if (eventDate.getDate() !== selectedDay || eventDate.getMonth() !== month || eventDate.getFullYear() !== year) {
        return false;
      }
    }

    return true;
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

  // Generate placeholders for starting days
  const emptyCells = Array(firstDayIndex).fill(null);
  const monthDays = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  return (
    <div style={{ flexGrow: 1, paddingBottom: '6rem', backgroundColor: 'var(--background)' }}>
      {/* Calendar Banner Background */}
      <div style={{ width: '100%', height: '240px', backgroundColor: 'var(--fill)', position: 'relative', overflow: 'hidden' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1400&h=400&fit=crop&q=80"
          alt=""
          style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.85 }}
        />
      </div>

      {/* Calendar Profile Info Overlay */}
      <div className="container" style={{ marginTop: '-48px', position: 'relative', zIndex: 10, paddingBottom: '2.5rem', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
          {/* Logo overlapping */}
          {org.logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={org.logo}
              alt={org.name}
              style={{
                width: '96px',
                height: '96px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '4px solid var(--background)',
                backgroundColor: 'var(--background)',
                boxShadow: 'var(--shadow-sm)'
              }}
            />
          )}

          {/* Org details */}
          <div style={{ flexGrow: 1, minWidth: '280px', paddingBottom: '0.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <h1 style={{ fontSize: '1.85rem', fontWeight: 800, letterSpacing: '-0.04em' }}>{org.name}</h1>
                <span style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.2rem' }}>
                  <Users size={13} /> {followerCount} followers • {stats.memberCount} organizers
                </span>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  onClick={handleFollow}
                  disabled={followLoading}
                  className={`btn ${following ? 'btn-secondary' : 'btn-primary'} btn-sm`}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', height: '36px' }}
                >
                  <Heart size={14} style={{ fill: following ? 'var(--text)' : 'transparent' }} />
                  {following ? 'Following' : 'Follow'}
                </button>
              </div>
            </div>

            <p style={{ color: 'var(--muted)', marginTop: '0.85rem', fontSize: '0.9rem', maxWidth: '680px', lineHeight: 1.5 }}>
              {org.description || 'Welcome to our tech community calendar.'}
            </p>

            {/* Social Links */}
            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem', color: 'var(--muted)', fontSize: '0.8rem' }}>
              {org.website && (
                <a href={org.website} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }} className="nav-link">
                  <Globe size={13} /> Website
                </a>
              )}
              {org.socialLinks?.twitter && (
                <a href={`https://twitter.com/${org.socialLinks.twitter}`} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }} className="nav-link">
                  Twitter
                </a>
              )}
              {org.socialLinks?.github && (
                <a href={`https://github.com/${org.socialLinks.github}`} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }} className="nav-link">
                  GitHub
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid Calendar Workspace */}
      <div className="container" style={{ paddingTop: '2.5rem' }}>
        <div className="calendar-layout">
          
          {/* Left Column: Events & Filters */}
          <div>
            {/* Filter controls row */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.75rem' }}>
              <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.25rem' }}>
                <button
                  onClick={() => { setActiveSubTab('upcoming'); setSelectedDay(null); }}
                  style={{
                    fontSize: '0.85rem',
                    paddingBottom: '0.35rem',
                    color: activeSubTab === 'upcoming' ? 'var(--text)' : 'var(--muted)',
                    fontWeight: activeSubTab === 'upcoming' ? 700 : 500,
                    borderBottom: activeSubTab === 'upcoming' ? '2px solid var(--text)' : '2px solid transparent'
                  }}
                >
                  Upcoming
                </button>
                <button
                  onClick={() => { setActiveSubTab('past'); setSelectedDay(null); }}
                  style={{
                    fontSize: '0.85rem',
                    paddingBottom: '0.35rem',
                    color: activeSubTab === 'past' ? 'var(--text)' : 'var(--muted)',
                    fontWeight: activeSubTab === 'past' ? 700 : 500,
                    borderBottom: activeSubTab === 'past' ? '2px solid var(--text)' : '2px solid transparent'
                  }}
                >
                  Past Events
                </button>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <button
                  onClick={() => setShowSubmitModal(true)}
                  className="btn btn-secondary btn-sm"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', height: '32px' }}
                >
                  <Plus size={13} /> Suggest Event
                </button>

                <button
                  onClick={() => {
                    setSearchOpen(!searchOpen);
                    if (searchOpen) setSearchVal('');
                  }}
                  className="btn btn-secondary btn-sm"
                  style={{ padding: '0.45rem', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  aria-label="Search events"
                >
                  <Search size={14} />
                </button>
              </div>
            </div>

            {/* Real-time search overlay */}
            <AnimatePresence>
              {searchOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  style={{ marginBottom: '1.25rem', overflow: 'hidden' }}
                >
                  <input
                    type="text"
                    placeholder="Search community events..."
                    value={searchVal}
                    onChange={(e) => setSearchVal(e.target.value)}
                    className="form-control"
                    style={{ height: '36px', fontSize: '0.85rem' }}
                    autoFocus
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* City filter pills */}
            {cities.length > 2 && (
              <div className="pill-row" style={{ marginBottom: '1.5rem' }}>
                {cities.map((city) => (
                  <button
                    key={city}
                    onClick={() => setSelectedCity(city)}
                    className={`pill ${selectedCity === city ? 'active' : ''}`}
                    style={{ padding: '0.35rem 0.8rem', fontSize: '0.75rem' }}
                  >
                    {city}
                  </button>
                ))}
              </div>
            )}

            {/* Selected day banner helper */}
            {selectedDay !== null && (
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                backgroundColor: 'var(--fill)',
                border: '1px solid var(--border)',
                padding: '0.55rem 0.85rem',
                borderRadius: '8px',
                marginBottom: '1.25rem',
                fontSize: '0.8rem',
              }}>
                <span>Showing events for <strong>{monthName} {selectedDay}, {year}</strong></span>
                <button
                  onClick={() => setSelectedDay(null)}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', color: 'var(--muted)', fontSize: '0.75rem', fontWeight: 600 }}
                >
                  <X size={13} /> Reset Day
                </button>
              </div>
            )}

            {/* Events Rows */}
            {filteredEvents.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '4rem 1rem', border: '1px dashed var(--border)', borderRadius: '12px', background: 'var(--fill)' }}>
                <CalendarIcon size={32} style={{ color: 'var(--muted)', marginBottom: '0.5rem' }} />
                <h3 style={{ fontSize: '0.95rem', marginBottom: '0.2rem' }}>No events found</h3>
                <p style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>No events match the selected calendar filters.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {filteredEvents.map((event: any, idx: number) => {
                  const startDate = new Date(event.startDate);
                  const startMonth = startDate.toLocaleDateString('en-US', { month: 'short' });
                  const startDay = startDate.toLocaleDateString('en-US', { day: 'numeric' });
                  const formattedTime = startDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

                  return (
                    <motion.div
                      key={event._id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.25) }}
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
                          <span className="event-row-time">{formattedTime}</span>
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

          {/* Right Column: Month Calendar Widget */}
          <aside>
            <div className="month-calendar">
              <div className="month-calendar-header">
                <span className="month-calendar-title">{monthName} {year}</span>
                <div style={{ display: 'flex', gap: '0.2rem' }}>
                  <button
                    onClick={handlePrevMonth}
                    style={{ padding: '0.25rem', borderRadius: '4px', border: '1px solid var(--border)' }}
                    aria-label="Previous month"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <button
                    onClick={handleNextMonth}
                    style={{ padding: '0.25rem', borderRadius: '4px', border: '1px solid var(--border)' }}
                    aria-label="Next month"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>

              <div className="month-calendar-grid">
                {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                  <span key={d} className="month-calendar-day-label">{d}</span>
                ))}

                {emptyCells.map((_, i) => (
                  <span key={`empty-${i}`} className="month-calendar-cell empty" />
                ))}

                {monthDays.map((day) => {
                  const dayEvents = getEventsForDay(day);
                  const hasEvents = dayEvents.length > 0;
                  const isActive = selectedDay === day;

                  return (
                    <button
                      key={day}
                      onClick={() => setSelectedDay(selectedDay === day ? null : day)}
                      className={`month-calendar-cell ${isActive ? 'active' : ''} ${hasEvents ? 'has-event' : ''}`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

        </div>
      </div>

      {/* Suggest Event suggestion Modal */}
      {showSubmitModal && (
        <div className="modal-overlay">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="modal-card"
          >
            <div className="flex-between" style={{ marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>Suggest Community Event</h3>
              <button onClick={() => setShowSubmitModal(false)} aria-label="Close modal">
                <X size={18} />
              </button>
            </div>

            {suggestSuccess ? (
              <div style={{ textAlign: 'center', padding: '2rem 0' }}>
                <span style={{ fontSize: '2.5rem' }}>🎉</span>
                <h4 style={{ fontSize: '1rem', fontWeight: 700, marginTop: '0.5rem' }}>Suggestion Received!</h4>
                <p style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: '0.25rem' }}>
                  The community organizers have been notified.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSuggestSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Event Title</label>
                  <input
                    type="text"
                    required
                    value={suggTitle}
                    onChange={(e) => setSuggTitle(e.target.value)}
                    placeholder="e.g. NextJS Hackers Meetup"
                    className="form-control"
                  />
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Suggested Date</label>
                  <input
                    type="date"
                    required
                    value={suggDate}
                    onChange={(e) => setSuggDate(e.target.value)}
                    className="form-control"
                  />
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Brief Description</label>
                  <textarea
                    required
                    value={suggDesc}
                    onChange={(e) => setSuggDesc(e.target.value)}
                    placeholder="What will happen at this event?"
                    className="form-control"
                    style={{ minHeight: '80px', fontFamily: 'inherit', resize: 'vertical' }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                  <button type="submit" disabled={suggestLoading} className="btn btn-primary" style={{ flexGrow: 1 }}>
                    {suggestLoading ? 'Submitting...' : 'Submit Suggestion'}
                  </button>
                  <button type="button" onClick={() => setShowSubmitModal(false)} className="btn btn-secondary">
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </div>
  );
}
