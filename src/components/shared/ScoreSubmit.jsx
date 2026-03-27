import { useState } from "react";
import { saveScore } from "./Leaderboard";
import { audio } from "@/lib/audioManager";

export default function ScoreSubmit({ game, score, onClose }) {
  const [name, setName] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = () => {
    if (!name.trim()) return;
    saveScore(game, name.trim(), score);
    audio.playWin();
    setSubmitted(true);
    setTimeout(onClose, 2000);
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div className="bg-gray-900 border border-purple-500 rounded-2xl p-8 w-80 text-center shadow-2xl">
        {submitted ? (
          <>
            <div className="text-5xl mb-3">🏆</div>
            <p className="text-yellow-400 font-bold text-xl">Score Saved!</p>
            <p className="text-gray-400 mt-1">Check the leaderboard!</p>
          </>
        ) : (
          <>
            <div className="text-5xl mb-3">🎮</div>
            <h2 className="text-white font-bold text-xl mb-1">Game Over!</h2>
            <p className="text-purple-300 text-2xl font-bold mb-4">{score.toLocaleString()} pts</p>
            <input
              className="w-full bg-gray-800 text-white border border-purple-500 rounded-xl px-4 py-2 mb-4 text-center focus:outline-none focus:border-purple-400"
              placeholder="Enter your name"
              value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSubmit()}
              maxLength={16}
            />
            <div className="flex gap-2">
              <button onClick={onClose} className="flex-1 py-2 rounded-xl bg-gray-700 text-gray-300 hover:bg-gray-600 font-bold">Skip</button>
              <button onClick={handleSubmit} className="flex-1 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold">Save 🏆</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
