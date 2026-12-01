import {
  Alert,
  Box,
  Button,
  Checkbox,
  Container,
  FormControl,
  FormControlLabel,
  FormHelperText,
  Link as MuiLink,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material'
import Head from 'next/head'
import Image from 'next/image'
import { useRouter } from 'next/router'
import { useRef, useState } from 'react'

import BeWhaleWiseLogo from '../../public/images/subscribe/be-whale-wise-logo.png'
import { getSiteChrome } from '../sanity/siteChrome'
import { pushToDataLayer } from '../utils/gtm'

// Temporary sign-up page for sound notifications. The form below replaces the
// embedded Google Form (#480) and sends sign ups to Orcasound's Mailchimp
// through /api/notify-signup. Fields, options and required rules match the
// Google Form. Replace with the designed page when #258 / #284 land.
const LISTEN_OPTIONS = [
  '24/7!',
  'Daily',
  'About once a week',
  'About once a month',
  'About once a year',
  'Less than once a year',
  "I've never listened before",
]
const KNOWLEDGE_OPTIONS = ['1', '2', '3', '4', '5']
const SEEK_OPTIONS = [
  'Daily',
  'About once a week',
  'About once a month',
  'About once a year',
  'As often as I can',
  'Never',
]
const PARTICIPATE_OPTIONS = [
  'Daily',
  'About once a week',
  'About once a month',
  'About once a year',
  'As often as I can',
]
const OUTSIDE_OPTIONS = [
  'Yes. Every day.',
  'Yes. At least once a month.',
  'Yes. At least once a year.',
  "No. I don't live near orca habitat.",
  "No. I'm fine just listening.",
]

const initialForm = {
  email: '',
  firstName: '',
  lastName: '',
  agree: false,
  listenFreq: '',
  knowledge: '',
  seekFreq: '',
  participateFreq: '',
  locality: '',
  outside: '',
  website: '',
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Same checks the API runs, so people see what to fix before sending.
function validate(form) {
  const errors = {}
  if (!form.email.trim()) errors.email = 'Please enter your email address.'
  else if (!EMAIL_PATTERN.test(form.email.trim()))
    errors.email = 'Please enter a valid email address.'
  if (!form.firstName.trim()) errors.firstName = 'Please enter your first name.'
  if (!form.lastName.trim()) errors.lastName = 'Please enter your last name.'
  if (!form.agree)
    errors.agree = 'Please agree to follow Be Whale Wise guidance to sign up.'
  return errors
}

// Field order for moving focus to the first error.
const FIELD_ORDER = ['email', 'firstName', 'lastName', 'agree']

const ExternalLink = ({ href, children }) => (
  <MuiLink
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    onClick={() =>
      pushToDataLayer('external_link_click', {
        link_text: typeof children === 'string' ? children : href,
        destination: href,
      })
    }
  >
    {children}
  </MuiLink>
)

function NotifyMeForm() {
  const router = useRouter()
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const fieldRefs = useRef({})

  const updateField = (field) => (event) => {
    const value =
      event.target.type === 'checkbox'
        ? event.target.checked
        : event.target.value
    setForm((current) => ({ ...current, [field]: value }))
    if (errors[field]) {
      setErrors((current) => {
        const next = { ...current }
        delete next[field]
        return next
      })
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    const nextErrors = validate(form)
    setErrors(nextErrors)
    const firstError = FIELD_ORDER.find((field) => nextErrors[field])
    if (firstError) {
      fieldRefs.current[firstError]?.focus()
      return
    }

    setLoading(true)
    setSubmitError('')

    try {
      const response = await fetch('/api/notify-signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })

      const body = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(
          body?.message || 'Something went wrong. Please try again.'
        )
      }

      await router.push('/subscribe-conf')
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.'
      )
      setLoading(false)
    }
  }

  const textField = (label, field, props = {}) => (
    <TextField
      label={label}
      name={field}
      value={form[field]}
      onChange={updateField(field)}
      error={Boolean(errors[field])}
      helperText={errors[field] || props.helperText}
      inputRef={(el) => {
        fieldRefs.current[field] = el
      }}
      fullWidth
      margin="normal"
      {...props}
    />
  )

  // Optional questions: the full question sits above the field, like on the
  // Google Form, so long questions are never cut off inside the box.
  const question = (label, field, children) => {
    const labelId = `${field}-label`
    return (
      <Box sx={{ mt: 3 }}>
        <Typography
          id={labelId}
          component="label"
          htmlFor={field}
          variant="body1"
          sx={{ display: 'block', fontWeight: 500, mb: 1 }}
        >
          {label}
        </Typography>
        {children(labelId)}
      </Box>
    )
  }

  const select = (label, field, options, helperText) =>
    question(label, field, (labelId) => (
      <TextField
        select
        id={field}
        name={field}
        value={form[field]}
        onChange={updateField(field)}
        helperText={helperText}
        fullWidth
        SelectProps={{
          displayEmpty: true,
          labelId,
          inputProps: { 'aria-labelledby': labelId },
        }}
      >
        <MenuItem value="">Prefer not to say</MenuItem>
        {options.map((option) => (
          <MenuItem key={option} value={option}>
            {option}
          </MenuItem>
        ))}
      </TextField>
    ))

  const openText = (label, field, helperText) =>
    question(label, field, () => (
      <TextField
        id={field}
        name={field}
        value={form[field]}
        onChange={updateField(field)}
        helperText={helperText}
        fullWidth
      />
    ))

  return (
    <Box sx={{ clear: 'both', maxWidth: 600, pt: 2 }}>
      <Typography variant="h5" component="h2" gutterBottom>
        Sign up for Orcasound notifications
      </Typography>
      <Typography variant="body2" sx={{ mb: 2 }}>
        Fields marked * are required.
      </Typography>

      <Box component="form" onSubmit={handleSubmit} noValidate>
        {textField('Email', 'email', {
          type: 'email',
          required: true,
          autoComplete: 'email',
        })}
        {textField('First name', 'firstName', {
          required: true,
          autoComplete: 'given-name',
        })}
        {textField('Last name', 'lastName', {
          required: true,
          autoComplete: 'family-name',
        })}

        <FormControl error={Boolean(errors.agree)} required sx={{ mt: 2 }}>
          <FormControlLabel
            control={
              <Checkbox
                name="agree"
                checked={form.agree}
                onChange={updateField('agree')}
                required
                inputRef={(el) => {
                  fieldRefs.current.agree = el
                }}
                inputProps={{
                  'aria-describedby': errors.agree ? 'agree-error' : undefined,
                }}
              />
            }
            label={
              <>
                Yes, I agree to follow, share, &amp; help enforce local{' '}
                <ExternalLink href="https://www.bewhalewise.org/">
                  Be Whale Wise
                </ExternalLink>{' '}
                guidance.
              </>
            }
          />
          {errors.agree && (
            <FormHelperText id="agree-error">{errors.agree}</FormHelperText>
          )}
        </FormControl>

        {select(
          'How often do you listen to Orcasound?',
          'listenFreq',
          LISTEN_OPTIONS,
          'How often you listen to the live audio from any Orcasound hydrophone.'
        )}
        {select(
          'How knowledgeable do you feel about orcas and their environmental problems?',
          'knowledge',
          KNOWLEDGE_OPTIONS,
          '1 = not at all knowledgeable, 5 = very knowledgeable'
        )}
        {select(
          'How often do you seek out information about orcas?',
          'seekFreq',
          SEEK_OPTIONS,
          'For example: books, articles, websites, documentaries, social media.'
        )}
        {select(
          'How often do you participate in orca-related activities or actions?',
          'participateFreq',
          PARTICIPATE_OPTIONS,
          'For example: meetings, webinars, petitions, donations, letters.'
        )}
        {openText(
          'From where do you typically listen, geographically?',
          'locality',
          'For example: nearest city, State/Province, country'
        )}
        {select(
          'Do you spend time outside looking for orcas?',
          'outside',
          OUTSIDE_OPTIONS
        )}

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
            onChange={updateField('website')}
            inputProps={{ tabIndex: -1 }}
            autoComplete="off"
          />
        </Box>

        {submitError && (
          <Alert severity="error" sx={{ mt: 3 }} role="alert">
            {submitError}
          </Alert>
        )}

        <Button
          type="submit"
          variant="contained"
          disabled={loading}
          sx={{ mt: 3, display: 'block' }}
        >
          {loading ? 'Submitting...' : 'Notify me'}
        </Button>
      </Box>
    </Box>
  )
}

export default function Subscribe() {
  return (
    <>
      <Head>
        <title>Get notified | Orcasound</title>
        <meta
          name="description"
          content="Sign up to be notified when Orcasound detects orcas or other interesting underwater sounds."
        />
      </Head>

      <Container maxWidth="md" sx={{ py: { xs: 6, md: 10 } }}>
        <Typography variant="h3" component="h1" gutterBottom>
          Get notified
        </Typography>

        <Typography variant="body1" paragraph>
          <strong>
            Get notified when Orcasound detects interesting underwater sounds
          </strong>
          . If orcas or other sounds are heard on our hydrophones, we&apos;ll
          send you a notification. Detections come from humans (you!) and/or
          machines we&apos;re training to listen with us. Notifications come
          with a link to the live stream and a conservation action you can
          complete for the whales while you listen to them. If you miss an
          amazing live event, we include links to recordings and analysis,
          including blog posts by experts about the astounding array of sounds
          we hear in orca habitat.
        </Typography>

        <Box
          sx={{
            float: { sm: 'right' },
            ml: { sm: 3 },
            mb: 2,
            width: 221,
            maxWidth: '60%',
          }}
        >
          <ExternalLink href="https://www.bewhalewise.org/">
            <Image
              src={BeWhaleWiseLogo}
              alt="Be Whale Wise"
              style={{ width: '100%', height: 'auto' }}
            />
          </ExternalLink>
        </Box>

        <Typography variant="body1" paragraph>
          <strong>
            Re-connect with nature and listen for whales, whenever the orcas
            come calling.
          </strong>{' '}
          Please sign up for notifications and help us measure our conservation
          effect using the form below. Also, please remember to{' '}
          <ExternalLink href="https://www.bewhalewise.org/">
            Be Whale Wise
          </ExternalLink>{' '}
          (including following all local and Federal laws) if you&apos;re
          heading out to sea. You can also get notified by following Orcasound
          on social networks:
        </Typography>

        <Box component="ul" sx={{ pl: 3, mb: 4 }}>
          <Typography component="li" variant="body1">
            <ExternalLink href="https://www.facebook.com/OrcasoundApp/">
              Orcasound on Facebook
            </ExternalLink>
          </Typography>
          <Typography component="li" variant="body1">
            <ExternalLink href="https://www.instagram.com/orcasoundapp/">
              Orcasound on Instagram
            </ExternalLink>
          </Typography>
        </Box>

        <NotifyMeForm />
      </Container>
    </>
  )
}

export async function getStaticProps() {
  return { props: { siteChrome: await getSiteChrome() }, revalidate: 60 }
}
