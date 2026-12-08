import type { DashboardLanguage } from '../../shell/dashboard-shell.types'
import type { CheckState, DeploymentState, ReleaseStatus } from '../../domain/releases'

export interface ReleasesCopy {
  locale: string
  title: string
  intro: string
  refresh: string
  refreshing: string
  loading: string
  error: string
  stale: string
  readAt: string
  filterLabel: string
  all: string
  status: Record<ReleaseStatus, string>
  noMatches: string
  checks: Record<CheckState, string>
  validation: string
  noPromotion: string
  promotionFailed: string
  promotionRunning: string
  upToDate: string
  pendingCommits: (n: number) => string
  diverged: string
  missing: string
  noDevelopment: string
  unreadable: string
  deployments: string
  noDeployments: string
  deployment: Record<DeploymentState, string>
  outdated: string
  rollback: string
  viaGithub: string
  viaActions: string
  branch: string
  manual: string
  unaffected: string
  registry: (shown: number, total: number, excluded: string) => string
  providerDown: (provider: string) => string
}

export const releasesCopy: Record<DashboardLanguage, ReleasesCopy> = {
  es: {
    locale: 'es-ES',
    title: 'Publicación y despliegues',
    intro: 'Ramas, validaciones, promociones y despliegues efectivos. Solo lectura: no promueve nada.',
    refresh: 'Actualizar',
    refreshing: 'Actualizando…',
    loading: 'Consultando GitHub y los proveedores…',
    error: 'No se pudo obtener el estado de publicación.',
    stale: 'La última consulta falló. Se muestran datos anteriores.',
    readAt: 'Consultado',
    filterLabel: 'Filtrar por estado',
    all: 'Todos',
    status: { attention: 'Con fallos', pending: 'Por promover', review: 'Por revisar', ok: 'Al día', unknown: 'Sin datos' },
    noMatches: 'Ningún repositorio en este estado.',
    checks: { passed: 'Validado', failed: 'Validación fallida', pending: 'Validando', none: 'Sin validaciones' },
    validation: 'Validación de development',
    noPromotion: 'Sin promoción: repositorio documental',
    promotionFailed: 'La última promoción falló',
    promotionRunning: 'Promoción en curso',
    upToDate: 'Al día',
    pendingCommits: (n) => (n === 1 ? '1 commit pendiente' : `${n} commits pendientes`),
    diverged: 'Divergente',
    missing: 'No existe',
    noDevelopment: 'Este repositorio no tiene rama development.',
    unreadable: 'GitHub no devolvió este repositorio.',
    deployments: 'Despliegues',
    noDeployments: 'Sin despliegues detectados.',
    deployment: { live: 'Activo', deploying: 'Desplegando', failed: 'Fallido', suspended: 'Suspendido', unknown: 'Sin confirmar' },
    outdated: 'Commit anterior',
    rollback: 'Respaldo',
    viaGithub: 'según GitHub',
    viaActions: 'según GitHub Actions',
    branch: 'rama',
    manual: 'despliegue manual',
    unaffected: 'código equivalente',
    registry: (shown, total, excluded) => `${shown} de ${total} repositorios del registro oficial. Retirados: ${excluded}.`,
    providerDown: (provider) => `${provider}: sin acceso completo desde este servidor. Sus datos pueden faltar.`,
  },
  en: {
    locale: 'en-GB',
    title: 'Releases and deployments',
    intro: 'Branches, validations, promotions and live deployments. Read-only: nothing is promoted.',
    refresh: 'Refresh',
    refreshing: 'Refreshing…',
    loading: 'Querying GitHub and the providers…',
    error: 'The release status could not be read.',
    stale: 'The last query failed. Showing earlier data.',
    readAt: 'Read',
    filterLabel: 'Filter by status',
    all: 'All',
    status: { attention: 'Failing', pending: 'To promote', review: 'To review', ok: 'Up to date', unknown: 'No data' },
    noMatches: 'No repository in this status.',
    checks: { passed: 'Validated', failed: 'Validation failed', pending: 'Validating', none: 'No validations' },
    validation: 'development validation',
    noPromotion: 'No promotion: documentation repository',
    promotionFailed: 'The last promotion failed',
    promotionRunning: 'Promotion running',
    upToDate: 'Up to date',
    pendingCommits: (n) => (n === 1 ? '1 commit pending' : `${n} commits pending`),
    diverged: 'Diverged',
    missing: 'Missing',
    noDevelopment: 'This repository has no development branch.',
    unreadable: 'GitHub did not return this repository.',
    deployments: 'Deployments',
    noDeployments: 'No deployments detected.',
    deployment: { live: 'Live', deploying: 'Deploying', failed: 'Failed', suspended: 'Suspended', unknown: 'Unconfirmed' },
    outdated: 'Older commit',
    rollback: 'Rollback',
    viaGithub: 'per GitHub',
    viaActions: 'per GitHub Actions',
    branch: 'branch',
    manual: 'manual deploy',
    unaffected: 'equivalent code',
    registry: (shown, total, excluded) => `${shown} of ${total} repositories in the official registry. Retired: ${excluded}.`,
    providerDown: (provider) => `${provider}: not fully readable from this server. Its data may be missing.`,
  },
  de: {
    locale: 'de-DE',
    title: 'Veröffentlichung und Deployments',
    intro: 'Branches, Prüfungen, Promotions und aktive Deployments. Nur Lesen: Es wird nichts befördert.',
    refresh: 'Aktualisieren',
    refreshing: 'Wird aktualisiert…',
    loading: 'GitHub und Anbieter werden abgefragt…',
    error: 'Der Veröffentlichungsstatus konnte nicht gelesen werden.',
    stale: 'Die letzte Abfrage ist fehlgeschlagen. Es werden ältere Daten angezeigt.',
    readAt: 'Abgefragt',
    filterLabel: 'Nach Status filtern',
    all: 'Alle',
    status: { attention: 'Fehlerhaft', pending: 'Zu befördern', review: 'Zu prüfen', ok: 'Aktuell', unknown: 'Keine Daten' },
    noMatches: 'Kein Repository mit diesem Status.',
    checks: { passed: 'Geprüft', failed: 'Prüfung fehlgeschlagen', pending: 'Prüfung läuft', none: 'Keine Prüfungen' },
    validation: 'Prüfung von development',
    noPromotion: 'Keine Promotion: Dokumentationsrepository',
    promotionFailed: 'Die letzte Promotion ist fehlgeschlagen',
    promotionRunning: 'Promotion läuft',
    upToDate: 'Aktuell',
    pendingCommits: (n) => (n === 1 ? '1 Commit ausstehend' : `${n} Commits ausstehend`),
    diverged: 'Abgewichen',
    missing: 'Fehlt',
    noDevelopment: 'Dieses Repository hat keinen development-Branch.',
    unreadable: 'GitHub hat dieses Repository nicht geliefert.',
    deployments: 'Deployments',
    noDeployments: 'Keine Deployments erkannt.',
    deployment: { live: 'Aktiv', deploying: 'Wird bereitgestellt', failed: 'Fehlgeschlagen', suspended: 'Angehalten', unknown: 'Unbestätigt' },
    outdated: 'Älterer Commit',
    rollback: 'Rückfall',
    viaGithub: 'laut GitHub',
    viaActions: 'laut GitHub Actions',
    branch: 'Branch',
    manual: 'manuelles Deployment',
    unaffected: 'gleichwertiger Code',
    registry: (shown, total, excluded) => `${shown} von ${total} Repositories des offiziellen Registers. Stillgelegt: ${excluded}.`,
    providerDown: (provider) => `${provider}: von diesem Server nicht vollständig lesbar. Daten können fehlen.`,
  },
}
