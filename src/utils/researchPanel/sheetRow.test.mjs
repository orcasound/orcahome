import assert from 'node:assert/strict'
import test from 'node:test'

import {
  columnLetter,
  CONSENT_VERSION,
  planSheetUpsert,
  REQUIRED_COLUMNS,
  sheetStamp,
} from './sheetRow.mjs'

// The real Active tab's columns (as in ops/reops-sync tests), without the
// resend_* ones the daily sync adds.
const HEADER = [
  'participant_id',
  'full_name',
  'email',
  'opt_in_date',
  'consent_version',
  'consent_status',
  'persona',
  'interest_areas',
  'location_timezone',
  'prior_studies_count',
  'last_invited_date',
  'last_participated_date',
  'recruitment_source',
  'send_flag',
  'unsubscribed',
  'bounced',
  'notes',
  'age_range',
  'general_location',
  'occupation_or_background',
  'accessibility_needs',
  'communication_preferences',
  'demographic_notes',
  'do_not_contact',
  'last_updated',
  'resend_source',
  'resend_locality',
  'resend_what_generation_do_you_belong_to',
]

const values = {
  email: 'ada@example.org',
  firstName: 'Ada',
  lastName: 'Lovelace',
  role: 'Boater or mariner',
  conservation: 'Not involved yet',
  locality: 'I live here',
  generation: 'Prefer not to say',
  accessibilityNeeds: 'Captions, please',
  notes: 'Evenings work best',
}

const rowOf = (obj, header = HEADER) => header.map((h) => obj[h] ?? '')

const plan = (rows = [], overrides = {}) =>
  planSheetUpsert({
    header: HEADER,
    rows,
    values,
    source: 'orcasound_web_first_visit',
    optinTime: new Date('2026-12-14T18:30:05.123Z'),
    now: new Date('2026-12-14T18:30:06Z'),
    newId: 'new-uuid',
    ...overrides,
  })

const cellOf = (row, name, header = HEADER) => row[header.indexOf(name)]

test('a new email gets a full row with the panel defaults', () => {
  const p = plan([rowOf({ participant_id: 'p-1', email: 'other@x.org' })])
  assert.equal(p.action, 'append')
  assert.equal(p.row.length, HEADER.length)
  const c = (name) => cellOf(p.row, name)
  assert.equal(c('participant_id'), 'new-uuid')
  assert.equal(c('email'), 'ada@example.org')
  assert.equal(c('full_name'), 'Ada Lovelace')
  assert.equal(c('interest_areas'), 'Boater or mariner | Not involved yet')
  assert.equal(c('occupation_or_background'), 'Boater or mariner')
  assert.equal(c('general_location'), 'I live here')
  assert.equal(c('resend_locality'), 'I live here')
  assert.equal(
    c('resend_what_generation_do_you_belong_to'),
    'Prefer not to say'
  )
  assert.equal(c('accessibility_needs'), 'Captions, please')
  assert.equal(
    c('notes'),
    '2026-12-14 (orcasound_web_first_visit): Evenings work best'
  )
  assert.equal(c('opt_in_date'), '2026-12-14 18:30:05')
  assert.equal(c('consent_version'), CONSENT_VERSION)
  assert.equal(c('consent_status'), 'confirmed')
  assert.equal(c('recruitment_source'), 'orcasound_web_first_visit')
  assert.equal(c('resend_source'), 'orcasound_web_first_visit')
  assert.equal(c('communication_preferences'), 'email, research only')
  assert.equal(c('send_flag'), true)
  assert.equal(c('unsubscribed'), false)
  assert.equal(c('bounced'), false)
  assert.equal(c('do_not_contact'), false)
  assert.equal(c('last_updated'), '2026-12-14 18:30:06')
  // Columns the form does not own stay empty.
  assert.equal(c('persona'), '')
  assert.equal(c('prior_studies_count'), '')
})

test('empty optional answers leave the cells empty', () => {
  const p = plan([], {
    values: { ...values, accessibilityNeeds: '', notes: '' },
  })
  assert.equal(cellOf(p.row, 'accessibility_needs'), '')
  assert.equal(cellOf(p.row, 'notes'), '')
})

