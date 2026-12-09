import assert from 'node:assert/strict'
import { test } from 'node:test'

import { releaseState } from './release-state.mjs'

const repo = 'junkerderprovinz/example'

// fakeApi answers the four GitHub calls releaseState makes. pulls maps a
// commit to the pull requests GitHub associates with it.
function fakeApi({ release = 'v1.4.3', releaseSha = 'r0', commits = [], pulls = {} } = {}) {
  return async (path) => {
    if (path === `repos/${repo}/releases/latest`) {
      if (!release) throw Object.assign(new Error('Not Found'), { status: 404 })
      return { tag_name: release }
    }
    if (path === `repos/${repo}/commits/${release}`) return { sha: releaseSha }
    if (path === `repos/${repo}/compare/${release}...main`) {
      return { ahead_by: commits.length, commits: commits.map((sha) => ({ sha })) }
    }
    const m = path.match(new RegExp(`^repos/${repo}/commits/(\\w+)/pulls$`))
    if (m) return pulls[m[1]] ?? []
    throw new Error(`unexpected call ${path}`)
  }
}

const merged = (ref) => ({ head: { ref }, merged_at: '2026-12-09T12:00:00Z' })

test('main at the newest release is not ahead', async () => {
  const state = await releaseState({ repo, ref: 'main', api: fakeApi() })
  assert.deepEqual(state, { tag: 'v1.4.3', sha: 'r0', ahead: 0, componentsOnly: false })
})

test('commits that all came from merged Renovate branches count as components only', async () => {
  const api = fakeApi({
    commits: ['a1', 'a2'],
    pulls: { a1: [merged('renovate/synapse')], a2: [merged('renovate/tornado-6.x')] },
  })
  const state = await releaseState({ repo, ref: 'main', api })
  assert.equal(state.ahead, 2)
  assert.equal(state.componentsOnly, true)
})

test('a commit pushed straight to main needs a release', async () => {
  const api = fakeApi({ commits: ['a1', 'a2'], pulls: { a1: [merged('renovate/synapse')] } })
  assert.equal((await releaseState({ repo, ref: 'main', api })).componentsOnly, false)
})

test('a commit from a branch of my own needs a release', async () => {
  const api = fakeApi({ commits: ['a1'], pulls: { a1: [merged('feat/dashboard-labels')] } })
  assert.equal((await releaseState({ repo, ref: 'main', api })).componentsOnly, false)
})

test('an open Renovate pull request does not vouch for a commit on main', async () => {
  const api = fakeApi({
    commits: ['a1'],
    pulls: { a1: [{ head: { ref: 'renovate/synapse' }, merged_at: null }] },
  })
  assert.equal((await releaseState({ repo, ref: 'main', api })).componentsOnly, false)
})

test('a repository without a release has nothing to compare against', async () => {
  const state = await releaseState({ repo, ref: 'main', api: fakeApi({ release: '' }) })
  assert.deepEqual(state, { tag: '', sha: '', ahead: 0, componentsOnly: false })
})
