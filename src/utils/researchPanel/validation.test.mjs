import assert from 'node:assert/strict'
import test from 'node:test'

import {
  emptyResearchForm,
  RESEARCH_CHOICE_QUESTIONS,
  RESEARCH_FIELD_LIMITS,
  validateResearchPanel,
} from './validation.mjs'

const valid = {
  ...emptyResearchForm(),
  email: ' Ada@Example.org ',
  firstName: 'Ada',
  lastName: 'Lovelace',
  role: 'Boater or mariner',
  conservation: 'Not involved yet',
  locality: 'I live here',
  generation: 'Prefer not to say',
  consent: true,
}

test('a complete form passes and keeps the visible option text', () => {
  const { values, errors } = validateResearchPanel(valid)
  assert.deepEqual(errors, {})
  assert.equal(values.email, 'Ada@Example.org')
  assert.equal(values.role, 'Boater or mariner')
  assert.equal(values.generation, 'Prefer not to say')
})

test('an empty form flags every required field', () => {
  const { errors } = validateResearchPanel(emptyResearchForm())
  assert.deepEqual(Object.keys(errors).sort(), [
    'consent',
    'conservation',
    'email',
    'firstName',
    'generation',
    'lastName',
    'locality',
    'role',
  ])
})

test('optional fields can stay empty', () => {
  const { errors } = validateResearchPanel({
    ...valid,
    accessibilityNeeds: '',
    notes: '',
  })
  assert.equal(errors.accessibilityNeeds, undefined)
  assert.equal(errors.notes, undefined)
})

test('Other needs its text box and is saved as "Other: <text>"', () => {
  assert.ok(validateResearchPanel({ ...valid, role: 'Other' }).errors.roleOther)
  const { values, errors } = validateResearchPanel({
    ...valid,
    locality: 'Other',
    localityOther: '  I grew up in Victoria ',
  })
  assert.deepEqual(errors, {})
  assert.equal(values.locality, 'Other: I grew up in Victoria')
})

test('Other text is ignored when another option is picked', () => {
  const { values } = validateResearchPanel({
    ...valid,
    roleOther: 'left over',
  })
  assert.equal(values.role, 'Boater or mariner')
})

test('a value that is not one of the options is rejected', () => {
  // The old form's codes, or anything a script posts.
  const { errors } = validateResearchPanel({ ...valid, generation: 'gen_z' })
  assert.ok(errors.generation)
})

test('Conservation has no Other option', () => {
  const q = RESEARCH_CHOICE_QUESTIONS.find((x) => x.key === 'conservation')
  assert.ok(!q.options.includes('Other'))
  assert.ok(
    validateResearchPanel({ ...valid, conservation: 'Other' }).errors
      .conservation
  )
})

test('consent must be exactly true', () => {
  assert.ok(validateResearchPanel({ ...valid, consent: 'true' }).errors.consent)
})

test('email format and length limits', () => {
  assert.ok(validateResearchPanel({ ...valid, email: 'ada@' }).errors.email)
  const long = 'x'.repeat(RESEARCH_FIELD_LIMITS.notes + 1)
  assert.ok(validateResearchPanel({ ...valid, notes: long }).errors.notes)
})
