import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControl,
  FormControlLabel,
  FormHelperText,
  FormLabel,
  Link as MuiLink,
  Radio,
  RadioGroup,
  TextField,
  Typography,
} from '@mui/material'
import { useEffect, useId, useRef, useState } from 'react'

import {
  emptyResearchForm,
  OTHER,
  otherKey,
  RESEARCH_CHOICE_QUESTIONS,
  RESEARCH_FIELD_LIMITS,
  RESEARCH_FIELD_ORDER,
  RESEARCH_QUESTION_NUMBERS,
  validateResearchPanel,
} from '../../utils/researchPanel/validation.mjs'
import { moaFocusRing, moaFormContrast } from '../GetInvolved/moaStyles'
import { RESEARCH_SOURCE, trackResearch } from './researchAnalytics'

const SAVE_ERROR = 'We could not save your signup right now. Please try again.'

// The research panel opt-in form (#345). Used on /research-opt-in-form and
// inside the first-visit dialog. The parent decides what happens after a
// successful save (`onSuccess`); `source` tells the API where the signup came
// from. Questions and rules live in utils/researchPanel/validation.mjs, which
// the API runs too.
//
// Behaviour follows MoaJoinForm: validate on submit, then re-check on change
// and blur; ignore a second click while saving; keep what the person typed.
export default function ResearchPanelForm({
  source = RESEARCH_SOURCE.page,
  onSuccess,
}) {
  const uid = useId()
  const idFor = (key) => `${uid}-${key}`

  const [form, setForm] = useState(emptyResearchForm)
  const [errors, setErrors] = useState({})
  const [attempted, setAttempted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [summaryFocus, setSummaryFocus] = useState(0)

  const summaryRef = useRef(null)
  // Analytics: count each question once, never its answer.
  const tracked = useRef({ started: false, answered: new Set() })

  useEffect(() => {
    if (summaryFocus) summaryRef.current?.focus()
  }, [summaryFocus])

  const revalidate = (next) => {
    if (attempted) setErrors(validateResearchPanel(next).errors)
  }

  const trackAnswer = (key, value) => {
    const t = tracked.current
    if (!t.started) {
      t.started = true
      trackResearch('research_form_start', { source })
    }
    const question = RESEARCH_QUESTION_NUMBERS[key]
    if (question && value && !t.answered.has(question)) {
      t.answered.add(question)
      trackResearch(
        key === 'consent' ? 'research_form_consent' : 'research_form_answer',
        { source, question }
      )
    }
  }

  const setField = (key, value) => {
    const next = { ...form, [key]: value }
    setForm(next)
    trackAnswer(key, value)
    revalidate(next)
  }

  const handleBlur = () => revalidate(form)

  // Summary links move focus to the field (a radio group's checked or first
  // radio).
  const focusField = (key) => (event) => {
    event.preventDefault()
    const el = document.getElementById(idFor(key))
    const target =
      el?.tagName === 'FIELDSET'
        ? el.querySelector('input:checked') || el.querySelector('input')
        : el
    target?.focus()
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (saving) return

    trackResearch('research_form_submit', { source })
    const nextErrors = validateResearchPanel(form).errors
    setErrors(nextErrors)
    setAttempted(true)
    setSaveError('')

    const fields = Object.keys(nextErrors)
    if (fields.length > 0) {
      fields.forEach((field) =>
        trackResearch('research_form_validation_error', { source, field })
      )
      setSummaryFocus((n) => n + 1)
      return
    }

    setSaving(true)
    try {
      const response = await fetch('/api/research-panel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, source }),
      })
      const body = await response.json().catch(() => null)

      if (!response.ok) {
        // A 400 carries the same field errors the form would show.
        if (response.status === 400 && body?.errors) {
          setErrors(body.errors)
          setSummaryFocus((n) => n + 1)
        } else {
          setSaveError(body?.message || SAVE_ERROR)
        }
        trackResearch('research_form_error', { source })
        setSaving(false)
        return
      }

      trackResearch('research_form_success', { source })
      await onSuccess?.()
    } catch {
      trackResearch('research_form_error', { source })
      setSaveError(SAVE_ERROR)
      setSaving(false)
    }
  }

  const textField = (key, props) => (
    <TextField
      id={idFor(key)}
      name={key}
      value={form[key]}
      onChange={(e) => setField(key, e.target.value)}
      onBlur={handleBlur}
      fullWidth
      margin="normal"
      inputProps={{ maxLength: RESEARCH_FIELD_LIMITS[key] }}
      error={!!errors[key]}
      helperText={errors[key]}
      {...props}
    />
  )

  const summaryKeys = RESEARCH_FIELD_ORDER.filter((key) => errors[key])

  return (
    <Box sx={{ ...moaFocusRing, ...moaFormContrast }}>
      <Typography variant="body2" sx={{ mb: 1 }}>
        We count how the website is used only in total, never by person. Your
        name and email stay within the Orcasound team, are never sold, and are
        stored only for research coordination.
      </Typography>
      <Typography variant="body2" sx={{ mb: 2 }}>
        Questions:{' '}
        <MuiLink href="mailto:product@orcasound.tech">
          product@orcasound.tech
        </MuiLink>
      </Typography>
      <Typography component="p" sx={{ mb: 2 }}>
        Fields marked * are required.
      </Typography>

      {summaryKeys.length > 0 && (
        <Alert
          severity="error"
          ref={summaryRef}
          tabIndex={-1}
          aria-labelledby={`${uid}-summary-title`}
          sx={{ mb: 2, '&:focus': { outline: '3px solid #1B2B7B' } }}
        >
          <Typography
            id={`${uid}-summary-title`}
            component="h2"
            sx={{ fontSize: '1rem', fontWeight: 600, mb: 0.5 }}
          >
            Please fix {summaryKeys.length}{' '}
            {summaryKeys.length === 1 ? 'answer' : 'answers'}:
          </Typography>
          <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
            {summaryKeys.map((key) => (
              <li key={key}>
                <MuiLink
                  href={`#${idFor(key)}`}
                  onClick={focusField(key)}
                  color="inherit"
                >
                  {errors[key]}
                </MuiLink>
              </li>
            ))}
          </Box>
        </Alert>
      )}

      {saveError && (
        <Alert severity="error" role="alert" sx={{ mb: 2 }}>
          {saveError}
        </Alert>
      )}

      <Box component="form" onSubmit={handleSubmit} noValidate>
        {textField('email', {
          label: 'Email',
          type: 'email',
          autoComplete: 'email',
          required: true,
        })}
        {textField('firstName', {
          label: 'First name',
          autoComplete: 'given-name',
          required: true,
        })}
        {textField('lastName', {
          label: 'Last name',
          autoComplete: 'family-name',
          required: true,
        })}

        {RESEARCH_CHOICE_QUESTIONS.map((q) => {
          const errorId = `${idFor(q.key)}-error`
          return (
            <FormControl
              key={q.key}
              id={idFor(q.key)}
              component="fieldset"
              required
              error={!!errors[q.key]}
              fullWidth
              margin="normal"
            >
              <FormLabel component="legend" sx={{ mb: 0.5 }}>
                {q.label}
              </FormLabel>
              <RadioGroup
                name={q.key}
                value={form[q.key]}
                onChange={(e) => setField(q.key, e.target.value)}
                onBlur={handleBlur}
                aria-describedby={errors[q.key] ? errorId : undefined}
              >
                {q.options.map((option) => (
                  <FormControlLabel
                    key={option}
                    value={option}
                    control={<Radio />}
                    label={option}
                  />
                ))}
              </RadioGroup>
              {form[q.key] === OTHER &&
                textField(otherKey(q.key), {
                  label: 'Please describe',
                  required: true,
                  margin: 'dense',
                  inputProps: { maxLength: RESEARCH_FIELD_LIMITS.other },
                  sx: { ml: 4, width: 'calc(100% - 32px)' },
                })}
              {errors[q.key] && (
                <FormHelperText id={errorId}>{errors[q.key]}</FormHelperText>
              )}
            </FormControl>
          )
        })}

        {/* Long questions: label above the box, like the radio questions,
            so it is never cut off inside the box. */}
        {[
          ['accessibilityNeeds', 'Any accessibility needs for sessions?'],
          ['notes', 'Anything else you would like us to know?'],
        ].map(([key, question]) => (
          <Box key={key} sx={{ mt: 2, mb: 1 }}>
            <FormLabel htmlFor={idFor(key)} sx={{ display: 'block', mb: 1 }}>
              {question} (optional)
            </FormLabel>
            {textField(key, { multiline: true, minRows: 2, margin: 'none' })}
          </Box>
        ))}

        {/* Honeypot for spam: hidden from people and assistive tech. */}
        <Box
          sx={{
            position: 'absolute',
            left: '-9999px',
            width: '1px',
            height: '1px',
            overflow: 'hidden',
          }}
          aria-hidden="true"
        >
          <TextField
            label="Website"
            name="website"
            value={form.website}
            onChange={(e) => setForm({ ...form, website: e.target.value })}
            tabIndex={-1}
            autoComplete="off"
          />
        </Box>

        <FormControl error={!!errors.consent} required sx={{ mt: 2 }}>
          <FormControlLabel
            required
            control={
              <Checkbox
                id={idFor('consent')}
                name="consent"
                checked={form.consent}
                onChange={(e) => setField('consent', e.target.checked)}
                onBlur={handleBlur}
                inputProps={{
                  'aria-describedby': errors.consent
                    ? `${idFor('consent')}-error`
                    : undefined,
                  'aria-invalid': !!errors.consent,
                }}
              />
            }
            label={
              <>
                I want to join the Orcasound research participant list and be
                contacted for research only (scheduling, surveys, screeners,
                thank-you notes). I have read the{' '}
                <MuiLink
                  href="/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Privacy and Consent Policy
                </MuiLink>
                .
              </>
            }
          />
          {errors.consent && (
            <FormHelperText id={`${idFor('consent')}-error`}>
              {errors.consent}
            </FormHelperText>
          )}
        </FormControl>

        {/* Stays enabled: an unticked box shows an error instead. */}
        <Box>
          <Button type="submit" variant="contained" sx={{ mt: 3 }}>
            {saving ? 'Joining…' : 'Join the research panel'}
          </Button>
        </Box>
      </Box>
    </Box>
  )
}
