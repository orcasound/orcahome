import { pushToDataLayer } from '../../utils/gtm'

// Analytics for the research panel form and the first-visit invite (#345).
// Counts only: events carry the source and how something was closed, never
// what a visitor typed or picked.
export const RESEARCH_SOURCE = {
  page: 'orcasound_web',
  firstVisit: 'orcasound_web_first_visit',
}

export const trackResearch = (event, params) => pushToDataLayer(event, params)
