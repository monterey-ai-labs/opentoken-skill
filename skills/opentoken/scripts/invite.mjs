// Build links for a known public project. No network, Git client or login.
import { pathToFileURL } from 'node:url'

const site = 'https://opentoken2.vercel.app'
const reserved = new Set(
  'about apps collections contact customer-stories enterprise events explore features issues join login marketplace new notifications organizations orgs pricing pulls search security settings site sponsors stars topics trending users'.split(
    ' ',
  ),
)
const help =
  'Supply a public GitHub repository URL or an issue URL. Use --badge for a repo or --test for an issue.'

export function invite(args) {
  if (!Array.isArray(args) || ![1, 2].includes(args.length)) throw Error(help)
  const [link, option] = args
  if (typeof link !== 'string' || link.length > 256) throw Error(help)
  const match =
    /^https:\/\/github\.com\/([a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38})\/([\w.-]{1,100})(?:\/issues\/([1-9]\d{0,15}))?\/?$/i.exec(
      link,
    )
  if (!match) throw Error(help)
  const [, owner, name, issue] = match
  if (reserved.has(owner.toLowerCase()) || /^\.+$|\.git$/i.test(name)) throw Error(help)
  const full = owner + '/' + name
  const url = site + '/contribute/' + full
  if (issue) {
    if (!Number.isSafeInteger(Number(issue)) || (args.length === 2 && option !== '--test'))
      throw Error(help)
    return url + '/issues/' + issue + (option ? '#test' : '')
  }
  if (args.length === 1) return url
  if (option !== '--badge') throw Error(help)
  return '[![Contribute on OpenToken](' + site + '/badge/' + full + '.svg)](' + url + ')'
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    console.log(invite(process.argv.slice(2)))
  } catch {
    console.error(help)
    process.exitCode = 1
  }
}
