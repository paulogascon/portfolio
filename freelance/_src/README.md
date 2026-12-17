# Studio sample sources

This folder is not published: GitHub Pages (Jekyll) skips folders that start with `_`.

| Path | What it is |
| --- | --- |
| `docs/*.html` + `docs/print.css` | Sources of the five sample PDFs (US Letter, editorial layout) |
| `fonts/` | Fraunces (SIL OFL) used by the PDFs; Inter and JetBrains Mono must be installed locally |
| `build.mjs` | Renders the PDFs into `../samples/pdf/` with Playwright Chromium, then runs `thumbs.py` |
| `thumbs.py` | Builds `../previews/<slug>.png` (modal), `<slug>-card.png` + `<slug>-card.webp` (cards) and `<slug>-cover.png` (hero) |
| `pages.py` | Renders every page of each sample to `../previews/pages/<slug>/NN.webp` for the page-flip viewer (PPTX via LibreOffice) |
| `decks/*.js` | The four sample PowerPoint decks (pptxgenjs). `lib.js` holds the shared layouts and helpers |
| `make_sop_docx.py` | Builds the Word sample `../samples/docx/Inbox_and_Calendar_Management_SOP.docx` |
| `og.html` | Source of the social preview `../assets/og-studio.png` (1200×630) |

Rebuild everything from the repo root:

```bash
node freelance/_src/build.mjs                    # all PDFs + previews
python freelance/_src/make_sop_docx.py --toc-pages 3,3,3,3,4,4,4,4,5
soffice --headless --convert-to pdf --outdir freelance/samples/docx freelance/samples/docx/Inbox_and_Calendar_Management_SOP.docx
python freelance/_src/thumbs.py va-inbox-sop
cd freelance/_src/decks && npm i pptxgenjs react react-dom react-icons sharp && cd -
node freelance/_src/decks/deck_pitch.js freelance/samples/pptx/Tandem_Seed_Pitch_Deck.pptx
node freelance/_src/decks/deck_training.js freelance/samples/pptx/Inbox_to_Zero_Team_Training.pptx
node freelance/_src/decks/deck_qbr.js freelance/samples/pptx/Harbor_and_Pine_Q3_Operations_Review.pptx
node freelance/_src/decks/deck_event.js freelance/samples/pptx/Lumen_Notes_Launch_Night_Run_of_Show.pptx
python freelance/_src/pages.py                   # viewer pages for every sample
```

On Windows: `npm i -g playwright && npx playwright install chromium`, `pip install python-docx pillow`, and poppler (`winget install poppler`) for `pdftoppm`.

The deck scripts need `APPLY_THEME` set to the path of an `apply_theme.js` helper that writes the theme colours into the saved file. The scripts stop with an error if it is not set.
