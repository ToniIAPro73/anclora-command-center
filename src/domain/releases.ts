// Estado de publicacion: tipos del contrato `aos releases --json` (1.0) y
// derivacion pura del estado por repositorio. Sin React, sin fetch.

export type CheckState = 'passed' | 'failed' | 'pending' | 'none'
export type DeploymentState = 'live' | 'deploying' | 'failed' | 'suspended' | 'unknown'
export const TARGET_BRANCHES = ['staging', 'production', 'main'] as const
export type TargetBranch = (typeof TARGET_BRANCHES)[number]

export interface TargetRef {
  sha: string
  pending: number | null
  diverged: boolean
}

export interface Deployment {
  provider: 'vercel' | 'render' | 'cloudflare'
  name: string
  branch: string | null
  sha: string | null
  state: DeploymentState
  deployedAt: string | null
  url: string | null
  source: string
  rollback?: boolean
  /** Render sin despliegue automatico. */
  manual?: boolean
  /** La rama avanzo sin tocar la carpeta del servicio: no hay nada que desplegar. */
  unaffected?: boolean
}

export interface RepositoryRelease {
  id: string
  name: string
  url: string
  available: boolean
  promotionSupported: boolean
  branches: ({ development: { sha: string; date: string | null; subject: string | null } | null } & Record<TargetBranch, TargetRef | null>) | null
  validation: { state: CheckState; checks: { name: string; state: CheckState; url: string | null }[] } | null
  promotionRun: CheckState
  deployments: Deployment[]
}

export interface ReleaseSnapshot {
  status: 'READY' | 'STALE'
  generatedAt: string
  providers: Record<string, { ok: boolean; reason: string | null }>
  registry?: { total: number; excluded: string[] }
  repositories: RepositoryRelease[]
}

export type ReleaseStatus = 'attention' | 'pending' | 'review' | 'ok' | 'unknown'
export const STATUS_ORDER: ReleaseStatus[] = ['attention', 'pending', 'review', 'ok', 'unknown']

/** true si lo desplegado no es la cabeza de la rama que publica; null si no se puede saber. */
export function isOutdated(repo: RepositoryRelease, deployment: Deployment): boolean | null {
  if (!deployment.sha || !repo.branches) return null
  if (deployment.unaffected) return false
  const heads = (deployment.branch ? [deployment.branch] : ['production', 'main'])
    .map((branch) => repo.branches?.[branch as TargetBranch | 'development']?.sha)
    .filter(Boolean)
  return heads.length ? !heads.includes(deployment.sha) : null
}

export function releaseStatus(repo: RepositoryRelease): ReleaseStatus {
  if (!repo.available) return 'unknown'
  // Los proyectos de respaldo (rollback) no cuentan para el estado.
  const active = repo.deployments.filter((d) => !d.rollback)
  const targets = repo.promotionSupported ? TARGET_BRANCHES.map((branch) => repo.branches?.[branch]) : []
  if (
    repo.validation?.state === 'failed' ||
    (repo.promotionSupported && repo.promotionRun === 'failed') ||
    targets.some((t) => t?.diverged) ||
    active.some((d) => d.state === 'failed' || d.state === 'suspended')
  ) return 'attention'
  if (!repo.branches?.development) return 'unknown'
  if (repo.promotionSupported && targets.some((t) => !t || (t.pending ?? 0) > 0)) return 'pending'
  if (
    repo.validation?.state === 'pending' ||
    (repo.promotionSupported && repo.promotionRun === 'pending') ||
    active.some((d) => d.state !== 'live' || isOutdated(repo, d))
  ) return 'review'
  return 'ok'
}
