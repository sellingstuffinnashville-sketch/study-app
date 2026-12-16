# Study App

Phone web app for studying history sheets. Built from the Pull List app shell (GitHub Pages, service worker, home screen manifest, IndexedDB storage and the Apps Script JSON sync client) with all game and junkyard features removed.

- Upload a study sheet photo (JPEG PNG WebP HEIC) or a PDF scan. Text is read on the phone (PDF text layer or Tesseract.js OCR).
- The sheet name comes from the sheet and can be edited.
- Words the reader is unsure about (OCR confidence under 75) are highlighted for a double-check. Facts and questions are made only after you confirm.
- Study modes: multiple choice, flashcards, true or false, fill in the blank (forgiving spelling), matching and a mixed quiz.
- Sheets can also be added as data in `sheets/` (list them in `sheets/index.json`).

## Google Drive sync
Off by default. Deploy `apps-script/Code.gs` as its own Apps Script web app (never the Pull List one) and put its /exec URL in `config.js`.
