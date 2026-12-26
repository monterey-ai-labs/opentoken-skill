const github = 'https://github.com/'
const raw = 'https://raw.githubusercontent.com/'
const legacy = 'https://user-images.githubusercontent.com/'
const assets = github + 'user-attachments/assets/'
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
const isRepo = (repo) =>
  /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}\/(?!\.+$)[\w.-]{1,100}$/i.test(repo) && !/\.git$/i.test(repo)

export function pullAt(input) {
  if (typeof input !== 'string' || input.length > 256 || !input.startsWith(github)) return null
  const [, repo, id] = /^([^/]+\/[^/]+)\/pull\/([1-9]\d{0,15})\/?$/.exec(input.slice(github.length)) || []
  if (!repo || !isRepo(repo) || !Number.isSafeInteger(Number(id))) return null
  return {
    repo,
    number: Number(id),
    url: github + repo + '/pull/' + id,
    api: 'https://api.github.com/repos/' + repo + '/pulls/' + id,
  }
}

// Match the original spelling, before URL parsing can hide ports, credentials,
// backslashes or dot segments. Only encoded spaces and parentheses are allowed.
const safePart = (part) => part.length <= 255 && !/^\.+$/.test(part) && /^(?:[\w.+~-]|%2[089])+$/.test(part)
const screenshot = (path) => path.every(safePart) && /^.+\.(?:png|jpe?g|webp)$/i.test(path.at(-1))

export function imageAt(input) {
  if (typeof input !== 'string' || input.length > 1024) return null
  if (input.startsWith(assets)) {
    // These opaque GitHub attachments still need to decode as images in the viewer.
    const id = input.slice(assets.length)
    return uuid.test(id) ? assets + id.toLowerCase() : null
  }
  if (input.startsWith(legacy)) {
    const path = input.slice(legacy.length).split('/')
    return path.length === 2 && /^[1-9]\d{0,18}$/.test(path[0]) && screenshot(path) ? input : null
  }
  const blob = input.startsWith(github)
  if (!blob && !input.startsWith(raw)) return null
  const tail = blob ? input.slice(github.length).replace(/\?raw=true$/, '') : input.slice(raw.length)
  const [owner, name, ...path] = tail.split('/')
  if (blob && path.shift() !== 'blob') return null
  const repo = owner + '/' + name
  if (!isRepo(repo) || path.length < 2 || !screenshot(path)) return null
  // GitHub repository names are case insensitive. Refs and files are not.
  return raw + repo.toLowerCase() + '/' + path.join('/')
}

const limit = 64 * 1024
export function imagesFrom(text) {
  if (typeof text !== 'string') return []
  // Bound the work even on a huge paste. A cut-off URL might have a private
  // query just past the boundary, so invalidate the unfinished token.
  const bytes = new TextEncoder().encode(text.slice(0, limit + 1))
  const body = bytes.length > limit ? new TextDecoder().decode(bytes.subarray(0, limit)) + '\uFFFD' : text
  const unique = new Set()
  // Consume whole tokens including query strings. Never construct DOM nodes.
  for (const match of body.matchAll(/https:\/\/[^\s"'<>()\[\]\x60]+/g)) {
    if (match.index && !/[\s"'(<\[=\x60]/.test(body[match.index - 1])) continue
    if (match[0].length > 1025) continue
    const url = imageAt(match[0].replace(/[.,;:!]$/, ''))
    if (url) unique.add(url)
    if (unique.size === 12) break
  }
  return [...unique]
}

const prefix = '#v1.'
const questions = ['ship', 'clear', 'read']
const amount = (n) => Number.isSafeInteger(n) && n > 0 && n <= 1e10
const pair = (a) => Array.isArray(a) && a.length === 2

// One fixed ASCII tuple. No free-form labels, voter key, or saved answers.
export function makeReview(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null
  const { images, pull, question, tokens, nonce } = data
  if (
    !pair(images) ||
    !questions.includes(question) ||
    typeof nonce !== 'string' ||
    !/^[a-f0-9]{32}$/.test(nonce)
  )
    return null
  if (tokens !== null && !pair(tokens)) return null
  const counts = tokens && [tokens[0], tokens[1]]
  if (counts && !counts.every(amount)) return null
  const first = imageAt(images[0]),
    second = imageAt(images[1])
  const url = pull == null ? null : pullAt(pull)?.url
  if (!first || !second || first === second || url === undefined) return null
  const json = JSON.stringify([first, second, url, question, counts, nonce])
  const hash = prefix + btoa(json).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
  return hash.length <= 2000 ? hash : null
}

export function reviewAt(hash) {
  if (typeof hash !== 'string' || hash.length > 2000 || !/^#v1\.[a-zA-Z0-9_-]+$/.test(hash)) return null
  try {
    const json = atob(hash.slice(prefix.length).replaceAll('-', '+').replaceAll('_', '/'))
    const parts = JSON.parse(json)
    if (!Array.isArray(parts) || parts.length !== 6) return null
    const [first, second, pull, question, tokens, nonce] = parts
    const data = { images: [first, second], pull, question, tokens, nonce }
    return makeReview(data) === hash ? data : null
  } catch {
    return null
  }
}

export async function reviewId(hash) {
  if (!reviewAt(hash)) return null
  try {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(hash))
    return Array.from(new Uint8Array(bytes), (n) => n.toString(16).padStart(2, '0')).join('')
  } catch {
    return null
  }
}
