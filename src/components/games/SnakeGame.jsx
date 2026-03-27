import { useState, useEffect, useCallback, useRef } from "react";
import { audio } from "@/lib/audioManager";
import ScoreSubmit from "../shared/ScoreSubmit";

const GRID = 20, CELL = 20;

export default function SnakeGame({ onClose }) {
  const [snake, setSnake] = useState([{x:10,y:10}]);
  const [food, setFood] = useState({x:15,y:10});
  const [dir, setDir] = useState({x:1,y:0});
  const [score, setScore] = useState(0);
  const [running, setRunning] = useState(false);
  const [dead, setDead] = useState(false);
  const [showSubmit, setShowSubmit] = useState(false);
  const dirRef = useRef(dir);
  dirRef.current = dir;

  const randomFood = useCallback((s) => {
    let f;
    do { f={x:Math.floor(Math.random()*GRID),y:Math.floor(Math.random()*GRID)}; }
    while (s.some(b=>b.x===f.x&&b.y===f.y));
    return f;
  },[]);

  useEffect(()=>{
    const k = e=>{
      const map={'ArrowUp':{x:0,y:-1},'ArrowDown':{x:0,y:1},'ArrowLeft':{x:-1,y:0},'ArrowRight':{x:1,y:0}};
      if(map[e.key]){
        const d=dirRef.current, nd=map[e.key];
        if(nd.x!=-d.x||nd.y!=-d.y) setDir(nd);
      }
    };
    window.addEventListener('keydown',k);
    return ()=>window.removeEventListener('keydown',k);
  },[]);

  useEffect(()=>{
    if(!running||dead) return;
    const t=setInterval(()=>{
      setSnake(s=>{
        const head={x:s[0].x+dirRef.current.x,y:s[0].y+dirRef.current.y};
        if(head.x<0||head.x>=GRID||head.y<0||head.y>=GRID||s.some(b=>b.x===head.x&&b.y===head.y)){
          audio.playDie(); audio.stopMusic(); setDead(true); setRunning(false); setShowSubmit(true); return s;
        }
        const ate=head.x===food.x&&head.y===food.y;
        const ns=ate?[head,...s]:[head,...s.slice(0,-1)];
        if(ate){ audio.playEat(); setScore(sc=>{ const nsc=sc+10; if(nsc%50===0)audio.playLevelUp(); return nsc; }); setFood(randomFood(ns)); }
        return ns;
      });
    },150);
    return ()=>clearInterval(t);
  },[running,dead,food,randomFood]);

  const start=()=>{
    setSnake([{x:10,y:10}]); setFood({x:15,y:10}); setDir({x:1,y:0});
    setScore(0); setDead(false); setShowSubmit(false); setRunning(true);
    audio.playSnakeMusic();
  };

  return (
    <div className="flex flex-col items-center gap-4">
      {showSubmit&&<ScoreSubmit game="Snake Classic" score={score} onClose={()=>setShowSubmit(false)}/>}
      <div className="flex gap-4 text-white">
        <span className="bg-gray-800 px-4 py-1 rounded-lg">Score: <b className="text-green-400">{score}</b></span>
      </div>
      <div style={{display:'grid',gridTemplateColumns:`repeat(${GRID},${CELL}px)`,border:'2px solid #a855f7',borderRadius:8,overflow:'hidden'}}>
        {Array.from({length:GRID*GRID},(_,i)=>{
          const x=i%GRID,y=Math.floor(i/GRID);
          const isHead=snake[0]?.x===x&&snake[0]?.y===y;
          const isBody=snake.slice(1).some(b=>b.x===x&&b.y===y);
          const isFood=food.x===x&&food.y===y;
          return <div key={i} style={{width:CELL,height:CELL,background:isHead?'#22c55e':isBody?'#16a34a':isFood?'#ef4444':'#1a1a2e',borderRadius:isHead?4:0,transition:'background 0.05s'}} />;
        })}
      </div>
      {!running&&!dead&&<button onClick={start} className="bg-green-600 hover:bg-green-700 text-white font-bold px-8 py-3 rounded-xl">▶ Play Now</button>}
      {dead&&!showSubmit&&<button onClick={start} className="bg-green-600 hover:bg-green-700 text-white font-bold px-8 py-3 rounded-xl">🔄 Play Again</button>}
      <p className="text-gray-500 text-xs">Arrow keys to move</p>
    </div>
  );
}
