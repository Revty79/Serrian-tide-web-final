# Contextual guidance

## Public pages and dashboard

The public pages keep PageHelp, the searchable topics in src/help/guides.ts, HelpLink and useHint. The protected dashboard has one Help button in its own header. Its overview, per-card details, availability messages and tour copy live in src/features/directory/guidance.tsx. Card metadata comes from destinations.ts. This separation allows a later Help Center to reuse the material.

The dashboard overview distinguishes campaign preparation in The Heavens from live sessions in Convergence and character management in The Realms. It explains Worlds, status labels, question marks, motion controls and tour replay. Nobody needs to complete the tour to use the dashboard.

## Controls

- Pair a visible label or accessible name with a short explanation. Provide a visible way to get essential information on touch devices. Avoid relying on native title attributes.
- Use the shared useHint hook for focus and pointer hints. Spread its triggerProps onto a focusable control and render its description alongside. Preserve existing aria-describedby references. The dashboard uses the portal option so glass layers cannot clip the bubble. Floating UI offsets, flips and shifts within the viewport. Escape dismisses the hint.
- The dashboard groups its hints with FloatingDelayGroup. A new hint dismisses the previous one, including when a pointer rests on a card during keyboard navigation. Preserve the 350 ms hover delay and immediate keyboard guidance.
- Keep navigation, status and help controls independent. A destination's primary button or link covers the card surface. The question mark and status are separate sibling buttons above it. Help explains who would use the area. The badge and unavailable card explain why entry is closed.
- Keep help available when navigation is unavailable. Describe the real state and next action. Do not rely on hidden cards or status text to enforce access.

## Reusable tour

The native modal in src/help/guided-tour.tsx accepts a list of GuideStep objects with a title, content and optional target element ID. A one-step dialog shows details or the dashboard overview. Multiple steps add a counter, Previous, Next or Finish, Skip, Close, left and right arrow keys and Escape. Native modal focus stays inside the guide. Each new step focuses its heading. Exiting restores the original scroll position and focus. An invitation tour returns focus to the permanent Take a Tour button.

Use visibleSteps on the rendered targets before opening. Build steps from the same filtered data as the page. A missing or unrendered target drops out. A Coming Soon card remains an intentional stop because its preview exists. The outline surrounds the real element. The positioning code uses the measured viewport and target, scrolls if necessary and fits the panel beside, below or above it. Long content scrolls inside the panel. Scrolling is instant, including under reduced motion.

The dashboard offers an inline invitation on first visit. Dismissal, skipping, closing or finishing sets a local seen marker under a versioned key derived from the authenticated account's ID. It contains no credential or session token. Clearing site data, changing origins or using another browser can bring the invitation back. If storage is blocked, dismissal lasts for the current page. The invitation is the only saved dashboard preference. It never reaches the database.

## Review checklist

Verify header controls, status buttons and question marks by keyboard, mouse and touch. Check hint dismissal, focus restoration, the first and last cards, short screens, mobile positioning and replay. Run npm run test:dashboard with the local development server active. Keep new tours and the complete Help Center outside this pass.
