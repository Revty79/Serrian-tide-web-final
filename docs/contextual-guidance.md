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

The main and staff directories offer separate invitations. Dismissal, skipping, closing or finishing records the directory in the signed-in profile. On first use the main dashboard honors the older per-account browser marker and imports it while the server preference is unset. A local marker can cover a reload during that save. An explicit reset in Personal Preferences clears the invitation history. Take a Tour remains available. Personal animation, extra reduced motion, hint and invitation settings follow the account. A device request for reduced motion always takes priority.

Account and administrative pages use Shell, stepsFor, Tip and the same GuidedTour dialog. Provide specific explanations next to consequential changes. Build steps only from permitted, visible targets. Keep Help and question marks operable on touch and with optional hints disabled. Mention the difference between a plan and a Campaign host, publication and redistribution rights, monthly hosting, permanent exceptions and dedicated licenses. Explain when an action depends on the Website Owner or another account. No private session or identity data belongs in hints.

## Community

The Commons offers a first-visit invitation using the same account setting and a replayable eight-step tour for rooms, sending, private contact, friends, privacy and reports. The dashboard introduces these choices before entry. Short help buttons explain room access, unread numbers, message actions, presence, notices, blocking and reporting. Community Management filters the moderation tour to authorized controls. Reset invitations from Personal Preferences.

## Review checklist

Verify header controls, status buttons and question marks by keyboard, mouse and touch. Check hint dismissal, focus restoration, the first and last cards, short screens, mobile positioning and replay. Run npm run test:dashboard with the local development server active. Run npm run test:phase1 after a build for account, staff and mobile tour verification. The full Help Center remains deferred.

## Library authoring

The Heavens directory remembers tour dismissal per account. Replay the tour at any time. Each library covers its search, inspection and creation controls. Open the question mark beside a section or linked field for keyboard, hover and touch help. Ctrl+S saves the active draft. The previous editor stays mounted while a linked creator is open.
