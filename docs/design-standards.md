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

## Dashboard comparison

Maintain the Classic glass panels, gold accents, authenticated welcome and compact header. Keep both development layouts until the owner selects one. Use one ordered set of seven destinations. Each card needs a readable title, subtitle, description, visible Coming Soon badge and separate help control. Use a button to explain an unavailable area. Reserve links for destinations that the server permits the visitor to enter.

- A starts with transparent illustrations roughly 110–128 CSS pixels wide. Keep all seven cards within view on common desktop and laptop screens at default zoom when practical.
- B frames the same actors in a wider environment occupying about 50–54% of the card height. Keep a distinct divider above the text. Allow vertical scrolling on short screens.
- Center each wrapped row. Start with four cards above three and step down to three, two and one column as space permits. Preserve the reading order, visible focus rings and 44px touch targets.
- Keep approved sprite credits alongside the source art. Use crisp pixel edges, staggered idle cycles and one shared eight-frame-per-second clock. Play an action on hover or keyboard focus. Preserve immediate touch activation, explicit pause and static reduced-motion poses.
- Keep the tour optional and replayable. Highlight the actual target while keeping the instructions and controls reachable. Check both layouts at all eight review sizes and inspect recorded playback alongside the stills.

## Visual review

Compare both implementations at 1920 × 1080, 1600 × 900, 1366 × 768, 1280 × 720, 1024 × 768, 768 × 1024, 390 × 844 and 360 × 800. Match browser, scale and motion phase. Review the rendered images together, then check regular motion, reduced motion, zoom, keyboard, touch, contrast, network traffic and console output. Guard against horizontal overflow, clipped content, inaccessible actions, overlapping controls and avoidable work on ordinary machines. Record any comparison that could not be made. Owner acceptance remains separate from tests.
