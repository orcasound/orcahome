// Which cells a research panel signup (#345) writes in the ReOps Sheet, tab
// Active. Pure functions, no network: utils/researchPanel/sheet.mjs reads the
// tab, calls planSheetUpsert, and writes the result.
//
// Rules (#345, "Server side", step 6):
//   - Upsert one row, matched by email, case-insensitive. Columns are found by
//     header name, never by position.
//   - New person: a full row with the panel defaults.
//   - Existing person: only the columns this form owns. Never participant_id,
//     persona, study history or anything else. The answer to "Anything else"
//     is appended to `notes` as a dated line, never overwrites it.
//   - Values match the daily Resend → Sheet sync (ops/reops-sync):
//     full_name = "first last", interest_areas = "Q4 | Q5", UTC timestamps
//     "yyyy-MM-dd HH:mm:ss", so the sync finds nothing to change.
//
// Values are written with valueInputOption RAW, so nothing a person types is
// ever run as a formula.

export const CONSENT_VERSION = 'privacy-policy-2026-08-14'

export const REQUIRED_COLUMNS = [
  'participant_id',
  'full_name',
  'email',
  'opt_in_date',
  'consent_version',
  'consent_status',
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

// Created by the daily sync; added on the right if they are not there yet.
export const RESEND_COLUMNS = [
  'resend_source',
  'resend_locality',
  'resend_what_generation_do_you_belong_to',
]

/** UTC "yyyy-MM-dd HH:mm:ss", the form the sync and the legacy rows use. */
export function sheetStamp(date) {
  return date.toISOString().slice(0, 19).replace('T', ' ')
}

const isTrue = (value) =>
  value === true || String(value).trim().toUpperCase() === 'TRUE'

/**
 * @param {object} args
 * @param {string[]} args.header  first row of the tab
 * @param {Array[]} args.rows     the rows below it
 * @param {object} args.values    validated form values (email lowercased)
 * @param {string} args.source    'orcasound_web' | 'orcasound_web_first_visit'
 * @param {Date} args.optinTime   the same moment sent to Resend as optin_time
 * @param {Date} args.now
 * @param {string} args.newId     participant_id for a new row
 * @returns {{ addColumns: string[], header: string[] } & (
 *   { action: 'append', row: Array } |
 *   { action: 'update', rowNumber: number, cells: Record<string, unknown> })}
 *   rowNumber is the Sheet row (1 = header).
 */
export function planSheetUpsert({
  header,
  rows,
  values: v,
  source,
  optinTime,
  now,
  newId,
}) {
  const names = header.map((h) => String(h ?? '').trim())
  const missing = REQUIRED_COLUMNS.filter((name) => !names.includes(name))
  if (missing.length) {
    throw new Error(
      `ReOps Sheet tab Active is missing column(s): ${missing.join(', ')}`
    )
  }
  const addColumns = RESEND_COLUMNS.filter((name) => !names.includes(name))
  const fullHeader = names.concat(addColumns)
  const col = {}
  fullHeader.forEach((name, i) => {
    if (name && col[name] === undefined) col[name] = i
  })

  const stamp = sheetStamp(optinTime)
  const day = stamp.slice(0, 10)
  const noteLine = (text) => `${day} (${source}): ${text}`

  const owned = {
    full_name: `${v.firstName} ${v.lastName}`,
    interest_areas: `${v.role} | ${v.conservation}`,
    occupation_or_background: v.role,
    general_location: v.locality,
    resend_locality: v.locality,
    resend_what_generation_do_you_belong_to: v.generation,
    opt_in_date: stamp,
    consent_status: 'confirmed',
    consent_version: CONSENT_VERSION,
    unsubscribed: false,
    do_not_contact: false,
    last_updated: sheetStamp(now),
  }

  const index = rows.findIndex(
    (r) =>
      String(r[col.email] ?? '')
        .trim()
        .toLowerCase() === v.email
  )

  if (index < 0) {
    const row = new Array(fullHeader.length).fill('')
    const cells = {
      ...owned,
      participant_id: newId,
      email: v.email,
      recruitment_source: source,
      resend_source: source,
      send_flag: true,
      bounced: false,
      communication_preferences: 'email, research only',
      accessibility_needs: v.accessibilityNeeds,
      notes: v.notes ? noteLine(v.notes) : '',
    }
    Object.entries(cells).forEach(([name, value]) => (row[col[name]] = value))
    return { action: 'append', row, addColumns, header: fullHeader }
  }

  const current = rows[index]
  const cells = { ...owned }
  // An empty answer keeps what is there (a researcher may have filled it in).
  if (v.accessibilityNeeds) cells.accessibility_needs = v.accessibilityNeeds

  const lines = []
  // Someone who opted out before and signs up again is opting back in by
  // their own choice (#345); the note records it.
  if (
    isTrue(current[col.unsubscribed]) ||
    isTrue(current[col.do_not_contact])
  ) {
    lines.push(noteLine('opted back in through the research panel form'))
  }
  if (v.notes) lines.push(noteLine(v.notes))
  if (lines.length) {
    const before = String(current[col.notes] ?? '').trim()
    cells.notes = [before, ...lines].filter(Boolean).join('\n')
  }

  return {
    action: 'update',
    rowNumber: index + 2,
    cells,
    addColumns,
    header: fullHeader,
  }
}

/** 0 → "A", 25 → "Z", 26 → "AA". */
export function columnLetter(index) {
  let n = index + 1
  let s = ''
  while (n > 0) {
    const r = (n - 1) % 26
    s = String.fromCharCode(65 + r) + s
    n = Math.floor((n - 1) / 26)
  }
  return s
}
