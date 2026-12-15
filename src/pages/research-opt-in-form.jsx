import { Container, Typography } from '@mui/material'
import Head from 'next/head'
import { useRouter } from 'next/router'

import { RESEARCH_SOURCE } from '../components/ResearchPanel/researchAnalytics'
import ResearchPanelForm from '../components/ResearchPanel/ResearchPanelForm'
import { getSiteChrome } from '../sanity/siteChrome'

export default function ResearchOptInForm() {
  const router = useRouter()

  return (
    <>
      <Head>
        <title>Join the Orcasound Research Panel</title>
        <meta name="description" content="Join the Orcasound research panel." />
      </Head>

      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Typography variant="h3" component="h1" gutterBottom>
          Join the Orcasound research panel
        </Typography>

        <Typography variant="body1" sx={{ mb: 2 }}>
          Help us improve the Orcasound website and apps. We will invite you now
          and then to take part in research studies and surveys. Taking part is
          always voluntary, never involves payment, and you can opt out anytime
          using the unsubscribe link in any email.
        </Typography>

        <ResearchPanelForm
          source={RESEARCH_SOURCE.page}
          onSuccess={() => router.push('/research-opt-in-form-conf')}
        />
      </Container>
    </>
  )
}

export async function getStaticProps() {
  return { props: { siteChrome: await getSiteChrome() }, revalidate: 60 }
}
