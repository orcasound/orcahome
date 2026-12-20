import assert from 'node:assert/strict'
import test from 'node:test'

import { assetUrl } from './assetUrl.mjs'

const BASE = 'https://example.com/mp3s/'

test('encodes "+" so S3 does not read it as a space', () => {
  assert.equal(
    assetUrl(BASE, 'lk/0706011953-lk-j+plane+surface.mp3'),
    'https://example.com/mp3s/lk/0706011953-lk-j%2Bplane%2Bsurface.mp3'
  )
})

test('encodes spaces and "#"', () => {
  assert.equal(
    assetUrl(BASE, 'lk/a b#1.mp3'),
    'https://example.com/mp3s/lk/a%20b%231.mp3'
  )
})

test('keeps the "/" between folders', () => {
  assert.equal(
    assetUrl(BASE, 'lk/2008/a.mp3'),
    'https://example.com/mp3s/lk/2008/a.mp3'
  )
})

test('leaves plain file names unchanged', () => {
  assert.equal(
    assetUrl(BASE, 'lk/080401_1305-1408_010404-lk-J.mp3'),
    'https://example.com/mp3s/lk/080401_1305-1408_010404-lk-J.mp3'
  )
})

test('works for a bare file name with no folder', () => {
  assert.equal(
    assetUrl(BASE, 'orca+boat.mp3'),
    'https://example.com/mp3s/orca%2Bboat.mp3'
  )
})
