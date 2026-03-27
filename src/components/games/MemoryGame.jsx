import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { Trophy, RotateCcw } from "lucide-react";

const EMOJIS = ["🎮", "🎯", "🎲", "🎪", "🎨", "🎭", "🎸", "🎺"];

export default function MemoryGame({ user }) {
  const [cards, setCards] = useState([]);
  const [flipped, setFlipped] = useState([]);
  const [matched, setMatched] = useState([]);
  const [moves, setMoves] = useState(0);
  const [gameWon, setGameWon] = useState(false);

  const initializeGame = () => {
    const shuffled = [...EMOJIS, ...EMOJIS]
      .sort(() => Math.random() - 0.5)
      .map((emoji, index) => ({ id: index, emoji, matched: false }));
    setCards(shuffled);
    setFlipped([]);
    setMatched([]);
    setMoves(0);
    setGameWon(false);
  };

  const handleCardClick = (id) => {
    if (flipped.length === 2 || flipped.includes(id) || matched.includes(id)) return;
    const newFlipped = [...flipped, id];
    setFlipped(newFlipped);
    if (newFlipped.length === 2) {
      setMoves((prev) => prev + 1);
      const [first, second] = newFlipped;
      const firstCard = cards.find((c) => c.id === first);
      const secondCard = cards.find((c) => c.id === second);
      if (firstCard.emoji === secondCard.emoji) {
        const newMatched = [...matched, first, second];
        setMatched(newMatched);
        setFlipped([]);
        if (newMatched.length === cards.length) {
          setGameWon(true);
          saveScore(moves + 1);
        }
      } else {
        setTimeout(() => setFlipped([]), 1000);
      }
    }
  };

  const saveScore = async (finalMoves) => {
    if (user) {
      try {
        await base44.entities.GameScore.create({
          game_name: "Memory Match",
          score: Math.max(1000 - finalMoves * 10, 100),
          player_email: user.email,
          player_name: user.full_name,
        });
      } catch (e) { console.error(e); }
    }
  };

  useEffect(() => { initializeGame(); }, []);

  return (
    <div className="max-w-2xl mx-auto">
      <Card className="bg-slate-800/50 border-purple-500/20 backdrop-blur-sm">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="text-white text-2xl">🧠 Memory Match</CardTitle>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-sm text-gray-400">Moves</div>
                <div className="text-2xl font-bold text-blue-400">{moves}</div>
              </div>
              <Button onClick={initializeGame} variant="outline" className="bg-slate-700/50 border-purple-500/30 text-white">
                <RotateCcw className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-4 gap-3">
            {cards.map((card) => (
              <div
                key={card.id}
                onClick={() => handleCardClick(card.id)}
                className={`aspect-square rounded-lg cursor-pointer transition-all duration-300 flex items-center justify-center text-4xl ${
                  flipped.includes(card.id) || matched.includes(card.id)
                    ? "bg-gradient-to-br from-blue-500 to-purple-500 scale-105"
                    : "bg-slate-700 hover:bg-slate-600"
                }`}
              >
                {(flipped.includes(card.id) || matched.includes(card.id)) && card.emoji}
              </div>
            ))}
          </div>

          {gameWon && (
            <div className="fixed inset-0 bg-slate-900/90 flex items-center justify-center z-50">
              <div className="text-center">
                <Trophy className="w-20 h-20 text-yellow-500 mx-auto mb-4" />
                <div className="text-white text-3xl font-bold mb-2">Congratulations!</div>
                <div className="text-blue-400 text-xl mb-4">You won in {moves} moves!</div>
                <div className="text-gray-400 mb-6">Score: {Math.max(1000 - moves * 10, 100)}</div>
                <Button onClick={initializeGame} className="bg-gradient-to-r from-blue-500 to-purple-500">Play Again</Button>
              </div>
            </div>
          )}

          <div className="mt-4 text-center text-gray-400 text-sm">
            🎯 Find all matching pairs • Fewer moves = Higher score!
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
