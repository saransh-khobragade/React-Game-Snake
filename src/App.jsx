import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'

const BOARD_SIZE = 20 // 20x20 grid
const INITIAL_SNAKE = [{ x: 10, y: 10 }]
const INITIAL_DIRECTION = { x: 1, y: 0 } // moving right
const INITIAL_SPEED_MS = 140
const MIN_SPEED_MS = 70
const SPEED_STEP_MS = 5

function getRandomFoodPosition(forbiddenPositions) {
  const forbidden = new Set(forbiddenPositions.map((p) => `${p.x},${p.y}`))
  while (true) {
    const x = Math.floor(Math.random() * BOARD_SIZE)
    const y = Math.floor(Math.random() * BOARD_SIZE)
    const key = `${x},${y}`
    if (!forbidden.has(key)) return { x, y }
  }
}

function App() {
  const [snake, setSnake] = useState(INITIAL_SNAKE)
  const [direction, setDirection] = useState(INITIAL_DIRECTION)
  const [pendingDirection, setPendingDirection] = useState(INITIAL_DIRECTION)
  const [food, setFood] = useState(() => getRandomFoodPosition(INITIAL_SNAKE))
  const [isRunning, setIsRunning] = useState(false)
  const [isGameOver, setIsGameOver] = useState(false)
  const [score, setScore] = useState(0)
  const [tickMs, setTickMs] = useState(INITIAL_SPEED_MS)

  const snakeKeySet = useMemo(() => new Set(snake.map((p) => `${p.x},${p.y}`)), [snake])

  // Prevent opposite direction turns that would cause instant collision
  function applyPendingDirection(currentDirection, newDirection, currentSnake) {
    const isOpposite = currentDirection.x + newDirection.x === 0 && currentDirection.y + newDirection.y === 0
    if (isOpposite && currentSnake.length > 1) return currentDirection
    return newDirection
  }

  // Keyboard controls
  useEffect(() => {
    function onKeyDown(event) {
      const key = event.key.toLowerCase()
      if (key === ' ' || key === 'enter') {
        setIsRunning((r) => (isGameOver ? false : !r))
        if (isGameOver) return
      }
      let next = null
      if (key === 'arrowup' || key === 'w') next = { x: 0, y: -1 }
      else if (key === 'arrowdown' || key === 's') next = { x: 0, y: 1 }
      else if (key === 'arrowleft' || key === 'a') next = { x: -1, y: 0 }
      else if (key === 'arrowright' || key === 'd') next = { x: 1, y: 0 }
      if (next) setPendingDirection(next)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isGameOver])

  // Main game loop
  useEffect(() => {
    if (!isRunning || isGameOver) return

    const intervalId = setInterval(() => {
      setSnake((currentSnake) => {
        // lock in the direction for this tick
        setDirection((currentDirection) => {
          const nextDirection = applyPendingDirection(currentDirection, pendingDirection, currentSnake)
          if (nextDirection !== currentDirection) return nextDirection
          return currentDirection
        })
        const dir = applyPendingDirection(direction, pendingDirection, currentSnake)

        const newHead = { x: currentSnake[0].x + dir.x, y: currentSnake[0].y + dir.y }

        // Wall collision
        if (
          newHead.x < 0 ||
          newHead.x >= BOARD_SIZE ||
          newHead.y < 0 ||
          newHead.y >= BOARD_SIZE
        ) {
          setIsGameOver(true)
          setIsRunning(false)
          return currentSnake
        }

        // Self collision
        const bodySet = new Set(currentSnake.map((p) => `${p.x},${p.y}`))
        if (bodySet.has(`${newHead.x},${newHead.y}`)) {
          setIsGameOver(true)
          setIsRunning(false)
          return currentSnake
        }

        const hasEaten = newHead.x === food.x && newHead.y === food.y
        const grownSnake = [newHead, ...currentSnake]
        let nextSnake = grownSnake

        if (!hasEaten) {
          nextSnake = grownSnake.slice(0, grownSnake.length - 1)
        } else {
          setScore((s) => s + 1)
          setFood(getRandomFoodPosition(grownSnake))
          setTickMs((ms) => Math.max(MIN_SPEED_MS, ms - SPEED_STEP_MS))
        }
        return nextSnake
      })
    }, tickMs)

    return () => clearInterval(intervalId)
  }, [isRunning, isGameOver, pendingDirection, food, direction, tickMs])

  function startGame() {
    if (isGameOver) return
    setIsRunning(true)
  }

  function pauseGame() {
    setIsRunning(false)
  }

  function resetGame() {
    setSnake(INITIAL_SNAKE)
    setDirection(INITIAL_DIRECTION)
    setPendingDirection(INITIAL_DIRECTION)
    setFood(getRandomFoodPosition(INITIAL_SNAKE))
    setIsRunning(false)
    setIsGameOver(false)
    setScore(0)
    setTickMs(INITIAL_SPEED_MS)
  }

  const status = isGameOver
    ? 'Game Over'
    : isRunning
    ? 'Running'
    : 'Paused'

  // Render grid
  const cells = useMemo(() => {
    const total = BOARD_SIZE * BOARD_SIZE
    const head = snake[0]
    return Array.from({ length: total }, (_, index) => {
      const x = index % BOARD_SIZE
      const y = Math.floor(index / BOARD_SIZE)
      const isHead = head && head.x === x && head.y === y
      const isBody = snakeKeySet.has(`${x},${y}`)
      const isFood = food.x === x && food.y === y
      const className = `cell${isBody ? ' snake' : ''}${isHead ? ' head' : ''}${isFood ? ' food' : ''}`
      return <div key={index} className={className} aria-label={`cell ${x},${y}`} />
    })
  }, [snakeKeySet, food, snake])

  return (
    <div className="game">
      <h1>Snake</h1>
      <div className="panel">
        <div className="status"><strong>Status:</strong> {status}</div>
        <div className="status"><strong>Score:</strong> {score}</div>
      </div>
      <div
        className="board board-snake"
        style={{
          gridTemplateColumns: `repeat(${BOARD_SIZE}, var(--cell-size))`,
          gridTemplateRows: `repeat(${BOARD_SIZE}, var(--cell-size))`,
        }}
        role="grid"
        aria-label="Snake board"
      >
        {cells}
      </div>
      <div className="controls">
        {!isRunning && !isGameOver && (
          <button className="btn" onClick={startGame}>Start</button>
        )}
        {isRunning && (
          <button className="btn" onClick={pauseGame}>Pause</button>
        )}
        <button className="btn secondary" onClick={resetGame}>{isGameOver ? 'Play again' : 'Reset'}</button>
      </div>
      <div className="hint">Use arrow keys or WASD to move. Space or Enter to toggle pause.</div>
    </div>
  )
}

export default App
