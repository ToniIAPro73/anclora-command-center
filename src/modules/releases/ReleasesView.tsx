import { useCallback, useEffect, useState } from 'react'
import type { DashboardLanguage } from '../../shell/dashboard-shell.types'
import {
  STATUS_ORDER,
  TARGET_BRANCHES,
  isOutdated,
  releaseStatus,
  type CheckState,
  type Deployment,
  type ReleaseSnapshot,
  type ReleaseStatus,
  type RepositoryRelease,
} from '../../domain/releases'
import { Button } from '../../ui/Button'
import { StatusBadge, type StatusTone } from '../../ui/StatusBadge'
import { releasesCopy, type ReleasesCopy } from './copy'
import './releases-view.css'

const STATUS_TONE: Record<ReleaseStatus, StatusTone> = { attention: 'danger', pending: 'warning', review: 'info', ok: 'success', unknown: 'muted' }
const CHECK_TONE: Record<CheckState, StatusTone> = { passed: 'success', failed: 'danger', pending: 'info', none: 'muted' }
const PROVIDER_NAMES: Record<string, string> = { github: 'GitHub', vercel: 'Vercel', render: 'Render', cloudflare: 'Cloudflare' }

function formatDate(value: string, locale: string): string {
  return new Date(value).toLocaleString(locale, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

async function fetchReleases(force: boolean): Promise<ReleaseSnapshot | null> {
  try {
    const response = await fetch(force ? '/api/releases?refresh=1' : '/api/releases')
    const payload = await response.json()
    return Array.isArray(payload.repositories) ? payload : null
  } catch {
    return null
  }
}

export function ReleasesView({ language }: { language: DashboardLanguage }) {
  const t = releasesCopy[language]
  const [snapshot, setSnapshot] = useState<ReleaseSnapshot | null>(null)
  const [busy, setBusy] = useState(true)
  const [failed, setFailed] = useState(false)
  const [filter, setFilter] = useState<ReleaseStatus | 'all'>('all')

  const apply = useCallback((next: ReleaseSnapshot | null) => {
    if (next) setSnapshot(next)
    setFailed(!next || next.status === 'STALE')
    setBusy(false)
  }, [])

  useEffect(() => {
    let alive = true
    void fetchReleases(false).then((next) => alive && apply(next))
    return () => {
      alive = false
    }
  }, [apply])

  const rows = (snapshot?.repositories ?? [])
    .map((repo) => ({ repo, status: releaseStatus(repo) }))
    .sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) || a.repo.name.localeCompare(b.repo.name))
  const visible = rows.filter((row) => filter === 'all' || row.status === filter)
  const options = (['all', ...STATUS_ORDER] as const).map((id) => ({
    id,
    label: id === 'all' ? t.all : t.status[id],
    count: id === 'all' ? rows.length : rows.filter((row) => row.status === id).length,
  }))

  return (
    <section className="op-section rel" aria-labelledby="releases-heading" aria-busy={busy}>
      <header className="rel-header">
        <div>
          <h2 id="releases-heading" className="op-section__title">{t.title}</h2>
          <p className="op-note">{t.intro}</p>
        </div>
        <div className="rel-header__actions">
          {snapshot && <span className="op-note">{t.readAt}: {formatDate(snapshot.generatedAt, t.locale)}</span>}
          <Button
            variant="ghost"
            size="sm"
            className="op-refresh"
            disabled={busy}
            onClick={() => {
              setBusy(true)
              void fetchReleases(true).then(apply)
            }}
          >
            {busy ? t.refreshing : t.refresh}
          </Button>
        </div>
      </header>

      {!snapshot && busy && <p className="op-state op-state--loading" role="status">{t.loading}</p>}
      {failed && <p className={`op-state ${snapshot ? 'op-state--stale' : 'op-state--error'}`} role="alert">{snapshot ? t.stale : t.error}</p>}

      {snapshot && (
        <>
          {Object.entries(snapshot.providers)
            .filter(([, provider]) => !provider.ok)
            .map(([id]) => (
              <p key={id} className="op-state op-state--stale" role="status">{t.providerDown(PROVIDER_NAMES[id] ?? id)}</p>
            ))}
          <div className="rel-filters" role="group" aria-label={t.filterLabel}>
            {options.map((option) => (
              <button key={option.id} type="button" className="rel-filter" aria-pressed={filter === option.id} onClick={() => setFilter(option.id)}>
                <span className="rel-filter__count">{option.count}</span>
                <span>{option.label}</span>
              </button>
            ))}
          </div>
          {visible.length === 0 ? (
            <p className="op-state op-state--empty" role="status">{t.noMatches}</p>
          ) : (
            <ul className="rel-grid">
              {visible.map(({ repo, status }) => (
                <RepositoryCard key={repo.id} repo={repo} status={status} t={t} />
              ))}
            </ul>
          )}
          {snapshot.registry && snapshot.registry.excluded.length > 0 && (
            <p className="op-note">
              {t.registry(rows.length, snapshot.registry.total, snapshot.registry.excluded.join(', '))}
            </p>
          )}
        </>
      )}
    </section>
  )
}

