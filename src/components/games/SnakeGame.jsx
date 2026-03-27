import React, { useState, useEffect, useCallback, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { Trophy, RotateCcw } from "lucide-react";

const GRID_SIZE = 20;
const CELL_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }];
const INITIAL_DIRECTION = { x: 1, y: 0 };

export default function SnakeGame({ user }) {
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [food, setFood] = useState({ x: 15, y: 15 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [gameStarted, setGameStarted] = useState(false);
  const directionRef = useRef(INITIAL_DIRECTION);
  const [, forceUpdate] = useState({});

  const generateFood = useCallback(() => ({
    x: Math.floor(Math.random() * GRID_SIZE),
    y: Math.floor(Math.random() * GRID_SIZE),
  }), []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    directionRef.current = INITIAL_DIRECTION;
    setFood(generateFood());
    setGameOver(false);
    setScore(0);
    setGameStarted(false);
  };

  const saveScore = useCallback(async (finalScore) => {
    if (user && finalScore > 0) {
      try {
        await base44.entities.GameScore.create({
          game_name: "Snake Classic",
          score: finalScore,
          player_email: user.email,
          player_name: user.full_name,
        });
      } catch (e) { console.error(e); }
    }
  }, [user]);

  useEffect(() => {
    if (!gameStarted || gameOver) return;
    const moveSnake = () => {
      setSnake((prevSnake) => {
        const direction = directionRef.current;
        const newHead = { x: prevSnake[0].x + direction.x, y: prevSnake[0].y + direction.y };
        if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
          setGameOver(true); saveScore(score); return prevSnake;
        }
        if (prevSnake.some((s) => s.x === newHead.x && s.y === newHead.y)) {
          setGameOver(true); saveScore(score); return prevSnake;
        }
        const newSnake = [newHead, ...prevSnake];
        if (newHead.x === food.x && newHead.y === food.y) {
          setFood(generateFood());
          setScore((prev) => prev + 10);
          return newSnake;
        }
        newSnake.pop();
        return newSnake;
      });
    };
    const interval = setInterval(moveSnake, 150);
    return () => clearInterval(interval);
  }, [gameOver, gameStarted, generateFood, score, saveScore, food]);

  useEffect(() => {
    const handleKeyPress = (e) => {
      if (!gameStarted && !gameOver) setGameStarted(true);
      const key = e.key.toLowerCase();
      const dir = directionRef.current;
      if (key === "w" && dir.y === 0) { directionRef.current = { x: 0, y: -1 }; forceUpdate({}); }
      if (key === "s" && dir.y === 0) { directionRef.current = { x: 0, y: 1 }; forceUpdate({}); }
      if (key === "a" && dir.x === 0) { directionRef.current = { x: -1, y: 0 }; forceUpdate({}); }
      if (key === "d" && dir.x === 0) { directionRef.current = { x: 1, y: 0 }; forceUpdate({}); }
    };
    window.addEventListener("keydown", handleKeyPress);
    return () => window.removeEventListener("keydown", handleKeyPress);
  }, [gameStarted, gameOver]);

  return (
    <div className="max-w-2xl mx-auto">
      <Card className="bg-slate-800/50 border-purple-500/20 backdrop-blur-sm">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="text-white text-2xl">🐍 Snake Classic</CardTitle>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-sm text-gray-400">Score</div>
                <div className="text-2xl font-bold text-purple-400">{score}</div>
              </div>
              <Button onClick={resetGame} variant="outline" className="bg-slate-700/50 border-purple-500/30 text-white">
                <RotateCcw className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <div className="bg-slate-900 rounded-lg border-2 border-purple-500/30 mx-auto relative"
              style={{ width: GRID_SIZE * CELL_SIZE, height: GRID_SIZE * CELL_SIZE }}>
              {snake.map((segment, index) => (
                <div key={index} className={`absolute ${index === 0 ? "bg-green-400" : "bg-green-500"} rounded-sm`}
                  style={{ left: segment.x * CELL_SIZE, top: segment.y * CELL_SIZE, width: CELL_SIZE - 2, height: CELL_SIZE - 2 }} />
              ))}
              <div className="absolute bg-red-500 rounded-full"
                style={{ left: food.x * CELL_SIZE, top: food.y * CELL_SIZE, width: CELL_SIZE - 2, height: CELL_SIZE - 2 }} />
              {gameOver && (
                <div className="absolute inset-0 bg-slate-900/90 flex items-center justify-center rounded-lg">
                  <div className="text-center">
                    <Trophy className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
                    <div className="text-white text-3xl font-bold mb-2">Game Over!</div>
                    <div className="text-purple-400 text-xl mb-4">Score: {score}</div>
                    <Button onClick={resetGame} className="bg-gradient-to-r from-purple-500 to-blue-500">Play Again</Button>
                  </div>
                </div>
              )}
              {!gameStarted && !gameOver && (
                <div className="absolute inset-0 bg-slate-900/90 flex items-center justify-center rounded-lg">
                  <div className="text-center">
                    <div className="text-white text-2xl font-bold mb-4">Press W/A/S/D to start!</div>
                    <div className="text-gray-400 mb-3">W = Up | S = Down</div>
                    <div className="text-gray-400">A = Left | D = Right</div>
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="mt-4 text-center text-gray-400 text-sm">
            🎮 Use W/A/S/D keys to move • Eat apples to grow • Don't hit the walls!
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
