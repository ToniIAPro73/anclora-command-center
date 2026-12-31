import { useEffect, useRef, useState } from 'react'
import type {
  AccessNotification,
  DashboardLanguage,
  DashboardShellProps,
  DashboardTheme,
} from './dashboard-shell.types'

const themeIcons: Record<DashboardTheme, () => React.ReactNode> = {
  dark: MoonIcon,
  light: SunIcon,
  system: ScreenIcon,
}

const NEXT_THEME: Record<DashboardTheme, DashboardTheme> = {
  dark: 'light',
  light: 'system',
  system: 'dark',
}

const NEXT_LANG: Record<DashboardLanguage, DashboardLanguage> = {
  es: 'en',
  en: 'de',
  de: 'es',
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M15.5 3.5a8 8 0 1 0 5 14.2A8.5 8.5 0 0 1 15.5 3.5Z"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 2.5v2.2M12 19.3v2.2M4.7 4.7l1.6 1.6M17.7 17.7l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.7 19.3l1.6-1.6M17.7 6.3l1.6-1.6"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function ScreenIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7A2.5 2.5 0 0 1 17.5 16h-11A2.5 2.5 0 0 1 4 13.5v-7ZM9 20h6"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function GlobeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M3.6 9h16.8M3.6 15h16.8M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
    </svg>
  )
}

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M15 17H5.5a1.5 1.5 0 0 1-1.2-2.4l1.1-1.5a4 4 0 0 0 .8-2.4V9a5.8 5.8 0 0 1 11.6 0v1.7a4 4 0 0 0 .8 2.4l1.1 1.5A1.5 1.5 0 0 1 18.5 17H15Zm-5 0a2 2 0 0 0 4 0"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M4 7h16M4 12h16M4 17h16"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.9"
      />
    </svg>
  )
}

const NOTIF_COPY: Record<
  DashboardLanguage,
  {
    title: string
    empty: string
    markAll: string
    markRead: string
    openRequest: string
    bellAria: (count: number) => string
    menuAria: string
  }
> = {
  es: {
    title: 'Avisos de acceso',
    empty: 'Sin avisos pendientes.',
    markAll: 'Marcar todas',
    markRead: 'Marcar leída',
    openRequest: 'Abrir en Accesos',
    bellAria: (n) => (n > 0 ? `Avisos (${n} sin leer)` : 'Avisos'),
    menuAria: 'Abrir navegación',
  },
  en: {
    title: 'Access notifications',
    empty: 'No notifications yet.',
    markAll: 'Mark all read',
    markRead: 'Mark read',
    openRequest: 'Open in Access',
    bellAria: (n) => (n > 0 ? `Notifications (${n} unread)` : 'Notifications'),
    menuAria: 'Open navigation',
  },
  de: {
    title: 'Zugangshinweise',
    empty: 'Keine Hinweise vorhanden.',
    markAll: 'Alle gelesen',
    markRead: 'Als gelesen',
    openRequest: 'In Zugänge öffnen',
    bellAria: (n) => (n > 0 ? `Hinweise (${n} ungelesen)` : 'Hinweise'),
    menuAria: 'Navigation öffnen',
  },
}

