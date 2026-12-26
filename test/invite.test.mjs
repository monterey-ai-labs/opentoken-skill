import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { invite } from '../skills/opentoken/scripts/invite.mjs'

const repo = 'https://github.com/monterey-ai-labs/opentoken-compare'
const issue = repo + '/issues/123'
const site = 'https://opentoken2.vercel.app'
const full = 'monterey-ai-labs/opentoken-compare'
const page = site + '/contribute/' + full

test('repository and issue links point at separate contributor flows', () => {
  assert.equal(invite([repo]), page)
  assert.equal(
    invite([repo + '/', '--badge']),
    '[![Contribute on OpenToken](' + site + '/badge/' + full + '.svg)](' + page + ')',
  )
  assert.equal(invite([issue]), page + '/issues/123')
  assert.equal(invite([issue + '/', '--test']), page + '/issues/123#test')
})
test('reject noncanonical inputs and invalid options', () => {
  for (const input of [
    [],
    [issue, '--badge'],
    [repo, '--test'],
    [repo, '--post'],
    [repo, ''],
    [repo, '--badge', '--test'],
    [issue + '?key=secret'],
    [repo + '#readme'],
    [repo + '/pull/1'],
    [repo + '/issues/01'],
    [repo + '/issues/9007199254740992'],
    [repo + '.git'],
    [repo + '/..'],
    [repo + '/issues/1/more'],
    ['https://github.com/f--oo/project'],
    ['https://github.com/apps/example'],
    ['https://github.com/org/..'],
    ['https://user@github.com/a/b'],
    ['https://github.com.evil/a/b'],
    ['file:///tmp/file.png'],
  ])
    assert.throws(() => invite(input))
})
test('CLI formats one link offline and never echoes bad input', () => {
  const run = (arg) =>
    spawnSync(
      process.execPath,
      [
        '--import',
        'data:text/javascript,globalThis.fetch%3D()%3D%3Eprocess.exit(42)',
        fileURLToPath(new URL('../skills/opentoken/scripts/invite.mjs', import.meta.url)),
        arg,
      ],
      { encoding: 'utf8' },
    )
  const ok = run(issue)
  assert.equal(ok.status, 0)
  assert.equal(ok.stdout.trim(), page + '/issues/123')
  const bad = run(issue + '?private=123')
  assert.equal(bad.status, 1)
  assert.equal(bad.stdout, '')
  assert.doesNotMatch(bad.stderr, /private|123/)
})
