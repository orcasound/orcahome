import CloseIcon from '@mui/icons-material/Close'
import {
  Box,
  Button,
  Dialog,
  DialogContent,
  IconButton,
  Typography,
  useMediaQuery,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { useRouter } from 'next/router'
import { useEffect, useRef, useState } from 'react'

import { moaFocusRing, moaFormContrast } from '../GetInvolved/moaStyles'
import { RESEARCH_SOURCE, trackResearch } from './researchAnalytics'
import ResearchPanelForm from './ResearchPanelForm'
import ResearchTab from './ResearchTab'
import useFirstVisitInvite, {
  isFormPage,
  markSeen,
} from './useFirstVisitInvite'

const TITLE_ID = 'research-invite-title'

// Research panel invite (#345): a dialog with the opt-in form, opened two
// ways:
// - first visit: once per browser (see useFirstVisitInvite), source
//   orcasound_web_first_visit;
// - the "Join our research panel" tab (ResearchTab), any time, source
//   orcasound_web.
// Mounted once in Layout, so both work on every page except the form's own
// pages. The tab is hidden while the dialog is open.
//
// MUI Dialog provides the focus trap, Esc to close and focus return. As in
// MoaFormDialog, aria-modal and focus on the dialog itself are added here.
export default function ResearchInvite() {
  const { pathname } = useRouter()
  const invite = useFirstVisitInvite()
  const [tabOpen, setTabOpen] = useState(false)
  const open = invite.open || tabOpen
  // What opened the dialog. Kept after closing until the close animation
  // ends (handleExited), so focus can go back to the tab.
  const [trigger, setTrigger] = useState('first_visit')
  const source =
    trigger === 'tab' ? RESEARCH_SOURCE.page : RESEARCH_SOURCE.firstVisit

  const [joined, setJoined] = useState(false)
  const thanksRef = useRef(null)
  const tabRef = useRef(null)

  const theme = useTheme()
  // A compact box that scrolls inside, so the page stays visible around it.
  // Full screen only on very narrow viewports (320 px phones, 200% zoom),
  // where a smaller box would be too cramped to fill in.
  const fullScreen = useMediaQuery('(max-width: 340px)')
  const compact = useMediaQuery(theme.breakpoints.down('sm'))
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)')

  useEffect(() => {
    if (invite.open) trackResearch('research_invite_shown')
  }, [invite.open])

  useEffect(() => {
    if (joined) thanksRef.current?.focus()
  }, [joined])

  // `method` says how the visitor closed it: button, escape or backdrop.
  const handleClose = (method) => {
    trackResearch('research_invite_close', { method, joined, trigger })
    invite.close()
    setTabOpen(false)
  }

  const openFromTab = () => {
    trackResearch('research_tab_click', { source: RESEARCH_SOURCE.page })
    // They found the form themselves: no first-visit pop-up after this.
    markSeen()
    setTrigger('tab')
    setTabOpen(true)
  }

  // After the dialog has fully closed: start fresh next time, and send focus
  // back to the tab if that is what opened it. (MUI's own focus return cannot
  // do this: the tab is not on the page while the dialog is open.)
  const handleExited = () => {
    setJoined(false)
    if (trigger === 'tab') tabRef.current?.focus()
    setTrigger('first_visit')
  }

  if (isFormPage(pathname)) return null

  return (
    <>
      {!open && <ResearchTab ref={tabRef} onClick={openFromTab} />}
      <Dialog
        open={open}
        onClose={(_, reason) =>
          handleClose(reason === 'escapeKeyDown' ? 'escape' : 'backdrop')
        }
        aria-labelledby={TITLE_ID}
        fullScreen={fullScreen}
        maxWidth={false}
        scroll="paper"
        transitionDuration={reduceMotion ? 0 : undefined}
        disableRestoreFocus={trigger === 'tab'}
        PaperProps={{
          'aria-modal': true,
          tabIndex: -1,
          sx: {
            ...moaFocusRing,
            ...moaFormContrast,
            '&:focus': { outline: 0 },
            ...(fullScreen
              ? {}
              : {
                  width: '100%',
                  maxWidth: 480,
                  maxHeight: compact ? '90vh' : '85vh',
                  m: compact ? 2 : 4,
                  borderRadius: 2,
                }),
          },
        }}
        TransitionProps={{
          onEntering: (node) => node.querySelector('[role="dialog"]')?.focus(),
          onExited: handleExited,
        }}
      >
        <Box
          component="header"
          sx={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 2,
            px: 3,
            pt: 2.5,
            pb: 1,
          }}
        >
          <Typography
            component="h2"
            id={TITLE_ID}
            sx={{ fontSize: '20px', fontWeight: 600, lineHeight: 1.3 }}
          >
            Join the Orcasound research panel
          </Typography>
          <IconButton
            aria-label="Close"
            onClick={() => handleClose('button')}
            sx={{ mt: -0.5 }}
          >
            <CloseIcon />
          </IconButton>
        </Box>

        <DialogContent dividers sx={{ pt: 2 }}>
          {joined ? (
            <Box role="status">
              <Typography
                ref={thanksRef}
                tabIndex={-1}
                component="h3"
                sx={{ fontSize: '20px', fontWeight: 600, mb: 1 }}
              >
                Thank you
              </Typography>
              <Typography variant="body1" sx={{ mb: 3 }}>
                You&apos;re on the Orcasound research panel. We&apos;ll email
                you when there is a study that fits.
              </Typography>
              <Button variant="contained" onClick={() => handleClose('button')}>
                Close
              </Button>
            </Box>
          ) : (
            <>
              <Typography variant="body1" sx={{ mb: 2 }}>
                Help us improve the Orcasound website and apps. We will invite
                you now and then to take part in research studies and surveys.
                Taking part is always voluntary, never involves payment, and you
                can opt out anytime using the unsubscribe link in any email.
              </Typography>
              <ResearchPanelForm
                source={source}
                onSuccess={() => setJoined(true)}
              />
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
