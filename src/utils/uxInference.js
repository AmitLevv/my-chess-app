import { getLog } from './usageLog';

const PREFS_KEY = 'chess_ux_prefs';

function getRecentEvents(events, maxAgeMs = 1000 * 60 * 60 * 24) {
  const now = Date.now();
  return events.filter((ev) => now - ev.t < maxAgeMs);
}

export function inferPreferences() {
  const events = getLog();
  const recent = getRecentEvents(events, 1000 * 60 * 60 * 2);

  const difficultyCounts = { easy: 0, medium: 0, hard: 0 };
  let undoCount = 0;
  let gameStartCount = 0;
  let gameOverCount = 0;
  const navClicks = {};
  let moveDrag = 0;
  let moveClick = 0;
  let promotionQueen = 0;
  let promotionOther = 0;

  recent.forEach((ev) => {
    if (ev.e === 'difficulty_change' && ev.level) difficultyCounts[ev.level] = (difficultyCounts[ev.level] || 0) + 1;
    if (ev.e === 'undo') undoCount++;
    if (ev.e === 'game_start' || ev.e === 'game_new') gameStartCount++;
    if (ev.e === 'game_over') gameOverCount++;
    if (ev.e === 'nav_click' && ev.page) navClicks[ev.page] = (navClicks[ev.page] || 0) + 1;
    if (ev.e === 'move_drag') moveDrag++;
    if (ev.e === 'move_click') moveClick++;
    if (ev.e === 'promotion' && ev.piece === 'q') promotionQueen++;
    if (ev.e === 'promotion' && ev.piece) promotionOther++;
  });

  const totalDifficulty = difficultyCounts.easy + difficultyCounts.medium + difficultyCounts.hard;
  let preferredDifficulty = 'medium';
  if (totalDifficulty > 0) {
    if (difficultyCounts.easy >= difficultyCounts.medium && difficultyCounts.easy >= difficultyCounts.hard) preferredDifficulty = 'easy';
    else if (difficultyCounts.hard >= difficultyCounts.medium && difficultyCounts.hard >= difficultyCounts.easy) preferredDifficulty = 'hard';
    else preferredDifficulty = 'medium';
  }

  const gamesWithUndo = gameOverCount > 0 ? undoCount / Math.max(1, gameOverCount) : 0;
  const useUndoOften = undoCount >= 2 || gamesWithUndo >= 0.5;
  const totalMoves = moveDrag + moveClick;
  const preferClick = totalMoves > 2 && moveClick >= moveDrag;
  const rarelyUseNav = (navClicks['/games'] || 0) + (navClicks['/friends'] || 0) < 2;
  const gamesPlayed = gameStartCount + gameOverCount;

  const prefs = {
    preferredDifficulty,
    useUndoOften,
    preferClick,
    rarelyUseNav,
    showBoardHint: gamesPlayed < 3,
    promotionPreferQueen: promotionOther === 0 && promotionQueen >= 1,
    updatedAt: Date.now(),
  };

  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch (_) {}
  return prefs;
}

export function getStoredPreferences() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getPreferences() {
  const stored = getStoredPreferences();
  const inferred = inferPreferences();
  return { ...inferred, ...stored };
}
