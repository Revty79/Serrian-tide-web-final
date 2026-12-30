# Design standards

Follow the approved visual reference for each authorized section. Inspect its actual route, effective palette, navigation, text, media, interaction states and responsive behavior before rebuilding it. Keep public wording, canon and approved assets intact. Do not introduce stock art, generated substitutes, marketing copy or new navigation without owner direction. Document missing resources and technical corrections.

## Landing reference

| Element | Public presentation |
| --- | --- |
| Theme | Classic. Page `#06080F`, surface `#0A0F1E`, purple `#8B5CF6`, amber `#F5CA73`, text `#E2E8F0`, muted `#9DA9B7` |
| Background | Centered cover nebula, dark overlay from 34% to 46%, gradient fallback |
| Alchemy circle | Centered and contained within the smaller of 90vw, 90vh or 1300px, 23% opacity, 120 seconds per turn |
| Wordmark | Real text in local Evanescent, regular weight, tight tracking, horizontal purple–amber–purple gradient and subtle shadow |
| Type scale | Wordmark 60, 72, 96 and 128 CSS pixels at default text settings, with steps at 640, 768 and 1024 pixels. Arial with Helvetica and sans-serif fallbacks for controls |
| Entry | Single amber pill, 40px below the heading, with a translucent fill, soft shadow, blur and hover emphasis |
| Help | Right-aligned question mark and “Help with this page” in a slim translucent bar |

The entry label must stay readable over moving and bright artwork. Keep the darker glass correction, visible keyboard ring, high-contrast text fallback, and motion controls unless the owner approves a tested alternative. Preserve the visual center while allowing vertical scrolling when enlarged text needs it.

## Account access

Retain the Classic glass panel, linked Evanescent title, Begin your journey, gold active tab and Login, Create Account, Recover order. Keep Back to Home in the help bar. Use the full page scroll on short screens. Reserve at least 4.75rem and the unbroken label width for Show and Hide in every password field. Keep input space independent of the action and check both states.

## Interaction

- Make the main action and return path predictable. Use links for navigation, buttons for actions and explicit notices for unavailable destinations. Never imply a save, sign-in or account change happened when it did not.
- Every window and major interface needs help in context. Explain purpose, prerequisites, disabled states and consequences in ordinary language. Put essential instructions beside the task. Support touch without a hover dependency or long press.
- Hints must work on hover and focus, remain readable as the pointer moves onto them, fit the viewport, close on Escape and avoid covering the control. Associate hints with accessible descriptions. Keep interactive content in a dialog or disclosure.
- Give dialogs accessible names, reachable close controls, keyboard containment and reliable focus return. Respect reduced motion. Aim for 44px touch targets, clear focus, 4.5 to 1 contrast for normal text and 3 to 1 for large text. Inspect text against rendered artwork as well as testing solid colors.
- Keep help data separate from its presentation. Preserve room for field topics, window-specific guidance, future walkthroughs, searchable documentation and user guidance preferences. Defer those broader systems until authorized.

## Animated Windows

The owner selected Layout B as the permanent dashboard in [Pass 4A](pass-reports/pass-4a.md). Use its large animated cards as the standard for future destination directories where they suit the task. Reuse the card, motion and guidance components where helpful. Other screens can use simpler controls and still artwork.

- Maintain the Classic fantasy styling, glass panels, gold accents, authenticated welcome and compact header. Preserve the approved card dimensions, borders, lighting, typography, spacing and focus behavior.
- Use the centralized destination definitions for order, titles, subtitles, descriptions, help, artwork, status and permission references. Five main destinations show Coming Soon. The Commons shows In Development. Admin opens only with permission. A development preview may show it as Staff Only. Keep each badge visible and each help control independent. Use a button to explain an unavailable area. Reserve links for destinations that the server permits the visitor to enter.
- Fill the card width with a 176 × 96 top-down pixel-art miniature environment. Keep its proportions, the divider above the text and the original framing. The artwork occupies roughly 50–54% of card height at the review sizes. Allow vertical scrolling on short screens.
- Center each wrapped row. Start with four cards above three and step down to three, two and one column as space permits. Preserve the reading order, visible focus rings and 44px touch targets.
- Keep sprite credits with the source art. Use crisp pixel edges, subtle staggered idle cycles and a short representative action on hover or keyboard focus. Return naturally to idle. Keep touch activation immediate. Provide accessible pause and resume controls and static reduced-motion poses.
- Keep CPU use low with one eight-frame-per-second clock. Draw cached sheets directly to visible canvases and stop work in hidden tabs. Avoid per-frame React updates.
- Provide contextual tooltips throughout, with keyboard and touch alternatives. Keep interactive tours optional and replayable. Highlight the actual target while keeping the instructions and controls reachable.

## Communication

Use Animated Windows for the Community Management entry. Keep the conversation itself readable with a quiet center column and the shared pixel-art tavern in navigation. Preserve the dark transparent panels, gold controls, visible focus, account motion settings and local pause. Use the same Rooms, Chat and People choices for a wide three-panel workspace and a single-panel phone view. Keep real names, text search, consent controls and delivery feedback usable without motion.

## Visual review

Keep the My Account control by the username. Admin reuses Animated Windows, the same motion controls and one playback clock. Use dark glass panels with existing gold actions for work inside each area. Preserve plain-language labels, visible reasons for unavailable controls, review dialogs with the affected account or member count, and a safe cancel path. Wrap long identifiers. Personal details remain private.

Compare the rendered page to its approved reference at 1920 × 1080, 1600 × 900, 1366 × 768, 1280 × 720, 1024 × 768, 768 × 1024, 390 × 844 and 360 × 800. Match browser, scale and motion phase. Inspect playback alongside the stills. Check reduced motion, zoom, keyboard, touch, contrast, network traffic and console output. Guard against horizontal overflow, clipped content, inaccessible actions, overlapping controls and avoidable work on ordinary machines. Record any comparison that could not be made. Owner acceptance remains separate from tests.

## Library windows

The seven Heavens windows use the existing scene sheet layout, motion controller, pause button, account preferences and credited sprites. The new action drawings are in art/dashboard/library.mjs. Working views give search a narrower column and keep grouped controls and revision inspection in the main panel. On narrow screens these sections stack.
