const enabled = document.getElementById("enabled");
const keywords = document.getElementById("keywords");
const title = document.getElementById("statusTitle");
const desc = document.getElementById("statusDesc");
const dot = document.getElementById("dot");
const historyBox = document.getElementById("history");
const count = document.getElementById("count");

function renderStatus() {
  const on = enabled.checked;
  title.textContent = on ? "KORUMA AKTİF" : "KORUMA DURAKLATILDI";
  desc.textContent = on ? "YouTube video sekmeleri kontrol ediliyor." : "Sekmeler kontrol edilmiyor.";
  dot.classList.toggle("off", !on);
}

function formatTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("tr-TR", { day:"2-digit", month:"2-digit", year:"numeric", hour:"2-digit", minute:"2-digit", second:"2-digit" });
}

function renderHistory(items) {
  const list = Array.isArray(items) ? items : [];
  count.textContent = `${list.length} kayıt`;
  historyBox.replaceChildren();
  if (!list.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "Henüz algılanan şarkı yok.";
    historyBox.appendChild(empty);
    return;
  }
  for (const item of list.slice(0, 10)) {
    const card = document.createElement("div");
    card.className = "entry";
    const name = document.createElement("div");
    name.className = "entry-title";
    name.textContent = item.title || "Başlık alınamadı";
    const time = document.createElement("div");
    time.className = "entry-time";
    time.textContent = formatTime(item.time);
    card.append(name, time);
    historyBox.appendChild(card);
  }
}

chrome.storage.local.get({ enabled:true, keywords:["manifest"], history:[] }, data => {
  enabled.checked = data.enabled !== false;
  keywords.value = (data.keywords || ["manifest"]).join(", ");
  renderStatus();
  renderHistory(data.history);
});

enabled.addEventListener("change", () => {
  chrome.storage.local.set({ enabled:enabled.checked }, renderStatus);
});

document.getElementById("save").addEventListener("click", async () => {
  const words = keywords.value.split(",").map(x => x.trim()).filter(Boolean);
  if (!words.length) {
    desc.textContent = "En az bir kelime gir.";
    return;
  }
  await chrome.storage.local.set({ keywords:words });
  desc.textContent = "Ayarlar kaydedildi.";
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.history) renderHistory(changes.history.newValue);
});