test('a known email (any case) updates only the owned columns', () => {
  const rows = [
    rowOf({ participant_id: 'p-0', email: 'first@x.org' }),
    rowOf({
      participant_id: 'p-1',
      email: ' ADA@Example.org ',
      persona: 'P2',
      accessibility_needs: 'Large text',
      notes: '2026-09-01: met at the fair',
      unsubscribed: 'FALSE',
    }),
  ]
  const p = plan(rows, { values: { ...values, accessibilityNeeds: '' } })
  assert.equal(p.action, 'update')
  assert.equal(p.rowNumber, 3, 'Sheet row: header is row 1')
  assert.deepEqual(Object.keys(p.cells).sort(), [
    'consent_status',
    'consent_version',
    'do_not_contact',
    'full_name',
    'general_location',
    'interest_areas',
    'last_updated',
    'notes',
    'occupation_or_background',
    'opt_in_date',
    'resend_locality',
    'resend_what_generation_do_you_belong_to',
    'unsubscribed',
  ])
  assert.equal(
    p.cells.notes,
    '2026-09-01: met at the fair\n' +
      '2026-12-14 (orcasound_web_first_visit): Evenings work best'
  )
  // Never touched: participant_id, email, persona, recruitment_source...
  for (const name of ['participant_id', 'email', 'persona', 'send_flag']) {
    assert.ok(!(name in p.cells), name)
  }
})

test('a new accessibility answer replaces the old one', () => {
  const rows = [rowOf({ email: 'ada@example.org', accessibility_needs: 'x' })]
  assert.equal(plan(rows).cells.accessibility_needs, 'Captions, please')
})

test('someone who opted out earlier is opted back in, with a note', () => {
  const rows = [
    rowOf({
      email: 'ada@example.org',
      unsubscribed: true,
      do_not_contact: 'TRUE',
    }),
  ]
  const p = plan(rows, { values: { ...values, notes: '' } })
  assert.equal(p.cells.unsubscribed, false)
  assert.equal(p.cells.do_not_contact, false)
  assert.equal(
    p.cells.notes,
    '2026-12-14 (orcasound_web_first_visit): opted back in through the research panel form'
  )
})

test('no notes change when there is nothing to add', () => {
  const rows = [rowOf({ email: 'ada@example.org', notes: 'keep' })]
  const p = plan(rows, { values: { ...values, notes: '' } })
  assert.ok(!('notes' in p.cells))
})

test('columns are found by name, not position', () => {
  const shuffled = [...HEADER].reverse()
  const rows = [rowOf({ email: 'ada@example.org', persona: 'P1' }, shuffled)]
  const p = plan(rows, { header: shuffled })
  assert.equal(p.action, 'update')
  const fresh = plan([], { header: shuffled })
  assert.equal(cellOf(fresh.row, 'email', shuffled), 'ada@example.org')
})

test('missing resend_* columns are added on the right', () => {
  const base = HEADER.filter((h) => !h.startsWith('resend_'))
  const p = plan([], { header: base })
  assert.deepEqual(p.addColumns, [
    'resend_source',
    'resend_locality',
    'resend_what_generation_do_you_belong_to',
  ])
  assert.equal(p.row.length, base.length + 3)
  assert.equal(cellOf(p.row, 'resend_locality', p.header), 'I live here')
})

test('a missing required column stops the write', () => {
  for (const name of [
    'email',
    'accessibility_needs',
    REQUIRED_COLUMNS.at(-1),
  ]) {
    assert.throws(
      () => plan([], { header: HEADER.filter((h) => h !== name) }),
      new RegExp(name)
    )
  }
})

test('same timestamp format as the daily Resend sync', () => {
  assert.equal(
    sheetStamp(new Date('2026-09-01T10:00:00Z')),
    '2026-09-01 10:00:00'
  )
})

test('column letters', () => {
  assert.equal(columnLetter(0), 'A')
  assert.equal(columnLetter(25), 'Z')
  assert.equal(columnLetter(26), 'AA')
  assert.equal(columnLetter(27), 'AB')
  assert.equal(columnLetter(701), 'ZZ')
  assert.equal(columnLetter(702), 'AAA')
})
