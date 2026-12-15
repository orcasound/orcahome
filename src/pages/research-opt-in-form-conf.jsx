import { Box, Button, Container, Typography } from '@mui/material'
import Head from 'next/head'

import { getSiteChrome } from '../sanity/siteChrome'

export default function ResearchOptInConfirmation() {
  return (
    <>
      <Head>
        <title>Thanks for joining the Orcasound research panel</title>

        <meta
          name="description"
          content="Your Orcasound research panel signup was received."
        />
      </Head>

      <Container maxWidth="sm" sx={{ py: 10 }}>
        <Box textAlign="center">
          <Typography variant="h3" component="h1" gutterBottom>
            Thank you
          </Typography>

          <Typography variant="body1" sx={{ mb: 4 }}>
            You&apos;re on the Orcasound research panel. We&apos;ll email you
            when there is a study that fits.
          </Typography>

          <Button href="/" variant="contained">
            Return to Orcasound
          </Button>
        </Box>
      </Container>
    </>
  )
}

export async function getStaticProps() {
  return { props: { siteChrome: await getSiteChrome() }, revalidate: 60 }
}
