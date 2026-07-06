/* =========================================================================
   resume.js — Resume page behavior: theme toggle, print, PDF export,
   animated skill bars.
   ========================================================================= */

(function () {
  "use strict";

  const PDF_JS_VERSION = "3.11.174";

  function initTheme() {
    const toggle = document.querySelector("[data-theme-toggle]");
    if (!toggle) return;
    toggle.addEventListener("click", () => {
      const root = document.documentElement;
      const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      root.setAttribute("data-theme", next);
      localStorage.setItem("qa-theme", next);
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

  function initPrint() {
    const btn = document.querySelector("[data-print]");
    if (!btn) return;
    btn.addEventListener("click", () => window.print());
  }

  function initDownloadPdf() {
    const btn = document.querySelector("[data-download-pdf]");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const el = document.getElementById("resume-content");
      if (!el || !window.html2pdf) {
        window.print();
        return;
      }
      const originalLabel = btn.innerHTML;
      btn.disabled = true;
      btn.textContent = "Preparing PDF…";
      const opt = {
        margin: [10, 10],
        filename: "resume.pdf",
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, backgroundColor: getComputedStyle(document.body).backgroundColor },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
        pagebreak: { mode: ["css", "legacy"] },
      };
      window
        .html2pdf()
        .set(opt)
        .from(el)
        .save()
        .then(() => {
          btn.disabled = false;
          btn.innerHTML = originalLabel;
        })
        .catch(() => {
          btn.disabled = false;
          btn.innerHTML = originalLabel;
        });
    });
  }

  function initResumeUploadScan() {
    const trigger = document.querySelector("[data-upload-resume]");
    const input = document.querySelector("[data-resume-file]");
    const dashboard = document.querySelector("[data-resume-dashboard]");
    const status = document.querySelector("[data-resume-scan-status]");
    const summary = document.querySelector("[data-resume-scan-summary]");
    const results = document.querySelector("[data-resume-scan-results]");
    const stats = document.querySelector("[data-resume-stats]");
    const preview = document.querySelector("[data-resume-preview]");
    const previewText = document.querySelector("[data-resume-preview-text]");
    if (!trigger || !input || !dashboard || !status || !summary || !results || !stats || !preview || !previewText) return;

    if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/" + PDF_JS_VERSION + "/pdf.worker.min.js";
    }

    function normalizeFileType(file) {
      const lowerName = (file.name || "").toLowerCase();
      if (lowerName.endsWith(".pdf")) return "pdf";
      if (lowerName.endsWith(".md")) return "markdown";
      if (lowerName.endsWith(".html") || lowerName.endsWith(".htm")) return "html";
      if (lowerName.endsWith(".json")) return "json";
      if (lowerName.endsWith(".txt")) return "text";
      return (file.type || "").includes("pdf") ? "pdf" : "text";
    }

    async function readPdfText(file) {
      if (!window.pdfjsLib || typeof window.pdfjsLib.getDocument !== "function") {
        throw new Error("PDF text extraction is not available.");
      }
      const buffer = await file.arrayBuffer();
      const pdf = await window.pdfjsLib.getDocument({ data: buffer }).promise;
      const pageTexts = [];
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        const page = await pdf.getPage(pageNumber);
        const content = await page.getTextContent();
        pageTexts.push(content.items.map((item) => item.str).join(" "));
      }
      return pageTexts.join("\n");
    }

    async function extractResumeText(file) {
      const type = normalizeFileType(file);
      if (type === "pdf") {
        try {
          return { text: await readPdfText(file), extraction: "PDF text extracted with browser parser." };
        } catch (error) {
          return { text: "", extraction: "PDF scan blocked: text extraction failed in this browser." };
        }
      }
      const text = await file.text();
      return { text, extraction: "Text extracted directly from the uploaded file." };
    }

    function statusBadge(status) {
      if (status === "pass") return "badge-pass";
      if (status === "fail") return "badge-fail";
      return "badge-blocked";
    }

    function escapeHtml(value) {
      return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    function buildChecks(text, file, extractionNote) {
      const normalized = text.toLowerCase();
      const hasText = normalized.trim().length > 0;
      const emailMatch = text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/);
      const phoneMatch = text.match(/(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{2,4}\)?[\s-]?)?\d{3,4}[\s-]?\d{4}/);
      const sectionMatch = (patterns) => patterns.some((pattern) => normalized.includes(pattern));
      const actionVerbMatch = /(led|built|improved|reduced|owned|shipped|launched|automated|designed|created|managed|delivered|increased|decreased|cut)/.test(normalized);
      const measurableMatch = /\b\d{1,3}%\b|\b\d{2,4}\+\b|\b\d{1,3}(?:\.\d+)?x\b|\b\d{3,5}\b/.test(normalized);
      const fileSizeOk = file.size <= 8 * 1024 * 1024;
      const layoutLengthOk = hasText ? text.length >= 300 && text.length <= 12000 : false;
      const fileType = normalizeFileType(file);

      return [
        {
          title: "File format",
          status: fileType === "pdf" || fileType === "text" || fileType === "markdown" || fileType === "html" || fileType === "json" ? "pass" : "blocked",
          detail: fileType === "pdf" ? extractionNote : "Accepted export type detected.",
        },
        {
          title: "File size",
          status: fileSizeOk ? "pass" : "fail",
          detail: fileSizeOk ? "Within the 8 MB upload limit." : "Too large for a smooth browser scan.",
        },
        {
          title: "Contact details",
          status: emailMatch && phoneMatch ? "pass" : emailMatch || phoneMatch ? "blocked" : "fail",
          detail: emailMatch && phoneMatch ? "Email and phone number detected." : "Add both an email address and phone number.",
        },
        {
          title: "Core sections",
          status: sectionMatch(["experience", "work experience", "education", "skills"]) ? "pass" : "fail",
          detail: "The scan looks for Experience, Education, and Skills headings.",
        },
        {
          title: "Impact language",
          status: actionVerbMatch && measurableMatch ? "pass" : actionVerbMatch || measurableMatch ? "blocked" : "fail",
          detail: "Strong resumes pair action verbs with measurable results.",
        },
        {
          title: "Readable length",
          status: layoutLengthOk ? "pass" : hasText ? "blocked" : "fail",
          detail: hasText ? "Targeting a concise, scan-friendly resume length." : "No readable text was extracted for content checks.",
        },
      ];
    }

    function buildStats(text, file) {
      const emailMatch = text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/);
      const phoneMatch = text.match(/(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{2,4}\)?[\s-]?)?\d{3,4}[\s-]?\d{4}/);
      const words = text.trim() ? text.trim().split(/\s+/).filter(Boolean).length : 0;
      const sections = ["experience", "education", "skills", "projects", "certifications", "summary", "objective"];
      const detectedSections = sections.filter((section) => text.toLowerCase().includes(section)).length;
      return [
        { label: "File", value: file.name },
        { label: "Words", value: String(words) },
        { label: "Sections", value: String(detectedSections) },
        { label: "Contact", value: emailMatch && phoneMatch ? "Complete" : emailMatch || phoneMatch ? "Partial" : "Missing" },
      ];
    }

    function renderStats(statsData) {
      stats.innerHTML = statsData
        .map(function (item) {
          return '<article class="stat-card"><span class="stat-label">' + escapeHtml(item.label) + '</span><div class="stat-value">' + escapeHtml(item.value) + '</div></article>';
        })
        .join("");
    }

    function storeScanData(scanData) {
      localStorage.setItem("qa-resume-uploaded", "true");
      localStorage.setItem("qa-resume-scan", JSON.stringify(scanData));
    }

    function restoreScanData() {
      const raw = localStorage.getItem("qa-resume-scan");
      if (!raw) return null;
      try {
        return JSON.parse(raw);
      } catch (error) {
        return null;
      }
    }

    function renderStoredScan(scanData) {
      dashboard.classList.remove("is-hidden");
      summary.innerHTML = '<span class="resume-scan-score">' + escapeHtml(scanData.summary.label) + '</span><span class="resume-scan-note">' + escapeHtml(scanData.fileName) + ' • last uploaded resume</span>';
      status.textContent = scanData.extraction || "Resume scan restored from this browser.";
      renderStats(scanData.stats || []);
      results.innerHTML = (scanData.checks || [])
        .map(function (check) {
          return '<article class="scan-check ' + check.status + '"><div class="scan-check-top"><h3>' + check.title + '</h3><span class="badge ' + statusBadge(check.status) + '">' + check.status + '</span></div><p>' + check.detail + '</p></article>';
        })
        .join("");
      previewText.textContent = scanData.preview || "No readable text could be extracted from this file.";
      preview.hidden = false;
    }

    function renderChecks(file, checks, extractionNote) {
      const passed = checks.filter((check) => check.status === "pass").length;
      const label = passed === checks.length ? "All checks passed" : passed >= 4 ? "Mostly ready" : "Needs attention";
      summary.innerHTML = '<span class="resume-scan-score">' + passed + "/" + checks.length + " checks passed</span><span class=\"resume-scan-note\">" + label + " • " + file.name + "</span>";
      status.textContent = extractionNote;
      results.innerHTML = checks
        .map(function (check) {
          return '<article class="scan-check ' + check.status + '"><div class="scan-check-top"><h3>' + check.title + '</h3><span class="badge ' + statusBadge(check.status) + '">' + check.status + '</span></div><p>' + check.detail + '</p></article>';
        })
        .join("");
    }

    async function scanFile(file) {
      dashboard.classList.remove("is-hidden");
      preview.hidden = true;
      summary.innerHTML = '<span class="resume-scan-score">Scanning…</span><span class="resume-scan-note">Reviewing uploaded resume against QA checks.</span>';
      status.textContent = "Reading " + file.name + "...";
      results.innerHTML = "";
      stats.innerHTML = "";

      try {
        const extracted = await extractResumeText(file);
        const previewTextContent = extracted.text ? extracted.text.slice(0, 1200) : "No readable text could be extracted from this file.";
        preview.hidden = false;
        const checks = buildChecks(extracted.text, file, extracted.extraction);
        const statsData = buildStats(extracted.text, file);
        const passed = checks.filter((check) => check.status === "pass").length;
        const total = checks.length;
        const scanData = {
          fileName: file.name,
          fileType: normalizeFileType(file),
          fileSize: file.size,
          extraction: extracted.extraction,
          preview: previewTextContent,
          stats: statsData,
          checks: checks,
          summary: {
            passed: passed,
            total: total,
            label: passed === total ? "All checks passed" : passed >= 4 ? "Mostly ready" : "Needs attention",
          },
        };
        storeScanData(scanData);
        previewText.textContent = previewTextContent;
        renderStats(statsData);
        renderChecks(file, checks, extracted.extraction);
      } catch (error) {
        const checks = buildChecks("", file, "PDF scan blocked: text extraction failed in this browser.");
        const statsData = buildStats("", file);
        storeScanData({
          fileName: file.name,
          fileType: normalizeFileType(file),
          fileSize: file.size,
          extraction: error && error.message ? error.message : "Unable to analyze the uploaded file.",
          preview: "No readable text could be extracted from this file.",
          stats: statsData,
          checks: checks,
          summary: {
            passed: checks.filter((check) => check.status === "pass").length,
            total: checks.length,
            label: "Scan blocked",
          },
        });
        summary.innerHTML = '<span class="resume-scan-score">Scan blocked</span><span class="resume-scan-note">Unable to analyze the uploaded file.</span>';
        status.textContent = error && error.message ? error.message : "Unable to analyze the uploaded file.";
        results.innerHTML = '<article class="scan-check blocked"><div class="scan-check-top"><h3>Upload scan</h3><span class="badge badge-blocked">Blocked</span></div><p>Try a PDF with selectable text, or export the resume as TXT, MD, or HTML for a deeper scan.</p></article>';
        stats.innerHTML = '';
        preview.hidden = true;
      }
    }

    trigger.addEventListener("click", () => input.click());
    input.addEventListener("change", () => {
      const file = input.files && input.files[0];
      if (!file) return;
      scanFile(file);
    });

    dashboard.classList.add("is-hidden");
    const restored = restoreScanData();
    if (restored) {
      renderStoredScan(restored);
    } else {
      summary.innerHTML = '<span class="resume-scan-score">Waiting for upload</span><span class="resume-scan-note">The dashboard stays hidden until you upload a resume.</span>';
      status.textContent = "Upload a resume to see the dashboard.";
      results.innerHTML = "";
      stats.innerHTML = "";
      preview.hidden = true;
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initNavToggle();
    initPrint();
    initDownloadPdf();
    initResumeUploadScan();
  });
})();
