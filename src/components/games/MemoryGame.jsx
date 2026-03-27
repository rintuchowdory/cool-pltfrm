import { useState, useEffect } from "react";
import { audio } from "@/lib/audioManager";
import ScoreSubmit from "../shared/ScoreSubmit";

const EMOJIS = ['🎮','🚀','🎯','🏆','⚡','🎲','🔥','💎'];
const CARDS = [...EMOJIS,...EMOJIS].map((e,i)=>({id:i,emoji:e,matched:false,flipped:false}));

function shuffle(a){return [...a].sort(()=>Math.random()-0.5);}

export default function MemoryGame({ onClose }) {
  const [cards, setCards] = useState(shuffle(CARDS));
  const [flipped, setFlipped] = useState([]);
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);
  const [showSubmit, setShowSubmit] = useState(false);
  const [started, setStarted] = useState(false);

  useEffect(()=>{
    if(flipped.length===2){
      const [a,b]=flipped;
      if(cards[a].emoji===cards[b].emoji){
        audio.playMatch();
        setCards(c=>c.map((card,i)=>i===a||i===b?{...card,matched:true}:card));
        setFlipped([]);
      } else {
        setTimeout(()=>{
          setCards(c=>c.map((card,i)=>i===a||i===b?{...card,flipped:false}:card));
          setFlipped([]);
        },1000);
      }
      setMoves(m=>m+1);
    }
  },[flipped]);

  useEffect(()=>{
    if(started&&cards.every(c=>c.matched)){
      audio.playWin(); audio.stopMusic();
      setWon(true); setShowSubmit(true);
    }
  },[cards,started]);

  const flip=(i)=>{
    if(flipped.length===2||cards[i].flipped||cards[i].matched) return;
    audio.playCardFlip();
    setCards(c=>c.map((card,idx)=>idx===i?{...card,flipped:true}:card));
    setFlipped(f=>[...f,i]);
  };

  const start=()=>{
    setCards(shuffle(CARDS.map(c=>({...c,matched:false,flipped:false}))));
    setFlipped([]); setMoves(0); setWon(false); setShowSubmit(false); setStarted(true);
    audio.playMemoryMusic();
  };

  const score = Math.max(0, 1000 - moves*20);

  return (
    <div className="flex flex-col items-center gap-4">
      {showSubmit&&<ScoreSubmit game="Memory Match" score={score} onClose={()=>setShowSubmit(false)}/>}
      <div className="flex gap-4 text-white">
        <span className="bg-gray-800 px-4 py-1 rounded-lg">Moves: <b className="text-blue-400">{moves}</b></span>
        {won&&<span className="bg-yellow-500/20 px-4 py-1 rounded-lg text-yellow-400 font-bold">🎉 You won!</span>}
      </div>
      <div className="grid grid-cols-4 gap-3">
        {cards.map((card,i)=>(
          <button key={card.id} onClick={()=>flip(i)}
            className={`w-16 h-16 rounded-xl text-3xl flex items-center justify-center transition-all duration-300 border-2 ${card.matched?'bg-green-600/30 border-green-500':'border-purple-500/30'} ${card.flipped||card.matched?'bg-purple-600/30':'bg-gray-800 hover:bg-gray-700'}`}>
            {card.flipped||card.matched ? card.emoji : '❓'}
          </button>
        ))}
      </div>
      {!started&&<button onClick={start} className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-8 py-3 rounded-xl">▶ Play Now</button>}
      {won&&!showSubmit&&<button onClick={start} className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-8 py-3 rounded-xl">🔄 Play Again</button>}
    </div>
  );
}
