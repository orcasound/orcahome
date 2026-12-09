import { pushToDataLayer } from '../../utils/gtm'

// Analytics for the two MOA forms (#505). `form` is 'join' or
// 'change_request'. Events carry only the form, the step, field names and a
// reason, never what the visitor typed or picked.
export const MOA_FORM = { join: 'join', change: 'change_request' }

export const trackMoa = (event, form, params) =>
  pushToDataLayer(event, { form, page: 'get_involved', ...params })
