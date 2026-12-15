import { Box, Button } from '@mui/material'
import { forwardRef, useImperativeHandle, useRef } from 'react'

export const RESEARCH_TAB_LABEL = 'Join our research panel'

// Wide enough that the page's content column (Container lg, 1200 px) leaves
// room for the tab in the right margin. Below this (phones, tablets, 200%
// zoom) a fixed tab would sit on top of text, so the button moves into the
// page flow just above the footer instead, where it never covers anything.
// Done in CSS, not JS, so the server-rendered page already shows the right
// one (no jump on load).
const WIDE = '@media (min-width: 1280px)'

const NAVY = '#1B2B7B' // white text on it is about 11:1

const buttonSx = {
  bgcolor: NAVY,
  color: '#fff',
  fontWeight: 600,
  textTransform: 'none',
  '&:hover': { bgcolor: '#14205C' },
  // White gap, then a navy ring, so focus shows on light and dark pages.
  '&.Mui-focusVisible': {
    outline: `3px solid ${NAVY}`,
    outlineOffset: '2px',
    boxShadow: '0 0 0 2px #fff',
  },
}

// The "Join our research panel" tab (#345): a real button, named by its
// visible label, that opens the research panel dialog. It does not use
// localStorage, so it shows even where the first-visit invite cannot.
//
// Both versions are rendered; CSS hides one (display: none also removes it
// from the tab order and from screen readers). `ref.focus()` focuses the one
// on screen, for returning focus when the dialog closes.
const ResearchTab = forwardRef(function ResearchTab({ onClick }, ref) {
  const fixedRef = useRef(null)
  const inlineRef = useRef(null)

  useImperativeHandle(ref, () => ({
    focus: () =>
      [fixedRef.current, inlineRef.current]
        // On screen = has a layout box (display: none has none).
        .find((el) => el && el.getClientRects().length > 0)
        ?.focus(),
  }))

  return (
    <>
      <Button
        ref={fixedRef}
        onClick={onClick}
        variant="contained"
        disableElevation
        sx={{
          ...buttonSx,
          display: 'none',
          [WIDE]: { display: 'inline-flex' },
          position: 'fixed',
          right: 0,
          top: '50%',
          // Centre vertically, then turn the text to read bottom to top.
          transform: 'translateY(-50%) rotate(180deg)',
          zIndex: (theme) => theme.zIndex.appBar - 1,
          writingMode: 'vertical-rl',
          minWidth: 0,
          px: 1,
          py: 2,
          borderRadius: '0 8px 8px 0', // rounded on the page side (rotated)
          fontSize: '14px',
          letterSpacing: '0.02em',
        }}
      >
        {RESEARCH_TAB_LABEL}
      </Button>

      <Box
        sx={{
          display: 'flex',
          [WIDE]: { display: 'none' },
          justifyContent: 'flex-end',
          px: { xs: 2, sm: 3 },
          py: 3,
        }}
      >
        <Button
          ref={inlineRef}
          onClick={onClick}
          variant="contained"
          disableElevation
          sx={buttonSx}
        >
          {RESEARCH_TAB_LABEL}
        </Button>
      </Box>
    </>
  )
})

export default ResearchTab
