import { createHash } from 'crypto'

import {
  createSheetsClient,
  saveToReopsSheet,
  sheetConfig,
} from '../../utils/researchPanel/sheet.mjs'
import { validateResearchPanel } from '../../utils/researchPanel/validation.mjs'

const RESEND_CONTACTS_URL = 'https://api.resend.com/contacts'

const SEGMENT_ID = 'e110074e-b6ae-4b53-ada5-24061899f851'
const TOPIC_ID = 'c56b9bbc-3e5b-4d40-bd36-cd5f24f4ca31'

// Where the signup came from: the form page, or the first-visit invite (#345).
// Anything else falls back to the page.
const SOURCES = ['orcasound_web', 'orcasound_web_first_visit']

const SAVE_ERROR = 'We could not save your signup right now. Please try again.'

function cleanString(value) {
  return typeof value === 'string' ? value.trim() : ''
}

// Server logs carry no personal data beyond a short hash of the email.
function emailHash(email) {
  return createHash('sha256').update(email).digest('hex').slice(0, 12)
}

async function resendRequest(path, options) {
  const response = await fetch(`${RESEND_CONTACTS_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })

  const text = await response.text()

  let data = null

  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = text ? { message: text } : null
  }

  return { response, data }
}

// Create the contact, or update it if it already exists. Returns true when
// Resend has the signup. Accessibility needs and notes are never sent here;
// they go only to the ReOps Sheet.
async function saveToResend(values, source, optinTime, hash) {
  const properties = {
    role: values.role,
    conservation: values.conservation,
    locality: values.locality,
    what_generation_do_you_belong_to: values.generation,
    source,
    optin_time: optinTime.toISOString(),
  }

  const createResult = await resendRequest('', {
    method: 'POST',
    body: JSON.stringify({
      email: values.email,
      first_name: values.firstName,
      last_name: values.lastName,
      unsubscribed: false,
      segments: [{ id: SEGMENT_ID }],
      topics: [{ id: TOPIC_ID, subscription: 'opt_in' }],
      properties,
    }),
  })

  if (createResult.response.ok) return true

  const resendError = JSON.stringify(createResult.data || {}).toLowerCase()

  const contactAlreadyExists =
    createResult.response.status === 409 ||
    resendError.includes('already exists') ||
    resendError.includes('contact already')

  if (!contactAlreadyExists) {
    console.error('Resend contact creation failed.', {
      status: createResult.response.status,
      data: createResult.data,
      email: hash,
    })
    return false
  }

  // Resend allows updating a contact using its email in the URL.
  const updateResult = await resendRequest(
    `/${encodeURIComponent(values.email)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({
        first_name: values.firstName,
        last_name: values.lastName,
        unsubscribed: false,
        properties,
      }),
    }
  )

  if (!updateResult.response.ok) {
    console.error('Resend contact update failed.', {
      status: updateResult.response.status,
      data: updateResult.data,
      email: hash,
    })
    return false
  }

  return true
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST'])

    return res.status(405).json({
      message: 'Method not allowed.',
    })
  }

  const body = req.body || {}

  // Honeypot field. Bots may fill this, but real users should not.
  if (cleanString(body.website)) {
    return res.status(200).json({
      message: 'Thanks for joining.',
    })
  }

  // Same rules as the form (utils/researchPanel/validation.mjs).
  const { values, errors } = validateResearchPanel(body)

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      message: 'Please fix the highlighted answers.',
      errors,
    })
  }

  const sheet = sheetConfig()

  if (!process.env.RESEND_API_KEY || !sheet) {
    console.error(
      'Research panel is not configured: RESEND_API_KEY, GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY and REOPS_SHEET_ID are required.'
    )

    return res.status(500).json({ message: SAVE_ERROR })
  }

  const cleaned = { ...values, email: values.email.toLowerCase() }
  const source = SOURCES.includes(body.source) ? body.source : SOURCES[0]
  // One moment for both, so Resend's optin_time and the Sheet's opt_in_date
  // agree and the daily Resend → Sheet sync finds nothing to change.
  const optinTime = new Date()
  const hash = emailHash(cleaned.email)

  // Both at once (#345: "saved in two places at once"). Each is an upsert, so
  // if one fails and the person tries again, nothing is saved twice.
  const [resendOk, sheetOk] = await Promise.all([
    saveToResend(cleaned, source, optinTime, hash).catch((error) => {
      console.error('Resend request failed.', {
        error: String(error),
        email: hash,
      })
      return false
    }),
    saveToReopsSheet(
      { values: cleaned, source, optinTime },
      { client: createSheetsClient(sheet), sheetId: sheet.sheetId }
    ).then(
      () => true,
      (error) => {
        console.error('ReOps Sheet write failed.', {
          error: String(error?.message || error),
          email: hash,
        })
        return false
      }
    ),
  ])

  if (!resendOk || !sheetOk) {
    return res.status(502).json({ message: SAVE_ERROR })
  }

  return res.status(200).json({
    message: 'Thanks for joining the Orcasound research panel.',
  })
}
