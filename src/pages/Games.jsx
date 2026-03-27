import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trophy, Gamepad2, RotateCcw } from "lucide-react";
import MemoryGame from "@/components/games/MemoryGame";
import SnakeGame from "@/components/games/SnakeGame";
import SpaceShooter from "@/components/games/SpaceShooter";

const GAMES = [
  { id: "snake", name: "Snake Classic", description: "Eat apples and grow! Don't hit the walls or yourself.", emoji: "🐍", color: "from-green-500 to-emerald-700", component: SnakeGame },
  { id: "memory", name: "Memory Match", description: "Find all matching pairs with the fewest moves possible.", emoji: "🧠", color: "from-blue-500 to-cyan-700", component: MemoryGame },
  { id: "shooter", name: "Space Shooter", description: "Defend against alien invaders! Survive as long as you can.", emoji: "🚀", color: "from-purple-500 to-pink-700", component: SpaceShooter },
];

export default function GamesPage() {
  const [activeGame, setActiveGame] = useState(null);
  const [user, setUser] = React.useState(null);

  React.useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: scores = [] } = useQuery({
    queryKey: ['leaderboard'],
    queryFn: () => base44.entities.GameScore.list('-score', 10),
  });

  if (activeGame) {
    const game = GAMES.find(g => g.id === activeGame);
    const GameComponent = game.component;
    return (
      <div className="min-h-screen p-8">
        <div className="max-w-4xl mx-auto">
          <Button onClick={() => setActiveGame(null)} variant="outline" className="mb-6 bg-slate-800/50 border-purple-500/30 text-white">
            ← Back to Games
          </Button>
          <GameComponent user={user} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-5xl font-bold text-white mb-2 bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
            Games
          </h1>
          <p className="text-gray-400 text-lg">Choose your game and compete for the top spot!</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-10">
          {GAMES.map((game) => (
            <Card key={game.id} className="bg-slate-800/50 border-purple-500/20 backdrop-blur-sm hover:border-purple-500/50 transition-all duration-300 card-glow cursor-pointer"
              onClick={() => setActiveGame(game.id)}>
              <CardContent className="p-0">
                <div className={`h-40 bg-gradient-to-br ${game.color} rounded-t-xl flex items-center justify-center text-7xl`}>
                  {game.emoji}
                </div>
                <div className="p-5">
                  <h3 className="text-white font-bold text-xl mb-2">{game.name}</h3>
                  <p className="text-gray-400 text-sm mb-4">{game.description}</p>
                  <Button className={`w-full bg-gradient-to-r ${game.color}`}>▶ Play Now</Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="bg-slate-800/50 border-purple-500/20 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Trophy className="w-6 h-6 text-yellow-500" /> Global Leaderboard
            </CardTitle>
          </CardHeader>
          <CardContent>
            {scores.length === 0 ? (
              <div className="text-center text-gray-500 py-8">
                <Gamepad2 className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No scores yet. Play a game to get on the board!</p>
              </div>
            ) : (
              <div className="space-y-2">
                {scores.map((score, index) => (
                  <div key={score.id} className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <span className={`text-lg font-bold ${index === 0 ? "text-yellow-500" : index === 1 ? "text-gray-300" : index === 2 ? "text-amber-600" : "text-gray-500"}`}>
                        #{index + 1}
                      </span>
                      <div>
                        <p className="text-white font-medium">{score.player_name}</p>
                        <p className="text-gray-400 text-xs">{score.game_name}</p>
                      </div>
                    </div>
                    <span className="text-purple-400 font-bold text-lg">{score.score}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
