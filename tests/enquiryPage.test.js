import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n')

// vercel.json allows the /enquiry script by its hash, so editing the script
// without updating the hash would leave the live page blank.
test('/enquiry script matches the hash allowed in vercel.json', () => {
  const script = read('public/enquiry.html').match(/<script>([\s\S]*?)<\/script>/)[1]
  const hash = createHash('sha256').update(script).digest('base64')
  assert.ok(read('vercel.json').includes(`'sha256-${hash}'`), `set script-src for /enquiry to 'sha256-${hash}'`)
})
