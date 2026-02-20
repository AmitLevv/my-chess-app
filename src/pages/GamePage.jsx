import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { getComputerMove, DIFFICULTY_LEVELS } from '../chessEngine';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { playMoveSound, playCaptureSound, playWinSound } from '../utils/sound';
import { log as logUsage, getLogAsText, clearLog } from '../utils/usageLog';
import { inferPreferences, getStoredPreferences } from '../utils/uxInference';
import '../App.css';

const LAST_MOVE_HIGHLIGHT = { backgroundColor: 'rgba(255, 212, 80, 0.45)' };

export default function GamePage() {
  const [game, setGame] = useState(new Chess());
  const [gameHistory, setGameHistory] = useState([new Chess().fen()]);
  const [computerThinking, setComputerThinking] = useState(false);
  const [moveHistory, setMoveHistory] = useState([]);
  const [pendingPromotion, setPendingPromotion] = useState(null);
  const [difficultyLevel, setDifficultyLevel] = useState(() => getStoredPreferences()?.preferredDifficulty || 'medium');
  const [uxPrefs, setUxPrefs] = useState(() => inferPreferences());
  const [copyFeedback, setCopyFeedback] = useState('');
  const [engineLog, setEngineLog] = useState([]);
  const [showWinCelebration, setShowWinCelebration] = useState(false);
  const [selectedSquare, setSelectedSquare] = useState(null);
  const computerTimeoutRef = useRef(null);
  const lastComputerMoveRef = useRef(null);
  const { user, isGuest } = useAuth();

  const canInteract = !computerThinking && game.turn() === 'w' && !game.isGameOver();

  useEffect(() => {
    logUsage('game_start');
  }, []);

  const gameOverLogged = useRef(false);
  useEffect(() => {
    if (game.isGameOver() && !gameOverLogged.current) {
      gameOverLogged.current = true;
      logUsage('game_over', { result: game.isCheckmate() ? 'checkmate' : 'draw', moves: moveHistory.length });
      setUxPrefs(inferPreferences());
    }
    if (!game.isGameOver()) gameOverLogged.current = false;
  }, [game.fen(), game.isGameOver(), moveHistory.length]);

  const makeAMove = useCallback((moveOrObj, onMoved) => {
    try {
      const gameCopy = new Chess(game.fen());
      const result = gameCopy.move(moveOrObj);
      if (result) {
        setGame(gameCopy);
        setMoveHistory((prev) => [...prev, result.san]);
        setGameHistory((prev) => [...prev, gameCopy.fen()]);
        if (typeof onMoved === 'function') onMoved(result, gameCopy);
        return result;
      }
    } catch (e) {
      return null;
    }
    return null;
  }, [game]);

  const isPromotion = useCallback((from, to) => {
    const gameCopy = new Chess(game.fen());
    const piece = gameCopy.get(from);
    if (!piece || piece.type !== 'p') return false;
    const rank = to[1];
    return (piece.color === 'w' && rank === '8') || (piece.color === 'b' && rank === '1');
  }, [game]);

  const onPieceDrop = useCallback(({ sourceSquare, targetSquare }) => {
    if (!targetSquare || game.turn() !== 'w' || game.isGameOver()) return false;
    if (isPromotion(sourceSquare, targetSquare)) {
      setPendingPromotion({ from: sourceSquare, to: targetSquare });
      return false;
    }
    const move = makeAMove(
      { from: sourceSquare, to: targetSquare, promotion: 'q' },
      (result, gameCopy) => {
        logUsage('move_drag');
        if (result.captured) playCaptureSound();
        else playMoveSound();
        if (gameCopy.isCheckmate() && gameCopy.turn() === 'b') {
          playWinSound();
          setShowWinCelebration(true);
        }
      }
    );
    return move !== null;
  }, [game, makeAMove, isPromotion]);

  const completePromotion = useCallback((piece) => {
    if (!pendingPromotion) return;
    logUsage('promotion', { piece });
    makeAMove(
      {
        from: pendingPromotion.from,
        to: pendingPromotion.to,
        promotion: piece,
      },
      (result, gameCopy) => {
        playMoveSound();
        if (gameCopy.isCheckmate() && gameCopy.turn() === 'b') {
          playWinSound();
          setShowWinCelebration(true);
        }
      }
    );
    setPendingPromotion(null);
  }, [pendingPromotion, makeAMove]);

  const cancelPromotion = useCallback(() => setPendingPromotion(null), []);

  useEffect(() => {
    if (game.turn() !== 'b' || game.isGameOver()) return;
    setComputerThinking(true);
    if (computerTimeoutRef.current) clearTimeout(computerTimeoutRef.current);
    const fen = game.fen();
    const level = difficultyLevel;
    const lastComputerMove = lastComputerMoveRef.current;
    const delay = level === 'hard' ? 800 : level === 'medium' ? 500 : 400;
    computerTimeoutRef.current = setTimeout(() => {
      const { move, logEntry } = getComputerMove(fen, level, {
        lastComputerMove: lastComputerMove || undefined,
        log: (entry) => setEngineLog((prev) => [entry, ...prev].slice(0, 50)),
      });
      if (move) {
        const moveObj = typeof move === 'string' ? move : { ...move, promotion: move.promotion || 'q' };
        const result = makeAMove(moveObj, (res, gameCopy) => {
          if (res.captured) playCaptureSound();
          else playMoveSound();
        });
        if (result) lastComputerMoveRef.current = { from: move.from, to: move.to };
      }
      setComputerThinking(false);
      computerTimeoutRef.current = null;
    }, delay);
    return () => {
      if (computerTimeoutRef.current) clearTimeout(computerTimeoutRef.current);
      setComputerThinking(false);
    };
  }, [game.fen(), game.turn(), difficultyLevel]);

  const startNewGame = () => {
    logUsage('game_new');
    if (computerTimeoutRef.current) clearTimeout(computerTimeoutRef.current);
    setGame(new Chess());
    setGameHistory([new Chess().fen()]);
    setMoveHistory([]);
    setPendingPromotion(null);
    setComputerThinking(false);
    setEngineLog([]);
    setShowWinCelebration(false);
    lastComputerMoveRef.current = null;
  };

  const undoLastTurn = useCallback(() => {
    if (gameHistory.length < 3 || game.isGameOver()) return;
    logUsage('undo');
    const newHistory = gameHistory.slice(0, -2);
    setGameHistory(newHistory);
    setGame(new Chess(newHistory[newHistory.length - 1]));
    setMoveHistory((prev) => prev.slice(0, -2));
    lastComputerMoveRef.current = null;
  }, [gameHistory, game]);

  const lastMoveSquares = useMemo(() => {
    const h = game.history({ verbose: true });
    const last = h[h.length - 1];
    if (!last) return {};
    return { [last.from]: LAST_MOVE_HIGHLIGHT, [last.to]: LAST_MOVE_HIGHLIGHT };
  }, [game.fen()]);

  const legalTargets = useMemo(() => {
    if (!selectedSquare || !canInteract) return [];
    return game.moves({ square: selectedSquare, verbose: true }).map((m) => m.to);
  }, [game.fen(), selectedSquare, canInteract]);

  const squareStyles = useMemo(() => {
    const styles = { ...lastMoveSquares };
    if (selectedSquare) {
      styles[selectedSquare] = { backgroundColor: 'rgba(100, 180, 255, 0.5)' };
      legalTargets.forEach((sq) => {
        styles[sq] = { backgroundColor: 'rgba(100, 180, 255, 0.35)' };
      });
    }
    return styles;
  }, [lastMoveSquares, selectedSquare, legalTargets]);

  const onSquareClick = useCallback(
    ({ square }) => {
      if (!canInteract) return;
      const piece = game.get(square);
      if (selectedSquare) {
        if (square === selectedSquare) {
          setSelectedSquare(null);
          return;
        }
        if (legalTargets.includes(square)) {
          if (isPromotion(selectedSquare, square)) {
            setPendingPromotion({ from: selectedSquare, to: square });
            setSelectedSquare(null);
            return;
          }
          const move = makeAMove(
            { from: selectedSquare, to: square, promotion: 'q' },
            (result, gameCopy) => {
              logUsage('move_click');
              if (result.captured) playCaptureSound();
              else playMoveSound();
              if (gameCopy.isCheckmate() && gameCopy.turn() === 'b') {
                playWinSound();
                setShowWinCelebration(true);
              }
            }
          );
          if (move) setSelectedSquare(null);
          return;
        }
        if (piece?.color === 'w') setSelectedSquare(square);
        else setSelectedSquare(null);
        return;
      }
      if (piece?.color === 'w') setSelectedSquare(square);
    },
    [canInteract, game, selectedSquare, legalTargets, isPromotion, makeAMove]
  );

  const canUndo = gameHistory.length >= 3 && !game.isGameOver() && game.turn() === 'w';

  const getGameOverMessage = () => {
    if (!game.isGameOver()) return null;
    if (game.isCheckmate()) return game.turn() === 'w' ? 'Checkmate! Computer wins' : 'Checkmate! You win!';
    if (game.isStalemate()) return 'Stalemate (draw)';
    if (game.isDraw()) return 'Draw';
    return 'Game over';
  };

  async function saveGame() {
    if (!user || !supabase) return;
    logUsage('save_attempt');
    const result = getGameOverMessage() || 'In progress';
    const pgn = game.pgn();
    const fen = game.fen();
    const { error } = await supabase.from('games').insert({
      user_id: user.id,
      result,
      pgn,
      fen,
      difficulty: difficultyLevel,
    });
    logUsage(error ? 'save_fail' : 'save_ok', error ? { err: error.message } : {});
  }

  const boardOptions = {
    position: game.fen(),
    onPieceDrop,
    onSquareClick,
    boardOrientation: 'white',
    allowDragging: canInteract,
    showNotation: true,
    animationDurationInMs: 200,
    boardStyle: { borderRadius: '8px', boxShadow: '0 8px 24px rgba(0,0,0,0.4)' },
    darkSquareStyle: { backgroundColor: '#7d945d' },
    lightSquareStyle: { backgroundColor: '#e8edda' },
    squareStyles,
  };

  return (
    <div className="app">
      <header className="header">
        <h1>Amit's Chess ♟️</h1>
        <p className="turn-info">
          {getGameOverMessage() ||
            (game.turn() === 'w' && game.inCheck() ? 'Check!' : null) ||
            (game.turn() === 'w' ? 'Your turn' : computerThinking ? 'Computer thinking...' : "Black's turn")}
        </p>
      </header>

      {showWinCelebration && (
        <div className="win-celebration" role="status">
          <span className="win-celebration-text">You win!</span>
        </div>
      )}

      <div className="board-wrap">
        <div style={{ width: 'min(85vw, 520px)' }}>
          <Chessboard options={boardOptions} />
        </div>
        {uxPrefs.showBoardHint !== false && (
          <p className="board-hint">Click a piece then a square, or drag to move</p>
        )}
      </div>

      <aside className="sidebar">
        <section className="difficulty-section">
          <h3>Difficulty</h3>
          <div className="difficulty-options">
            {DIFFICULTY_LEVELS.map(({ id, label, description }) => (
              <button
                key={id}
                type="button"
                className={`difficulty-btn ${difficultyLevel === id ? 'active' : ''}`}
                onClick={() => {
                logUsage('difficulty_change', { level: id });
                setDifficultyLevel(id);
              }}
                title={description}
              >
                <span className="difficulty-label">{label}</span>
                <span className="difficulty-desc">{description}</span>
              </button>
            ))}
          </div>
        </section>
        <section className="move-list">
          <h3>Move history</h3>
          {moveHistory.length === 0 ? (
            <p className="muted">No moves yet</p>
          ) : (
            <div className="moves">
              {moveHistory.map((san, i) => (
                <span key={i} className="move-chip">{san}</span>
              ))}
            </div>
          )}
        </section>
        {engineLog.length > 0 && (
          <section className="engine-log-section">
            <h3>Engine log</h3>
            <ul className="engine-log-list">
              {engineLog.slice(0, 5).map((entry, i) => (
                <li key={i} className="engine-log-item">
                  <span className="log-san">{entry.chosenSan ?? entry.message}</span>
                  {entry.score != null && <span className="log-score">{entry.score}</span>}
                </li>
              ))}
            </ul>
          </section>
        )}
        <div className="game-actions">
          <button className="btn btn-primary" onClick={startNewGame}>
            New game
          </button>
          {canUndo && (
            <button
              className={`btn ${uxPrefs.useUndoOften ? 'btn-undo-prominent' : 'btn-secondary'}`}
              type="button"
              onClick={undoLastTurn}
            >
              Undo last turn
            </button>
          )}
          {!isGuest && (getGameOverMessage() || moveHistory.length > 0) && (
            <button className="btn btn-secondary" type="button" onClick={saveGame}>
              Save game
            </button>
          )}
          {isGuest && (
            <p className="muted save-hint">Sign in to save games</p>
          )}
        </div>
        <section className="ux-help-section">
          <h3>Help improve the app</h3>
          <p className="muted">We learn from how you play to adapt the UI. Copy your usage log and paste it in chat for more tailored improvements.</p>
          <div className="ux-help-buttons">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                navigator.clipboard.writeText(getLogAsText()).then(() => {
                  setCopyFeedback('Copied! Paste in chat.');
                  setTimeout(() => setCopyFeedback(''), 2000);
                });
              }}
            >
              Copy my usage log
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                clearLog();
                localStorage.removeItem('chess_ux_prefs');
                setUxPrefs(inferPreferences());
                setCopyFeedback('Log and preferences reset.');
                setTimeout(() => setCopyFeedback(''), 2000);
              }}
            >
              Reset learned preferences
            </button>
          </div>
          {copyFeedback && <p className="ux-feedback">{copyFeedback}</p>}
        </section>
      </aside>

      {pendingPromotion && (
        <div className="overlay" role="dialog" aria-label="Choose promotion piece">
          <div className="promotion-modal">
            <p>Promote to?</p>
            <div className="promotion-pieces">
              {['q', 'r', 'b', 'n'].map((p) => (
                <button
                  key={p}
                  type="button"
                  className="promotion-btn"
                  onClick={() => completePromotion(p)}
                  aria-label={p === 'q' ? 'Queen' : p === 'r' ? 'Rook' : p === 'b' ? 'Bishop' : 'Knight'}
                >
                  {p === 'q' ? '♕' : p === 'r' ? '♖' : p === 'b' ? '♗' : '♘'}
                </button>
              ))}
            </div>
            <button className="btn btn-secondary" type="button" onClick={cancelPromotion}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
