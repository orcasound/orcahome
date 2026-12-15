// Questions and validation for the research panel opt-in form (#345).
// Shared by the form (page and first-visit dialog) and POST
// /api/research-panel, so both run the same rules.
//
// Wording and options copy the approved "Join the Orcasound research panel"
// Google Form (table in #345). We store the visible option text, not a code,
// so the ReOps Sheet, Resend and the Google Forms all hold the same values.
// A wording change is a one-line edit here.

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const OTHER = 'Other'

export const RESEARCH_FIELD_LIMITS = {
  email: 254,
  firstName: 100,
  lastName: 100,
  other: 200,
  accessibilityNeeds: 1000,
  notes: 1000,
}

// Questions 4 to 7, in form order. `number` is the question number in #345,
// used in analytics instead of anything the visitor picked.
export const RESEARCH_CHOICE_QUESTIONS = [
  {
    key: 'role',
    number: 4,
    label: 'Which best describes you?',
    error: 'Choose the option that best describes you.',
    options: [
      'Orca or marine-life enthusiast',
      'Educator or student',
      'Professional marine scientist or researcher',
      'Boater or mariner',
      OTHER,
    ],
  },
  {
    key: 'conservation',
    number: 5,
    label:
      'What is your engagement level with marine and/or orca conservation?',
    error: 'Choose your engagement level with conservation.',
    options: [
      'I actively volunteer or donate',
      'I follow the issues closely but do not actively participate',
      'Interested but new to it',
      'Not involved yet',
    ],
  },
  {
    key: 'locality',
    number: 6,
    label:
      'What is your connection to the Salish Sea or Pacific Northwest coast?',
    error: 'Choose your connection to the Salish Sea or Pacific Northwest.',
    options: ['I live here', 'I visit', 'I follow from elsewhere', OTHER],
  },
  {
    key: 'generation',
    number: 7,
    label: 'What generation do you belong to?',
    error: 'Choose your generation, or "Prefer not to say".',
    // Copied from the Google Form. Open item in #345: Pew ends the Greatest
    // Generation at 1927, which would close the 1925-1927 gap.
    options: [
      'The Greatest Generation: Born 1901-1924',
      'The Silent Generation: Born 1928-1945',
      'Baby Boom Generation: Born 1946-1964',
      'Generation X: Born 1965-1980',
      'Millennial Generation: Born 1981-1996',
      'Generation Z: Born 1997-2010',
      'Prefer not to say',
      OTHER,
    ],
  },
]

// Question numbers for analytics (`research_form_answer`).
export const RESEARCH_QUESTION_NUMBERS = {
  email: 1,
  firstName: 2,
  lastName: 3,
  ...Object.fromEntries(
    RESEARCH_CHOICE_QUESTIONS.map((q) => [q.key, q.number])
  ),
  accessibilityNeeds: 8,
  notes: 9,
  consent: 10,
}

// Field order on the page, for the error summary.
export const RESEARCH_FIELD_ORDER = [
  'email',
  'firstName',
  'lastName',
  ...RESEARCH_CHOICE_QUESTIONS.flatMap((q) => [q.key, `${q.key}Other`]),
  'accessibilityNeeds',
  'notes',
  'consent',
]

export const otherKey = (key) => `${key}Other`

export const emptyResearchForm = () => ({
  email: '',
  firstName: '',
  lastName: '',
  ...Object.fromEntries(
    RESEARCH_CHOICE_QUESTIONS.flatMap((q) => [
      [q.key, ''],
      [otherKey(q.key), ''],
    ])
  ),
  accessibilityNeeds: '',
  notes: '',
  consent: false,
  website: '', // honeypot
})

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F]/g

// Non-string to '', CRLF/CR to LF, (single-line only) newlines and tabs to
// spaces, strip control characters, trim. Same steps as the MOA forms.
export function sanitizeText(value, { multiline = false } = {}) {
  if (typeof value !== 'string') return ''
  let v = value.replace(/\r\n?/g, '\n')
  if (!multiline) v = v.replace(/[\n\t]/g, ' ')
  v = v.replace(CONTROL_CHARS_RE, '')
  return v.trim()
}

const tooLong = (label, max) => `${label} must be ${max} characters or fewer.`

/**
 * Validate the raw form state (as the form holds it, or as posted to the
 * API). `values` holds the cleaned values to save: each choice is the option
 * text, or `Other: <their text>`.
 *
 * @returns {{ values: object, errors: Record<string, string> }}
 */
export function validateResearchPanel(input = {}) {
  const L = RESEARCH_FIELD_LIMITS
  const errors = {}
  const values = {
    email: sanitizeText(input.email),
    firstName: sanitizeText(input.firstName),
    lastName: sanitizeText(input.lastName),
    accessibilityNeeds: sanitizeText(input.accessibilityNeeds, {
      multiline: true,
    }),
    notes: sanitizeText(input.notes, { multiline: true }),
    consent: input.consent === true,
  }

  if (!values.email) errors.email = 'Enter your email address.'
  else if (values.email.length > L.email || !EMAIL_RE.test(values.email)) {
    errors.email = 'Enter a valid email address, like name@example.org.'
  }

  if (!values.firstName) errors.firstName = 'Enter your first name.'
  else if (values.firstName.length > L.firstName) {
    errors.firstName = tooLong('First name', L.firstName)
  }

  if (!values.lastName) errors.lastName = 'Enter your last name.'
  else if (values.lastName.length > L.lastName) {
    errors.lastName = tooLong('Last name', L.lastName)
  }

  for (const q of RESEARCH_CHOICE_QUESTIONS) {
    const picked = sanitizeText(input[q.key])
    if (!q.options.includes(picked)) {
      errors[q.key] = q.error
      values[q.key] = ''
      continue
    }
    if (picked !== OTHER) {
      values[q.key] = picked
      continue
    }
    const other = sanitizeText(input[otherKey(q.key)])
    if (!other) errors[otherKey(q.key)] = 'Tell us what "Other" means for you.'
    else if (other.length > L.other) {
      errors[otherKey(q.key)] = tooLong('Your answer', L.other)
    }
    values[q.key] = `${OTHER}: ${other}`
  }

  if (values.accessibilityNeeds.length > L.accessibilityNeeds) {
    errors.accessibilityNeeds = tooLong(
      'Accessibility needs',
      L.accessibilityNeeds
    )
  }
  if (values.notes.length > L.notes) {
    errors.notes = tooLong('This answer', L.notes)
  }

  if (!values.consent) {
    errors.consent = 'Tick the box to join the research panel.'
  }

  return { values, errors }
}
