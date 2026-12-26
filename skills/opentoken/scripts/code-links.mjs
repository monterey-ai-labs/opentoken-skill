const github = 'https://github.com/'
const raw = 'https://raw.githubusercontent.com/'
const repository = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}\/(?!\.+$)[\w.-]{1,100}$/i
const sourceExtensions = new Set(
  (
    'js jsx mjs cjs ts tsx mts cts vue svelte astro css scss sass less html htm ' +
    'c h cc hh cpp hpp cxx hxx m mm cs fs fsx go rs zig java kt kts scala swift dart ' +
    'py pyi pyx rb erb php lua jl r pl pm sh bash zsh fish ps1 ex exs erl hrl hs lhs ' +
    'clj cljs cljc lisp scm ml mli elm nim sol sql proto graphql gql groovy gradle ' +
    'yaml yml toml json jsonc xml md mdx rst txt'
  ).split(' '),
)

// Check the original spelling before URL normalization can erase a port,
// credentials, backslashes, or relative segments. No arbitrary percent escapes.
function sourcePath(path) {
  if (!path.length) return false
  for (const part of path) {
    if (part.length > 255 || (part.startsWith('.') && part !== '.github')) return false
    if (!/^(?:[\w.+~-]|%2[089])+$/.test(part)) return false
    if (/^(?:secrets?|credentials|id_rsa|id_ed25519)(?:\.|$)/i.test(part)) return false
  }
  const file = path.at(-1)
  const ext = file.lastIndexOf('.')
  return ext > 0 && sourceExtensions.has(file.slice(ext + 1).toLowerCase())
}

export function codeAt(input) {
  if (typeof input !== 'string' || input.length > 1024) return null
  const blob = input.startsWith(github)
  if (!blob && !input.startsWith(raw)) return null
  if (/\b(?:gh[pousr]_|github_pat_|sk-|AKIA|AIza)[\w-]{12,}/i.test(input)) return null
  const parts = input.slice(blob ? github.length : raw.length).split('#')
  if (parts.length > 2) return null
  const [owner, name, ...segments] = parts[0].split('/')
  if (!owner || !name) return null
  const repo = owner + '/' + name
  if (!repository.test(repo) || /\.git$/i.test(repo)) return null
  if (blob && segments.shift() !== 'blob') return null
  const commit = segments.shift()
  if (!commit || !/^[a-f\d]{40}$/i.test(commit) || !sourcePath(segments)) return null
  let start = null,
    end = null,
    fragment = ''
  if (parts.length === 2) {
    const lines = /^L([1-9]\d{0,15})(?:-L([1-9]\d{0,15}))?$/.exec(parts[1])
    if (!lines) return null
    start = Number(lines[1])
    end = Number(lines[2] ?? lines[1])
    if (!Number.isSafeInteger(end) || start > end || end - start >= 80) return null
    fragment = '#L' + start + (end === start ? '' : '-L' + end)
  }
  const path = segments.join('/')
  const base = repo.toLowerCase() + '/'
  const suffix = commit.toLowerCase() + '/' + path
  return {
    url: github + base + 'blob/' + suffix + fragment,
    raw: raw + base + suffix,
    repo: repo.toLowerCase(),
    commit: commit.toLowerCase(),
    path,
    start,
    end,
  }
}

const prefix = '#v1.'
const pair = (value) => Array.isArray(value) && value.length === 2
const amount = (n) => Number.isSafeInteger(n) && n > 0 && n <= 1e10

// Canonical blob links keep line anchors in the identity of the poll. No
// source text, developer name, custom labels, vote, or browser key.
export function makeCodeReview(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null
  const { files, question, tokens = null, nonce } = data
  if (
    !pair(files) ||
    !['ship', 'clear', 'test'].includes(question) ||
    typeof nonce !== 'string' ||
    !/^[0-9a-f]{32}$/.test(nonce)
  )
    return null
  if (tokens !== null && !pair(tokens)) return null
  const counts = tokens && [tokens[0], tokens[1]]
  if (counts && !counts.every(amount)) return null
  const first = codeAt(files[0])?.url
  const second = codeAt(files[1])?.url
  if (!first || !second || first === second) return null
  const json = JSON.stringify([first, second, question, counts, nonce])
  const hash = prefix + btoa(json).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
  return hash.length <= 2000 ? hash : null
}

export function codeReviewAt(hash) {
  if (typeof hash !== 'string' || hash.length > 2000 || !/^#v1\.[a-zA-Z0-9_-]+$/.test(hash)) return null
  try {
    const json = atob(hash.slice(prefix.length).replaceAll('-', '+').replaceAll('_', '/'))
    const parts = JSON.parse(json)
    if (!Array.isArray(parts) || parts.length !== 5) return null
    const [first, second, question, tokens, nonce] = parts
    const data = { files: [first, second], question, tokens, nonce }
    return makeCodeReview(data) === hash ? data : null
  } catch {
    return null
  }
}

// Code and screenshot polls share weekly storage but have separate ID spaces.
export async function codeReviewId(hash) {
  if (!codeReviewAt(hash)) return null
  try {
    const bytes = new TextEncoder().encode('opentoken:code:v1\0' + hash)
    const id = await crypto.subtle.digest('SHA-256', bytes)
    return Array.from(new Uint8Array(id), (b) => b.toString(16).padStart(2, '0')).join('')
  } catch {
    return null
  }
}
