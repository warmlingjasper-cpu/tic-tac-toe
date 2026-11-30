
import './App.css';
import { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [board, setBoard] = useState(Array(9).fill(null));
  const [currentPlayer, setCurrentPlayer] = useState('X');
  const [winner, setWinner] = useState(null);
  const [isDraw, setIsDraw] = useState(false);
  const [gameMode, setGameMode] = useState('computer');
  const [difficulty, setDifficulty] = useState('medium');
  const winningCombinations = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];

  function checkWinner(currentBoard) {
    for (const combination of winningCombinations) {
      const [a, b, c] = combination;

      if (
        currentBoard[a] &&
        currentBoard[a] === currentBoard[b] &&
        currentBoard[a] === currentBoard[c]
      ) {
        return currentBoard[a];
      }
    }

    return null;
  }

  function minimax(currentBoard, player, depth = 0) {
    const gameWinner = checkWinner(currentBoard);

    if (gameWinner === 'O') {
      return 10 - depth;
    }

    if (gameWinner === 'X') {
      return depth - 10;
    }

    const boardIsFull = currentBoard.every(
      (cell) => cell !== null
    );

    if (boardIsFull) {
      return 0;
    }

    const scores = [];

    for (let i = 0; i < currentBoard.length; i++) {
      if (currentBoard[i] === null) {
        const newBoard = [...currentBoard];
        newBoard[i] = player;

        const nextPlayer = player === 'O' ? 'X' : 'O';

        const score = minimax(
          newBoard,
          nextPlayer,
          depth + 1
        );

        scores.push(score);
      }
    }

    if (player === 'O') {
      return Math.max(...scores);
    }

    return Math.min(...scores);
  }

  function findBestMove(currentBoard) {
    let bestScore = -Infinity;
    let bestMove = null;

    for (let i = 0; i < currentBoard.length; i++) {
      if (currentBoard[i] === null) {
        const newBoard = [...currentBoard];
        newBoard[i] = 'O';

        const score = minimax(newBoard, 'X');

        if (score > bestScore) {
          bestScore = score;
          bestMove = i;
        }
      }
    }

    return bestMove;
  }

  function findRandomMove(currentBoard) {
    const availableMoves = currentBoard
      .map((cell, index) => cell === null ? index : null)
      .filter((index) => index !== null);

    const randomIndex = Math.floor(
      Math.random() * availableMoves.length
    );

    return availableMoves[randomIndex];
  }

  function findMediumMove(currentBoard) {
    const randomChance = Math.random();

    if (randomChance < 0.5) {
      return findBestMove(currentBoard);
    }

    return findRandomMove(currentBoard);
  }

  function getComputerMove(currentBoard) {
    if (difficulty === 'easy') {
      return findRandomMove(currentBoard);
    }

    if (difficulty === 'medium') {
      return findMediumMove(currentBoard);
    }

    return findBestMove(currentBoard);
  }

  useEffect(() => {
    if (
      gameMode !== 'computer' ||
      currentPlayer !== 'O' ||
      winner ||
      isDraw
    ) {
      return;
    }

    const timer = setTimeout(() => {
      const computerMove = getComputerMove(board);

      if (computerMove === null) {
        return;
      }

      const newBoard = [...board];
      newBoard[computerMove] = 'O';

      setBoard(newBoard);

      const gameWinner = checkWinner(newBoard);

      if (gameWinner) {
        setWinner(gameWinner);
        return;
      }

      const boardIsFull = newBoard.every(
        (cell) => cell !== null
      );

      if (boardIsFull) {
        setIsDraw(true);
        return;
      }

      setCurrentPlayer('X');
    }, 600);

    return () => clearTimeout(timer);
  }, [board, currentPlayer, winner, isDraw, gameMode, difficulty]);



  function handleCellClick(index) {
    if (
      board[index] !== null ||
      winner ||
      isDraw ||
      (gameMode === 'computer' && currentPlayer !== 'X')
    ) {
      return;
    }

    const newBoard = [...board];

    newBoard[index] = currentPlayer;

    setBoard(newBoard);

    const gameWinner = checkWinner(newBoard);

    if (gameWinner) {
      setWinner(gameWinner);
      return;
    }

    const boardIsFull = newBoard.every(
      (cell) => cell !== null
    );

    if (boardIsFull) {
      setIsDraw(true);
      return;
    }

    setCurrentPlayer(currentPlayer === 'X' ? 'O' : 'X');
  }


  function handleRestart() {
    setBoard(Array(9).fill(null));
    setCurrentPlayer('X');
    setWinner(null);
    setIsDraw(false);
  }

  function handleModeChange(mode) {
    setGameMode(mode);
    setBoard(Array(9).fill(null));
    setCurrentPlayer('X');
    setWinner(null);
    setIsDraw(false);
  }

  return (
    <main className="game">
      <h1>Tic Tac Toe</h1>

      <p className="subtitle">
        Shall we play?
      </p>

      <div className="mode-selector">
        <button
          className={`mode-button ${gameMode === 'computer' ? 'active' : ''}`}
          onClick={() => handleModeChange('computer')}
        >
          vs Computer
        </button>

        <button
          className={`mode-button ${gameMode === 'player' ? 'active' : ''}`}
          onClick={() => handleModeChange('player')}
        >
          2 Players
        </button>
      </div>

      {gameMode === 'computer' && (
      <div className="difficulty-selector">
        <button
          className={difficulty === 'easy' ? 'active' : ''}
          onClick={() => setDifficulty('easy')}
        >
          Easy
        </button>

        <button
          className={difficulty === 'medium' ? 'active' : ''}
          onClick={() => setDifficulty('medium')}
        >
          Medium
        </button>

        <button
          className={difficulty === 'hard' ? 'active' : ''}
          onClick={() => setDifficulty('hard')}
        >
          Hard
        </button>
      </div>
    )}

      <div className="board">
        {Array.from({ length: 9 }).map((_, index) => (
          <button
            className="cell"
            key={index}
            aria-label={`Cell ${index + 1}`}
            onClick={() => handleCellClick(index)}
          >


            {board[index] && (
              <svg
                className={`mark mark-${board[index].toLowerCase()}`}
                viewBox="0 0 100 100"
                aria-hidden="true"
              >
                {board[index] === 'X' ? (
                  <>
                    <path d="M 20 17 C 25 19, 34 31, 44 43 C 55 56, 70 74, 81 84 C 84 88, 79 87, 75 83 C 60 71, 44 54, 31 39 C 23 29, 17 20, 20 17 Z" />
                    <path d="M 82 17 C 80 23, 68 36, 56 49 C 43 63, 30 77, 21 83 C 17 86, 17 81, 22 76 C 36 60, 51 44, 65 30 C 75 20, 81 15, 82 17 Z" />
                  </>
                ) : (
                  <path d="M 76 23 C 83 32, 84 46, 78 60 C 72 75, 61 84, 48 84 C 34 84, 23 75, 19 63 C 14 48, 19 32, 30 23 C 41 14, 58 15, 68 21 C 72 24, 75 28, 77 32" />
                )}
              </svg>
            )}


          </button>
        ))}


        <svg
          className="board-drawing"
          viewBox="0 0 300 300"
          aria-hidden="true"
        >
          <g
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          >
            <path d="M 100 5 C 98 42, 102 75, 100 110 S 102 175, 99 215 S 101 270, 100 295" />
            <path d="M 201 5 C 199 45, 202 80, 200 115 S 198 180, 201 220 S 199 270, 200 295" />
            <path d="M 5 100 C 45 98, 75 102, 110 100 S 175 102, 215 99 S 270 101, 295 100" />
            <path d="M 5 201 C 45 199, 80 202, 115 200 S 180 198, 220 201 S 270 199, 295 200" />
          </g>
        </svg>

      </div>

      <p className="turn">
        {winner
          ? gameMode === 'computer'
            ? winner === 'X' ? 'You win!' : 'Computer wins!'
            : `Player ${winner} wins!`
          : isDraw
            ? "It's a draw!"
            : gameMode === 'computer'
              ? currentPlayer === 'X'
                ? 'Your turn'
                : 'Computer is thinking...'
              : `Player ${currentPlayer}'s turn`}
      </p>

      {(winner || isDraw) && (
        <button className="restart-button" onClick={handleRestart}>
          Play Again
        </button>
      )}

    </main>
  );
}

export default App;
