# PDF Editor – pdf.wondermayank.in

Static, client-side site. Files never leave the visitor's browser.

## Upload
Upload everything in this folder to the root of pdf.wondermayank.in (replace old files).
Delete the old `icon.png` and the empty `download` file if they exist on the server.

## Structure
- 14 pages, one per tool: index, sign-pdf, merge-pdf, split-pdf, compress-pdf, protect-pdf, unlock-pdf, add-page-numbers, watermark-pdf, crop-pdf, resize-pdf, jpg-to-pdf, pdf-to-jpg, pdf-to-text (.html)
- sitemap.xml, robots.txt
- CSS: wm-theme.css (site design), styles.css (editor)
- JS: wm-init.js, wm-shell.js, wm-dropdown.js, app.js, io.js, pdfbuild.js, pdftools.js, icons.js
- vendor/libs: pdf.js, pdf-lib, fontkit, fonts, cmaps

## Editing pages
Pages are generated. Edit the sources in `src/` (layout.html, partials/, pages.json) and run `node build.mjs`; it rewrites the HTML, sitemap and robots into `../upload`.

## To do on your side
- Replace favicon.svg with your logo.
- Add your own analytics at the placeholder comment in the layout.
