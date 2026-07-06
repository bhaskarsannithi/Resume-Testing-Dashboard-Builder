# reports/

This folder is where generated PDFs land when you use the in-app export buttons:

- **resume.html** → "Download PDF" saves `resume.pdf`
- **report.html** → "Download report as PDF" saves `TestReport.pdf`

Both are generated client-side with `html2pdf.js` — there's no backend, so nothing
is pre-built here. If you'd like a `TestCases.pdf` or `BugReport.pdf` as static
files, the easiest path is to open `testing.html`, use your browser's print
dialog ("Save as PDF") on the Test Cases or Bug Reports tab, and save the file
into this folder.
