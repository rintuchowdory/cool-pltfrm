import { useState, useEffect } from "react";

const STORAGE_KEY = "coolpltfrm_leaderboard";

export function saveScore(game, name, score) {
  const all = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  if (!all[game]) all[game] = [];
  all[game].push({ name, score, date: new Date().toLocaleDateString() });
  all[game].sort((a, b) => b.score - a.score);
  all[game] = all[game].slice(0, 10); // top 10
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
}

export function getScores(game) {
  const all = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  return all[game] || [];
}

export default function Leaderboard({ game }) {
  const [scores, setScores] = useState([]);
  const [tab, setTab] = useState(game || "Snake Classic");

  const games = ["Snake Classic", "Space Shooter", "Memory Match", "Tetris", "Pong"];

  useEffect(() => {
    setScores(getScores(tab));
  }, [tab]);

  const medals = ["🥇", "🥈", "🥉"];

  return (
    <div className="bg-gray-800/60 rounded-2xl p-6 border border-purple-500/30">
      <h2 className="text-white font-bold text-xl mb-4 flex items-center gap-2">
        🏆 Global Leaderboard
      </h2>
      <div className="flex gap-2 mb-4 flex-wrap">
        {games.map(g => (
          <button key={g} onClick={() => { setTab(g); setScores(getScores(g)); }}
            className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${tab===g ? 'bg-purple-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}>
            {g}
          </button>
        ))}
      </div>
      {scores.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <div className="text-4xl mb-2">🎮</div>
          <p>No scores yet. Play a game!</p>
        </div>
      ) : (
        <div className="space-y-2">
          {scores.map((s, i) => (
            <div key={i} className={`flex items-center justify-between p-3 rounded-xl ${i===0?'bg-yellow-500/20 border border-yellow-500/40':i===1?'bg-gray-400/20':i===2?'bg-orange-500/20':'bg-gray-700/40'}`}>
              <div className="flex items-center gap-3">
                <span className="text-xl">{medals[i] || `#${i+1}`}</span>
                <span className="text-white font-semibold">{s.name}</span>
              </div>
              <div className="text-right">
                <div className="text-purple-300 font-bold">{s.score.toLocaleString()}</div>
                <div className="text-gray-500 text-xs">{s.date}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
