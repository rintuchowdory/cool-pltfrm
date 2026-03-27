import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import SnakeGame from "@/components/games/SnakeGame";
import MemoryGame from "@/components/games/MemoryGame";
import SpaceShooter from "@/components/games/SpaceShooter";
import TetrisGame from "@/components/games/TetrisGame";
import PongGame from "@/components/games/PongGame";
import StreetFighter from "@/components/games/StreetFighter";
import WizardBattle from "@/components/games/WizardBattle";
import SwordDuel from "@/components/games/SwordDuel";
import Wrestling from "@/components/games/Wrestling";
import Leaderboard from "@/components/shared/Leaderboard";
import SoundControls from "@/components/shared/SoundControls";
import { audio } from "@/lib/audioManager";

const ARCADE = [
  { id:"snake",   title:"Snake Classic",   desc:"Eat apples, grow, don't crash!", emoji:"🐍", color:"from-green-600 to-emerald-800" },
  { id:"memory",  title:"Memory Match",    desc:"Find pairs with fewest moves.",   emoji:"🧠", color:"from-blue-600 to-cyan-800" },
  { id:"space",   title:"Space Shooter",   desc:"Survive waves. Defeat the BOSS!", emoji:"🚀", color:"from-pink-600 to-purple-800" },
  { id:"tetris",  title:"Tetris",          desc:"Stack blocks, clear lines!",      emoji:"🟪", color:"from-purple-600 to-indigo-800" },
  { id:"pong",    title:"Pong vs CPU",     desc:"First to 7 wins!",               emoji:"🏓", color:"from-orange-600 to-red-800" },
];

const FIGHTING = [
  { id:"fighter", title:"Street Fighter",  desc:"Punch, kick & special moves! Best of 3.", emoji:"🥊", color:"from-red-600 to-orange-800",   tag:"VS CPU / 2P" },
  { id:"wizard",  title:"Wizard Battle",   desc:"Cast Fire, Ice & Lightning spells!",      emoji:"🧙", color:"from-indigo-600 to-purple-900", tag:"VS CPU / 2P" },
  { id:"sword",   title:"Sword Duel",      desc:"Slash, parry & lunge in a castle hall!",  emoji:"🗡️", color:"from-yellow-700 to-amber-900",  tag:"VS CPU / 2P" },
  { id:"wrestle", title:"Wrestling",       desc:"Grab, slam & push them out the ring!",    emoji:"🤼", color:"from-rose-700 to-red-900",      tag:"VS CPU / 2P" },
];

const COMPONENTS = {
  snake: SnakeGame, memory: MemoryGame, space: SpaceShooter,
  tetris: TetrisGame, pong: PongGame,
  fighter: StreetFighter, wizard: WizardBattle, sword: SwordDuel, wrestle: Wrestling,
};

function GameCard({ game, onClick }) {
  return (
    <div onClick={() => onClick(game)}
      className="bg-gray-800/60 rounded-2xl overflow-hidden border border-purple-500/20 hover:border-purple-400/60 transition-all hover:scale-105 cursor-pointer hover:shadow-lg hover:shadow-purple-500/20">
      <div className={`bg-gradient-to-br ${game.color} h-28 flex items-center justify-center text-5xl relative`}>
        {game.emoji}
        {game.tag && (
          <span className="absolute top-2 right-2 bg-black/50 text-white text-xs px-2 py-0.5 rounded-full font-bold">
            {game.tag}
          </span>
        )}
      </div>
      <div className="p-4">
        <h3 className="text-white font-bold">{game.title}</h3>
        <p className="text-gray-400 text-sm mt-1 mb-3">{game.desc}</p>
        <button className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 rounded-xl transition-colors text-sm">
          ▶ Play Now
        </button>
      </div>
    </div>
  );
}

export default function Games() {
  const [active, setActive] = useState(null);

  const openGame = (game) => { audio.init(); setActive(game); };
  const closeGame = () => { audio.stopMusic(); setActive(null); setTimeout(()=>audio.playMenuMusic(), 300); };

  useEffect(() => { audio.playMenuMusic(); return () => audio.stopMusic(); }, []);

  const ActiveComp = active ? COMPONENTS[active.id] : null;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <SoundControls />
      <h1 className="text-3xl font-bold text-white mb-1">Games</h1>
      <p className="text-gray-400 mb-6">Choose your game and compete for the top spot!</p>

      {/* Arcade Section */}
      <div className="mb-2">
        <h2 className="text-lg font-bold text-purple-300 mb-3 flex items-center gap-2">
          🕹️ Arcade Games
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 mb-8">
          {ARCADE.map(g => <GameCard key={g.id} game={g} onClick={openGame} />)}
        </div>
      </div>

      {/* Fighting Section */}
      <div className="mb-8">
        <h2 className="text-lg font-bold text-red-300 mb-3 flex items-center gap-2">
          ⚔️ Fighting Games <span className="text-xs bg-red-600/30 text-red-300 px-2 py-0.5 rounded-full border border-red-500/40">NEW</span>
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
          {FIGHTING.map(g => <GameCard key={g.id} game={g} onClick={openGame} />)}
        </div>
      </div>

      <Leaderboard />

      <Dialog open={!!active} onOpenChange={closeGame}>
        <DialogContent className="max-w-3xl bg-gray-900 border border-purple-500 text-white overflow-y-auto max-h-[95vh]">
          <DialogHeader>
            <DialogTitle className="text-white text-xl">{active?.emoji} {active?.title}</DialogTitle>
          </DialogHeader>
          {ActiveComp && <ActiveComp onClose={closeGame} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
