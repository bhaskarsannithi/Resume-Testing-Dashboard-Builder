/* =========================================================================
   charts.js — Chart.js configuration and render helpers for the QA dashboard
   Exposes window.QACharts with one render function per chart. Each function
   destroys any previous instance on that canvas before drawing, so charts
   can be safely re-rendered after a theme switch.
   ========================================================================= */

(function () {
  "use strict";

  const instances = {};

  /** Read a CSS custom property from :root so charts follow the active theme. */
  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function baseFont() {
    return {
      family: "IBM Plex Sans, sans-serif",
      size: 12,
    };
  }

  function commonTooltip() {
    return {
      backgroundColor: cssVar("--surface-2"),
      titleColor: cssVar("--text"),
      bodyColor: cssVar("--text-muted"),
      borderColor: cssVar("--border-strong"),
      borderWidth: 1,
      padding: 10,
      titleFont: { family: "IBM Plex Mono, monospace", size: 12, weight: "600" },
      bodyFont: baseFont(),
      cornerRadius: 8,
      displayColors: true,
      boxPadding: 4,
    };
  }

  function destroy(id) {
    if (instances[id]) {
      instances[id].destroy();
      delete instances[id];
    }
  }

  function gridOpts() {
    return { color: cssVar("--border"), drawTicks: false };
  }
  function tickOpts(extra) {
    return Object.assign({ color: cssVar("--text-muted"), font: baseFont() }, extra || {});
  }

  /** Pie chart: Pass vs Fail vs Blocked, from testcases.json */
  function renderStatusPie(canvasId, counts) {
    destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    instances[canvasId] = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels: ["Passed", "Failed", "Blocked"],
        datasets: [
          {
            data: [counts.pass, counts.fail, counts.blocked],
            backgroundColor: [cssVar("--pass"), cssVar("--fail"), cssVar("--blocked")],
            borderColor: cssVar("--surface"),
            borderWidth: 3,
            hoverOffset: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "68%",
        plugins: {
          legend: {
            position: "bottom",
            labels: { color: cssVar("--text-muted"), font: baseFont(), padding: 16, usePointStyle: true, pointStyle: "circle" },
          },
          tooltip: commonTooltip(),
        },
      },
    });
  }

  /** Bar chart: pass/fail/blocked per browser, from browser.json */
  function renderBrowserBar(canvasId, browserData) {
    destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    instances[canvasId] = new Chart(ctx, {
      type: "bar",
      data: {
        labels: browserData.map((b) => b.browser),
        datasets: [
          { label: "Passed", data: browserData.map((b) => b.passed), backgroundColor: cssVar("--pass"), borderRadius: 5, maxBarThickness: 34 },
          { label: "Blocked", data: browserData.map((b) => b.blocked || 0), backgroundColor: cssVar("--blocked"), borderRadius: 5, maxBarThickness: 34 },
          { label: "Failed", data: browserData.map((b) => b.failed || 0), backgroundColor: cssVar("--fail"), borderRadius: 5, maxBarThickness: 34 },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { stacked: true, grid: { display: false }, ticks: tickOpts() },
          y: { stacked: true, beginAtZero: true, grid: gridOpts(), ticks: tickOpts() },
        },
        plugins: {
          legend: { position: "bottom", labels: { color: cssVar("--text-muted"), font: baseFont(), usePointStyle: true, pointStyle: "circle" } },
          tooltip: commonTooltip(),
        },
      },
    });
  }

  /** Bar chart: Lighthouse-style performance metrics, from performance.json */
  function renderPerfBar(canvasId, lighthouseData) {
    destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    instances[canvasId] = new Chart(ctx, {
      type: "bar",
      data: {
        labels: lighthouseData.map((m) => m.metric),
        datasets: [
          {
            label: "Score",
            data: lighthouseData.map((m) => m.score),
            backgroundColor: lighthouseData.map((m) => (m.score >= 90 ? cssVar("--pass") : m.score >= 70 ? cssVar("--blocked") : cssVar("--fail"))),
            borderRadius: 6,
            maxBarThickness: 40,
          },
        ],
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { min: 0, max: 100, grid: gridOpts(), ticks: tickOpts() },
          y: { grid: { display: false }, ticks: tickOpts({ font: { family: "IBM Plex Mono, monospace", size: 12 } }) },
        },
        plugins: { legend: { display: false }, tooltip: commonTooltip() },
      },
    });
  }

  /** Bar chart: bug counts by severity, from bugs.json */
  function renderBugSeverityBar(canvasId, severityCounts) {
    destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    const order = ["Critical", "High", "Medium", "Low"];
    const colors = { Critical: cssVar("--fail"), High: cssVar("--blocked"), Medium: cssVar("--accent-2"), Low: cssVar("--pending") };
    instances[canvasId] = new Chart(ctx, {
      type: "bar",
      data: {
        labels: order,
        datasets: [
          {
            label: "Bugs",
            data: order.map((s) => severityCounts[s] || 0),
            backgroundColor: order.map((s) => colors[s]),
            borderRadius: 6,
            maxBarThickness: 46,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { grid: { display: false }, ticks: tickOpts({ font: { family: "IBM Plex Mono, monospace", size: 12 } }) },
          y: { beginAtZero: true, grid: gridOpts(), ticks: tickOpts(), suggestedMax: Math.max(4, ...order.map((s) => severityCounts[s] || 0)) },
        },
        plugins: { legend: { display: false }, tooltip: commonTooltip() },
      },
    });
  }

  /** Line chart: planned vs executed test cases over the QA cycle */
  function renderProgressLine(canvasId, progressData) {
    destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    instances[canvasId] = new Chart(ctx, {
      type: "line",
      data: {
        labels: progressData.map((p) => p.day),
        datasets: [
          {
            label: "Planned",
            data: progressData.map((p) => p.planned),
            borderColor: cssVar("--text-faint"),
            borderDash: [4, 4],
            pointRadius: 0,
            tension: 0.35,
            fill: false,
          },
          {
            label: "Executed",
            data: progressData.map((p) => p.executed),
            borderColor: cssVar("--accent-2"),
            backgroundColor: cssVar("--accent-soft"),
            pointBackgroundColor: cssVar("--accent-2"),
            pointRadius: 3,
            tension: 0.35,
            fill: true,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { grid: { display: false }, ticks: tickOpts() },
          y: { beginAtZero: true, grid: gridOpts(), ticks: tickOpts() },
        },
        plugins: {
          legend: { position: "bottom", labels: { color: cssVar("--text-muted"), font: baseFont(), usePointStyle: true, pointStyle: "circle" } },
          tooltip: commonTooltip(),
        },
      },
    });
  }

  window.QACharts = {
    renderStatusPie,
    renderBrowserBar,
    renderPerfBar,
    renderBugSeverityBar,
    renderProgressLine,
    destroy,
  };
})();
