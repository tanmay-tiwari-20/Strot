'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowUpRight, Bell, CalendarDays, ChevronDown, ClipboardList, LayoutDashboard, Megaphone, Moon, Sun, Ticket } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import Logo from './Logo';
import { requestJson, useJson } from '@/lib/client';

type Viewer = { canReviewEvents?: boolean };
type Notification = { _id: string; title: string; message: string; read: boolean };

const primaryLinks = [
  { href: '/events', label: 'Events' },
  { href: '/archive', label: 'Archive' },
];

const groups = {
  organizers: {
    label: 'For organizers',
    paths: ['/host', '/organizer'],
    links: [
      { href: '/host', label: 'Hosting overview', description: 'See how organizing an event works.', icon: Megaphone },
      { href: '/organizer', label: 'Organizer console', description: 'Manage registrations, teams, and submissions.', icon: LayoutDashboard },
    ],
    featured: { href: '/organizer/new', label: 'Create an event', description: 'Set up your event page and open registration.' },
  },
  community: {
    label: 'Community',
    paths: ['/calendars', '/orgs', '/dashboard'],
    links: [
      { href: '/calendars', label: 'Community calendars', description: 'Follow the communities that host your favorite events.', icon: CalendarDays },
      { href: '/dashboard', label: 'My Programs', description: 'Find your teams, deadlines, and entry passes.', icon: Ticket },
    ],
    featured: { href: 'https://hack-shastra.vercel.app/', label: 'Meet HackShastra', description: 'Get to know the student community behind Strot.' },
  },
};

const groupNames = ['organizers', 'community'] as const;
const reviewLink = { href: '/organizer/review', label: 'Review queue', description: 'Review events that are ready for approval.', icon: ClipboardList };

type GroupName = typeof groupNames[number];
type Menu = { panel: GroupName | 'mobile'; mode: 'closed' | 'hover' | 'click' };

