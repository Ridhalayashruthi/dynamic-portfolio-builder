# Dynamic Portfolio Builder

Create and preview a personal portfolio and download it as a single HTML file. The file includes its layout, selected theme, and optional profile photo, and opens offline without a server.

## Run locally

Requires Node 22.13+ or 24.

```sh
npm ci
npm run dev
npm run lint
npm run build
node --test tests/*.test.js
```

## Import a resume

Choose **Upload resume** in the Builder to read a text-based PDF (maximum 15 pages), DOCX, or TXT file up to 8 MB. The file is processed in the browser, not uploaded to a server. Review the suggested fields before applying them. **Fill empty fields** keeps existing values; **Replace matching fields** changes only the fields listed in the review. Text extraction is best effort; use a simple layout with clear headings. Scanned and password-protected PDFs are not supported.

## Use the builder

1. Open the builder, then fill in your name and professional headline. Add optional profile details, skills, links, projects, or experience.
2. Choose a theme and check the live preview in Wide or Phone mode. Use Full preview to look at the page without the editor.
3. Download HTML. Open the downloaded file in a browser, attach it, or publish it yourself. Choose Share portfolio to generate a read-only snapshot link, with the details encoded in the URL fragment rather than stored on a server. Anyone with that link can view or forward it, and old links cannot be revoked. Very large portfolios, especially with photos, should use HTML export and optional static hosting instead.

Drafts are stored in the current browser, not in an account or on a server. Existing drafts created with the earlier version can be reopened where site origin and local browser storage match. Draft options lets you clear the draft or replace it with a fictional example. If storage is restricted, editing and downloading still work during the current session.

Only valid HTTP(S) and email links are rendered. The optional photo is embedded; fonts and styling need no network access. The preview is sandboxed and does not open external links. In the downloaded file, following a web link still needs an internet connection. Only include details you want to share when you export.

The Vite production output is in `dist/`. On other static hosts, configure SPA fallbacks for `/create`, `/preview`, `/sample` and `/share` (Vercel rewrites are included).

## Before sharing

Ready to share? offers an optional checklist of missing information and malformed links, with shortcuts into the relevant editor sections. This is a format and content check, not a verification of website availability, credentials or accuracy.

Keep an editable copy saves a versioned JSON backup locally; restore validates the file and asks before replacing the draft. Backup files contain personal details in plaintext and are not intended for sharing. Share-link privacy switches can exclude profile email, location or photo without altering the editable draft. Review other text for personal information before sharing.
