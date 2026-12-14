const DEFAULTS = { enabled: true, keywords: ["manifest"], history: [] };
const closingTabs = new Set();

async function getSettings() {
  const d = await chrome.storage.local.get(DEFAULTS);
  return {
    enabled: d.enabled !== false,
    keywords: (Array.isArray(d.keywords) ? d.keywords : ["manifest"])
      .map(x => String(x).trim().toLocaleLowerCase("tr-TR")).filter(Boolean)
  };
}

function isWatch(tab) {
  try {
    const u = new URL(tab?.url || "");
    return ["www.youtube.com", "music.youtube.com"].includes(u.hostname) && u.pathname === "/watch";
  } catch { return false; }
}

async function saveHistory(tab) {
  const data = await chrome.storage.local.get({ history: [] });
  const history = Array.isArray(data.history) ? data.history : [];
  const item = {
    id: `${Date.now()}-${tab.id}`,
    title: String(tab.title || "Başlık alınamadı"),
    url: String(tab.url || ""),
    time: new Date().toISOString()
  };
  history.unshift(item);
  await chrome.storage.local.set({ history: history.slice(0, 50) });
}

async function inspect(tab) {
  const s = await getSettings();
  if (!s.enabled || !s.keywords.length || !tab?.id || !isWatch(tab)) return;
  const title = String(tab.title || "").toLocaleLowerCase("tr-TR");
  if (!title || !s.keywords.some(word => title.includes(word)) || closingTabs.has(tab.id)) return;

  closingTabs.add(tab.id);
  // Record the match before closing only the matching YouTube watch tab.
  try {
    await saveHistory(tab);
    await chrome.tabs.remove(tab.id);
  } catch (error) {
    closingTabs.delete(tab.id);
    console.warn("Guard: sekme kapatılamadı:", error);
  }
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === "complete" || changeInfo.title || changeInfo.url) inspect(tab);
});

chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  try { inspect(await chrome.tabs.get(tabId)); } catch {}
});

async function scanExistingTabs() {
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) await inspect(tab);
}

chrome.runtime.onInstalled.addListener(async () => {
  const d = await chrome.storage.local.get(null);
  const values = {};
  if (typeof d.enabled !== "boolean") values.enabled = true;
  if (!Array.isArray(d.keywords)) values.keywords = ["manifest"];
  if (!Array.isArray(d.history)) values.history = [];
  if (Object.keys(values).length) await chrome.storage.local.set(values);
  await scanExistingTabs();
});

chrome.runtime.onStartup.addListener(scanExistingTabs);