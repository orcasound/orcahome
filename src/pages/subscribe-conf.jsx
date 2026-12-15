import { Box, Button, Container, Typography } from '@mui/material'
import Head from 'next/head'

import { getSiteChrome } from '../sanity/siteChrome'

export default function SubscribeConfirmation() {
  return (
    <>
      <Head>
        <title>You&apos;re signed up | Orcasound</title>
        <meta
          name="description"
          content="Your Orcasound notification sign up was received."
        />
      </Head>

      <Container maxWidth="sm" sx={{ py: 10 }}>
        <Box textAlign="center">
          <Typography variant="h3" component="h1" gutterBottom>
            You&apos;re signed up
          </Typography>

          <Typography variant="body1" sx={{ mb: 4 }}>
            Thank you. When orcas or other interesting sounds are heard on our
            hydrophones, we&apos;ll email you a link to listen live and a
            conservation action you can take for the whales.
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
