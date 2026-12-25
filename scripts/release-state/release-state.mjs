// Tells an image build whether a branch differs from the newest release only
// by merged Renovate pull requests. Such a branch may move latest without a
// release, because nothing of our own changed; anything else waits for one.
// Commits to the README, the docs or .github never reach the image, so they
// do not count.
//
//   node release-state.mjs [ref]     ref defaults to main
//
// Reads GITHUB_REPOSITORY and GH_TOKEN, and writes tag, sha, ahead and
// components_only to GITHUB_OUTPUT when it is set.

import { appendFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const outsideImage = /^(\.github\/|docs\/|[^/]+\.md$)/

export async function releaseState({ repo, ref, api }) {
  let tag
  try {
    tag = (await api(`repos/${repo}/releases/latest`)).tag_name
  } catch (err) {
    if (err.status === 404) return { tag: '', sha: '', ahead: 0, componentsOnly: false }
    throw err
  }
  const sha = (await api(`repos/${repo}/commits/${tag}`)).sha
  const compare = await api(`repos/${repo}/compare/${tag}...${ref}`)
  const ahead = compare.ahead_by
  let components = 0
  for (const { sha: commit } of compare.commits) {
    const pulls = await api(`repos/${repo}/commits/${commit}/pulls`)
    if (pulls.some((p) => p.merged_at && p.head.ref.startsWith('renovate/'))) {
      components++
      continue
    }
    const { files } = await api(`repos/${repo}/commits/${commit}`)
    if (!files.every((f) => outsideImage.test(f.filename))) {
      return { tag, sha, ahead, componentsOnly: false }
    }
  }
  return { tag, sha, ahead, componentsOnly: components > 0 }
}

function githubApi(token) {
  return async (path) => {
    const res = await fetch(`https://api.github.com/${path}`, {
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}` },
    })
    if (!res.ok) throw Object.assign(new Error(`${path}: ${res.status}`), { status: res.status })
    return res.json()
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const repo = process.env.GITHUB_REPOSITORY
  const ref = process.argv[2] || 'main'
  const state = await releaseState({ repo, ref, api: githubApi(process.env.GH_TOKEN) })
  const lines = [
    `tag=${state.tag}`,
    `sha=${state.sha}`,
    `ahead=${state.ahead}`,
    `components_only=${state.componentsOnly}`,
  ]
  console.log(`${repo} ${ref}: ${lines.join(' ')}`)
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${lines.join('\n')}\n`)
}
