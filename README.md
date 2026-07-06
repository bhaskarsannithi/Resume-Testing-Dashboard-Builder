# OUTPUT SCREENS

<img width="1918" height="863" alt="image" src="https://github.com/user-attachments/assets/6cee3711-6224-4adb-a353-d5f77c397ef0" />
<img width="1918" height="867" alt="image" src="https://github.com/user-attachments/assets/eeb05c02-ce34-4572-91ed-b743fe956f11" />
<img width="1907" height="858" alt="image" src="https://github.com/user-attachments/assets/ea03cf85-5723-4c40-b43e-d2901f03047e" />
<img width="1917" height="852" alt="image" src="https://github.com/user-attachments/assets/77cab5af-a723-44b5-8907-36e44d359e2b" />



# Resume Builder & Manual Testing Dashboard

A responsive resume site paired with a manual-testing dashboard — no backend,
no build step, just HTML, CSS, and vanilla JavaScript. The site's own landing
page runs a live "test suite" against itself, pulled straight from the same
JSON data that powers the dashboard.

## Pages

| File | What it is |
|---|---|
| `index.html` | Landing page: hero with an animated terminal that types out live test results, quick links, and a testing-overview strip. |
| `resume.html` | The resume: profile, about, education, experience, projects, skills, achievements, certifications, languages, and contact — printable and downloadable as a PDF. |
| `testing.html` | The resume scan dashboard: generated summary cards, a scan-result chart, extracted signals, and per-check cards based on the last uploaded file. |
| `report.html` | The resume scan report: headline metrics, a scan-result chart, a written conclusion, and recommendations generated from the uploaded resume. |

## Running it

There's no build step. Either:

- Open `index.html` directly in a browser, or
- Serve the folder locally so `fetch()` can load the JSON files without
  hitting CORS restrictions on some browsers, e.g.:

  ```bash
  cd resume-testing-project
  python3 -m http.server 8080
  # then visit http://localhost:8080
  ```

## Data

The dashboard and report are generated from the last uploaded resume scan,
stored in `localStorage` under `qa-resume-scan`. Uploading a file on
`resume.html` populates the shared scan data, and both `testing.html` and
`report.html` read from that state.

The `data/*.json` files are still in the workspace as legacy QA fixtures, but
they are no longer the primary source for the dashboard and report pages.

## Features

**Resume:** responsive layout, dark/light theme (persisted via
`localStorage`), print stylesheet, one-click PDF export via `html2pdf.js`,
resume upload scanning with browser-side QA checks, animated skill bars.

**Testing dashboard:** Chart.js visualizations and scan-result cards generated
from the uploaded resume, with the same state reused by the report page.

**Across the site:** semantic HTML5 landmarks, ARIA labels on charts and
icon-only buttons, a skip-to-content link, visible keyboard focus states,
and `prefers-reduced-motion` support.

## Tech stack

HTML5 · CSS3 (custom properties, no framework) · vanilla JavaScript ·
[Chart.js](https://www.chartjs.org/) · [Font Awesome](https://fontawesome.com/)
· Google Fonts (IBM Plex Mono / IBM Plex Sans) · [html2pdf.js](https://github.com/eKoopmans/html2pdf.js)

All loaded from CDN — no `npm install`, no bundler.

## Folder structure

```
resume-testing-project/
├── index.html
├── resume.html
├── testing.html
├── report.html
├── assets/
│   ├── css/        (style.css, resume.css, dashboard.css)
│   ├── js/         (resume.js, dashboard.js, charts.js)
│   ├── images/     (see images/README.md — avatar/logo are CSS, not files)
│   └── icons/
├── data/           (testcases.json, bugs.json, browser.json, performance.json)
├── reports/        (see reports/README.md — PDFs generate on demand)
└── README.md
```

## Notes on scope

- **PDF reports:** `reports/TestCases.pdf`, `TestReport.pdf`, and
  `BugReport.pdf` are generated on demand in the browser rather than checked
  in as static files. See `reports/README.md`.
- **State model:** the resume upload scan is intentionally client-side, so the
  uploaded file and derived scan summary stay in the browser instead of being
  sent anywhere.
