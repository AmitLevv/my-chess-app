const STORAGE_KEY = 'chess_ux_log';
const MAX_EVENTS = 250;

function getStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function save(events) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(events.slice(-MAX_EVENTS)));
  } catch (_) {}
}

export function log(eventType, payload = {}) {
  const entry = {
    t: Date.now(),
    e: eventType,
    ...payload,
  };
  const events = getStored().concat(entry);
  save(events);
}

export function getLog() {
  return getStored();
}

export function getLogAsText() {
  return JSON.stringify(getStored(), null, 2);
}

export function clearLog() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (_) {}
}