function RepositoryCard({ repo, status, t }: { repo: RepositoryRelease; status: ReleaseStatus; t: ReleasesCopy }) {
  const development = repo.branches?.development
  const problems = repo.validation?.checks.filter((check) => check.state !== 'passed') ?? []
  return (
    <li className={`rel-card rel-card--${status}`}>
      <div className="rel-card__head">
        <h3 className="rel-card__name">
          <a href={repo.url} target="_blank" rel="noreferrer">{repo.name}</a>
        </h3>
        <StatusBadge tone={STATUS_TONE[status]} label={t.status[status]} />
      </div>

      {!repo.available && <p className="op-note">{t.unreadable}</p>}
      {repo.available && !development && <p className="op-note">{t.noDevelopment}</p>}

      {development && (
        <>
          <ol className="rel-branches">
            <li className="rel-branch">
              <span className="rel-branch__name">development</span>
              <a className="rel-sha" href={`${repo.url}/commit/${development.sha}`} target="_blank" rel="noreferrer" title={development.subject ?? undefined}>
                {development.sha.slice(0, 7)}
              </a>
              <span className="rel-branch__note">{development.date ? formatDate(development.date, t.locale) : ''}</span>
            </li>
            {!repo.promotionSupported && <li className="rel-branch"><span className="rel-branch__note">{t.noPromotion}</span></li>}
            {repo.promotionSupported && TARGET_BRANCHES.map((branch) => {
              const ref = repo.branches?.[branch]
              const lag = !ref ? t.missing : ref.diverged ? t.diverged : ref.pending ? t.pendingCommits(ref.pending) : t.upToDate
              const tone = !ref || ref.diverged ? 'bad' : ref.pending ? 'behind' : 'ok'
              return (
                <li key={branch} className={`rel-branch rel-branch--${tone}`}>
                  <span className="rel-branch__name">{branch}</span>
                  {ref ? (
                    <a className="rel-sha" href={`${repo.url}/compare/${branch}...development`} target="_blank" rel="noreferrer">
                      {ref.sha.slice(0, 7)}
                    </a>
                  ) : (
                    <span className="rel-sha">—</span>
                  )}
                  <span className="rel-branch__note">{lag}</span>
                </li>
              )
            })}
          </ol>

          <div className="rel-checks">
            <span className="rel-label">{t.validation}</span>
            <StatusBadge tone={CHECK_TONE[repo.validation?.state ?? 'none']} label={t.checks[repo.validation?.state ?? 'none']} />
            {problems.map((check) =>
              check.url ? (
                <a key={check.name} className="rel-check" href={check.url} target="_blank" rel="noreferrer">{check.name}</a>
              ) : (
                <span key={check.name} className="rel-check">{check.name}</span>
              ),
            )}
            {repo.promotionSupported && repo.promotionRun === 'failed' && <StatusBadge tone="danger" label={t.promotionFailed} />}
            {repo.promotionSupported && repo.promotionRun === 'pending' && <StatusBadge tone="info" label={t.promotionRunning} />}
          </div>
        </>
      )}

      <div>
        <span className="rel-label">{t.deployments}</span>
        {repo.deployments.length === 0 ? (
          <p className="op-note">{t.noDeployments}</p>
        ) : (
          <ul className="rel-deployments">
            {repo.deployments.map((deployment) => (
              <DeploymentRow key={`${deployment.provider}:${deployment.name}`} repo={repo} deployment={deployment} t={t} />
            ))}
          </ul>
        )}
      </div>
    </li>
  )
}

function DeploymentRow({ repo, deployment, t }: { repo: RepositoryRelease; deployment: Deployment; t: ReleasesCopy }) {
  const outdated = deployment.state === 'live' && isOutdated(repo, deployment)
  const tone: StatusTone = deployment.rollback
    ? 'muted'
    : outdated
      ? 'warning'
      : ({ live: 'success', deploying: 'info', failed: 'danger', suspended: 'danger', unknown: 'muted' } as const)[deployment.state]
  const meta = [
    deployment.branch && `${t.branch} ${deployment.branch}`,
    deployment.sha?.slice(0, 7),
    deployment.deployedAt && formatDate(deployment.deployedAt, t.locale),
    deployment.manual && t.manual,
    deployment.unaffected && t.unaffected,
    deployment.source === 'github' && t.viaGithub,
    deployment.source === 'github-actions' && t.viaActions,
  ].filter(Boolean)
  return (
    <li className="rel-deployment">
      <span className="rel-deployment__provider">{PROVIDER_NAMES[deployment.provider]}</span>
      <span className="rel-deployment__name">
        {deployment.url ? <a href={deployment.url} target="_blank" rel="noreferrer">{deployment.name}</a> : deployment.name}
      </span>
      <span className="rel-deployment__state">
        {deployment.rollback && <StatusBadge tone="muted" label={t.rollback} />}
        <StatusBadge tone={tone} label={outdated && !deployment.rollback ? t.outdated : t.deployment[deployment.state]} />
      </span>
      <span className="rel-deployment__meta">{meta.join(' · ')}</span>
    </li>
  )
}
