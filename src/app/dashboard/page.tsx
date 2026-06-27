'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  BarChart, Calendar, Users, Trophy, Megaphone, Plus, 
  Check, X, Link as LinkIcon, ExternalLink, Globe, MapPin, 
  Building, ChevronRight, AlertCircle, RefreshCw 
} from 'lucide-react';

export default function Dashboard() {
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'events' | 'registrations' | 'submissions' | 'announcements' | 'orgs'>('overview');
  
  // Create Event Form State
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventDesc, setNewEventDesc] = useState('');
  const [newEventType, setNewEventType] = useState<'meetup' | 'hackathon' | 'ctf' | 'workshop' | 'webinar' | 'conference'>('meetup');
  const [newEventStart, setNewEventStart] = useState('');
  const [newEventEnd, setNewEventEnd] = useState('');
  const [newEventLoc, setNewEventLoc] = useState('');
  const [newEventOnline, setNewEventOnline] = useState(false);
  const [newEventCap, setNewEventCap] = useState(100);
  const [newEventOrg, setNewEventOrg] = useState('');
  const [customFields, setCustomFields] = useState<{ label: string; type: 'text' | 'textarea' | 'checkbox' | 'url'; required: boolean }[]>([]);
  const [rounds, setRounds] = useState<{ id: string; name: string; description: string; deadline: Date }[]>([]);
  
  const [newEventError, setNewEventError] = useState('');
  const [newEventSuccess, setNewEventSuccess] = useState(false);
  const [createEventLoading, setCreateEventLoading] = useState(false);
  const [showEventForm, setShowEventForm] = useState(false);

  // Create Org Form State
  const [newOrgName, setNewOrgName] = useState('');
  const [newOrgDesc, setNewOrgDesc] = useState('');
  const [newOrgWeb, setNewOrgWeb] = useState('');
  const [orgError, setOrgError] = useState('');
  const [orgSuccess, setOrgSuccess] = useState(false);
  const [showOrgForm, setShowOrgForm] = useState(false);
  const [createOrgLoading, setCreateOrgLoading] = useState(false);

  // Score Form State
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);
  const [gradeScore, setGradeScore] = useState(90);
  const [gradeFeedback, setGradeFeedback] = useState('');
  const [gradingLoading, setGradingLoading] = useState(false);

  // Post Announcement State
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annEventId, setAnnEventId] = useState('');
  const [annSuccess, setAnnSuccess] = useState(false);
  const [annError, setAnnError] = useState('');
  const [annLoading, setAnnLoading] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/dashboard');
      if (res.status === 403) {
        // Redirection handled by proxy, but fallback
        window.location.href = '/';
        return;
      }
      const data = await res.json();
      setDashboardData(data);
      if (data.orgs && data.orgs.length > 0) {
        setNewEventOrg(data.orgs[0]._id);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateRegStatus = async (regId: string, status: 'approved' | 'rejected') => {
    try {
      const res = await fetch(`/api/registrations/${regId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        fetchDashboardData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreateOrgLoading(true);
      setOrgError('');
      setOrgSuccess(false);
      const res = await fetch('/api/orgs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newOrgName,
          description: newOrgDesc,
          website: newOrgWeb,
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to create organization');
      
      setOrgSuccess(true);
      setNewOrgName('');
      setNewOrgDesc('');
      setNewOrgWeb('');
      setShowOrgForm(false);
      fetchDashboardData();
    } catch (e: any) {
      setOrgError(e.message);
    } finally {
      setCreateOrgLoading(false);
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreateEventLoading(true);
      setNewEventError('');
      setNewEventSuccess(false);

      const computedRounds = newEventType === 'hackathon' ? [
        { id: 'r1', name: 'Ideation', description: 'Initial project concepts.', deadline: new Date(new Date(newEventStart).getTime() + 12 * 60 * 60 * 1000) },
        { id: 'r2', name: 'Final Submission', description: 'Working repositories and video links.', deadline: new Date(newEventEnd) }
      ] : [];

      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newEventTitle,
          description: newEventDesc,
          type: newEventType,
          startDate: newEventStart,
          endDate: newEventEnd,
          location: newEventLoc,
          isOnline: newEventOnline,
          capacity: newEventCap,
          organizationId: newEventOrg || undefined,
          registrationForm: customFields,
          rounds: computedRounds
        }),
      });
      
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to create event');
      
      setNewEventSuccess(true);
      setNewEventTitle('');
      setNewEventDesc('');
      setNewEventLoc('');
      setNewEventStart('');
      setNewEventEnd('');
      setCustomFields([]);
      setShowEventForm(false);
      fetchDashboardData();
    } catch (e: any) {
      setNewEventError(e.message);
    } finally {
      setCreateEventLoading(false);
    }
  };

  const handleScoreSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubId) return;
    try {
      setGradingLoading(true);
      const res = await fetch(`/api/submissions/${selectedSubId}/score`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ score: gradeScore, feedback: gradeFeedback }),
      });
      if (res.ok) {
        setSelectedSubId(null);
        setGradeFeedback('');
        fetchDashboardData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setGradingLoading(false);
    }
  };

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annEventId) {
      setAnnError('Please select an event.');
      return;
    }
    try {
      setAnnLoading(true);
      setAnnError('');
      setAnnSuccess(false);
      const res = await fetch(`/api/events/${annEventId}/announcements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: annTitle, content: annContent }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to post announcement');
      
      setAnnSuccess(true);
      setAnnTitle('');
      setAnnContent('');
      fetchDashboardData();
    } catch (e: any) {
      setAnnError(e.message);
    } finally {
      setAnnLoading(false);
    }
  };

  const addCustomField = () => {
    setCustomFields([...customFields, { label: '', type: 'text', required: false }]);
  };

  const removeCustomField = (index: number) => {
    setCustomFields(customFields.filter((_, i) => i !== index));
  };

  const updateCustomField = (index: number, key: string, value: any) => {
    const updated = [...customFields];
    updated[index] = { ...updated[index], [key]: value };
    setCustomFields(updated);
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '80vh', gap: '1rem' }}>
        <div className="spinner" style={{ width: '40px', height: '40px' }} />
        <span style={{ fontSize: '0.9rem', color: 'var(--muted)' }}>Retrieving organizer metrics...</span>
      </div>
    );
  }

  const { orgs, events, registrations, teams, submissions, analytics } = dashboardData;

  return (
    <div className="dashboard-container">
      {/* Dashboard Sidebar */}
      <aside className="dashboard-sidebar">
        <div>
          <div className="dashboard-sidebar-title">Manage Strot</div>
          <nav className="dashboard-menu">
            <button onClick={() => setActiveTab('overview')} className={`dashboard-menu-item ${activeTab === 'overview' ? 'active' : ''}`}>
              <BarChart size={16} /> Overview
            </button>
            <button onClick={() => setActiveTab('events')} className={`dashboard-menu-item ${activeTab === 'events' ? 'active' : ''}`}>
              <Calendar size={16} /> Events
            </button>
            <button onClick={() => setActiveTab('registrations')} className={`dashboard-menu-item ${activeTab === 'registrations' ? 'active' : ''}`}>
              <Users size={16} /> Registrations
            </button>
            <button onClick={() => setActiveTab('submissions')} className={`dashboard-menu-item ${activeTab === 'submissions' ? 'active' : ''}`}>
              <Trophy size={16} /> Submissions
            </button>
            <button onClick={() => setActiveTab('announcements')} className={`dashboard-menu-item ${activeTab === 'announcements' ? 'active' : ''}`}>
              <Megaphone size={16} /> Announcements
            </button>
            <button onClick={() => setActiveTab('orgs')} className={`dashboard-menu-item ${activeTab === 'orgs' ? 'active' : ''}`}>
              <Building size={16} /> Calendars
            </button>
          </nav>
        </div>

        <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
          <button onClick={fetchDashboardData} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--muted)' }}>
            <RefreshCw size={12} /> Sync Data
          </button>
        </div>
      </aside>

      {/* Main Panel Content */}
      <main className="dashboard-content">
        
        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div>
            <div className="dashboard-header">
              <div>
                <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>Organizer Overview</h1>
                <p style={{ color: 'var(--muted)', fontSize: '0.875rem' }}>Metrics across your events and organizations.</p>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button onClick={() => setShowOrgForm(true)} className="btn btn-secondary">
                  <Building size={16} /> New Calendar
                </button>
                <button onClick={() => setShowEventForm(true)} className="btn btn-primary">
                  <Plus size={16} /> Create Event
                </button>
              </div>
            </div>

            {/* Analytics Stats */}
            <div className="stats-grid">
              <div className="stat-card">
                <span className="stat-label">My Events</span>
                <div className="stat-value">{analytics.totalEvents}</div>
              </div>
              <div className="stat-card">
                <span className="stat-label">Total Registrations</span>
                <div className="stat-value">{analytics.totalRegistrations}</div>
              </div>
              <div className="stat-card">
                <span className="stat-label">Teams Formed</span>
                <div className="stat-value">{analytics.totalTeams}</div>
              </div>
              <div className="stat-card">
                <span className="stat-label">Evaluated Submissions</span>
                <div className="stat-value">{analytics.totalSubmissions}</div>
              </div>
            </div>

            {/* Quick action sheets */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '1.5rem', marginTop: '2rem' }}>
              
              {/* Recent registrations */}
              <div style={{ border: '1px solid var(--border)', backgroundColor: 'var(--card)', borderRadius: '8px', padding: '1.5rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 750, marginBottom: '1rem' }}>Pending Registrations</h3>
                {registrations.filter((r: any) => r.status === 'pending').length === 0 ? (
                  <p style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>No pending approvals.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {registrations.filter((r: any) => r.status === 'pending').slice(0, 5).map((reg: any) => (
                      <div key={reg._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
                        <div>
                          <h4 style={{ fontSize: '0.85rem', fontWeight: 650 }}>{reg.userId?.name}</h4>
                          <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>{reg.eventId?.title} ({reg.eventId?.type})</span>
                        </div>
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <button onClick={() => handleUpdateRegStatus(reg._id, 'approved')} className="btn btn-secondary btn-sm" style={{ padding: '0.2rem 0.4rem', color: 'var(--success)' }}>
                            <Check size={14} />
                          </button>
                          <button onClick={() => handleUpdateRegStatus(reg._id, 'rejected')} className="btn btn-secondary btn-sm" style={{ padding: '0.2rem 0.4rem', color: 'var(--danger)' }}>
                            <X size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Submissions list */}
              <div style={{ border: '1px solid var(--border)', backgroundColor: 'var(--card)', borderRadius: '8px', padding: '1.5rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 750, marginBottom: '1rem' }}>Latest Submissions</h3>
                {submissions.length === 0 ? (
                  <p style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>No project submissions recorded.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {submissions.slice(0, 5).map((sub: any) => (
                      <div key={sub._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
                        <div>
                          <h4 style={{ fontSize: '0.85rem', fontWeight: 650 }}>Team {sub.teamId?.name}</h4>
                          <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Event: {sub.eventId?.title}</span>
                        </div>
                        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: sub.score > 0 ? 'var(--success)' : 'var(--warning)' }}>
                          {sub.score > 0 ? `${sub.score}/100` : 'Ungraded'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: EVENTS */}
        {activeTab === 'events' && (
          <div>
            <div className="dashboard-header">
              <div>
                <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>Manage Events</h1>
                <p style={{ color: 'var(--muted)', fontSize: '0.875rem' }}>View, edit, and create your community events.</p>
              </div>
              <button onClick={() => setShowEventForm(true)} className="btn btn-primary">
                <Plus size={16} /> Create Event
              </button>
            </div>

            {/* Event List Table */}
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Type</th>
                    <th>Date</th>
                    <th>Location</th>
                    <th>Capacity</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((e: any) => (
                    <tr key={e._id}>
                      <td style={{ fontWeight: 650 }}>
                        <Link href={`/events/${e.slug}`} style={{ textDecoration: 'underline' }}>{e.title}</Link>
                        {e.organizationId && <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 400 }}>Calendar: {e.organizationId.name}</span>}
                      </td>
                      <td>
                        <span className={`badge badge-${e.type}`}>{e.type}</span>
                      </td>
                      <td>{new Date(e.startDate).toLocaleDateString()}</td>
                      <td>{e.isOnline ? 'Online' : e.location}</td>
                      <td>{e.capacity}</td>
                      <td>
                        <Link href={`/events/${e.slug}`} className="btn btn-secondary btn-sm" style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}>
                          View <ChevronRight size={12} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: REGISTRATIONS */}
        {activeTab === 'registrations' && (
          <div>
            <div className="dashboard-header">
              <div>
                <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>Attendee Registrations</h1>
                <p style={{ color: 'var(--muted)', fontSize: '0.875rem' }}>Approve or decline RSVPs for your hackathons and workshops.</p>
              </div>
            </div>

            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Attendee</th>
                    <th>Event</th>
                    <th>Registered At</th>
                    <th>Team</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {registrations.length === 0 ? (
                    <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--muted)' }}>No registrations recorded yet.</td></tr>
                  ) : (
                    registrations.map((reg: any) => (
                      <tr key={reg._id}>
                        <td style={{ fontWeight: 650 }}>
                          {reg.userId?.name}
                          <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 400 }}>{reg.userId?.email}</span>
                        </td>
                        <td>
                          {reg.eventId?.title}
                          <span className={`badge badge-${reg.eventId?.type}`} style={{ display: 'block', width: 'fit-content', marginTop: '0.25rem' }}>{reg.eventId?.type}</span>
                        </td>
                        <td>{new Date(reg.createdAt).toLocaleDateString()}</td>
                        <td>{reg.teamId ? reg.teamId.name : '—'}</td>
                        <td>
                          <span style={{
                            color: reg.status === 'approved' ? 'var(--success)' : reg.status === 'rejected' ? 'var(--danger)' : 'var(--warning)',
                            fontWeight: 600,
                            textTransform: 'uppercase',
                            fontSize: '0.75rem'
                          }}>
                            {reg.status}
                          </span>
                        </td>
                        <td>
                          {reg.status === 'pending' ? (
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                              <button onClick={() => handleUpdateRegStatus(reg._id, 'approved')} className="btn btn-secondary btn-sm" style={{ padding: '0.25rem 0.5rem', color: 'var(--success)' }}>
                                Approve
                              </button>
                              <button onClick={() => handleUpdateRegStatus(reg._id, 'rejected')} className="btn btn-danger btn-sm" style={{ padding: '0.25rem 0.5rem' }}>
                                Reject
                              </button>
                            </div>
                          ) : (
                            <button 
                              onClick={() => handleUpdateRegStatus(reg._id, reg.status === 'approved' ? 'rejected' : 'approved')} 
                              className="btn btn-secondary btn-sm"
                              style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                            >
                              Toggle
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: SUBMISSIONS (GRADING) */}
        {activeTab === 'submissions' && (
          <div>
            <div className="dashboard-header">
              <div>
                <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>Project Submissions</h1>
                <p style={{ color: 'var(--muted)', fontSize: '0.875rem' }}>Review repositories, demo videos, and record scores and feedback.</p>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: selectedSubId ? 'minmax(0, 1fr) minmax(260px, 320px)' : '1fr', gap: '2rem' }} className="dash-grade-grid">
              <div className="table-wrapper">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Team</th>
                      <th>Event</th>
                      <th>Links</th>
                      <th>Score</th>
                      <th>Feedback</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {submissions.length === 0 ? (
                      <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--muted)' }}>No submissions recorded yet.</td></tr>
                    ) : (
                      submissions.map((sub: any) => (
                        <tr key={sub._id}>
                          <td style={{ fontWeight: 650 }}>
                            {sub.teamId?.name}
                            <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 400 }}>
                              Members: {sub.teamId?.members?.map((m: any) => m.name).join(', ')}
                            </span>
                          </td>
                          <td>{sub.eventId?.title}</td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                              {sub.githubUrl && <a href={sub.githubUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', color: 'var(--text)' }}><LinkIcon size={12} /> Repo</a>}
                              {sub.demoUrl && <a href={sub.demoUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', color: 'var(--text)' }}><ExternalLink size={12} /> Video</a>}
                            </div>
                          </td>
                          <td style={{ fontWeight: 700, color: sub.score > 0 ? 'var(--success)' : 'var(--warning)' }}>
                            {sub.score || '0'} / 100
                          </td>
                          <td style={{ fontSize: '0.8rem', color: 'var(--muted)', maxWidth: '200px', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                            {sub.feedback || 'No comments'}
                          </td>
                          <td>
                            <button 
                              onClick={() => {
                                setSelectedSubId(sub._id);
                                setGradeScore(sub.score || 90);
                                setGradeFeedback(sub.feedback || '');
                              }} 
                              className="btn btn-secondary btn-sm"
                            >
                              Grade
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Grading panel */}
              {selectedSubId && (
                <div style={{ border: '1px solid var(--border)', backgroundColor: 'var(--card)', borderRadius: '8px', padding: '1.25rem', height: 'fit-content' }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: 750, marginBottom: '1rem' }}>Score Project</h3>
                  <form onSubmit={handleScoreSubmission} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label">Score (0-100)</label>
                      <input 
                        type="number" 
                        min="0" 
                        max="100" 
                        value={gradeScore} 
                        onChange={e => setGradeScore(Number(e.target.value))}
                        className="form-control"
                      />
                    </div>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label">Feedback Comments</label>
                      <textarea
                        rows={4}
                        placeholder="Excellent UI, code could be modular..."
                        value={gradeFeedback}
                        onChange={e => setGradeFeedback(e.target.value)}
                        className="form-control"
                        style={{ resize: 'none' }}
                      />
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button type="submit" disabled={gradingLoading} className="btn btn-primary btn-sm" style={{ flexGrow: 1 }}>
                        Save Score
                      </button>
                      <button type="button" onClick={() => setSelectedSubId(null)} className="btn btn-secondary btn-sm">
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: ANNOUNCEMENTS */}
        {activeTab === 'announcements' && (
          <div>
            <div className="dashboard-header">
              <div>
                <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>Broadcast Announcements</h1>
                <p style={{ color: 'var(--muted)', fontSize: '0.875rem' }}>Compose announcements that trigger email notifications and in-app updates to all attendees.</p>
              </div>
            </div>

            <div style={{ maxWidth: '600px', border: '1px solid var(--border)', backgroundColor: 'var(--card)', borderRadius: '8px', padding: '2rem' }}>
              <form onSubmit={handlePostAnnouncement} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Select Target Event</label>
                  <select 
                    value={annEventId} 
                    onChange={e => setAnnEventId(e.target.value)} 
                    className="form-control"
                    required
                  >
                    <option value="">-- Choose Event --</option>
                    {events.map((e: any) => (
                      <option key={e._id} value={e._id}>{e.title} ({e.type})</option>
                    ))}
                  </select>
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Announcement Title</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Discord Server Launch & Room allocations" 
                    value={annTitle}
                    onChange={e => setAnnTitle(e.target.value)}
                    className="form-control"
                    required
                  />
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Content Body</label>
                  <textarea 
                    rows={6} 
                    placeholder="Compose update details here..." 
                    value={annContent}
                    onChange={e => setAnnContent(e.target.value)}
                    className="form-control"
                    required
                  />
                </div>

                {annError && <div style={{ color: 'var(--danger)', fontSize: '0.85rem' }}>{annError}</div>}
                {annSuccess && <div style={{ color: 'var(--success)', fontSize: '0.85rem' }}>Announcement posted and emails queued successfully!</div>}

                <button type="submit" disabled={annLoading} className="btn btn-primary" style={{ width: '100%' }}>
                  {annLoading ? 'Dispatching updates...' : 'Broadcast Announcement'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 6: ORGANIZATIONS */}
        {activeTab === 'orgs' && (
          <div>
            <div className="dashboard-header">
              <div>
                <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>Your Calendars</h1>
                <p style={{ color: 'var(--muted)', fontSize: '0.875rem' }}>Create community calendars, post events to them, and share their public pages.</p>
              </div>
              <button onClick={() => setShowOrgForm(true)} className="btn btn-primary">
                <Plus size={16} /> New Calendar
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem' }}>
              {orgs.map((org: any) => (
                <div key={org._id} style={{ border: '1px solid var(--border)', backgroundColor: 'var(--card)', borderRadius: '10px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={org.logo} alt={org.name} style={{ width: '40px', height: '40px', borderRadius: '6px', objectFit: 'cover' }} />
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>{org.name}</h3>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--muted)', minHeight: '40px' }}>{org.description}</p>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--muted)', borderTop: '1px solid var(--border)', paddingTop: '0.75rem', marginTop: '0.5rem' }}>
                    <span>Followers: {org.followers?.length || 0}</span>
                    <span>Members: {org.members?.length || 0}</span>
                  </div>
                  <Link href={`/calendars/${org.slug}`} className="btn btn-secondary btn-sm" style={{ width: '100%', marginTop: '0.5rem' }}>
                    View Calendar
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* OVERLAY 1: CREATE ORGANIZATION MODAL */}
      {showOrgForm && (
        <div className="modal-overlay" onClick={() => setShowOrgForm(false)}>
          <div className="modal-card" style={{ maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.35rem' }}>Create Calendar</h2>
            <p style={{ color: 'var(--muted)', fontSize: '0.82rem', marginBottom: '1.25rem' }}>
              A calendar is your community&apos;s home — post events to it and let people subscribe.
            </p>
            <form onSubmit={handleCreateOrg} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Calendar Name</label>
                <input
                  type="text"
                  value={newOrgName}
                  onChange={e => setNewOrgName(e.target.value)}
                  className="form-control"
                  placeholder="e.g. Stanford AI Lab"
                  required
                />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Description</label>
                <textarea 
                  rows={3}
                  value={newOrgDesc} 
                  onChange={e => setNewOrgDesc(e.target.value)} 
                  className="form-control" 
                  placeholder="Sleek summary of what this community does..."
                />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Website</label>
                <input 
                  type="url" 
                  value={newOrgWeb} 
                  onChange={e => setNewOrgWeb(e.target.value)} 
                  className="form-control" 
                  placeholder="https://..."
                />
              </div>
              {orgError && <div style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>{orgError}</div>}
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button type="submit" disabled={createOrgLoading} className="btn btn-primary" style={{ flexGrow: 1 }}>
                  Create
                </button>
                <button type="button" onClick={() => setShowOrgForm(false)} className="btn btn-secondary">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* OVERLAY 2: CREATE EVENT MODAL */}
      {showEventForm && (
        <div className="modal-overlay" onClick={() => setShowEventForm(false)}>
          <div className="modal-card" style={{ maxWidth: '580px' }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '1.25rem' }}>Create Event</h2>
            <form onSubmit={handleCreateEvent} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              
              <div className="form-row">
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Event Title</label>
                  <input 
                    type="text" 
                    value={newEventTitle} 
                    onChange={e => setNewEventTitle(e.target.value)} 
                    className="form-control" 
                    placeholder="Apex Hackathon 2026"
                    required 
                  />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Calendar</label>
                  <select
                    value={newEventOrg}
                    onChange={e => setNewEventOrg(e.target.value)}
                    className="form-control"
                  >
                    <option value="">Personal Event (Independent)</option>
                    {orgs.map((org: any) => (
                      <option key={org._id} value={org._id}>{org.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Event Type</label>
                  <select 
                    value={newEventType} 
                    onChange={e => setNewEventType(e.target.value as any)} 
                    className="form-control"
                  >
                    <option value="meetup">Meetup</option>
                    <option value="hackathon">Hackathon</option>
                    <option value="workshop">Workshop</option>
                    <option value="ctf">CTF</option>
                    <option value="webinar">Webinar</option>
                    <option value="conference">Conference</option>
                  </select>
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Capacity Limit</label>
                  <input 
                    type="number" 
                    value={newEventCap} 
                    onChange={e => setNewEventCap(Number(e.target.value))} 
                    className="form-control" 
                    required 
                  />
                </div>
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Description Details</label>
                <textarea 
                  rows={4}
                  value={newEventDesc} 
                  onChange={e => setNewEventDesc(e.target.value)} 
                  className="form-control" 
                  placeholder="Introduce the agenda and rules here..."
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Start Date & Time</label>
                  <input 
                    type="datetime-local" 
                    value={newEventStart} 
                    onChange={e => setNewEventStart(e.target.value)} 
                    className="form-control" 
                    required 
                  />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">End Date & Time</label>
                  <input 
                    type="datetime-local" 
                    value={newEventEnd} 
                    onChange={e => setNewEventEnd(e.target.value)} 
                    className="form-control" 
                    required 
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
                <div className="form-group" style={{ margin: 0, flex: '1 1 240px' }}>
                  <label className="form-label">Location (URL or physical address)</label>
                  <input
                    type="text"
                    value={newEventLoc}
                    onChange={e => setNewEventLoc(e.target.value)}
                    className="form-control"
                    placeholder="Virtual / Discord or Address"
                    required
                  />
                </div>
                <label htmlFor="onlineCheck" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.85rem', height: '42px', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                  <input
                    type="checkbox"
                    id="onlineCheck"
                    checked={newEventOnline}
                    onChange={e => setNewEventOnline(e.target.checked)}
                  />
                  Online event
                </label>
              </div>

              {/* Custom Registration Fields Builder */}
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1rem', marginTop: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 650 }}>Custom Registration Form Questions</span>
                  <button type="button" onClick={addCustomField} className="btn btn-secondary btn-sm" style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}>
                    + Add Question
                  </button>
                </div>
                {customFields.map((field, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <input 
                      type="text" 
                      placeholder="Question Label (e.g. GitHub URL)" 
                      value={field.label}
                      onChange={e => updateCustomField(idx, 'label', e.target.value)}
                      className="form-control"
                      style={{ flexGrow: 1, padding: '0.35rem 0.6rem', fontSize: '0.8rem', height: '30px' }}
                      required
                    />
                    <select 
                      value={field.type}
                      onChange={e => updateCustomField(idx, 'type', e.target.value)}
                      className="form-control"
                      style={{ padding: '0.35rem 0.6rem', fontSize: '0.8rem', height: '30px', width: '100px' }}
                    >
                      <option value="text">Text</option>
                      <option value="textarea">Textarea</option>
                      <option value="checkbox">Checkbox</option>
                      <option value="url">URL</option>
                    </select>
                    <label style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                      <input 
                        type="checkbox" 
                        checked={field.required}
                        onChange={e => updateCustomField(idx, 'required', e.target.checked)}
                      />
                      Req.
                    </label>
                    <button type="button" onClick={() => removeCustomField(idx)} className="btn btn-danger btn-sm" style={{ padding: '0.35rem' }}>
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>

              {newEventError && <div style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>{newEventError}</div>}
              
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                <button type="submit" disabled={createEventLoading} className="btn btn-primary" style={{ flexGrow: 1 }}>
                  {createEventLoading ? 'Creating...' : 'Create Event'}
                </button>
                <button type="button" onClick={() => setShowEventForm(false)} className="btn btn-secondary">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
