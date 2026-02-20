import { Chess } from 'chess.js';

const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const MATE_SCORE = 100000;

/**
 * Evaluate position for the side to move: positive = good for black, negative = good for white.
 * (Computer plays black, so we maximize this.)
 */
function evaluatePosition(game) {
  if (game.isCheckmate()) return game.turn() === 'w' ? MATE_SCORE : -MATE_SCORE;
  if (game.isDraw()) return 0;

  let score = 0;
  const board = game.board();

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (!piece) continue;
      const value = PIECE_VALUES[piece.type] || 0;
      if (piece.color === 'b') score += value;
      else score -= value;
    }
  }

  return score;
}

/**
 * Minimax with alpha-beta pruning. Returns [score, bestMove].
 * Score is always "for black" (positive = good for black). Black maximizes, white minimizes.
 */
function minimax(game, depth, alpha, beta, maximizingBlack) {
  if (depth === 0 || game.isGameOver()) {
    return [evaluatePosition(game), null];
  }

  const moves = game.moves({ verbose: true });
  if (moves.length === 0) return [evaluatePosition(game), null];

  let bestMove = null;
  if (maximizingBlack) {
    let maxScore = -Infinity;
    for (const move of moves) {
      const gameCopy = new Chess(game.fen());
      gameCopy.move(move);
      const [score] = minimax(gameCopy, depth - 1, alpha, beta, false);
      if (score > maxScore) {
        maxScore = score;
        bestMove = move;
      }
      alpha = Math.max(alpha, score);
      if (beta <= alpha) break;
    }
    return [maxScore, bestMove];
  } else {
    let minScore = Infinity;
    for (const move of moves) {
      const gameCopy = new Chess(game.fen());
      gameCopy.move(move);
      const [score] = minimax(gameCopy, depth - 1, alpha, beta, true);
      if (score < minScore) {
        minScore = score;
        bestMove = move;
      }
      beta = Math.min(beta, score);
      if (beta <= alpha) break;
    }
    return [minScore, bestMove];
  }
}

/**
 * Check if a move is the exact reverse of the last move (pointless back-and-forth).
 */
function isReverseMove(move, lastComputerMove) {
  if (!lastComputerMove) return false;
  return move.from === lastComputerMove.to && move.to === lastComputerMove.from;
}

/**
 * Filter out the "reverse" move so the computer doesn't just undo its last move.
 */
function filterPointlessMoves(moves, lastComputerMove) {
  if (!lastComputerMove || moves.length <= 1) return moves;
  const filtered = moves.filter((m) => !isReverseMove(m, lastComputerMove));
  return filtered.length > 0 ? filtered : moves;
}

/**
 * Get the move the computer should play.
 * @param {string} fen - Current position FEN
 * @param {'easy'|'medium'|'hard'} level - Difficulty
 * @param {{ lastComputerMove?: { from: string, to: string }, log?: (entry: object) => void }} options - Optional: last move by computer (to avoid reversing), and log callback
 * @returns {{ move: object|null, logEntry: object }}
 */
export function getComputerMove(fen, level, options = {}) {
  const { lastComputerMove, log } = options;
  const game = new Chess(fen);
  let moves = game.moves({ verbose: true });
  if (moves.length === 0) return { move: null, logEntry: { level, message: 'No moves' } };

  const beforeFilter = moves.length;
  moves = filterPointlessMoves(moves, lastComputerMove);
  const filteredReverse = beforeFilter > moves.length;

  if (level === 'easy') {
    const move = moves[Math.floor(Math.random() * moves.length)];
    const logEntry = {
      level: 'easy',
      chosenSan: move.san || `${move.from}-${move.to}`,
      candidateCount: moves.length,
      filteredReverse,
    };
    if (typeof log === 'function') log(logEntry);
    return { move, logEntry };
  }

  const depth = level === 'medium' ? 2 : 4;
  const [score, bestMove] = minimax(game, depth, -Infinity, Infinity, true);

  let move = bestMove;
  if (move && isReverseMove(move, lastComputerMove)) {
    const others = moves.filter((m) => m !== move);
    move = others.length > 0 ? others[0] : bestMove;
  }

  if (!move) move = moves[Math.floor(Math.random() * moves.length)];

  const logEntry = {
    level,
    depth,
    score: Math.round(score * 10) / 10,
    chosenSan: move?.san || (move ? `${move.from}-${move.to}` : '—'),
    candidateCount: moves.length,
    filteredReverse,
  };
  if (typeof log === 'function') log(logEntry);

  return { move, logEntry };
}

export const DIFFICULTY_LEVELS = [
  { id: 'easy', label: 'Easy', description: 'Random moves' },
  { id: 'medium', label: 'Medium', description: 'Looks 2 moves ahead' },
  { id: 'hard', label: 'Hard', description: 'Looks 4 moves ahead' },
];
