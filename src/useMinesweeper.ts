import { useState, useCallback, useEffect, useRef } from 'react';
import type { Cell, Level, GameStatus } from './types';

const createBoard = (level: Level): Cell[][] => {
  const newBoard: Cell[][] = [];
  for (let r = 0; r < level.rows; r++) {
    const row: Cell[] = [];
    for (let c = 0; c < level.cols; c++) {
      row.push({
        row: r,
        col: c,
        isMine: false,
        adjacentMines: 0,
        state: 'hidden',
      });
    }
    newBoard.push(row);
  }
  return newBoard;
};

export const useMinesweeper = (level: Level) => {
  const [board, setBoard] = useState<Cell[][]>(() => createBoard(level));
  const [status, setStatus] = useState<GameStatus>('playing');
  const [mineCount, setMineCount] = useState(level.mines);
  const [time, setTime] = useState(0);
  const [isFirstClick, setIsFirstClick] = useState(true);

  // Initialize board when level changes
  const prevLevelRef = useRef(level);
  useEffect(() => {
    if (prevLevelRef.current !== level) {
      setBoard(createBoard(level));
      setStatus('playing');
      setMineCount(level.mines);
      setTime(0);
      setIsFirstClick(true);
      prevLevelRef.current = level;
    }
  }, [level]);

  // Reset board
  const reset = useCallback(() => {
    setBoard(createBoard(level));
    setStatus('playing');
    setMineCount(level.mines);
    setTime(0);
    setIsFirstClick(true);
  }, [level]);

  // Timer
  useEffect(() => {
    let interval: number;
    if (status === 'playing' && !isFirstClick) {
      interval = setInterval(() => {
        setTime((t) => t + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [status, isFirstClick]);

  const getNeighbors = (r: number, c: number) => {
    const neighbors: [number, number][] = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < level.rows && nc >= 0 && nc < level.cols) {
          neighbors.push([nr, nc]);
        }
      }
    }
    return neighbors;
  };

  const placeMines = (safeR: number, safeC: number) => {
    const newBoard = JSON.parse(JSON.stringify(board));
    let minesPlaced = 0;
    while (minesPlaced < level.mines) {
      const r = Math.floor(Math.random() * level.rows);
      const c = Math.floor(Math.random() * level.cols);
      
      // Don't place mine on safe spot or existing mine
      if ((r === safeR && c === safeC) || newBoard[r][c].isMine) continue;
      
      newBoard[r][c].isMine = true;
      minesPlaced++;
    }

    // Calculate adjacent mines
    for (let r = 0; r < level.rows; r++) {
      for (let c = 0; c < level.cols; c++) {
        if (newBoard[r][c].isMine) continue;
        let count = 0;
        getNeighbors(r, c).forEach(([nr, nc]) => {
          if (newBoard[nr][nc].isMine) count++;
        });
        newBoard[r][c].adjacentMines = count;
      }
    }
    return newBoard;
  };

  const revealCell = (r: number, c: number) => {
    if (status !== 'playing' || board[r][c].state !== 'hidden') return;

    let newBoard = JSON.parse(JSON.stringify(board));

    if (isFirstClick) {
      newBoard = placeMines(r, c);
      setIsFirstClick(false);
    }

    if (newBoard[r][c].isMine) {
      // Game Over - Lost
      newBoard[r][c].state = 'revealed';
      // Reveal all mines
      for (let row = 0; row < level.rows; row++) {
        for (let col = 0; col < level.cols; col++) {
          if (newBoard[row][col].isMine) newBoard[row][col].state = 'revealed';
        }
      }
      setBoard(newBoard);
      setStatus('lost');
      return;
    }

    // Flood Fill
    const reveal = (nr: number, nc: number) => {
      if (newBoard[nr][nc].state !== 'hidden' || newBoard[nr][nc].isMine) return;
      
      newBoard[nr][nc].state = 'revealed';
      
      if (newBoard[nr][nc].adjacentMines === 0) {
        getNeighbors(nr, nc).forEach(([nnr, nnc]) => reveal(nnr, nnc));
      }
    };

    reveal(r, c);

    // Check win condition
    const hiddenNonMines = newBoard.flat().filter((cell: Cell) => !cell.isMine && cell.state !== 'revealed').length;
    if (hiddenNonMines === 0) {
      setStatus('won');
      // Flag all mines
      for (let row = 0; row < level.rows; row++) {
        for (let col = 0; col < level.cols; col++) {
          if (newBoard[row][col].isMine) newBoard[row][col].state = 'flagged';
        }
      }
    }

    setBoard(newBoard);
  };

  const chordCell = (r: number, c: number) => {
    if (status !== 'playing' || board[r][c].state !== 'revealed') return;

    const cell = board[r][c];
    if (cell.adjacentMines === 0) return;

    const neighbors = getNeighbors(r, c);
    const flaggedCount = neighbors.filter(([nr, nc]) => board[nr][nc].state === 'flagged').length;

    if (flaggedCount === cell.adjacentMines) {
      let newBoard = JSON.parse(JSON.stringify(board));
      let hitMine = false;

      const reveal = (nr: number, nc: number) => {
        if (newBoard[nr][nc].state !== 'hidden') return;
        
        if (newBoard[nr][nc].isMine) {
          hitMine = true;
          newBoard[nr][nc].state = 'revealed';
          return;
        }

        newBoard[nr][nc].state = 'revealed';
        if (newBoard[nr][nc].adjacentMines === 0) {
          getNeighbors(nr, nc).forEach(([nnr, nnc]) => reveal(nnr, nnc));
        }
      };

      neighbors.forEach(([nr, nc]) => reveal(nr, nc));

      if (hitMine) {
        // Reveal all mines on loss
        for (let row = 0; row < level.rows; row++) {
          for (let col = 0; col < level.cols; col++) {
            if (newBoard[row][col].isMine) newBoard[row][col].state = 'revealed';
          }
        }
        setStatus('lost');
      } else {
        // Check win condition
        const hiddenNonMines = newBoard.flat().filter((cell: Cell) => !cell.isMine && cell.state !== 'revealed').length;
        if (hiddenNonMines === 0) {
          setStatus('won');
          for (let row = 0; row < level.rows; row++) {
            for (let col = 0; col < level.cols; col++) {
              if (newBoard[row][col].isMine) newBoard[row][col].state = 'flagged';
            }
          }
        }
      }
      setBoard(newBoard);
    }
  };

  const toggleFlag = (e: React.MouseEvent, r: number, c: number) => {
    e.preventDefault();
    if (status !== 'playing' || board[r][c].state === 'revealed') return;

    const newBoard = JSON.parse(JSON.stringify(board));
    const currentState = newBoard[r][c].state;
    
    if (currentState === 'hidden') {
      newBoard[r][c].state = 'flagged';
      setMineCount((prev) => prev - 1);
    } else if (currentState === 'flagged') {
      newBoard[r][c].state = 'hidden';
      setMineCount((prev) => prev + 1);
    }
    
    setBoard(newBoard);
  };

  return {
    board,
    status,
    mineCount,
    time,
    revealCell,
    chordCell,
    toggleFlag,
    reset,
  };
};
