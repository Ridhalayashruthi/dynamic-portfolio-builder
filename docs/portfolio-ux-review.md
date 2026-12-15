# Portfolio Builder UX review

## Baseline

On December 15, the production Home and Builder both loaded in a clean browser session. Home showed the Maya Raman sample; Builder showed a generic “Your name” portfolio for a first-time visitor. Production remained unchanged. The existing Vercel preview returned its sign-in redirect; the previous preview commit (`ca250ad`) was built and tested locally for the before comparison.

## Changes and evidence

| User task | Before | After | Verification |
| --- | --- | --- | --- |
| Understand the example | Production Home showed Maya; an empty Builder showed a generic portfolio. The prior preview fixed this. | The same Maya example appears across Home, empty Builder and full preview. Viewing the example leaves the draft alone. | Fresh browser: same heading, blank name field, empty local storage. Returning browser: real name survives opening the read-only sample and refreshing. |
| Preview edits on a phone | The preview was below all editor sections. The jump control was at the top only. | Persistent Edit and Preview shortcuts take the user to each area and move keyboard focus with them. | Exercised both shortcuts at 320, 390 and 768px. Checked the page for horizontal overflow at those widths and at 1440px. |
| Know when export is available | The disabled button gave no nearby instruction; sample/import actions used screen-reader-only status. | The builder explains what unlocks download, and status is visible after loading, importing, clearing and downloading. | Checked disabled button and guidance in an empty draft, visible sample-loaded status, and an HTML download with the correct file name and content. |
| Check portfolio links | Invalid addresses were silently excluded; external links in the preview were blocked by the iframe sandbox. | Invalid address fields explain how to fix them; the builder flags omissions. Valid external preview links open separately while scripts remain disabled in the iframe. | Typed an invalid URL, checked the field message and omission count, corrected it, tested a link opening a separate tab, and verified the corrected URL in exported HTML. |
| Keep the design while trying the sample | Loading the sample reset the chosen theme to Editorial. | Loading the sample preserves the current theme. | Selected Studio, loaded the sample via confirmation, and verified Studio remained selected. |
| Notice a broken portrait | A file with a supported type could be accepted even if the image bytes were unreadable. | The browser decodes the image before saving it. An unreadable image shows an error instead of replacing a photo. | Uploaded a deliberately invalid PNG in a test browser and observed the visible error. |

Lint, production build and all 15 Node tests passed. Browser checks used Chromium and fictional data only. The import review could open and be cancelled with the existing draft intact. Live production was inspected separately from the local preview builds. No production release or protection settings were changed.
