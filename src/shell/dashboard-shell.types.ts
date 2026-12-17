export type DashboardTheme = 'dark' | 'light' | 'system'
export type DashboardLanguage = 'es' | 'en' | 'de'
export type DashboardSection = 'overview' | 'products' | 'repositories' | 'services' | 'knowledge' | 'releases' | 'access'

export type DashboardNavItem = {
  id: DashboardSection
  href: string
  label: string
  badge?: number
}

export type AccessNotification = {
  id: string
  requestId: string
  sourceProduct?: string
  category?: string
  email: string
  displayName: string
  company?: string | null
  plan: string
  selectedApps: string[]
  requestStatus?: string
  readAt: string | null
  createdAt: string
}

export type DashboardShellProps = {
  activeSection: DashboardSection
  backToGroupLabel: string
  brandLine: string
  children: React.ReactNode
  language: DashboardLanguage
  languageAriaLabel: string
  navAriaLabel: string
  navItems: DashboardNavItem[]
  notifications?: AccessNotification[]
  unreadNotificationsCount?: number
  onOpenNotification?: (notification: AccessNotification) => void
  onMarkNotificationRead?: (id: string) => void
  onMarkAllNotificationsRead?: () => void
  onNavigate: (section: DashboardSection, href: string) => void
  onOpenSearch: () => void
  searchLabel: string
  setLanguage: (language: DashboardLanguage) => void
  setTheme: (theme: DashboardTheme) => void
  theme: DashboardTheme
  themeAriaLabel: string
  themeLabels: Record<DashboardTheme, string>
}
