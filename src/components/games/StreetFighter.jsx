import { useEffect, useRef, useState } from "react";
import { playPunch, playBlock, playKO, playRoundStart, playFightMusic } from "@/lib/fightAudio";
import { audio } from "@/lib/audioManager";
import ScoreSubmit from "../shared/ScoreSubmit";
import ModeSelect from "../shared/ModeSelect";

const W=700,H=420,GROUND=340,GRAVITY=0.7,JUMP=-14;

function mkFighter(x,dir,color,name){
  return {x,y:GROUND,vx:0,vy:0,hp:100,blocking:false,attacking:0,
    attackCooldown:0,stunned:0,onGround:true,dir,color,name,
    special:0,specialCooldown:0,combo:0,comboTimer:0,lastHit:0};
}

function overlap(a,b){
  return Math.abs(a.x-b.x)<60&&Math.abs(a.y-b.y)<60;
}

export default function StreetFighter({onClose}){
  const canvasRef=useRef();
  const state=useRef(null);
  const [mode,setMode]=useState(null);
  const [phase,setPhase]=useState('select');
  const [ui,setUi]=useState({hp1:100,hp2:100,round:1,timer:60,combo1:0,combo2:0});
  const [ko,setKo]=useState('');
  const [showSubmit,setShowSubmit]=useState(false);
  const [finalScore,setFinalScore]=useState(0);
  const rafRef=useRef();
  const frameRef=useRef(0);

  const startMatch=(m)=>{
    setMode(m);
    const st={
      p1:mkFighter(150,1,'#a855f7','P1'),
      p2:mkFighter(550,-1,'#f97316',m==='cpu'?'CPU':'P2'),
      round:1,timer:60*60,running:true,mode:m,
      roundOver:false,wins:{p1:0,p2:0}
    };
    state.current=st;
    setPhase('fight');
    playRoundStart();
    playFightMusic();
    frameRef.current=requestAnimationFrame(loop);
  };

  const loop=()=>{
    const st=state.current;
    if(!st||!st.running){return;}
    frameRef.current=requestAnimationFrame(loop);
    const keys=keysRef.current;
    const p1=st.p1,p2=st.p2;

    // P1 controls: WASD + F attack + G block
    if(!p1.stunned){
      if(keys['a']){p1.x=Math.max(40,p1.x-4);p1.dir=-1;}
      if(keys['d']){p1.x=Math.min(W-40,p1.x+4);p1.dir=1;}
      if(keys['w']&&p1.onGround){p1.vy=JUMP;p1.onGround=false;}
      p1.blocking=!!keys['s'];
      if(keys['f']&&p1.attackCooldown<=0){
        p1.attacking=12;p1.attackCooldown=20;p1.combo++;p1.comboTimer=40;
        if(overlap(p1,p2)){
          const dmg=p1.blocking?0:p1.combo>=3?20:10;
          if(p2.blocking){playBlock();p2.hp=Math.max(0,p2.hp-2);}
          else{playPunch();p2.hp=Math.max(0,p2.hp-dmg);p2.stunned=10;p2.vx=(p2.x>p1.x?1:-1)*3;}
        }
      }
      // Special: double-tap or G key
      if(keys['g']&&p1.specialCooldown<=0){
        p1.specialCooldown=120;p1.attacking=20;
        if(Math.abs(p1.x-p2.x)<120){
          const dmg=p1.blocking?0:25;
          if(!p2.blocking){playPunch();playPunch();p2.hp=Math.max(0,p2.hp-dmg);p2.stunned=20;p2.vx=(p2.x>p1.x?3:-3);}
        }
        audio.playLevelUp();
      }
    }

    // P2 / CPU
    if(st.mode==='2p'&&!p2.stunned){
      if(keys['ArrowLeft']){p2.x=Math.max(40,p2.x-4);p2.dir=-1;}
      if(keys['ArrowRight']){p2.x=Math.min(W-40,p2.x+4);p2.dir=1;}
      if(keys['ArrowUp']&&p2.onGround){p2.vy=JUMP;p2.onGround=false;}
      p2.blocking=!!keys['ArrowDown'];
      if(keys['k']&&p2.attackCooldown<=0){
        p2.attacking=12;p2.attackCooldown=20;p2.combo++;p2.comboTimer=40;
        if(overlap(p2,p1)){
          if(p1.blocking){playBlock();p1.hp=Math.max(0,p1.hp-2);}
          else{playPunch();p1.hp=Math.max(0,p1.hp-10);p1.stunned=10;}
        }
      }
      if(keys['l']&&p2.specialCooldown<=0){
        p2.specialCooldown=120;
        if(Math.abs(p1.x-p2.x)<120&&!p1.blocking){
          playPunch();playPunch();p1.hp=Math.max(0,p1.hp-25);p1.stunned=20;
        }
        audio.playLevelUp();
      }
    } else if(st.mode==='cpu'&&!p2.stunned){
      // AI logic
      const dist=p2.x-p1.x;
      if(Math.abs(dist)>80){p2.x+=dist>0?-2.5:2.5;}
      p2.dir=dist>0?-1:1;
      if(Math.abs(dist)<70&&p2.attackCooldown<=0&&Math.random()<0.06){
        p2.attacking=12;p2.attackCooldown=25;
        if(overlap(p2,p1)&&!p1.blocking){playPunch();p1.hp=Math.max(0,p1.hp-8);p1.stunned=8;}
      }
      if(p2.specialCooldown<=0&&Math.abs(dist)<90&&Math.random()<0.01){
        p2.specialCooldown=120;
        if(!p1.blocking){playPunch();p1.hp=Math.max(0,p1.hp-20);p1.stunned=20;}
      }
      p2.blocking=Math.random()<0.15&&p1.attacking>0;
      if(Math.random()<0.005&&p2.onGround){p2.vy=JUMP;p2.onGround=false;}
    }

    // Physics
    [p1,p2].forEach(p=>{
      p.vy+=GRAVITY; p.y+=p.vy;
      if(p.y>=GROUND){p.y=GROUND;p.vy=0;p.onGround=true;}
      p.x+=p.vx; p.vx*=0.85;
      p.x=Math.max(40,Math.min(W-40,p.x));
      if(p.attacking>0)p.attacking--;
      if(p.attackCooldown>0)p.attackCooldown--;
      if(p.stunned>0)p.stunned--;
      if(p.specialCooldown>0)p.specialCooldown--;
      if(p.comboTimer>0){p.comboTimer--;} else {p.combo=0;}
    });

    // Timer
    st.timer--;
    const secs=Math.ceil(st.timer/60);

    // Round over?
    if((p1.hp<=0||p2.hp<=0||st.timer<=0)&&!st.roundOver){
      st.roundOver=true;
      const winner=p1.hp<=p2.hp?'p2':'p1';
      st.wins[winner]++;
      playKO();
      const msg=p1.hp<=0?'🟠 P2/CPU Wins!':'🟣 P1 Wins!';
      if(st.timer<=0&&p1.hp===p2.hp) setKo("⏱ Draw!");
      else setKo(`KO! ${msg}`);
      setTimeout(()=>{
        if(st.wins.p1>=2||st.wins.p2>=2){
          st.running=false;
          const sc=Math.round(p1.hp*10+(st.timer/60)*20);
          setFinalScore(sc);
          setShowSubmit(true);
          audio.stopMusic();
        } else {
          st.p1=mkFighter(150,1,'#a855f7','P1');
          st.p2=mkFighter(550,-1,'#f97316',m==='cpu'?'CPU':'P2');
          st.timer=60*60; st.round++; st.roundOver=false;
          setKo('');
          playRoundStart();
          playFightMusic();
        }
      },2500);
    }

    setUi({hp1:p1.hp,hp2:p2.hp,round:st.round,timer:secs,combo1:p1.combo,combo2:p2.combo});
    draw();
  };

  const keysRef=useRef({});
  useEffect(()=>{
    const d=e=>{keysRef.current[e.key]=true;};
    const u=e=>{keysRef.current[e.key]=false;};
    window.addEventListener('keydown',d);
    window.addEventListener('keyup',u);
    return()=>{window.removeEventListener('keydown',d);window.removeEventListener('keyup',u);cancelAnimationFrame(frameRef.current);audio.stopMusic();};
  },[]);

  const draw=()=>{
    const canvas=canvasRef.current; if(!canvas)return;
    const ctx=canvas.getContext('2d');
    const st=state.current; if(!st)return;
    const p1=st.p1,p2=st.p2;
    // Background
    ctx.fillStyle='#1a0a2e'; ctx.fillRect(0,0,W,H);
    // Floor
    const grad=ctx.createLinearGradient(0,GROUND,0,H);
    grad.addColorStop(0,'#2d1b4e'); grad.addColorStop(1,'#0a0a1a');
    ctx.fillStyle=grad; ctx.fillRect(0,GROUND,W,H-GROUND);
    // Crowd (dots)
    ctx.fillStyle='rgba(168,85,247,0.15)';
    for(let i=0;i<30;i++) ctx.fillRect(i*24,H-20,8,16);

    // Draw fighter
    const drawF=(p)=>{
      const x=p.x,y=p.y,d=p.dir;
      // Shadow
      ctx.fillStyle='rgba(0,0,0,0.3)';
      ctx.beginPath(); ctx.ellipse(x,GROUND+5,25,8,0,0,Math.PI*2); ctx.fill();
      // Body
      ctx.fillStyle=p.blocking?'#6b7280':p.color;
      // Legs
      const legOff=p.attacking>0?15:8;
      ctx.fillRect(x-12,y-20,10,25);
      ctx.fillRect(x+2,y-20,10,25);
      // Torso
      ctx.fillRect(x-18,y-60,36,42);
      // Head
      ctx.beginPath(); ctx.arc(x,y-75,18,0,Math.PI*2);
      ctx.fillStyle=p.color; ctx.fill();
      // Eyes
      ctx.fillStyle='#fff';
      ctx.fillRect(x+d*4,y-80,6,4);
      ctx.fillStyle='#000';
      ctx.fillRect(x+d*6,y-79,3,3);
      // Arm attack
      if(p.attacking>0){
        ctx.strokeStyle='#fff'; ctx.lineWidth=6;
        ctx.beginPath();
        ctx.moveTo(x+d*10,y-50);
        ctx.lineTo(x+d*55,y-45+(p.attacking%3)*5);
        ctx.stroke();
        // Fist
        ctx.fillStyle='#fde68a';
        ctx.beginPath(); ctx.arc(x+d*58,y-44,8,0,Math.PI*2); ctx.fill();
        // Impact flash
        ctx.fillStyle='rgba(255,220,0,0.6)';
        ctx.beginPath(); ctx.arc(x+d*62,y-44,14,0,Math.PI*2); ctx.fill();
      } else {
        // Idle arms
        ctx.fillStyle=p.color;
        ctx.fillRect(x-28,y-58,10,28);
        ctx.fillRect(x+18,y-58,10,28);
      }
      // Special charge glow
      if(p.specialCooldown<=0){
        ctx.strokeStyle='rgba(255,215,0,0.6)'; ctx.lineWidth=3;
        ctx.beginPath(); ctx.arc(x,y-40,30,0,Math.PI*2); ctx.stroke();
      }
      // Name
      ctx.fillStyle='#fff'; ctx.font='bold 12px monospace'; ctx.textAlign='center';
      ctx.fillText(p.name,x,y-96);
    };
    drawF(p1); drawF(p2);
  };

  if(phase==='select') return <ModeSelect onSelect={m=>{startMatch(m);}}/>;

  return(
    <div className="flex flex-col items-center gap-3">
      {showSubmit&&<ScoreSubmit game="Street Fighter" score={finalScore} onClose={()=>setShowSubmit(false)}/>}
      {/* HUD */}
      <div className="flex items-center gap-3 w-full max-w-2xl">
        <div className="flex-1">
          <div className="text-purple-300 text-xs font-bold mb-1">P1 {ui.combo1>=2&&<span className="text-yellow-400">🔥{ui.combo1}x COMBO!</span>}</div>
          <div className="h-5 bg-gray-700 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-purple-600 to-purple-400 rounded-full transition-all" style={{width:`${ui.hp1}%`}}/>
          </div>
        </div>
        <div className="text-center">
          <div className="text-white font-bold text-sm">R{ui.round}</div>
          <div className={`font-bold text-lg ${ui.timer<=10?'text-red-400':'text-yellow-400'}`}>{ui.timer}</div>
        </div>
        <div className="flex-1">
          <div className="text-orange-300 text-xs font-bold mb-1 text-right">{mode==='cpu'?'CPU':'P2'} {ui.combo2>=2&&<span className="text-yellow-400">{ui.combo2}x COMBO! 🔥</span>}</div>
          <div className="h-5 bg-gray-700 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-orange-400 to-orange-600 rounded-full transition-all ml-auto" style={{width:`${ui.hp2}%`}}/>
          </div>
        </div>
      </div>
      {ko&&<div className="text-yellow-400 font-black text-3xl animate-bounce">{ko}</div>}
      <canvas ref={canvasRef} width={W} height={H} className="rounded-xl border-2 border-purple-500"/>
      <div className="grid grid-cols-2 gap-4 text-xs text-gray-400 w-full max-w-2xl">
        <div className="bg-gray-800/60 rounded-lg p-2 text-center">
          <p className="text-purple-300 font-bold">P1</p>
          <p>A/D Move • W Jump • S Block</p>
          <p><b className="text-yellow-400">F</b> Punch • <b className="text-red-400">G</b> Special</p>
        </div>
        <div className="bg-gray-800/60 rounded-lg p-2 text-center">
          <p className="text-orange-300 font-bold">{mode==='cpu'?'CPU (AI)':'P2'}</p>
          {mode==='2p'?<><p>←/→ Move • ↑ Jump • ↓ Block</p><p><b className="text-yellow-400">K</b> Punch • <b className="text-red-400">L</b> Special</p></>:<p className="text-gray-500 italic">Watch out for combos!</p>}
        </div>
      </div>
    </div>
  );
}