export function Brand({ href = '/' }: { href?: string }) {
  return <Link className="brand" aria-label="Strot home" href={href}><Logo /></Link>;
}

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const headerRef = useRef<HTMLElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const hoverTimeout = useRef<number>(undefined);
  const [menu, setMenu] = useState<Menu>({ panel: 'organizers', mode: 'closed' });
  const [inbox, setInbox] = useState(false);
  const [notice, setNotice] = useState('');
  const session = useJson<{ user: Viewer | null }>('/api/auth/me?path=' + encodeURIComponent(pathname));
  const user = session.data?.user;
  const notifications = useJson<{ notifications: Notification[] }>(user ? '/api/notifications' : null);
  const alerts = notifications.data?.notifications ?? [];
  const unread = alerts.filter(item => !item.read).length;
  const expanded = menu.mode !== 'closed';

  const closeMenus = useCallback(() => {
    setMenu(current => current.mode === 'closed' ? current : { ...current, mode: 'closed' });
    setInbox(false);
  }, []);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const desktop = window.matchMedia('(min-width: 768px)');
    const syncScroll = () => header.toggleAttribute('data-scrolled', window.scrollY > 72);
    syncScroll();
    window.addEventListener('scroll', syncScroll, { passive: true });
    window.addEventListener('popstate', closeMenus);
    desktop.addEventListener('change', closeMenus);
    return () => {
      window.removeEventListener('scroll', syncScroll);
      window.removeEventListener('popstate', closeMenus);
      desktop.removeEventListener('change', closeMenus);
      window.clearTimeout(hoverTimeout.current);
    };
  }, [closeMenus]);

  useEffect(() => {
    if (!expanded && !inbox) return;

    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !shellRef.current?.contains(event.target)) closeMenus();
    }

    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      const shell = shellRef.current;
      if (shell?.contains(document.activeElement)) {
        const trigger = inbox ? 'notifications' : menu.panel;
        shell.querySelector<HTMLButtonElement>(`[data-nav-trigger="${trigger}"]`)?.focus();
      }
      closeMenus();
    }

    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('keydown', dismissOnEscape);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('keydown', dismissOnEscape);
    };
  }, [closeMenus, expanded, inbox, menu.panel]);

  function previewGroup(panel: GroupName, event: ReactPointerEvent<HTMLButtonElement>) {
    if (event.pointerType !== 'mouse' || panelRef.current?.contains(document.activeElement)) return;
    cancelHoverClose();
    setMenu(current => current.panel === panel && current.mode !== 'closed' ? current : { panel, mode: 'hover' });
    setInbox(false);
  }

  function cancelHoverClose() {
    window.clearTimeout(hoverTimeout.current);
  }

  function closePreview() {
    cancelHoverClose();
    hoverTimeout.current = window.setTimeout(() => {
      if (panelRef.current?.contains(document.activeElement)) return;
      setMenu(current => current.mode === 'hover' ? { ...current, mode: 'closed' } : current);
    }, 110);
  }

  function toggleMenu(panel: Menu['panel']) {
    setMenu(current => ({ panel, mode: current.panel === panel && current.mode === 'click' ? 'closed' : 'click' }));
    setInbox(false);
  }

  function toggleInbox() {
    setMenu(current => current.mode === 'closed' ? current : { ...current, mode: 'closed' });
    setInbox(value => !value);
  }

  function toggleTheme() {
    const theme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('strot-theme', theme); } catch { /* Theme still applies for this page. */ }
  }

  async function signOut() {
    setNotice('');
    try {
      await requestJson('/api/auth/logout', { method: 'POST' });
      session.reload();
      closeMenus();
      router.push('/');
      router.refresh();
    } catch {
      setNotice('Could not sign out. Try again.');
    }
  }

  async function markRead() {
    try {
      await requestJson('/api/notifications', { method: 'PUT', body: JSON.stringify({ markAll: true }) });
      notifications.reload();
    } catch {
      setNotice('Could not update notifications.');
    }
  }

  const isActive = (path: string) => pathname === path || pathname.startsWith(path + '/');
  const featured = groups[menu.panel === 'mobile' ? 'organizers' : menu.panel].featured;

  function groupLinks(group: GroupName) {
    const links = groups[group].links;
    return group === 'organizers' && user?.canReviewEvents ? [...links, reviewLink] : links;
  }

  const mobileOpen = expanded && menu.panel === 'mobile';
  const mainLinks = primaryLinks.map(({ href, label }) => (
    <Link key={href} className={'nav-link' + (isActive(href) ? ' active' : '')} href={href} aria-current={pathname === href ? 'page' : undefined} onPointerEnter={closePreview}>
      {label}
    </Link>
  ));

  return (
    <header className="site-header" ref={headerRef} data-expanded={expanded || undefined}>
      <div className="nav-backdrop" aria-hidden="true" />
      <div className="nav-shell" ref={shellRef} onPointerEnter={cancelHoverClose} onPointerLeave={closePreview}
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) closeMenus(); }}
        onClick={event => { if (event.target instanceof Element && event.target.closest('a')) closeMenus(); }}>
        <nav aria-label="Primary navigation">
          <div className="nav-inner">
            <Brand />
            <div className="primary-nav">
              {mainLinks}
              {groupNames.map(name => (
                <button key={name} type="button" className={'nav-link' + (groups[name].paths.some(isActive) ? ' active' : '')}
                  data-nav-trigger={name} aria-expanded={expanded && menu.panel === name} aria-controls="strot-nav-panel"
                  onPointerEnter={event => previewGroup(name, event)} onClick={() => toggleMenu(name)}>
                  {groups[name].label} <ChevronDown size={13} aria-hidden="true" />
                </button>
              ))}
            </div>
            <div className="nav-actions">
              <button type="button" className="icon-button theme-button" aria-label="Switch color theme" title="Switch color theme" onClick={toggleTheme}>
                <Moon className="show-dark" size={17} aria-hidden="true" />
                <Sun className="show-light" size={17} aria-hidden="true" />
              </button>
              <Link className="button button-quiet nav-host nav-desktop-action" href="/host">Host</Link>
              {user ? <>
                <Link className="button button-primary nav-desktop-action" href="/dashboard">My Programs</Link>
                <div className="notifications">
                  <button type="button" className="icon-button" data-nav-trigger="notifications" aria-label={unread ? 'Notifications, ' + unread + ' unread' : 'Notifications'} aria-expanded={inbox} onClick={toggleInbox}>
                    <Bell size={17} aria-hidden="true" />{unread > 0 && <i className="unread-dot" />}
                  </button>
                  {inbox && <div className="notification-panel">
                    <div className="split"><strong>Notifications</strong>{unread > 0 && <button className="text-button" onClick={markRead}>Mark all read</button>}</div>
                    {alerts.length ? alerts.slice(0, 8).map(item => <div className={'notification' + (!item.read ? ' unread' : '')} key={item._id}><strong>{item.title}</strong><p>{item.message}</p></div>) : <p className="muted">You’re all caught up.</p>}
                    <button className="button button-secondary button-small" onClick={signOut}>Sign out</button>
                    {notice && <p className="error-text" role="alert">{notice}</p>}
                  </div>}
                </div>
              </> : <Link className="button button-primary nav-desktop-action" href="/login">Sign in</Link>}
              <button type="button" className="icon-button mobile-toggle" data-nav-trigger="mobile" aria-label={mobileOpen ? 'Close menu' : 'Open menu'} aria-expanded={mobileOpen} aria-controls="strot-nav-panel" onClick={() => toggleMenu('mobile')} />
            </div>
          </div>
          <div className="nav-expansion" id="strot-nav-panel" ref={panelRef} inert={!expanded}>
            <div className="nav-clip">
              {menu.panel === 'mobile' ? (
                <div key="mobile" className="nav-mobile-panel nav-panel-content">
                  <div className="nav-mobile-links">{mainLinks}</div>
                  {groupNames.map(name => (
                    <div className="nav-mobile-group" key={name}>
                      <h2>{groups[name].label}</h2>
                      <div>
                        {[...groupLinks(name), groups[name].featured].map(({ href, label }) => <Link href={href} key={href} aria-current={pathname === href ? 'page' : undefined}>{label}</Link>)}
                      </div>
                    </div>
                  ))}
                  {!user && <Link className="button button-primary" href="/login">Sign in</Link>}
                </div>
              ) : (
                <div key={menu.panel} className="nav-desktop-panel nav-panel-content">
                  <div className="nav-panel-links">
                    {groupLinks(menu.panel).map(({ href, label, description, icon: Icon }) => (
                      <Link className="nav-panel-link" href={href} key={href} aria-current={pathname === href ? 'page' : undefined}>
                        <span className="nav-panel-icon"><Icon size={18} aria-hidden="true" /></span>
                        <span><strong>{label}</strong><small>{description}</small></span>
                        <ArrowUpRight className="nav-panel-arrow" size={16} aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                  <Link className="nav-feature" href={featured.href} aria-current={pathname === featured.href ? 'page' : undefined}>
                    <strong>{featured.label}</strong>
                    <small>{featured.description}</small>
                    <span><ArrowUpRight size={18} aria-hidden="true" /></span>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
}
