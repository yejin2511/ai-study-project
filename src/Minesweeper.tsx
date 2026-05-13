import React, { useState } from 'react';
import { useMinesweeper } from './useMinesweeper';
import { LEVELS } from './types';
import type { Level } from './types';
import './Minesweeper.css';

const Minesweeper: React.FC = () => {
  const [level, setLevel] = useState<Level>(LEVELS.BEGINNER);
  const { board, status, mineCount, time, revealCell, chordCell, toggleFlag, reset } = useMinesweeper(level);

  const getResetEmoji = () => {
    if (status === 'won') return '😎';
    if (status === 'lost') return '😵';
    return '😊';
  };

  const formatTime = (seconds: number) => {
    return seconds.toString().padStart(3, '0');
  };

  const handleDifficultyChange = (newLevel: Level) => {
    setLevel(newLevel);
  };

  return (
    <div className="minesweeper-container">
      <h1>Minesweeper</h1>
      
      <div className="difficulty-selector">
        {Object.entries(LEVELS).map(([key, value]) => (
          <button
            key={key}
            className={level === value ? 'active' : ''}
            onClick={() => handleDifficultyChange(value)}
          >
            {key.charAt(0) + key.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      <div className="game-panel">
        <div className="header">
          <div className="counter">{Math.max(0, mineCount).toString().padStart(3, '0')}</div>
          <button className="reset-button" onClick={reset}>
            {getResetEmoji()}
          </button>
          <div className="counter">{formatTime(time)}</div>
        </div>

        <div
          className="board"
          style={{
            gridTemplateColumns: `repeat(${level.cols}, var(--cell-size))`,
            gridTemplateRows: `repeat(${level.rows}, var(--cell-size))`,
          }}
        >
          {board.map((row, r) =>
            row.map((cell, c) => (
              <div
                key={`${r}-${c}`}
                className={`cell ${cell.state} ${cell.state === 'revealed' && cell.isMine ? 'mine' : ''}`}
                onClick={() => revealCell(r, c)}
                onContextMenu={(e) => toggleFlag(e, r, c)}
                onMouseDown={(e) => {
                  if (e.buttons === 3) { // Left (1) + Right (2) buttons
                    chordCell(r, c);
                  }
                }}
              >
                {cell.state === 'flagged' && '🚩'}
                {cell.state === 'revealed' && cell.isMine && '💣'}
                {cell.state === 'revealed' && !cell.isMine && cell.adjacentMines > 0 && (
                  <span className={`num-${cell.adjacentMines}`}>{cell.adjacentMines}</span>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {status === 'won' && <div className="status-message status-won">You Win! 🎉</div>}
      {status === 'lost' && <div className="status-message status-lost">Game Over! 💥</div>}
    </div>
  );
};

export default Minesweeper;
