import React, { useState, useEffect, useCallback, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { Trophy, RotateCcw } from "lucide-react";

const CANVAS_WIDTH = 400;
const CANVAS_HEIGHT = 500;

export default function SpaceShooter({ user }) {
  const [gameStarted, setGameStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const canvasRef = useRef(null);
  const gameStateRef = useRef(null);

  const initializeGame = useCallback(() => {
    gameStateRef.current = {
      player: { x: CANVAS_WIDTH / 2 - 20, y: CANVAS_HEIGHT - 60, width: 40, height: 40 },
      bullets: [], enemies: [], keys: {}, lastEnemySpawn: 0,
    };
    setScore(0); setGameOver(false); setGameStarted(true);
  }, []);

  const saveScore = async (finalScore) => {
    if (user && finalScore > 0) {
      try {
        await base44.entities.GameScore.create({
          game_name: "Space Shooter", score: finalScore,
          player_email: user.email, player_name: user.full_name,
        });
      } catch (e) { console.error(e); }
    }
  };

  useEffect(() => {
    if (!gameStarted || gameOver) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let animationId;

    const handleKeyDown = (e) => {
      const key = e.key.toLowerCase();
      gameStateRef.current.keys[key] = true;
      if (key === " " || key === "w") {
        e.preventDefault();
        gameStateRef.current.bullets.push({ x: gameStateRef.current.player.x + 15, y: gameStateRef.current.player.y, width: 4, height: 15 });
      }
    };
    const handleKeyUp = (e) => { gameStateRef.current.keys[e.key.toLowerCase()] = false; };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    const gameLoop = (timestamp) => {
      const state = gameStateRef.current;
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i < 50; i++) ctx.fillRect(Math.random() * CANVAS_WIDTH, (timestamp / 10 + i * 50) % CANVAS_HEIGHT, 1, 1);
      if (state.keys["a"] && state.player.x > 0) state.player.x -= 5;
      if (state.keys["d"] && state.player.x < CANVAS_WIDTH - state.player.width) state.player.x += 5;
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(state.player.x, state.player.y, state.player.width, state.player.height);
      state.bullets = state.bullets.filter((b) => { b.y -= 7; ctx.fillStyle = "#fbbf24"; ctx.fillRect(b.x, b.y, b.width, b.height); return b.y > 0; });
      if (timestamp - state.lastEnemySpawn > 1000) {
        state.enemies.push({ x: Math.random() * (CANVAS_WIDTH - 30), y: -30, width: 30, height: 30 });
        state.lastEnemySpawn = timestamp;
      }
      state.enemies = state.enemies.filter((enemy) => {
        enemy.y += 2;
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(enemy.x, enemy.y, enemy.width, enemy.height);
        if (enemy.x < state.player.x + state.player.width && enemy.x + enemy.width > state.player.x &&
          enemy.y < state.player.y + state.player.height && enemy.y + enemy.height > state.player.y) {
          setGameOver(true); saveScore(score); return false;
        }
        return enemy.y < CANVAS_HEIGHT;
      });
      state.bullets.forEach((bullet, bi) => {
        state.enemies.forEach((enemy, ei) => {
          if (bullet.x < enemy.x + enemy.width && bullet.x + bullet.width > enemy.x &&
            bullet.y < enemy.y + enemy.height && bullet.y + bullet.height > enemy.y) {
            state.bullets.splice(bi, 1); state.enemies.splice(ei, 1);
            setScore((prev) => prev + 10);
          }
        });
      });
      if (!gameOver) animationId = requestAnimationFrame(gameLoop);
    };

    animationId = requestAnimationFrame(gameLoop);
    return () => { cancelAnimationFrame(animationId); window.removeEventListener("keydown", handleKeyDown); window.removeEventListener("keyup", handleKeyUp); };
  }, [gameStarted, gameOver, score]);

  return (
    <div className="max-w-2xl mx-auto">
      <Card className="bg-slate-800/50 border-purple-500/20 backdrop-blur-sm">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="text-white text-2xl">🚀 Space Shooter</CardTitle>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-sm text-gray-400">Score</div>
                <div className="text-2xl font-bold text-purple-400">{score}</div>
              </div>
              <Button onClick={initializeGame} variant="outline" className="bg-slate-700/50 border-purple-500/30 text-white">
                <RotateCcw className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="relative mx-auto" style={{ width: CANVAS_WIDTH }}>
            <canvas ref={canvasRef} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} className="bg-slate-900 rounded-lg border-2 border-purple-500/30" />
            {!gameStarted && (
              <div className="absolute inset-0 bg-slate-900/90 flex items-center justify-center rounded-lg">
                <div className="text-center">
                  <div className="text-white text-2xl font-bold mb-4">Ready for Battle?</div>
                  <div className="text-gray-400 mb-2">A/D to move • W or Space to shoot</div>
                  <Button onClick={initializeGame} className="bg-gradient-to-r from-purple-500 to-pink-500 mt-4">Start Game</Button>
                </div>
              </div>
            )}
            {gameOver && (
              <div className="absolute inset-0 bg-slate-900/90 flex items-center justify-center rounded-lg">
                <div className="text-center">
                  <Trophy className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
                  <div className="text-white text-3xl font-bold mb-2">Game Over!</div>
                  <div className="text-purple-400 text-xl mb-4">Score: {score}</div>
                  <Button onClick={initializeGame} className="bg-gradient-to-r from-purple-500 to-pink-500">Play Again</Button>
                </div>
              </div>
            )}
          </div>
          <div className="mt-4 text-center text-gray-400 text-sm">🎮 A/D to Move • W or SPACE to Shoot • Destroy all enemies!</div>
        </CardContent>
      </Card>
    </div>
  );
}
