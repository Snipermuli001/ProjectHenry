import { App } from "@modelcontextprotocol/ext-apps";
import type { Station } from "./stations";
import { STATIONS } from "./stations";

const $ = (id: string) => document.getElementById(id)!;
const list = $("stations");
const search = $("search") as HTMLInputElement;
const favButton = $("favourites");
const title = $("playerTitle");
const meta = $("playerMeta");
const playerStatus = $("playerStatus");
const status = $("status");
const audio = $("audio") as HTMLAudioElement;
const volume = $("volume") as HTMLInputElement;
const toggle = $("toggle");
const stop = $("stop");

let stations: Station[] = STATIONS;
let current: Station | null = null;
let onlyFavourites = false;
let hls: any = null;
let reconnectTimer: number | undefined;
let retryCount = 0;
let shouldPlay = false;
const favouriteKey = "project-henry-radio-favourites-v1";
let favourites = new Set<string>();
try { favourites = new Set(JSON.parse(localStorage.getItem(favouriteKey) || "[]")); } catch {}

function saveFavourites() {
  localStorage.setItem(favouriteKey, JSON.stringify([...favourites]));
}
function updateButtons() {
  document.querySelectorAll<HTMLButtonElement>("[data-play]").forEach(button => {
    const active = button.dataset.play === current?.id && !audio.paused;
    button.textContent = active ? "Ⅱ PLAYING" : "▶ LISTEN";
    button.classList.toggle("active", active);
  });
}
function render() {
  const query = search.value.trim().toLowerCase();
  const visible = stations.filter(s => {
    const matches = (s.name + " " + s.language + " " + s.genre + " " + s.frequency).toLowerCase().includes(query);
    return matches && (!onlyFavourites || favourites.has(s.id));
  });
  list.innerHTML = visible.map(s => `
    <article class="station ${current?.id === s.id ? "active" : ""}">
      <div class="stationtop">
        <div class="monogram">${escapeHtml(s.initials)}</div>
        <div class="stationtext"><strong>${escapeHtml(s.name)}</strong><small>${escapeHtml(s.language)} · ${escapeHtml(s.frequency)}</small></div>
        <button class="star" data-fav="${s.id}" aria-label="Toggle favourite" title="Favourite">${favourites.has(s.id) ? "★" : "☆"}</button>
      </div>
      <div class="stationactions"><button class="playstation ${current?.id === s.id && !audio.paused ? "active" : ""}" data-play="${s.id}">${current?.id === s.id && !audio.paused ? "Ⅱ PLAYING" : "▶ LISTEN"}</button></div>
    </article>`).join("") || '<p class="sub">No stations match your search.</p>';
  list.querySelectorAll<HTMLButtonElement>("[data-play]").forEach(b => b.addEventListener("click", () => {
    const station = stations.find(s => s.id === b.dataset.play);
    if (station) playStation(station);
  }));
  list.querySelectorAll<HTMLButtonElement>("[data-fav]").forEach(b => b.addEventListener("click", () => {
    const id = b.dataset.fav!;
    favourites.has(id) ? favourites.delete(id) : favourites.add(id);
    saveFavourites(); render();
  }));
}
function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]!));
}
function clearReconnect() {
  if (reconnectTimer) window.clearTimeout(reconnectTimer);
  reconnectTimer = undefined;
}
function queueReconnect(message: string) {
  if (!current || !shouldPlay || retryCount >= 8) {
    status.textContent = retryCount >= 8 ? "RETRY LIMIT" : "OFFLINE";
    return;
  }
  clearReconnect();
  const delay = Math.min(30000, 1200 * Math.pow(1.8, retryCount++));
  status.textContent = "RECONNECTING";
  playerStatus.textContent = message;
  reconnectTimer = window.setTimeout(async () => {
    if (!current || !shouldPlay) return;
    try { await startStream(current); }
    catch { queueReconnect("Stream unavailable — retrying"); }
  }, delay);
}
async function startStream(station: Station) {
  clearReconnect();
  if (hls) { hls.destroy(); hls = null; }
  audio.pause();
  audio.removeAttribute("src");
  audio.load();
  audio.volume = Number(volume.value);
  const url = station.stream;
  if (/\.m3u8(?:$|\?)/i.test(url) && (window as any).Hls?.isSupported()) {
    const Hls = (window as any).Hls;
    hls = new Hls({ enableWorker: true, lowLatencyMode: true, maxBufferLength: 8, manifestLoadingMaxRetry: 2, levelLoadingMaxRetry: 2, fragLoadingMaxRetry: 3 });
    hls.loadSource(url);
    hls.attachMedia(audio);
    hls.on(Hls.Events.MANIFEST_PARSED, () => audio.play().catch(() => queueReconnect("Tap play to resume")));
    hls.on(Hls.Events.ERROR, (_: unknown, data: any) => {
      if (data.fatal) queueReconnect("Stream interrupted");
    });
  } else {
    audio.src = url;
    await audio.play();
  }
}
async function playStation(station: Station) {
  if (current?.id === station.id && !audio.paused) {
    shouldPlay = false; audio.pause(); status.textContent = "PAUSED"; playerStatus.textContent = "PAUSED"; updateButtons(); return;
  }
  current = station; shouldPlay = true; retryCount = 0;
  title.textContent = station.name;
  meta.textContent = station.language + " · " + station.frequency + " · " + station.genre;
  playerStatus.textContent = "CONNECTING TO LIVE STREAM";
  status.textContent = "CONNECTING";
  render();
  try { await startStream(station); }
  catch { queueReconnect("Could not start stream"); }
}
audio.addEventListener("playing", () => {
  clearReconnect(); retryCount = 0; status.textContent = "● LIVE";
  playerStatus.textContent = "PROJECT HENRY RADIO · LIVE NOW"; updateButtons();
});
audio.addEventListener("pause", updateButtons);
audio.addEventListener("error", () => { if (shouldPlay) queueReconnect("Stream connection interrupted"); });
toggle.addEventListener("click", async () => {
  if (!current) { if (stations[0]) await playStation(stations[0]); return; }
  if (audio.paused) {
    shouldPlay = true;
    try { await audio.play(); } catch { queueReconnect("Tap play to retry"); }
  } else { shouldPlay = false; audio.pause(); }
});
stop.addEventListener("click", () => {
  shouldPlay = false; clearReconnect(); retryCount = 0;
  if (hls) { hls.destroy(); hls = null; }
  audio.pause(); audio.removeAttribute("src"); audio.load();
  current = null; title.textContent = "Choose a station";
  meta.textContent = "Select a station above to begin listening";
  playerStatus.textContent = "PROJECT HENRY RADIO"; status.textContent = "STOPPED";
  render();
});
volume.addEventListener("input", () => { audio.volume = Number(volume.value); });
search.addEventListener("input", render);
favButton.addEventListener("click", () => { onlyFavourites = !onlyFavourites; favButton.textContent = onlyFavourites ? "★ SHOW ALL" : "★ SAVED"; render(); });

const app = new App({ name: "Project Henry Radio", version: "1.0.0" });
app.ontoolresult = result => {
  const data = result.structuredContent as { stations?: Station[]; selectedStationId?: string } | undefined;
  if (data?.stations?.length) stations = data.stations;
  render();
  if (data?.selectedStationId) {
    const selected = stations.find(s => s.id === data.selectedStationId);
    if (selected) {
      title.textContent = selected.name;
      meta.textContent = selected.language + " · " + selected.frequency;
      playerStatus.textContent = "READY TO PLAY";
      status.textContent = "TAP LISTEN";
      // Playback intentionally waits for the user's tap.
      current = selected;
      render();
    }
  }
};
render();
app.connect().catch(() => { status.textContent = "PLAYER READY"; });