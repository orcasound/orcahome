import assert from 'node:assert/strict'
import test from 'node:test'

import { saveToReopsSheet, sheetConfig } from './sheet.mjs'

const HEADER = [
  'participant_id',
  'full_name',
  'email',
  'opt_in_date',
  'consent_version',
  'consent_status',
  'persona',
  'interest_areas',
  'recruitment_source',
  'send_flag',
  'unsubscribed',
  'bounced',
  'notes',
  'general_location',
  'occupation_or_background',
  'accessibility_needs',
  'communication_preferences',
  'do_not_contact',
  'last_updated',
]

const values = {
  email: 'ada@example.org',
  firstName: 'Ada',
  lastName: 'Lovelace',
  role: 'Boater or mariner',
  conservation: 'Not involved yet',
  locality: 'I live here',
  generation: 'Prefer not to say',
  accessibilityNeeds: '',
  notes: '=HYPERLINK("http://evil")',
}

/** Fake googleapis client: records every call, returns `table` on get. */
function fakeClient(table) {
  const calls = []
  const record = (method) => async (params, options) => {
    calls.push({ method, params, options })
    return method === 'get' ? { data: { values: table } } : { data: {} }
  }
  return {
    calls,
    spreadsheets: {
      values: {
        get: record('get'),
        update: record('update'),
        append: record('append'),
        batchUpdate: record('batchUpdate'),
      },
    },
  }
}

const save = (client) =>
  saveToReopsSheet(
    {
      values,
      source: 'orcasound_web',
      optinTime: new Date('2026-12-14T18:30:05Z'),
    },
    {
      client,
      sheetId: 'sheet-123',
      now: new Date('2026-12-14T18:30:06Z'),
      newId: 'new-uuid',
    }
  )

test('a new person: adds the resend_* headers, then appends one RAW row', async () => {
  const client = fakeClient([HEADER, ['p-1', 'Bob', 'bob@x.org']])
  assert.equal(await save(client), 'append')
  const [get, header, append] = client.calls
  assert.equal(get.params.spreadsheetId, 'sheet-123')
  assert.equal(get.params.range, 'Active')
  assert.equal(get.options.timeout, 10000)

  assert.equal(header.method, 'update')
  assert.equal(header.params.range, 'Active!T1') // right after column S
  assert.deepEqual(header.params.requestBody.values, [
    [
      'resend_source',
      'resend_locality',
      'resend_what_generation_do_you_belong_to',
    ],
  ])

  assert.equal(append.method, 'append')
  assert.equal(append.params.valueInputOption, 'RAW')
  assert.equal(append.params.insertDataOption, 'INSERT_ROWS')
  const row = append.params.requestBody.values[0]
  assert.equal(row[HEADER.indexOf('participant_id')], 'new-uuid')
  assert.equal(row[HEADER.indexOf('email')], 'ada@example.org')
  // RAW keeps it as text; Sheets will not run it as a formula.
  assert.equal(
    row[HEADER.indexOf('notes')],
    '2026-12-14 (orcasound_web): =HYPERLINK("http://evil")'
  )
  assert.equal(client.calls.length, 3)
})

test('a known person: one batchUpdate with a range per owned cell', async () => {
  const full = [
    ...HEADER,
    'resend_source',
    'resend_locality',
    'resend_what_generation_do_you_belong_to',
  ]
  const client = fakeClient([
    full,
    ['p-1', 'Bob', 'bob@x.org'],
    ['p-2', 'Ada Old', 'Ada@Example.org', '', '', '', 'P1'],
  ])
  assert.equal(await save(client), 'update')
  assert.deepEqual(
    client.calls.map((c) => c.method),
    ['get', 'batchUpdate']
  )
  const { requestBody } = client.calls[1].params
  assert.equal(requestBody.valueInputOption, 'RAW')
  const byRange = Object.fromEntries(
    requestBody.data.map((d) => [d.range, d.values[0][0]])
  )
  assert.equal(byRange['Active!B3'], 'Ada Lovelace') // full_name, row 3
  assert.equal(byRange['Active!U3'], 'I live here') // resend_locality (column 21)
  assert.ok(!('Active!A3' in byRange), 'participant_id untouched')
  assert.ok(!('Active!G3' in byRange), 'persona untouched')
})

test('a Sheets API error is thrown to the caller', async () => {
  const client = fakeClient([HEADER])
  client.spreadsheets.values.append = async () => {
    throw new Error('The caller does not have permission')
  }
  await assert.rejects(save(client), /permission/)
})

test('a missing column is thrown before anything is written', async () => {
  const client = fakeClient([HEADER.filter((h) => h !== 'notes')])
  await assert.rejects(save(client), /notes/)
  assert.deepEqual(
    client.calls.map((c) => c.method),
    ['get']
  )
})

test('sheetConfig needs all three settings and restores key newlines', () => {
  const env = {
    GOOGLE_SERVICE_ACCOUNT_EMAIL: ' sa@p.iam.gserviceaccount.com ',
    GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY:
      '-----BEGIN PRIVATE KEY-----\\nabc\\n-----END PRIVATE KEY-----\\n',
    REOPS_SHEET_ID: 'sheet-123',
  }
  assert.deepEqual(sheetConfig(env), {
    email: 'sa@p.iam.gserviceaccount.com',
    key: '-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----\n',
    sheetId: 'sheet-123',
  })
  for (const name of Object.keys(env)) {
    assert.equal(sheetConfig({ ...env, [name]: '' }), null, name)
  }
})
