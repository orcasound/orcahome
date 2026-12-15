import { Box } from '@mui/material'

import Footer from './Footer'
import Nav from './Nav'
import ResearchInvite from './ResearchPanel/ResearchInvite'

const Layout = ({ children, siteChrome }) => {
  return (
    <>
      <Nav nav={siteChrome?.nav} />
      <Box component="main">{children}</Box>
      {/* Before the footer: on narrow screens its tab sits here, in flow. */}
      <ResearchInvite />
      <Footer footer={siteChrome?.footer} />
    </>
  )
}

export default Layout
