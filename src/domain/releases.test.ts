import { describe, expect, it } from 'vitest'
import { releaseStatus, type Deployment, type RepositoryRelease } from './releases'

const target = { sha: 'a', pending: 0, diverged: false }
const deployment: Deployment = { provider: 'render', name: 'svc', branch: 'production', sha: 'a', state: 'live', deployedAt: null, url: null, source: 'render' }
const repo: RepositoryRelease = {
  id: 'r', name: 'R', url: 'https://example.invalid', available: true, promotionSupported: true,
  branches: { development: { sha: 'a', date: null, subject: null }, staging: target, production: target, main: target },
  validation: { state: 'passed', checks: [] }, promotionRun: 'none', deployments: [deployment],
}

describe('releaseStatus', () => {
  it('is ok when branches and deployments match development', () => {
    expect(releaseStatus(repo)).toBe('ok')
  })

  it('reports a pending promotion', () => {
    expect(releaseStatus({ ...repo, branches: { ...repo.branches!, main: { ...target, pending: 2 } } })).toBe('pending')
  })

  it('does not report promotion work for a documentation-only repository', () => {
    expect(releaseStatus({
      ...repo,
      promotionSupported: false,
      branches: { ...repo.branches!, staging: null, production: null, main: null },
      promotionRun: 'pending',
      validation: { state: 'none', checks: [] },
      deployments: [],
    })).toBe('ok')
  })

  it('asks for review when the deployed commit is not the branch head', () => {
    expect(releaseStatus({ ...repo, deployments: [{ ...deployment, sha: 'old' }] })).toBe('review')
  })

  it('does not flag a service whose folder did not change', () => {
    expect(releaseStatus({ ...repo, deployments: [{ ...deployment, sha: 'old', unaffected: true }] })).toBe('ok')
  })

  it('ignores rollback projects', () => {
    expect(releaseStatus({ ...repo, deployments: [{ ...deployment, sha: 'old', state: 'failed', rollback: true }] })).toBe('ok')
  })

  it('puts failures first and never calls an unreadable repository ok', () => {
    expect(releaseStatus({ ...repo, validation: { state: 'failed', checks: [] } })).toBe('attention')
    expect(releaseStatus({ ...repo, available: false })).toBe('unknown')
  })
})
