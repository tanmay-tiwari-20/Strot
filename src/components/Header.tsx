'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Bell, LogOut, User, Shield, Menu, X } from 'lucide-react';
import Logo from './Logo';

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    fetchSession();
  }, [pathname]);

  // Close transient menus whenever the route changes
  useEffect(() => {
    setMobileOpen(false);
    setShowNotifications(false);
  }, [pathname]);

  const fetchSession = async () => {
    try {
      const res = await fetch('/api/auth/me');
      const data = await res.json();
      if (data.user) {
        setCurrentUser(data.user);
        fetchNotifications();
      } else {
        setCurrentUser(null);
        setNotifications([]);
      }
    } catch (e) {
      console.error('Session fetch error:', e);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications');
      const data = await res.json();
      if (data.notifications) setNotifications(data.notifications);
    } catch (e) {
      console.error('Notifications fetch error:', e);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setCurrentUser(null);
      setMobileOpen(false);
      router.push('/');
      router.refresh();
    } catch (e) {
      console.error('Logout error:', e);
    }
  };

  const markAllRead = async () => {
    try {
      await fetch('/api/notifications', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      fetchNotifications();
    } catch (e) {
      console.error(e);
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const isOrganizer = currentUser && currentUser.role === 'organizer';

  return (
    <header className="header">
      <div className="container header-inner">
        <Link href="/" aria-label="Strot home">
          <Logo size={28} />
        </Link>

        {/* Desktop navigation */}
        <nav className="nav-desktop">
          <Link href="/events" className={`nav-link ${pathname === '/events' ? 'active' : ''}`}>
            Discover Events
          </Link>

          <Link href="/calendars" className={`nav-link ${pathname.startsWith('/calendars') ? 'active' : ''}`}>
            Calendars
          </Link>

          {isOrganizer && (
            <Link href="/dashboard" className={`nav-link ${pathname.startsWith('/dashboard') ? 'active' : ''}`}>
              Dashboard
            </Link>
          )}

          {currentUser ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', position: 'relative' }}>
              {/* Notification bell */}
              <button
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  if (unreadCount > 0) markAllRead();
                }}
                className="nav-link"
                aria-label="Notifications"
                style={{ position: 'relative', display: 'flex', alignItems: 'center' }}
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span style={{
                    position: 'absolute', top: '-4px', right: '-4px',
                    background: 'var(--danger)', color: '#fff', fontSize: '0.6rem',
                    borderRadius: '50%', width: '15px', height: '15px',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700,
                  }}>
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div style={{
                  position: 'absolute', top: '38px', right: '0', width: '320px',
                  background: 'var(--surface)',
                  border: '1px solid var(--border-strong)', borderRadius: '12px',
                  boxShadow: 'var(--shadow-md)', padding: '1rem',
                  zIndex: 200, maxHeight: '350px', overflowY: 'auto',
                }}>
                  <h4 style={{ fontSize: '0.85rem', marginBottom: '0.75rem', fontWeight: 700 }}>Notifications</h4>
                  {notifications.length === 0 ? (
                    <p style={{ fontSize: '0.75rem', textAlign: 'center', padding: '1rem 0', color: 'var(--muted)' }}>No notifications yet</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      {notifications.map((notif) => (
                        <div key={notif._id} style={{ borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem', opacity: notif.read ? 0.6 : 1 }}>
                          <h5 style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text)' }}>{notif.title}</h5>
                          <p style={{ fontSize: '0.72rem', color: 'var(--muted)', marginTop: '0.15rem' }}>{notif.message}</p>
                          <span style={{ fontSize: '0.625rem', color: 'var(--faint)', display: 'block', marginTop: '0.25rem' }}>
                            {new Date(notif.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <span style={{
                fontSize: '0.82rem', color: 'var(--text)', display: 'flex', alignItems: 'center',
                gap: '0.4rem', background: 'var(--fill)', padding: '0.35rem 0.75rem',
                borderRadius: '8px', fontWeight: 600,
              }}>
                <User size={14} /> {currentUser.name}
              </span>

              {isOrganizer && (
                <Link href="/dashboard" className="btn btn-secondary btn-sm" style={{ fontSize: '0.75rem' }}>
                  <Shield size={13} /> Admin
                </Link>
              )}

              <button onClick={handleLogout} className="btn btn-secondary btn-sm" title="Sign Out" aria-label="Sign out">
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Link href="/login" className="btn btn-secondary btn-sm">Login</Link>
              <Link href="/signup" className="btn btn-primary btn-sm">Sign Up</Link>
            </div>
          )}
        </nav>

        {/* Mobile hamburger */}
        <button
          className="mobile-menu-btn"
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((v) => !v)}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="mobile-drawer">
          {currentUser && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem',
              color: 'var(--muted)', paddingBottom: '0.75rem',
            }}>
              <User size={15} /> Signed in as <strong style={{ color: 'var(--text)' }}>{currentUser.name}</strong>
            </div>
          )}

          <Link href="/events" className={`nav-link ${pathname === '/events' ? 'active' : ''}`}>
            Explore Events
          </Link>

          <Link href="/calendars" className={`nav-link ${pathname.startsWith('/calendars') ? 'active' : ''}`}>
            Calendars
          </Link>

          {isOrganizer && (
            <Link href="/dashboard" className={`nav-link ${pathname.startsWith('/dashboard') ? 'active' : ''}`}>
              Organizer Dashboard
            </Link>
          )}

          {currentUser ? (
            <button onClick={handleLogout} className="btn btn-secondary">
              <LogOut size={15} /> Sign Out
            </button>
          ) : (
            <>
              <Link href="/login" className="nav-link">Login</Link>
              <Link href="/signup" className="btn btn-primary">Sign Up</Link>
            </>
          )}
        </div>
      )}
    </header>
  );
}
