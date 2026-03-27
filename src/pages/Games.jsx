import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import SnakeGame from "@/components/games/SnakeGame";
import MemoryGame from "@/components/games/MemoryGame";
import SpaceShooter from "@/components/games/SpaceShooter";
import TetrisGame from "@/components/games/TetrisGame";
import PongGame from "@/components/games/PongGame";
import Leaderboard from "@/components/shared/Leaderboard";
import SoundControls from "@/components/shared/SoundControls";
import { audio } from "@/lib/audioManager";

const GAMES = [
  { id:"snake", title:"Snake Classic", desc:"Eat apples and grow! Don't hit the walls or yourself.", emoji:"🐍", color:"from-green-600 to-emerald-800", component: SnakeGame },
  { id:"memory", title:"Memory Match", desc:"Find all matching pairs with the fewest moves possible.", emoji:"🧠", color:"from-blue-600 to-cyan-800", component: MemoryGame },
  { id:"space", title:"Space Shooter", desc:"Survive alien waves & defeat BOSS enemies every 5th wave!", emoji:"🚀", color:"from-pink-600 to-purple-800", component: SpaceShooter },
  { id:"tetris", title:"Tetris", desc:"Stack the blocks, clear the lines, beat the high score!", emoji:"🟪", color:"from-purple-600 to-indigo-800", component: TetrisGame },
  { id:"pong", title:"Pong vs CPU", desc:"Classic paddle battle. First to 7 wins!", emoji:"🏓", color:"from-orange-600 to-red-800", component: PongGame },
];

export default function Games() {
  const [active, setActive] = useState(null);

  const openGame = (game) => {
    audio.init();
    setActive(game);
  };

  const closeGame = () => {
    audio.stopMusic();
    setActive(null);
    audio.playMenuMusic();
  };

  useEffect(() => {
    audio.playMenuMusic();
    return () => audio.stopMusic();
  }, []);

  const ActiveComp = active?.component;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <SoundControls />
      <h1 className="text-3xl font-bold text-white mb-2">Games</h1>
      <p className="text-gray-400 mb-6">Choose your game and compete for the top spot!</p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {GAMES.map(game => (
          <div key={game.id} className="bg-gray-800/60 rounded-2xl overflow-hidden border border-purple-500/20 hover:border-purple-500/60 transition-all hover:scale-105 cursor-pointer" onClick={() => openGame(game)}>
            <div className={`bg-gradient-to-br ${game.color} h-36 flex items-center justify-center text-6xl`}>
              {game.emoji}
            </div>
            <div className="p-4">
              <h3 className="text-white font-bold text-lg">{game.title}</h3>
              <p className="text-gray-400 text-sm mt-1 mb-3">{game.desc}</p>
              <button className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 rounded-xl transition-colors">
                ▶ Play Now
              </button>
            </div>
          </div>
        ))}
      </div>

      <Leaderboard />

      <Dialog open={!!active} onOpenChange={closeGame}>
        <DialogContent className="max-w-3xl bg-gray-900 border border-purple-500 text-white overflow-y-auto max-h-screen">
          <DialogHeader>
            <DialogTitle className="text-white text-xl">{active?.emoji} {active?.title}</DialogTitle>
          </DialogHeader>
          {ActiveComp && <ActiveComp onClose={closeGame} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