export function DashboardShell({
  activeSection,
  backToGroupLabel,
  brandLine,
  children,
  language,
  languageAriaLabel,
  navAriaLabel,
  navItems,
  notifications = [],
  unreadNotificationsCount = 0,
  onOpenNotification,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onNavigate,
  onOpenSearch,
  searchLabel,
  setLanguage,
  setTheme,
  theme,
  themeAriaLabel,
  themeLabels,
}: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [bellOpen, setBellOpen] = useState(false)
  const bellRef = useRef<HTMLDivElement>(null)
  const nt = NOTIF_COPY[language]
  const ThemeIcon = themeIcons[theme]

  useEffect(() => {
    if (!bellOpen) return
    const onPointerDown = (e: PointerEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setBellOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBellOpen(false)
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [bellOpen])

  const handleNavClick = (id: DashboardShellProps['activeSection'], href: string) => {
    setSidebarOpen(false)
    onNavigate(id, href)
  }

  const handleOpenNotification = (item: AccessNotification) => {
    setBellOpen(false)
    onOpenNotification?.(item)
  }

  return (
    <div className="cc-layout">
      <header className="cc-header">
        <div className="cc-header__inner">
          <div className="cc-header__left">
            <button
              type="button"
              className="cc-icon-btn cc-menu-btn"
              aria-label={nt.menuAria}
              aria-expanded={sidebarOpen}
              onClick={() => setSidebarOpen((v) => !v)}
            >
              <MenuIcon />
            </button>
            <div className="cc-brand">
              <img
                className="cc-brand__logo"
                src="/brand/anclora-command-center.webp"
                alt="Logo Anclora Command Center"
              />
              <div className="cc-brand__text">
                <h1 className="cc-brand__name">ANCLORA COMMAND CENTER</h1>
                <p className="cc-brand__line">{brandLine}</p>
              </div>
            </div>
          </div>

          <div className="cc-header__right">
            <button type="button" className="cc-pill-btn cc-search-btn" onClick={onOpenSearch}>
              <span className="cc-kbd" aria-hidden="true">⌘K</span>
              <span>{searchLabel}</span>
            </button>

            <div className="cc-bell-wrap" ref={bellRef}>
              <button
                type="button"
                className="cc-icon-btn cc-bell-btn"
                aria-label={nt.bellAria(unreadNotificationsCount)}
                aria-expanded={bellOpen}
                onClick={() => setBellOpen((v) => !v)}
              >
                <BellIcon />
                {unreadNotificationsCount > 0 && (
                  <span className="cc-bell-badge" aria-hidden="true">
                    {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div className="cc-bell-popover" role="region" aria-label={nt.title}>
                  <div className="cc-bell-popover__head">
                    <strong>{nt.title}</strong>
                    {unreadNotificationsCount > 0 && onMarkAllNotificationsRead && (
                      <button
                        type="button"
                        className="cc-link-btn"
                        onClick={() => onMarkAllNotificationsRead()}
                      >
                        {nt.markAll}
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="cc-bell-popover__empty">{nt.empty}</p>
                  ) : (
                    <ul className="cc-bell-list">
                      {notifications.map((n) => (
                        <li key={n.id} className={`cc-bell-item${n.readAt ? '' : ' is-unread'}`}>
                          <button
                            type="button"
                            className="cc-bell-item__main"
                            onClick={() => handleOpenNotification(n)}
                          >
                            <span className="cc-bell-item__title">
                              {!n.readAt && <span className="cc-unread-dot" aria-hidden="true" />}
                              <span>{n.displayName || n.email}</span>
                            </span>
                            <span className="cc-bell-item__meta">
                              {n.email} · {n.plan}
                              {n.selectedApps?.length ? ` (${n.selectedApps.join(', ')})` : ''}
                            </span>
                            <span className="cc-bell-item__cta">{nt.openRequest} →</span>
                          </button>
                          {!n.readAt && onMarkNotificationRead && (
                            <button
                              type="button"
                              className="cc-link-btn cc-bell-item__read"
                              onClick={() => onMarkNotificationRead(n.id)}
                            >
                              {nt.markRead}
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              className="cc-pill-btn cc-lang-btn"
              aria-label={languageAriaLabel}
              title={languageAriaLabel}
              onClick={() => setLanguage(NEXT_LANG[language])}
            >
              <GlobeIcon />
              <span>{language.toUpperCase()}</span>
            </button>

            <button
              type="button"
              className="cc-icon-btn cc-theme-btn"
              aria-label={`${themeAriaLabel}: ${themeLabels[theme]}`}
              title={themeLabels[theme]}
              onClick={() => setTheme(NEXT_THEME[theme])}
            >
              <ThemeIcon />
            </button>
          </div>
        </div>
      </header>

      <div className="cc-workspace">
        {sidebarOpen && (
          <div
            className="cc-sidebar-backdrop"
            aria-hidden="true"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <aside className={`cc-sidebar${sidebarOpen ? ' is-open' : ''}`} aria-label={navAriaLabel}>
          <nav className="cc-sidebar__nav" aria-label={navAriaLabel}>
            {navItems.map((item) => (
              <a
                key={item.id}
                aria-current={item.id === activeSection ? 'page' : undefined}
                className={`cc-nav-link${item.id === activeSection ? ' is-active' : ''}`}
                href={item.href}
                onClick={(event) => {
                  event.preventDefault()
                  handleNavClick(item.id, item.href)
                }}
              >
                <span>{item.label}</span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="cc-nav-badge">{item.badge}</span>
                )}
              </a>
            ))}
          </nav>

          <div className="cc-sidebar__footer">
            <a
              className="cc-sidebar__backlink"
              href="https://anclora-group.vercel.app/workspace"
              target="_blank"
              rel="noreferrer"
            >
              {backToGroupLabel}
            </a>
          </div>
        </aside>

        <main className="cc-main">{children}</main>
      </div>
    </div>
  )
}
