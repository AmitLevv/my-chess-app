import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { getComputerMove, DIFFICULTY_LEVELS } from './chessEngine';
import './App.css';

function App() {
  const [game, setGame] = useState(new Chess());
  const [computerThinking, setComputerThinking] = useState(false);
  const [moveHistory, setMoveHistory] = useState([]);
  const [pendingPromotion, setPendingPromotion] = useState(null);
  const [difficultyLevel, setDifficultyLevel] = useState('medium');
  const [engineLog, setEngineLog] = useState([]);
  const computerTimeoutRef = useRef(null);
  const lastComputerMoveRef = useRef(null);

  const makeAMove = useCallback((moveOrObj) => {
    try {
      const gameCopy = new Chess(game.fen());
      const result = gameCopy.move(moveOrObj);
      if (result) {
        setGame(gameCopy);
        setMoveHistory((prev) => [...prev, result.san]);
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
    const move = makeAMove({ from: sourceSquare, to: targetSquare, promotion: 'q' });
    return move !== null;
  }, [game, makeAMove, isPromotion]);

  const completePromotion = useCallback((piece) => {
    if (!pendingPromotion) return;
    const move = makeAMove({
      from: pendingPromotion.from,
      to: pendingPromotion.to,
      promotion: piece,
    });
    setPendingPromotion(null);
    return move !== null;
  }, [pendingPromotion, makeAMove]);

  const cancelPromotion = useCallback(() => {
    setPendingPromotion(null);
  }, []);

  // Computer move: only when it's black's turn, uses selected difficulty level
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
        log: (entry) => {
          setEngineLog((prev) => [entry, ...prev].slice(0, 50));
          const msg = [
            '[מחשב]',
            entry.chosenSan ?? entry.message,
            entry.score != null && `| ציון: ${entry.score}`,
            entry.depth != null && `| עומק: ${entry.depth}`,
            entry.candidateCount != null && `| מסעים: ${entry.candidateCount}`,
            entry.filteredReverse && '| הוסר מסע הפוך (ימנה-שמאלה)',
          ]
            .filter(Boolean)
            .join(' ');
          console.log(msg);
        },
      });
      if (move) {
        const moveObj = typeof move === 'string' ? move : { ...move, promotion: move.promotion || 'q' };
        const result = makeAMove(moveObj);
        if (result) lastComputerMoveRef.current = { from: move.from, to: move.to };
      }
      setComputerThinking(false);
      computerTimeoutRef.current = null;
    }, delay);
    return () => {
      if (computerTimeoutRef.current) {
        clearTimeout(computerTimeoutRef.current);
        computerTimeoutRef.current = null;
      }
      setComputerThinking(false);
    };
  }, [game.fen(), game.turn(), difficultyLevel]);

  const startNewGame = () => {
    if (computerTimeoutRef.current) clearTimeout(computerTimeoutRef.current);
    setGame(new Chess());
    setMoveHistory([]);
    setPendingPromotion(null);
    setComputerThinking(false);
    setEngineLog([]);
    lastComputerMoveRef.current = null;
  };

  const getGameOverMessage = () => {
    if (!game.isGameOver()) return null;
    if (game.isCheckmate()) return game.turn() === 'w' ? 'מט! המחשב ניצח' : 'מט! ניצחת!';
    if (game.isStalemate()) return 'תיקו (פט)';
    if (game.isDraw()) {
      if (game.isThreefoldRepetition()) return 'תיקו (שלוש פעמים אותה עמדה)';
      if (game.isFiftyMoveRule()) return 'תיקו (כלל 50 המסעים)';
      if (game.isInsufficientMaterial()) return 'תיקו (חומר לא מספיק)';
      if (game.isDraw()) return 'תיקו';
    }
    return 'המשחק נגמר';
  };

  const boardOptions = {
    position: game.fen(),
    onPieceDrop,
    boardOrientation: 'white',
    allowDragging: !computerThinking && game.turn() === 'w' && !game.isGameOver(),
    showNotation: true,
    animationDurationInMs: 200,
    boardStyle: { borderRadius: '8px', boxShadow: '0 8px 24px rgba(0,0,0,0.4)' },
    darkSquareStyle: { backgroundColor: '#7d945d' },
    lightSquareStyle: { backgroundColor: '#e8edda' },
  };

  return (
    <div className="app">
      <header className="header">
        <h1>השחמט של עמית ♟️</h1>
        <p className="turn-info">
          {getGameOverMessage() || (
            game.turn() === 'w'
              ? 'תורך לשחק'
              : computerThinking
                ? 'המחשב חושב...'
                : 'תור השחור'
          )}
        </p>
      </header>

      <div className="board-wrap">
        <div style={{ width: 'min(85vw, 520px)' }}>
          <Chessboard options={boardOptions} />
        </div>
      </div>

      <aside className="sidebar">
        <section className="difficulty-section">
          <h3>רמת קושי</h3>
          <div className="difficulty-options">
            {DIFFICULTY_LEVELS.map(({ id, label, description }) => (
              <button
                key={id}
                type="button"
                className={`difficulty-btn ${difficultyLevel === id ? 'active' : ''}`}
                onClick={() => setDifficultyLevel(id)}
                title={description}
              >
                <span className="difficulty-label">{label}</span>
                <span className="difficulty-desc">{description}</span>
              </button>
            ))}
          </div>
          <p className="muted difficulty-hint">הרמה חלה על המסעים של המחשב במשחק הנוכחי</p>
        </section>
        <section className="move-list">
          <h3>היסטוריית מסעים</h3>
          {moveHistory.length === 0 ? (
            <p className="muted">אין עדיין מסעים</p>
          ) : (
            <div className="moves">
              {moveHistory.map((san, i) => (
                <span key={i} className="move-chip">{san}</span>
              ))}
            </div>
          )}
        </section>
        <section className="engine-log-section">
          <h3>לוג מנוע (מסעי המחשב)</h3>
          <p className="muted difficulty-hint">פתח את הקונסול (F12) ללוג מלא. כאן מוצגים רק המסעים האחרונים.</p>
          {engineLog.length === 0 ? (
            <p className="muted">עדיין אין לוג</p>
          ) : (
            <ul className="engine-log-list">
              {engineLog.slice(0, 10).map((entry, i) => (
                <li key={i} className="engine-log-item">
                  <span className="log-san">{entry.chosenSan ?? entry.message}</span>
                  {entry.score != null && <span className="log-score">ציון: {entry.score}</span>}
                  {entry.depth != null && <span className="log-depth">עומק: {entry.depth}</span>}
                  {entry.filteredReverse && <span className="log-filtered">הוסר מסע הפוך</span>}
                </li>
              ))}
            </ul>
          )}
        </section>
        <button className="btn btn-primary" onClick={startNewGame}>
          משחק חדש
        </button>
      </aside>

      {pendingPromotion && (
        <div className="overlay" role="dialog" aria-label="בחירת כלי להכתרה">
          <div className="promotion-modal">
            <p>לאיזה כלי להכתיר?</p>
            <div className="promotion-pieces">
              {['q', 'r', 'b', 'n'].map((p) => (
                <button
                  key={p}
                  className="promotion-btn"
                  onClick={() => completePromotion(p)}
                  type="button"
                  aria-label={p === 'q' ? 'מלכה' : p === 'r' ? 'צריח' : p === 'b' ? 'רץ' : 'פרש'}
                >
                  {p === 'q' ? '♕' : p === 'r' ? '♖' : p === 'b' ? '♗' : '♘'}
                </button>
              ))}
            </div>
            <button className="btn btn-secondary" onClick={cancelPromotion} type="button">
              ביטול
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
