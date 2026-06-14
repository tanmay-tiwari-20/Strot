'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, MapPin, Globe, Users, Trophy, Megaphone, Terminal, ExternalLink, Check, Copy, AlertCircle } from 'lucide-react';
import Link from 'next/link';

export default function EventDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'about' | 'announcements' | 'submissions'>('about');
  
  // Registration Form State
  const [formResponses, setFormResponses] = useState<Record<string, string>>({});
  const [registering, setRegistering] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Team Form State
  const [teamName, setTeamName] = useState('');
  const [joinTeamId, setJoinTeamId] = useState('');
  const [teamError, setTeamError] = useState('');
  const [teamLoading, setTeamLoading] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  // Submission Form State
  const [githubUrl, setGithubUrl] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [selectedRound, setSelectedRound] = useState('r2');
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [showSubmissionForm, setShowSubmissionForm] = useState(false);

  useEffect(() => {
    fetchEventDetail();
  }, [slug]);

  const fetchEventDetail = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/events/by-slug/${slug}`);
      if (!res.ok) {
        throw new Error('Event not found');
      }
      const json = await res.json();
      setData(json);
      
      // Initialize registration form with empty strings
      if (json.event?.registrationForm) {
        const initialResponses: Record<string, string> = {};
        json.event.registrationForm.forEach((field: any) => {
          initialResponses[field.label] = '';
        });
        setFormResponses(initialResponses);
      }
    } catch (e) {
      console.error(e);
      setErrorMsg('Could not load event detail.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setRegistering(true);
      setErrorMsg('');
      const res = await fetch(`/api/events/${data.event._id}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ responses: formResponses }),
      });
      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || 'Failed to register');
      }
      // Re-fetch event details to update registration status
      fetchEventDetail();
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setRegistering(false);
    }
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setTeamLoading(true);
      setTeamError('');
      const res = await fetch(`/api/events/${data.event._id}/team`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create', teamName }),
      });
      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || 'Failed to create team');
      }
      setTeamName('');
      fetchEventDetail();
    } catch (e: any) {
      setTeamError(e.message);
    } finally {
      setTeamLoading(false);
    }
  };

  const handleJoinTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setTeamLoading(true);
      setTeamError('');
      const res = await fetch(`/api/events/${data.event._id}/team`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'join', teamId: joinTeamId }),
      });
      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || 'Failed to join team');
      }
      setJoinTeamId('');
      fetchEventDetail();
    } catch (e: any) {
      setTeamError(e.message);
    } finally {
      setTeamLoading(false);
    }
  };

  const handleSubmitProject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitLoading(true);
      setSubmitError('');
      setSubmitSuccess(false);
      const res = await fetch(`/api/events/${data.event._id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          githubUrl,
          demoUrl,
          roundId: selectedRound
        }),
      });
      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || 'Failed to submit project');
      }
      setSubmitSuccess(true);
      setShowSubmissionForm(false);
      setGithubUrl('');
      setDemoUrl('');
      fetchEventDetail();
    } catch (e: any) {
      setSubmitError(e.message);
    } finally {
      setSubmitLoading(false);
    }
  };

  const copyTeamCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1rem' }}>
        <div className="spinner" style={{ width: '40px', height: '40px' }} />
        <span style={{ fontSize: '0.9rem', color: 'var(--muted)' }}>Retrieving event details...</span>
      </div>
    );
  }

  if (errorMsg && !data) {
    return (
      <div className="container" style={{ paddingTop: '5rem', textAlign: 'center' }}>
        <AlertCircle size={40} style={{ color: 'var(--danger)', marginBottom: '1rem' }} />
        <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Failed to Load Event</h2>
        <p style={{ color: 'var(--muted)', marginBottom: '1.5rem' }}>{errorMsg}</p>
        <button onClick={() => router.push('/events')} className="btn btn-primary">Back to Directory</button>
      </div>
    );
  }

  const { event, announcements, userRegistration, userTeam, submissions, registrationCount } = data;

  const formatDateRange = (start: string, end: string) => {
    const s = new Date(start);
    const e = new Date(end);
    const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' };
    return `${s.toLocaleString('en-US', options)} - ${e.toLocaleString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
  };

  // Convert custom description markdown headings and lists to JSX
  const renderDescription = (text: string) => {
    return text.split('\n').map((line, i) => {
      if (line.startsWith('### ')) {
        return <h3 key={i} style={{ fontSize: '1.25rem', fontWeight: 700, margin: '1.5rem 0 0.5rem 0', color: 'var(--text)' }}>{line.replace('### ', '')}</h3>;
      }
      if (line.startsWith('- ')) {
        return <li key={i} style={{ marginLeft: '1.5rem', color: 'var(--muted)', marginBottom: '0.4rem', fontSize: '0.95rem' }}>{line.replace('- ', '')}</li>;
      }
      if (line.startsWith('1. ')) {
        return <li key={i} style={{ marginLeft: '1.5rem', color: 'var(--muted)', marginBottom: '0.4rem', fontSize: '0.95rem', listStyleType: 'decimal' }}>{line.replace(/^\d+\.\s+/, '')}</li>;
      }
      if (line.trim() === '') {
        return <div key={i} style={{ height: '0.75rem' }} />;
      }
      return <p key={i} style={{ fontSize: '0.95rem', color: 'var(--muted)', marginBottom: '0.5rem', lineHeight: 1.6 }}>{line}</p>;
    });
  };

  return (
    <div style={{ flexGrow: 1, paddingBottom: '6rem' }}>
      {/* Large Banner Cover */}
      <div style={{ width: '100%', height: 'clamp(220px, 38vw, 360px)', position: 'relative', overflow: 'hidden', borderBottom: '1px solid var(--border)' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={event.banner} alt={event.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        <div style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          background: 'linear-gradient(to top, rgba(10,11,15,0.96) 0%, rgba(10,11,15,0) 100%)',
          padding: '2rem 0',
        }}>
          <div className="container">
            <span className={`badge badge-${event.type}`} style={{ marginBottom: '0.75rem' }}>{event.type}</span>
            <h1 style={{ fontSize: 'clamp(1.6rem, 5vw, 2.5rem)', fontWeight: 820, letterSpacing: '-0.04em', lineHeight: '1.1', color: '#fff' }}>{event.title}</h1>
          </div>
        </div>
      </div>

      <div className="container" style={{ paddingTop: '3rem' }}>
        <div className="event-detail-layout">

          {/* Left Column: Details, Agenda, Submissions */}
          <div>
            {/* Tabs bar */}
            <div style={{ display: 'flex', gap: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem', marginBottom: '2rem' }}>
              <button 
                onClick={() => setActiveTab('about')}
                style={{ fontSize: '0.9rem', paddingBottom: '0.5rem', borderBottom: activeTab === 'about' ? '2px solid var(--text)' : 'none', color: activeTab === 'about' ? 'var(--text)' : 'var(--muted)', fontWeight: activeTab === 'about' ? 600 : 400 }}
              >
                About
              </button>
              <button 
                onClick={() => setActiveTab('announcements')}
                style={{ fontSize: '0.9rem', paddingBottom: '0.5rem', borderBottom: activeTab === 'announcements' ? '2px solid var(--text)' : 'none', color: activeTab === 'announcements' ? 'var(--text)' : 'var(--muted)', fontWeight: activeTab === 'announcements' ? 600 : 400, display: 'flex', alignItems: 'center', gap: '0.3rem' }}
              >
                Announcements
                {announcements.length > 0 && (
                  <span style={{ fontSize: '0.7rem', backgroundColor: 'var(--border)', padding: '0.1rem 0.4rem', borderRadius: '10px' }}>{announcements.length}</span>
                )}
              </button>
              {event.type === 'hackathon' && (
                <button 
                  onClick={() => setActiveTab('submissions')}
                  style={{ fontSize: '0.9rem', paddingBottom: '0.5rem', borderBottom: activeTab === 'submissions' ? '2px solid var(--text)' : 'none', color: activeTab === 'submissions' ? 'var(--text)' : 'var(--muted)', fontWeight: activeTab === 'submissions' ? 600 : 400, display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                >
                  Showcase
                  {submissions.length > 0 && (
                    <span style={{ fontSize: '0.7rem', backgroundColor: 'var(--border)', padding: '0.1rem 0.4rem', borderRadius: '10px' }}>{submissions.length}</span>
                  )}
                </button>
              )}
            </div>

            {/* Tab content */}
            <div>
              {activeTab === 'about' && (
                <div>
                  <div style={{ marginBottom: '2.5rem' }}>
                    {renderDescription(event.description)}
                  </div>

                  {event.rounds && event.rounds.length > 0 && (
                    <div style={{ marginTop: '2.5rem', borderTop: '1px solid var(--border)', paddingTop: '2rem' }}>
                      <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Trophy size={18} /> Hackathon Rounds & Deadlines
                      </h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {event.rounds.map((round: any, i: number) => (
                          <div key={round.id} style={{ display: 'flex', border: '1px solid var(--border)', backgroundColor: 'var(--surface)', borderRadius: '8px', padding: '1rem', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                              <h4 style={{ fontSize: '0.95rem', fontWeight: 700 }}>Round {i+1}: {round.name}</h4>
                              <p style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: '0.2rem' }}>{round.description}</p>
                            </div>
                            <div style={{ textAlign: 'right', fontSize: '0.8rem' }}>
                              <span style={{ color: 'var(--muted)', display: 'block' }}>Deadline</span>
                              <span style={{ fontWeight: 600 }}>{new Date(round.deadline).toLocaleString()}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'announcements' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {announcements.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '4rem 0', border: '1px dashed var(--border)', borderRadius: '8px' }}>
                      <Megaphone size={32} style={{ color: 'var(--muted)', marginBottom: '0.75rem' }} />
                      <p style={{ fontSize: '0.9rem', color: 'var(--muted)' }}>No announcements have been posted yet.</p>
                    </div>
                  ) : (
                    announcements.map((ann: any) => (
                      <div key={ann._id} style={{ border: '1px solid var(--border)', backgroundColor: 'var(--card)', padding: '1.5rem', borderRadius: '10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', fontSize: '0.8rem' }}>
                          <span style={{ fontWeight: 650, color: 'var(--text)' }}>Posted by {ann.createdBy?.name || 'Organizer'}</span>
                          <span style={{ color: 'var(--muted)' }}>{new Date(ann.createdAt).toLocaleString()}</span>
                        </div>
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.5rem' }}>{ann.title}</h3>
                        <p style={{ fontSize: '0.875rem', color: 'var(--muted)', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{ann.content}</p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'submissions' && (
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '1rem' }}>Project Showcase</h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--muted)', marginBottom: '2rem' }}>Browse projects built by teams during this hackathon.</p>
                  
                  {submissions.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '4rem 0', border: '1px dashed var(--border)', borderRadius: '8px' }}>
                      <Terminal size={32} style={{ color: 'var(--muted)', marginBottom: '0.75rem' }} />
                      <p style={{ fontSize: '0.9rem', color: 'var(--muted)' }}>No submissions evaluated yet.</p>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                      {submissions.map((sub: any) => (
                        <div key={sub._id} style={{ border: '1px solid var(--border)', backgroundColor: 'var(--card)', borderRadius: '10px', overflow: 'hidden' }}>
                          <div style={{ padding: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border)', backgroundColor: 'var(--surface)' }}>
                            <div>
                              <h4 style={{ fontSize: '1rem', fontWeight: 750 }}>Team {sub.teamId?.name || 'Unknown'}</h4>
                              <p style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
                                Members: {sub.teamId?.members?.map((m: any) => m.name).join(', ')}
                              </p>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <span style={{ fontSize: '0.75rem', color: 'var(--muted)', display: 'block' }}>Score</span>
                              <span style={{ fontSize: '1.25rem', fontWeight: 850, color: 'var(--success)' }}>{sub.score || 0}/100</span>
                            </div>
                          </div>
                          <div style={{ padding: '1.25rem' }}>
                            <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                              {sub.githubUrl && (
                                <a href={sub.githubUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                                  GitHub Repo <ExternalLink size={12} />
                                </a>
                              )}
                              {sub.demoUrl && (
                                <a href={sub.demoUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                                  Demo Video <ExternalLink size={12} />
                                </a>
                              )}
                            </div>
                            {sub.feedback && (
                              <div style={{ borderLeft: '2px solid var(--border)', paddingLeft: '1rem', marginTop: '1rem' }}>
                                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--muted)', fontWeight: 600 }}>Organizer Feedback</span>
                                <p style={{ fontSize: '0.85rem', color: 'var(--muted)', marginTop: '0.25rem', fontStyle: 'italic' }}>"{sub.feedback}"</p>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: RSVP sticky details */}
          <aside className="event-aside">
            <div style={{ border: '1px solid var(--border)', backgroundColor: 'var(--card)', borderRadius: '16px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div>
                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--muted)', letterSpacing: '0.05em', fontWeight: 600 }}>Date & Time</span>
                <p style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text)', marginTop: '0.25rem' }}>{formatDateRange(event.startDate, event.endDate)}</p>
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--muted)', letterSpacing: '0.05em', fontWeight: 600 }}>Location</span>
                <p style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text)', marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  {event.isOnline ? <Globe size={14} /> : <MapPin size={14} />}
                  {event.location}
                </p>
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--muted)', letterSpacing: '0.05em', fontWeight: 600 }}>Capacity</span>
                <p style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text)', marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Users size={14} /> {registrationCount} / {event.capacity} registered
                </p>
              </div>

              <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1.5rem' }}>
                {userRegistration ? (
                  /* User is registered */
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ backgroundColor: 'rgba(22,163,74,0.08)', border: '1px solid rgba(22,163,74,0.25)', padding: '0.75rem', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--success)' }}>
                      <Check size={18} />
                      <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>You are registered</span>
                    </div>

                    {/* Team management section for hackathons */}
                    {event.type === 'hackathon' && (
                      <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1rem', marginTop: '0.5rem' }}>
                        {userTeam ? (
                          /* User has a team */
                          <div>
                            <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--muted)', fontWeight: 600 }}>Your Team</span>
                            <h4 style={{ fontSize: '1rem', fontWeight: 750, marginTop: '0.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              {userTeam.name}
                              <button 
                                onClick={() => copyTeamCode(userTeam._id)}
                                style={{ fontSize: '0.7rem', color: 'var(--muted)', border: '1px solid var(--border)', padding: '0.2rem 0.4rem', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '0.2rem' }}
                              >
                                {copiedId ? 'Copied' : <><Copy size={10} /> Code</>}
                              </button>
                            </h4>
                            <p style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: '0.5rem' }}>
                              Members: {userTeam.members.map((m: any) => m.name).join(', ')}
                            </p>

                            {/* Project Submission Trigger */}
                            <div style={{ marginTop: '1rem' }}>
                              {!showSubmissionForm ? (
                                <button onClick={() => setShowSubmissionForm(true)} className="btn btn-primary btn-sm" style={{ width: '100%' }}>
                                  Submit Project
                                </button>
                              ) : (
                                <form onSubmit={handleSubmitProject} style={{ border: '1px solid var(--border)', padding: '0.75rem', borderRadius: '8px', marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                  <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>Project Submission</span>
                                  
                                  <div className="form-group" style={{ margin: 0 }}>
                                    <label className="form-label" style={{ fontSize: '0.7rem' }}>GitHub Repository</label>
                                    <input 
                                      type="url" 
                                      placeholder="https://github.com/..." 
                                      value={githubUrl}
                                      onChange={e => setGithubUrl(e.target.value)}
                                      className="form-control"
                                      style={{ padding: '0.4rem', fontSize: '0.75rem' }}
                                      required
                                    />
                                  </div>

                                  <div className="form-group" style={{ margin: 0 }}>
                                    <label className="form-label" style={{ fontSize: '0.7rem' }}>Demo Link (YouTube/Loom)</label>
                                    <input 
                                      type="url" 
                                      placeholder="https://www.youtube.com/..." 
                                      value={demoUrl}
                                      onChange={e => setDemoUrl(e.target.value)}
                                      className="form-control"
                                      style={{ padding: '0.4rem', fontSize: '0.75rem' }}
                                      required
                                    />
                                  </div>

                                  {submitError && <span style={{ fontSize: '0.7rem', color: 'var(--danger)' }}>{submitError}</span>}

                                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    <button type="submit" disabled={submitLoading} className="btn btn-primary btn-sm" style={{ flexGrow: 1, fontSize: '0.75rem', padding: '0.3rem' }}>
                                      {submitLoading ? 'Uploading...' : 'Submit'}
                                    </button>
                                    <button type="button" onClick={() => setShowSubmissionForm(false)} className="btn btn-secondary btn-sm" style={{ padding: '0.3rem' }}>
                                      Cancel
                                    </button>
                                  </div>
                                </form>
                              )}
                              {submitSuccess && (
                                <p style={{ fontSize: '0.75rem', color: 'var(--success)', marginTop: '0.5rem', textAlign: 'center' }}>Project submitted successfully!</p>
                              )}
                            </div>
                          </div>
                        ) : (
                          /* User has no team - inline team creation */
                          <div>
                            <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--muted)', fontWeight: 600 }}>Team Formation</span>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '0.5rem' }}>
                              
                              {/* Create team */}
                              <form onSubmit={handleCreateTeam} style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                <input
                                  type="text"
                                  placeholder="Team Name"
                                  value={teamName}
                                  onChange={e => setTeamName(e.target.value)}
                                  className="form-control"
                                  style={{ padding: '0.4rem', fontSize: '0.75rem', height: '30px' }}
                                />
                                <button type="submit" disabled={teamLoading} className="btn btn-secondary btn-sm" style={{ width: '100%', fontSize: '0.75rem' }}>
                                  Create Team
                                </button>
                              </form>

                              <div style={{ textAlign: 'center', fontSize: '0.7rem', color: 'var(--muted)' }}>— OR —</div>

                              {/* Join team */}
                              <form onSubmit={handleJoinTeam} style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                <input
                                  type="text"
                                  placeholder="Paste 24-char Team Code"
                                  value={joinTeamId}
                                  onChange={e => setJoinTeamId(e.target.value)}
                                  className="form-control"
                                  style={{ padding: '0.4rem', fontSize: '0.75rem', height: '30px' }}
                                />
                                <button type="submit" disabled={teamLoading} className="btn btn-secondary btn-sm" style={{ width: '100%', fontSize: '0.75rem' }}>
                                  Join Team
                                </button>
                              </form>
                              {teamError && <span style={{ fontSize: '0.7rem', color: 'var(--danger)' }}>{teamError}</span>}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  /* User is NOT registered */
                  <div>
                    {/* Render RSVP form */}
                    <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      {event.registrationForm && event.registrationForm.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '0.5rem' }}>
                          <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--muted)', fontWeight: 600 }}>Registration Form</span>
                          {event.registrationForm.map((field: any) => (
                            <div key={field.label} className="form-group" style={{ margin: 0 }}>
                              <label className="form-label" style={{ fontSize: '0.8rem' }}>
                                {field.label} {field.required && <span style={{ color: 'var(--danger)' }}>*</span>}
                              </label>
                              {field.type === 'checkbox' ? (
                                <input 
                                  type="checkbox" 
                                  checked={formResponses[field.label] === 'true'} 
                                  onChange={(e) => setFormResponses({ ...formResponses, [field.label]: e.target.checked ? 'true' : 'false' })}
                                  style={{ alignSelf: 'flex-start' }}
                                />
                              ) : (
                                <input 
                                  type={field.type === 'url' ? 'url' : 'text'}
                                  value={formResponses[field.label]}
                                  onChange={(e) => setFormResponses({ ...formResponses, [field.label]: e.target.value })}
                                  className="form-control"
                                  style={{ padding: '0.5rem', fontSize: '0.8rem' }}
                                  required={field.required}
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {errorMsg && (
                        <div style={{ color: 'var(--danger)', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                          <AlertCircle size={12} /> {errorMsg}
                        </div>
                      )}

                      <button type="submit" disabled={registering} className="btn btn-primary" style={{ width: '100%' }}>
                        {registering ? 'Registering...' : event.type === 'meetup' ? 'Confirm RSVP' : 'Register for Event'}
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>

            {/* Organizer Info panel */}
            <div style={{ border: '1px solid var(--border)', backgroundColor: 'var(--surface)', borderRadius: '16px', padding: '1.5rem' }}>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--muted)', letterSpacing: '0.05em', fontWeight: 600 }}>Organizer</span>
              
              {event.organizationId ? (
                <Link href={`/orgs/${event.organizationId.slug}`} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.75rem' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={event.organizationId.logo} alt={event.organizationId.name} style={{ width: '40px', height: '40px', borderRadius: '6px', objectFit: 'cover' }} />
                  <div>
                    <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text)' }}>{event.organizationId.name}</h4>
                    <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>View organization profile</span>
                  </div>
                </Link>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.75rem' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {event.organizerId?.name.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h4 style={{ fontSize: '0.9rem', fontWeight: 700 }}>{event.organizerId?.name}</h4>
                    <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Independent Organizer</span>
                  </div>
                </div>
              )}
            </div>
          </aside>

        </div>
      </div>
    </div>
  );
}
