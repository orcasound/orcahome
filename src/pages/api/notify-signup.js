import crypto from 'crypto'

// Notify Me sign up for /subscribe (#480). Orcasound owns this list, so sign
// ups go to Orcasound's Mailchimp audience. Server only: the API key never
// reaches the browser. PUT on the member's hash makes a repeat sign up update
// the person instead of failing.
//
// Merge field tags must match the audience's "Audience fields and *|MERGE|*
// tags" settings. Rename them here if the audience uses different tags.
const OPTIONAL_FIELDS = {
  listenFreq: 'LISTEN',
  knowledge: 'KNOWLEDGE',
  seekFreq: 'SEEK',
  participateFreq: 'PARTICIPATE',
  locality: 'LOCALITY',
  outside: 'OUTSIDE',
}

const SIGNUP_TAG = 'Notify Me (website)'

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function cleanString(value, max = 200) {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST'])
    return res.status(405).json({ message: 'Method not allowed.' })
  }

  const { MAILCHIMP_API_KEY, MAILCHIMP_SERVER_PREFIX, MAILCHIMP_AUDIENCE_ID } =
    process.env

  if (
    !MAILCHIMP_API_KEY ||
    !MAILCHIMP_SERVER_PREFIX ||
    !MAILCHIMP_AUDIENCE_ID
  ) {
    console.error('Mailchimp settings are not configured.')
    return res
      .status(500)
      .json({ message: 'Sign up is not available right now.' })
  }

  const body = req.body || {}

  // Honeypot: people never fill this in.
  if (cleanString(body.website)) {
    return res.status(200).json({ message: 'Thanks for signing up.' })
  }

  const email = cleanString(body.email, 254).toLowerCase()
  const firstName = cleanString(body.firstName)
  const lastName = cleanString(body.lastName)

  if (!isValidEmail(email)) {
    return res
      .status(400)
      .json({ message: 'Please enter a valid email address.' })
  }
  if (!firstName || !lastName) {
    return res
      .status(400)
      .json({ message: 'Please enter your first and last name.' })
  }
  if (body.agree !== true) {
    return res.status(400).json({
      message: 'Please agree to follow Be Whale Wise guidance to sign up.',
    })
  }

  const mergeFields = { FNAME: firstName, LNAME: lastName }
  for (const [key, tag] of Object.entries(OPTIONAL_FIELDS)) {
    const value = cleanString(body[key])
    if (value) mergeFields[tag] = value
  }

  const hash = crypto.createHash('md5').update(email).digest('hex')
  const url = `https://${MAILCHIMP_SERVER_PREFIX}.api.mailchimp.com/3.0/lists/${MAILCHIMP_AUDIENCE_ID}/members/${hash}`
  const auth = Buffer.from(`orcasound:${MAILCHIMP_API_KEY}`).toString('base64')

  try {
    const response = await fetch(url, {
      method: 'PUT',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email_address: email,
        status_if_new: 'subscribed',
        merge_fields: mergeFields,
        tags: [SIGNUP_TAG],
      }),
    })

    if (response.ok) {
      return res.status(200).json({ message: 'Thanks for signing up.' })
    }

    const data = await response.json().catch(() => null)
    console.error('Mailchimp sign up failed.', {
      status: response.status,
      title: data?.title,
      detail: data?.detail,
    })

    // Someone who unsubscribed earlier cannot be re-added by a form.
    if (data?.title === 'Member In Compliance State') {
      return res.status(400).json({
        message:
          'This email address unsubscribed earlier. Please use the link at the bottom of an Orcasound email to sign up again, or write to info@orcasound.net.',
      })
    }

    return res
      .status(502)
      .json({ message: 'We could not save your sign up right now.' })
  } catch (error) {
    console.error('Notify Me sign up failed.', error)
    return res
      .status(500)
      .json({ message: 'Something went wrong. Please try again.' })
  }
}
