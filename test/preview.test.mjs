import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { preview } from '../skills/opentoken/scripts/preview.mjs'

const shop = { type: 'shop', floors: 3, style: 'hip', feature: 'sign', wall: '#d6e8a2', roof: '#286B53', accent: '#f2915d' }
const hole = { seed: 10, bounce: 118, friction: 25, palette: 'ocean' }
const puppy = { puppy: 'Béa Lee', weather: 'snow', speed: 100, ball: 'blue' }

test('the city uses a seven-field design in canonical order', () => {
  const link = preview('city', { accent: shop.accent, ...shop })
  assert.equal(link, 'https://opentoken2.vercel.app/city#design=shop.3.hip.sign.d6e8a2.286b53.f2915d')
})
test('both remix links encode values as fragment parameters', () => {
  assert.equal(preview('golf', hole), 'https://opentoken2.vercel.app/remix/tiny-golf#seed=10&bounce=118&friction=25&palette=ocean')
  const url = new URL(preview('meadow', puppy))
  assert.equal(url.pathname, '/remix/golden-meadow')
  assert.equal(url.search, '')
  const params = new URLSearchParams(url.hash.slice(1))
  assert.equal(params.get('puppy'), puppy.puppy)
  assert.equal(params.get('weather'), puppy.weather)
})
test('reject invalid settings, hidden fields, injection and extra scores', () => {
  for (const [project, input] of [
    ['city', { ...shop, floors: 7 }], ['city', { ...shop, type: 'hall' }], ['city', { ...shop, roof: '#000' }],
    ['city', { ...shop, key: 'secret' }], ['city', { ...shop, floors: '2' }], ['golf', {}], ['golf', null],
    ['golf', { ...hole, seed: 0 }], ['golf', { ...hole, beat: 1 }], ['golf', { ...hole, palette: 'toString' }],
    ['meadow', { ...puppy, puppy: 'hello&key=' }], ['meadow', { ...puppy, puppy: ['Maple'] }], ['__proto__', {}]
  ]) assert.throws(() => preview(project, input))
})
test('CLI returns a working URL, failing closed for invalid input', () => {
  const script = fileURLToPath(new URL('../skills/opentoken/scripts/preview.mjs', import.meta.url))
  const run = raw => spawnSync(process.execPath, [script, 'city', raw], { encoding: 'utf8' })
  const success = run(JSON.stringify(shop))
  assert.equal(success.status, 0)
  assert.equal(success.stdout.trim(), preview('city', shop))
  for (const input of ['hidden-value', JSON.stringify({ ...shop, key: 'hidden-value' })]) {
    const result = run(input)
    assert.equal(result.status, 1)
    assert.equal(result.stdout, '')
    assert.ok(!result.stderr.includes('hidden-value'))
  }
})
