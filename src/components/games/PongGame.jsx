import { useEffect, useRef, useState } from "react";
import { audio } from "@/lib/audioManager";
import ScoreSubmit from "../shared/ScoreSubmit";

const W=600, H=400, PAD_H=80, PAD_W=12, BALL_R=8, PAD_SPEED=5;

export default function PongGame({ onClose }) {
  const canvasRef = useRef();
  const state = useRef({
    ball:{x:W/2,y:H/2,vx:4,vy:3},
    p1:{y:H/2-PAD_H/2},
    p2:{y:H/2-PAD_H/2},
    score:{p1:0,p2:0},
    keys:{},
    running:false,
    gameOver:false,
  });
  const [score, setScore] = useState({p1:0,p2:0});
  const [started, setStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [winner, setWinner] = useState('');
  const [showSubmit, setShowSubmit] = useState(false);
  const rafRef = useRef();

  useEffect(() => {
    const down = e => { state.current.keys[e.key]=true; };
    const up = e => { state.current.keys[e.key]=false; };
    window.addEventListener('keydown',down);
    window.addEventListener('keyup',up);
    return () => { window.removeEventListener('keydown',down); window.removeEventListener('keyup',up); };
  }, []);

  const startGame = () => {
    const s = state.current;
    s.ball={x:W/2,y:H/2,vx:4,vy:3};
    s.p1={y:H/2-PAD_H/2}; s.p2={y:H/2-PAD_H/2};
    s.score={p1:0,p2:0}; s.running=true; s.gameOver=false;
    setScore({p1:0,p2:0}); setGameOver(false); setWinner(''); setShowSubmit(false);
    setStarted(true);
    audio.playPongMusic();
    loop();
  };

  const loop = () => {
    const s = state.current;
    if (!s.running) return;
    const b = s.ball;
    // Move paddles
    if (s.keys['w']||s.keys['W']) s.p1.y = Math.max(0, s.p1.y-PAD_SPEED);
    if (s.keys['s']||s.keys['S']) s.p1.y = Math.min(H-PAD_H, s.p1.y+PAD_SPEED);
    // AI for p2
    const target = b.y - PAD_H/2;
    s.p2.y += (target - s.p2.y) * 0.08;
    s.p2.y = Math.max(0, Math.min(H-PAD_H, s.p2.y));
    // Move ball
    b.x += b.vx; b.y += b.vy;
    // Wall bounce
    if (b.y-BALL_R<0||b.y+BALL_R>H) { b.vy*=-1; audio.playBounce(); }
    // Paddle collide p1
    if (b.x-BALL_R<PAD_W+20 && b.y>s.p1.y && b.y<s.p1.y+PAD_H && b.vx<0) {
      b.vx*=-1.05; b.vy += (b.y-(s.p1.y+PAD_H/2))*0.1; audio.playBounce(); audio.playScore();
    }
    // Paddle collide p2
    if (b.x+BALL_R>W-PAD_W-20 && b.y>s.p2.y && b.y<s.p2.y+PAD_H && b.vx>0) {
      b.vx*=-1.05; b.vy += (b.y-(s.p2.y+PAD_H/2))*0.1; audio.playBounce(); audio.playScore();
    }
    // Cap speed
    const spd = Math.sqrt(b.vx**2+b.vy**2);
    if (spd>12) { b.vx=b.vx/spd*12; b.vy=b.vy/spd*12; }
    // Score
    if (b.x<0) { s.score.p2++; audio.playDie(); reset(s); }
    if (b.x>W) { s.score.p1++; audio.playEat(); reset(s); }
    setScore({...s.score});
    if (s.score.p1>=7||s.score.p2>=7) {
      s.running=false; s.gameOver=true;
      const w = s.score.p1>=7?'You Win! 🎉':'CPU Wins 🤖';
      setWinner(w); setGameOver(true); setShowSubmit(true);
      audio.stopMusic(); audio.playWin();
      draw(); return;
    }
    draw();
    rafRef.current = requestAnimationFrame(loop);
  };

  const reset = (s) => {
    s.ball={x:W/2,y:H/2,vx:(Math.random()>0.5?1:-1)*4,vy:(Math.random()-0.5)*6};
  };

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const s = state.current;
    ctx.fillStyle='#0f0f1a'; ctx.fillRect(0,0,W,H);
    // Center line
    ctx.setLineDash([10,10]); ctx.strokeStyle='#333'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(W/2,0); ctx.lineTo(W/2,H); ctx.stroke();
    ctx.setLineDash([]);
    // Paddles
    ctx.fillStyle='#a855f7'; ctx.beginPath();
    ctx.roundRect(20,s.p1.y,PAD_W,PAD_H,4); ctx.fill();
    ctx.fillStyle='#f97316'; ctx.beginPath();
    ctx.roundRect(W-20-PAD_W,s.p2.y,PAD_W,PAD_H,4); ctx.fill();
    // Ball
    ctx.fillStyle='#fff';
    ctx.beginPath(); ctx.arc(s.ball.x,s.ball.y,BALL_R,0,Math.PI*2); ctx.fill();
    // Score
    ctx.fillStyle='#fff'; ctx.font='bold 40px monospace';
    ctx.textAlign='center';
    ctx.fillText(s.score.p1,W/4,50);
    ctx.fillText(s.score.p2,3*W/4,50);
  };

  useEffect(()=>{ if(started) { rafRef.current=requestAnimationFrame(loop); } return ()=>cancelAnimationFrame(rafRef.current); },[started]);

  return (
    <div className="flex flex-col items-center gap-4">
      {showSubmit && <ScoreSubmit game="Pong" score={score.p1*100} onClose={()=>setShowSubmit(false)} />}
      <div className="flex gap-8 text-white mb-2">
        <span className="text-purple-400 font-bold">YOU (W/S keys)</span>
        <span className="text-orange-400 font-bold">CPU 🤖</span>
      </div>
      <canvas ref={canvasRef} width={W} height={H} className="rounded-xl border-2 border-purple-500" />
      {gameOver && !showSubmit && <p className="text-yellow-400 font-bold text-2xl">{winner}</p>}
      {!started && (
        <button onClick={startGame} className="bg-purple-600 hover:bg-purple-700 text-white font-bold px-8 py-3 rounded-xl">▶ Start Pong</button>
      )}
      {gameOver && !showSubmit && (
        <button onClick={startGame} className="bg-purple-600 hover:bg-purple-700 text-white font-bold px-8 py-3 rounded-xl">🔄 Play Again</button>
      )}
      <p className="text-gray-500 text-xs">First to 7 points wins! &nbsp;|&nbsp; W/S to move your paddle</p>
    </div>
  );
}
