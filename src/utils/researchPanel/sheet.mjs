// Server only. Saves a research panel signup (#345) to the ReOps Sheet, tab
// Active, through the Google Sheets API as the service account
// orcahome-research-panel@orcasound-reops-form.iam.gserviceaccount.com, which
// Orcasound Product shares the Sheet with as Editor. Which cells change is
// decided in sheetRow.mjs.
//
// Configuration (Vercel, server side only; never in the repo):
//   GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY,
//   REOPS_SHEET_ID

import { auth, sheets } from '@googleapis/sheets'
import { randomUUID } from 'crypto'

import { columnLetter, planSheetUpsert } from './sheetRow.mjs'

const TAB = 'Active'
const SCOPES = ['https://www.googleapis.com/auth/spreadsheets']
const REQUEST_OPTIONS = { timeout: 10 * 1000 }

/** The three settings, or null if any is missing. */
export function sheetConfig(env = process.env) {
  const email = env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim()
  // Vercel and .env files often store the key's newlines as "\n".
  const key = env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.replace(/\\n/g, '\n')
  const sheetId = env.REOPS_SHEET_ID?.trim()
  return email && key && sheetId ? { email, key, sheetId } : null
}

export function createSheetsClient({ email, key }) {
  return sheets({
    version: 'v4',
    auth: new auth.JWT({ email, key, scopes: SCOPES }),
  })
}

/**
 * Add or update the person's row. Throws on any failure, so the caller can
 * report it. Returns 'append' or 'update'.
 *
 * `client` is a googleapis Sheets client (tests pass a fake one).
 */
export async function saveToReopsSheet(
  { values, source, optinTime },
  { client, sheetId, now = new Date(), newId = randomUUID() }
) {
  const api = client.spreadsheets.values

  const { data } = await api.get(
    {
      spreadsheetId: sheetId,
      range: TAB,
      valueRenderOption: 'UNFORMATTED_VALUE',
    },
    REQUEST_OPTIONS
  )
  const [header = [], ...rows] = data.values || []

  const plan = planSheetUpsert({
    header,
    rows,
    values,
    source,
    optinTime,
    now,
    newId,
  })

  if (plan.addColumns.length) {
    await api.update(
      {
        spreadsheetId: sheetId,
        range: `${TAB}!${columnLetter(header.length)}1`,
        valueInputOption: 'RAW',
        requestBody: { values: [plan.addColumns] },
      },
      REQUEST_OPTIONS
    )
  }

  // RAW: values are stored exactly as given, never parsed as formulas or
  // dates.
  if (plan.action === 'append') {
    await api.append(
      {
        spreadsheetId: sheetId,
        range: `${TAB}!A1`,
        valueInputOption: 'RAW',
        insertDataOption: 'INSERT_ROWS',
        requestBody: { values: [plan.row] },
      },
      REQUEST_OPTIONS
    )
    return 'append'
  }

  // Only the owned cells, one range each, so a researcher's edit to any other
  // cell of the row is never overwritten.
  await api.batchUpdate(
    {
      spreadsheetId: sheetId,
      requestBody: {
        valueInputOption: 'RAW',
        data: Object.entries(plan.cells).map(([name, value]) => ({
          range: `${TAB}!${columnLetter(plan.header.indexOf(name))}${
            plan.rowNumber
          }`,
          values: [[value]],
        })),
      },
    },
    REQUEST_OPTIONS
  )
  return 'update'
}
