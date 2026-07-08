const input = document.getElementById("apiBase");
const status = document.getElementById("status");

chrome.storage.sync.get("apiBase", ({ apiBase }) => {
  input.value = apiBase || "http://localhost:8000";
});

document.getElementById("save").addEventListener("click", async () => {
  const value = input.value.trim().replace(/\/$/, "");
  if (!value) return;

  try {
    const origin = new URL(value).origin + "/*";
    await chrome.permissions.request({ origins: [origin] });
  } catch (e) {
    status.textContent = "Invalid URL.";
    status.style.color = "#f87171";
    return;
  }

  await chrome.storage.sync.set({ apiBase: value });
  status.textContent = "Saved!";
  status.style.color = "#4ade80";
  setTimeout(() => (status.textContent = ""), 2000);
});
