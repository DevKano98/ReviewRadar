/**
 * ReviewRadar background service worker.
 *
 * All network calls to the backend happen here, not in the content script.
 * Content scripts run in the page's origin (e.g. amazon.in) and would hit
 * CORS if they called a different-origin API directly. The background
 * worker is not subject to the page's CORS policy, so it's the right
 * place for this.
 */

const DEFAULT_API_BASE = "http://localhost:8000";

async function getApiBase() {
  const { apiBase } = await chrome.storage.sync.get("apiBase");
  return apiBase || DEFAULT_API_BASE;
}

/**
 * chrome.permissions.request() can only be called from a foreground page
 * in direct response to a user gesture (e.g. the options page's Save
 * button) — NOT from a background service worker. So we only check here;
 * the actual grant happens in options.js when the user saves their API URL.
 */
async function ensureHostPermission(apiBase) {
  try {
    const origin = new URL(apiBase).origin + "/*";
    const granted = await chrome.permissions.contains({ origins: [origin] });
    if (!granted) {
      console.warn(
        `ReviewRadar: missing host permission for ${origin}. ` +
          `Open the extension options and re-save the API URL to grant it.`
      );
    }
    return granted;
  } catch (e) {
    console.warn("ReviewRadar: could not verify host permission", e);
    return false;
  }
}

/**
 * Checks whether a product URL has already been analyzed.
 */
async function checkProduct(url) {
  const apiBase = await getApiBase();
  const hasPermission = await ensureHostPermission(apiBase);
  if (!hasPermission) {
    throw new Error(
      "No permission for the backend URL yet — open ReviewRadar's extension options and click Save."
    );
  }
  const res = await fetch(
    `${apiBase}/product/check?url=${encodeURIComponent(url)}`
  );
  if (!res.ok) throw new Error(`check failed: ${res.status}`);
  return res.json();
}

/**
 * Fetches the full cached product record.
 */
async function getProduct(productId) {
  const apiBase = await getApiBase();
  const res = await fetch(`${apiBase}/product/${productId}`);
  if (!res.ok) throw new Error(`fetch product failed: ${res.status}`);
  return res.json();
}

/**
 * Streams a fresh scrape + ML classification + Gemini summary run,
 * pushing progress events back to the tab that requested it as they arrive.
 * We can't use the browser EventSource API for cross-context messaging
 * cleanly here, so we manually parse the SSE text stream from fetch().
 */
async function startAnalysis(url, tabId) {
  const apiBase = await getApiBase();
  const hasPermission = await ensureHostPermission(apiBase);
  if (!hasPermission) {
    chrome.tabs.sendMessage(tabId, {
      type: "RR_STREAM_EVENT",
      url,
      event: "error",
      data: {
        msg: "No permission for the backend URL — open ReviewRadar's extension options and click Save.",
      },
    });
    return;
  }

  const res = await fetch(
    `${apiBase}/scrape/stream?url=${encodeURIComponent(url)}`,
    { headers: { Accept: "text/event-stream" } }
  );

  if (!res.ok || !res.body) {
    chrome.tabs.sendMessage(tabId, {
      type: "RR_STREAM_EVENT",
      url,
      event: "error",
      data: { msg: `Stream request failed: ${res.status}` },
    });
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    // SSE frames are separated by a blank line.
    let frameEnd;
    while ((frameEnd = buffer.indexOf("\n\n")) !== -1) {
      const frame = buffer.slice(0, frameEnd);
      buffer = buffer.slice(frameEnd + 2);

      let eventName = "message";
      let dataLines = [];
      for (const line of frame.split("\n")) {
        if (line.startsWith("event:")) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith("data:")) {
          dataLines.push(line.slice(5).trim());
        }
      }
      const dataStr = dataLines.join("\n");
      let parsed;
      try {
        parsed = dataStr ? JSON.parse(dataStr) : {};
      } catch {
        parsed = { raw: dataStr };
      }

      chrome.tabs.sendMessage(tabId, {
        type: "RR_STREAM_EVENT",
        url,
        event: eventName,
        data: parsed,
      });
    }
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "RR_CHECK_PRODUCT") {
    checkProduct(msg.url).then(sendResponse).catch((e) =>
      sendResponse({ error: String(e) })
    );
    return true; // keep the message channel open for async sendResponse
  }

  if (msg.type === "RR_GET_PRODUCT") {
    getProduct(msg.productId).then(sendResponse).catch((e) =>
      sendResponse({ error: String(e) })
    );
    return true;
  }

  if (msg.type === "RR_START_ANALYSIS") {
    const tabId = sender.tab?.id;
    if (tabId != null) startAnalysis(msg.url, tabId);
    sendResponse({ started: true });
    return true;
  }
});
