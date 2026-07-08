/**
 * ReviewRadar content script.
 * Detects supported product pages, injects a floating widget,
 * and talks to the background worker to fetch/trigger analysis.
 */

(function () {
  function isProductPage() {
    const url = window.location.href;
    // Amazon product pages: /dp/ASIN or /gp/product/ASIN
    if (/amazon\.(in|com)\/.*(\/dp\/|\/gp\/product\/)[A-Z0-9]{10}/i.test(url)) {
      return true;
    }
    // Flipkart product pages: contain /p/ and a pid query param
    if (/flipkart\.com\/.+\/p\//.test(url) && /[?&]pid=/.test(url)) {
      return true;
    }
    return false;
  }

  if (!isProductPage()) return;

  const productUrl = window.location.href;

  // ---- widget shell ----
  const widget = document.createElement("div");
  widget.id = "reviewradar-widget";
  widget.innerHTML = `
    <div class="rr-header">
      <span class="rr-logo">🛡️ ReviewRadar</span>
      <button class="rr-close" title="Dismiss">&times;</button>
    </div>
    <div class="rr-body">
      <div class="rr-status">Checking this product…</div>
    </div>
  `;
  document.body.appendChild(widget);

  widget.querySelector(".rr-close").addEventListener("click", () => {
    widget.remove();
  });

  const body = widget.querySelector(".rr-body");

  function renderResult({ trust_score, verdict, total_reviews, fake_count, gemini_summary }) {
    const verdictLabel =
      verdict === "buy" ? "Worth Buying" : verdict === "avoid" ? "Skip This" : "Buy With Caution";
    const verdictClass =
      verdict === "buy" ? "rr-good" : verdict === "avoid" ? "rr-bad" : "rr-caution";

    body.innerHTML = `
      <div class="rr-score ${verdictClass}">${trust_score ?? "—"}</div>
      <div class="rr-verdict ${verdictClass}">${verdictLabel}</div>
      <div class="rr-meta">${fake_count ?? 0} of ${total_reviews ?? 0} reviews flagged as fake</div>
      ${
        gemini_summary?.summary
          ? `<div class="rr-summary">${escapeHtml(gemini_summary.summary).slice(0, 220)}${
              gemini_summary.summary.length > 220 ? "…" : ""
            }</div>`
          : ""
      }
      <a class="rr-link" href="#" data-action="view-full">View full analysis →</a>
    `;
  }

  function renderAnalyzeButton() {
    body.innerHTML = `
      <div class="rr-status">Not analyzed yet.</div>
      <button class="rr-analyze-btn">Analyze this product</button>
    `;
    body.querySelector(".rr-analyze-btn").addEventListener("click", triggerAnalysis);
  }

  function renderProgress(msg, step, total) {
    const pct = total ? Math.round((step / total) * 100) : null;
    body.innerHTML = `
      <div class="rr-status">${escapeHtml(msg || "Working…")}</div>
      ${pct != null ? `<div class="rr-progress"><div class="rr-progress-bar" style="width:${pct}%"></div></div>` : ""}
    `;
  }

  function renderError(msg) {
    body.innerHTML = `<div class="rr-status rr-bad">${escapeHtml(msg || "Something went wrong.")}</div>`;
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  function triggerAnalysis() {
    renderProgress("Starting analysis…");
    chrome.runtime.sendMessage({ type: "RR_START_ANALYSIS", url: productUrl });
  }

  // Listen for streamed progress from the background worker.
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type !== "RR_STREAM_EVENT" || msg.url !== productUrl) return;

    switch (msg.event) {
      case "progress":
      case "ml_start":
      case "gemini_start":
        renderProgress(msg.data.msg, msg.data.step, msg.data.total);
        break;
      case "ml_result": {
        const analyzed = body.querySelector(".rr-analyzed-count");
        // Lightweight running counter instead of re-rendering per review.
        if (!analyzed) {
          renderProgress("Classifying reviews…");
        }
        break;
      }
      case "cached":
        renderProgress(msg.data.msg || "Found cached analysis…");
        break;
      case "complete":
        renderResult(msg.data);
        break;
      case "error":
        renderError(msg.data.msg);
        break;
      default:
        break;
    }
  });

  // ---- initial check ----
  chrome.runtime.sendMessage({ type: "RR_CHECK_PRODUCT", url: productUrl }, (res) => {
    if (!res || res.error) {
      renderError("Couldn't reach ReviewRadar backend.");
      return;
    }
    if (res.cached && res.product_id) {
      chrome.runtime.sendMessage(
        { type: "RR_GET_PRODUCT", productId: res.product_id },
        (product) => {
          if (!product || product.error) {
            renderError("Couldn't load cached analysis.");
            return;
          }
          renderResult(product);
        }
      );
    } else {
      renderAnalyzeButton();
    }
  });
})();
