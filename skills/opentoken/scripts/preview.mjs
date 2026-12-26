// A local formatter. No network, repository, storage or credentials.
import { pathToFileURL } from 'node:url'

const fields = {
  city: {
    type: ['house', 'shop', 'tower', 'temple', 'park'],
    floors: [1, 6],
    style: ['gable', 'hip', 'flat', 'dome'],
    feature: ['garden', 'sign', 'solar', 'balcony', 'clock', 'none'],
    wall: /^#[a-f\d]{6}$/i,
    roof: /^#[a-f\d]{6}$/i,
    accent: /^#[a-f\d]{6}$/i,
  },
  golf: { seed: [1, 9999], bounce: [30, 150], friction: [10, 100], palette: ['green', 'ocean', 'sunset', 'night'] },
  meadow: { puppy: /^[\p{L}\p{M}\d '’.-]{1,16}$/u, weather: ['sun', 'snow', 'fireflies'], speed: [50, 200], ball: ['red', 'yellow', 'blue', 'violet'] },
}

function valid(rule, value) {
  if (rule instanceof RegExp) return typeof value === 'string' && value.length <= 16 && rule.test(value)
  if (typeof rule[0] === 'number') return Number.isInteger(value) && value >= rule[0] && value <= rule[1]
  return rule.includes(value)
}

export function preview(name, settings) {
  if (!Object.hasOwn(fields, name)) throw Error('Choose city, golf or meadow.')
  const schema = fields[name]
  if (!settings || typeof settings !== 'object' || Array.isArray(settings) ||
    Object.keys(settings).some(k => !Object.hasOwn(schema, k))) throw Error('Use only the listed project settings.')
  const values = {}
  for (const [key, rule] of Object.entries(schema)) {
    if (!Object.hasOwn(settings, key) || !valid(rule, settings[key])) throw Error('Check ' + key + '.')
    values[key] = settings[key]
  }
  const site = 'https://opentoken2.vercel.app'
  if (name === 'city') {
    return site + '/city#design=' + Object.values(values).map(v => String(v).replace(/^#/, '').toLowerCase()).join('.')
  }
  const project = name === 'golf' ? 'tiny-golf' : 'golden-meadow'
  return site + '/remix/' + project + '#' + new URLSearchParams(values)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , name, raw, ...extra] = process.argv
  try {
    if (!name || !raw || raw.length > 1200 || extra.length) throw Error('Pass a project name and one JSON object.')
    console.log(preview(name, JSON.parse(raw)))
  } catch (error) {
    console.error(error instanceof SyntaxError ? 'Check the JSON.' : error.message)
    process.exitCode = 1
  }
}
