/* =========================================================================
   dashboard.js — Renders upload-driven dashboard and report pages.
   Both pages read the latest resume scan stored by resume.js and render
   summaries, charts, and recommendations from that uploaded file.
   ========================================================================= */

(function () {
  "use strict";

  const STORAGE_KEY = "qa-resume-scan";

  function initTheme() {
    const toggle = document.querySelector("[data-theme-toggle]");
    if (!toggle) return;
    toggle.addEventListener("click", () => {
      const root = document.documentElement;
      const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      root.setAttribute("data-theme", next);
      localStorage.setItem("qa-theme", next);
      renderCurrentPage();
    });
  }

  function initNavToggle() {
    const btn = document.querySelector("[data-nav-toggle]");
    const links = document.querySelector(".nav-links");
    if (!btn || !links) return;
    btn.addEventListener("click", () => {
      const isOpen = links.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(isOpen));
    });
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function readScanData() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch (error) {
      return null;
    }
  }

  function getStat(scan, label) {
    const item = (scan.stats || []).find((entry) => entry.label === label);
    return item ? item.value : "—";
  }

  function countChecks(checks) {
    return (checks || []).reduce(
      (acc, check) => {
        const key = check.status === "pass" ? "pass" : check.status === "fail" ? "fail" : "blocked";
        acc[key] += 1;
        return acc;
      },
      { pass: 0, fail: 0, blocked: 0 }
    );
  }

  function passRate(counts) {
    const total = counts.pass + counts.fail + counts.blocked;
    return total ? Math.round((counts.pass / total) * 100) : 0;
  }

  function loadReportRecommendations(checks) {
    const failed = (checks || []).filter((check) => check.status !== "pass");
    if (!failed.length) {
      return ["The uploaded resume passed every scan. Keep this version as the release candidate and rerun the scan after any content change."];
    }
    return failed.map((check) => {
      if (check.title === "Contact details") return "Add a clear email address and phone number to make the resume easy to contact from any review path.";
      if (check.title === "Core sections") return "Add or rename headings so Experience, Education, and Skills are easy to identify by both readers and parsers.";
      if (check.title === "Impact language") return "Add action verbs and measurable outcomes to make the resume read like evidence rather than a list of duties.";
      if (check.title === "Readable length") return "Tighten the content into a concise, scan-friendly format and keep the most relevant items near the top.";
      if (check.title === "File size") return "Export the resume with lighter image compression or as a text-based PDF so the uploaded file stays responsive.";
      return check.detail;
    });
  }

  function uploadPrompt(title, message) {
    return `
      <section class="card report-lock-card">
        <span class="eyebrow">Upload first</span>
        <h1>${escapeHtml(title)}</h1>
        <p>${escapeHtml(message)}</p>
        <div class="report-lock-actions">
          <a class="btn btn-primary" href="resume.html"><i class="fa-solid fa-file-arrow-up"></i> Upload Resume</a>
          <span class="badge badge-pending">Resume scan required</span>
        </div>
      </section>
    `;
  }

  function renderDashboard(scan) {
    const root = document.querySelector("[data-generated-dashboard]");
    if (!root) return;
    if (!scan) {
      root.innerHTML = uploadPrompt("Upload a resume to generate the dashboard", "The dashboard is generated from the uploaded resume scan, not from any predefined test fixture.");
      return;
    }

    const counts = countChecks(scan.checks);
    const total = counts.pass + counts.fail + counts.blocked;
    const score = passRate(counts);
    const fileType = (scan.fileType || "file").toUpperCase();

    root.innerHTML = `
      <div class="dash-header">
        <div class="dash-header-top">
          <div>
            <span class="eyebrow">Uploaded resume dashboard</span>
            <h1 class="dash-title">${escapeHtml(scan.fileName)}</h1>
            <p class="dash-sub">Generated from the uploaded ${escapeHtml(fileType)} scan · ${escapeHtml(scan.extraction || "Upload processed")}</p>
          </div>
          <span class="dash-updated">${escapeHtml(new Date().toLocaleString())}</span>
        </div>
      </div>

      <section class="stat-grid" aria-label="Resume scan summary">
        <div class="card stat-card"><div class="stat-card-top"><span class="stat-icon total"><i class="fa-solid fa-file-lines"></i></span></div><div class="stat-value">${escapeHtml(scan.fileName)}</div><div class="stat-label">Uploaded file</div></div>
        <div class="card stat-card"><div class="stat-card-top"><span class="stat-icon pass"><i class="fa-solid fa-check"></i></span></div><div class="stat-value">${score}%</div><div class="stat-label">Scan score</div></div>
        <div class="card stat-card"><div class="stat-card-top"><span class="stat-icon fail"><i class="fa-solid fa-xmark"></i></span></div><div class="stat-value">${counts.fail}</div><div class="stat-label">Failed checks</div></div>
        <div class="card stat-card"><div class="stat-card-top"><span class="stat-icon blocked"><i class="fa-solid fa-ban"></i></span></div><div class="stat-value">${counts.blocked}</div><div class="stat-label">Blocked checks</div></div>
        <div class="card stat-card"><div class="stat-card-top"><span class="stat-icon perf"><i class="fa-solid fa-align-left"></i></span></div><div class="stat-value">${escapeHtml(getStat(scan, "Words"))}</div><div class="stat-label">Words detected</div></div>
        <div class="card stat-card"><div class="stat-card-top"><span class="stat-icon a11y"><i class="fa-solid fa-address-card"></i></span></div><div class="stat-value">${escapeHtml(getStat(scan, "Contact"))}</div><div class="stat-label">Contact status</div></div>
      </section>

      <div class="chart-grid">
        <div class="card chart-card">
          <div class="chart-card-head"><h3>Scan result breakdown</h3><span class="chart-meta">${total} checks</span></div>
          <div class="chart-canvas-wrap short"><canvas id="scan-status-pie" role="img" aria-label="Doughnut chart of uploaded resume scan results."></canvas></div>
        </div>
        <div class="card chart-card">
          <div class="chart-card-head"><h3>Detected signals</h3><span class="chart-meta">${escapeHtml(getStat(scan, "Sections"))} sections</span></div>
          <div class="scan-signal-list">
            <div class="scan-signal-item"><span class="badge badge-pass">Words</span><p>${escapeHtml(getStat(scan, "Words"))} words extracted from the uploaded resume.</p></div>
            <div class="scan-signal-item"><span class="badge badge-progress">File</span><p>${escapeHtml(scan.fileType || "unknown")} · ${escapeHtml(String(Math.round((scan.fileSize || 0) / 1024)))} KB</p></div>
            <div class="scan-signal-item"><span class="badge badge-blocked">Preview</span><p>${escapeHtml((scan.preview || "").slice(0, 120))}${scan.preview && scan.preview.length > 120 ? "…" : ""}</p></div>
          </div>
        </div>
      </div>

      <div class="scan-check-grid">
        ${(scan.checks || []).map((check) => `
          <article class="card scan-check-card ${check.status}">
            <div class="scan-check-top"><h3>${escapeHtml(check.title)}</h3><span class="badge ${check.status === "pass" ? "badge-pass" : check.status === "fail" ? "badge-fail" : "badge-blocked"}">${escapeHtml(check.status)}</span></div>
            <p>${escapeHtml(check.detail)}</p>
          </article>
        `).join("")}
      </div>
    `;

    if (window.QACharts && document.getElementById("scan-status-pie")) {
      window.QACharts.renderStatusPie("scan-status-pie", counts);
    }
  }

  function renderReport(scan) {
    const root = document.querySelector("[data-generated-report]");
    if (!root) return;
    if (!scan) {
      root.innerHTML = uploadPrompt("Upload a resume to unlock the report", "The report is generated from the uploaded resume scan and stays hidden until a file has been uploaded.");
      return;
    }

    const counts = countChecks(scan.checks);
    const total = counts.pass + counts.fail + counts.blocked;
    const score = passRate(counts);
    const recommendations = loadReportRecommendations(scan.checks);

    root.innerHTML = `
      <section class="report-hero">
        <span class="eyebrow">Resume scan report</span>
        <h1 class="dash-title">${escapeHtml(scan.fileName)}</h1>
        <p class="dash-sub">Generated from the uploaded resume scan · ${score}% pass rate across ${total} checks</p>

        <div class="report-meta-grid">
          <div class="card report-meta-card"><div class="figure">${score}%</div><div class="label">Pass rate</div></div>
          <div class="card report-meta-card"><div class="figure">${counts.pass}</div><div class="label">Checks passed</div></div>
          <div class="card report-meta-card"><div class="figure">${counts.fail + counts.blocked}</div><div class="label">Issues found</div></div>
          <div class="card report-meta-card"><div class="figure">${escapeHtml(getStat(scan, "Contact"))}</div><div class="label">Contact status</div></div>
        </div>
      </section>

      <div class="chart-grid" style="margin: 8px 0 8px;">
        <div class="card chart-card">
          <div class="chart-card-head"><h3>Result breakdown</h3><span class="chart-meta">generated from upload</span></div>
          <div class="chart-canvas-wrap short"><canvas id="report-status-pie" role="img" aria-label="Doughnut chart of uploaded resume scan results."></canvas></div>
        </div>
        <div class="card chart-card">
          <div class="chart-card-head"><h3>Uploaded file</h3><span class="chart-meta">${escapeHtml(scan.fileType || "file")}</span></div>
          <div class="scan-signal-list">
            <div class="scan-signal-item"><span class="badge badge-pass">File</span><p>${escapeHtml(scan.fileName)}</p></div>
            <div class="scan-signal-item"><span class="badge badge-progress">Size</span><p>${escapeHtml(String(Math.round((scan.fileSize || 0) / 1024)))} KB</p></div>
            <div class="scan-signal-item"><span class="badge badge-blocked">Preview</span><p>${escapeHtml((scan.preview || "").slice(0, 150))}${scan.preview && scan.preview.length > 150 ? "…" : ""}</p></div>
          </div>
        </div>
      </div>

      <div class="report-body">
        <section class="card report-section">
          <h2>Testing summary</h2>
          <p>The uploaded resume was scanned directly in the browser. The report is based on the file you selected, not on any predefined QA fixture. It summarizes the structure, contact details, file quality, and content signals detected in the upload.</p>
          <p>${counts.fail || counts.blocked ? `The scan found ${counts.fail + counts.blocked} items that need attention.` : "No blocking issues were found in the uploaded resume."} The most important checks are surfaced below as recommendations.</p>
        </section>

        <section class="card report-section">
          <h2>Conclusion</h2>
          <p>${counts.fail || counts.blocked ? "The uploaded resume is usable, but it needs a few targeted edits before it is ready to present broadly. Focus on the items listed in the recommendations and rerun the scan after each change." : "The uploaded resume is in strong shape. Its structure, contact information, and content signals are all present, and the file is ready for a final polish pass."}</p>
        </section>

        <section class="card report-section">
          <h2>Recommendations</h2>
          <div class="recommend-list">
            ${recommendations.map((item, index) => `<div class="recommend-item"><span class="recommend-index">${index + 1}</span><p>${escapeHtml(item)}</p></div>`).join("")}
          </div>
        </section>
      </div>
    `;

    if (window.QACharts && document.getElementById("report-status-pie")) {
      window.QACharts.renderStatusPie("report-status-pie", counts);
    }
  }

  function renderCurrentPage() {
    const scan = readScanData();
    renderDashboard(scan);
    renderReport(scan);
  }

  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initNavToggle();
    renderCurrentPage();
  });
})();
