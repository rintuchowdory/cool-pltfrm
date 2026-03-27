import { useEffect, useRef, useState } from "react";
import { playPunch, playBlock, playKO, playRoundStart, playWrestleMusic } from "@/lib/fightAudio";
import { audio } from "@/lib/audioManager";
import ScoreSubmit from "../shared/ScoreSubmit";
import ModeSelect from "../shared/ModeSelect";

const W=700,H=420,RING_L=80,RING_R=620,RING_Y=340,GRAVITY=0.7,JUMP=-13;
const RING_W=RING_R-RING_L;

function mkWrestler(x,dir,color,name,emoji){
  return {x,y:RING_Y,vy:0,hp:100,onGround:true,dir,color,name,emoji,
    grappling:0,grappleCd:0,slamming:0,charging:0,chargeCd:0,
    grabbed:false,grabber:null,stunned:0,wins:0};
}

export default function Wrestling({onClose}){
  const canvasRef=useRef();
  const state=useRef(null);
  const keysRef=useRef({});
  const [mode,setMode]=useState(null);
  const [phase,setPhase]=useState('select');
  const [ui,setUi]=useState({hp1:100,hp2:100,round:1,wins1:0,wins2:0});
  const [ko,setKo]=useState('');
  const [msg,setMsg]=useState('');
  const [showSubmit,setShowSubmit]=useState(false);
  const [finalScore,setFinalScore]=useState(0);
  const rafRef=useRef();

  useEffect(()=>{
    const d=e=>{keysRef.current[e.key]=true;};
    const u=e=>{keysRef.current[e.key]=false;};
    window.addEventListener('keydown',d);
    window.addEventListener('keyup',u);
    return()=>{window.removeEventListener('keydown',d);window.removeEventListener('keyup',u);cancelAnimationFrame(rafRef.current);audio.stopMusic();};
  },[]);

  const startMatch=(m)=>{
    setMode(m);
    const st={
      p1:mkWrestler(200,1,'#a855f7','Crusher','💪'),
      p2:mkWrestler(500,-1,'#f97316',m==='cpu'?'Ironclad':'Smasher','🦾'),
      running:true,mode:m,frame:0,round:1,wins:{p1:0,p2:0},roundOver:false
    };
    state.current=st;
    setPhase('fight');
    playRoundStart();
    playWrestleMusic();
    rafRef.current=requestAnimationFrame(loop);
  };

  const loop=()=>{
    const st=state.current;
    if(!st||!st.running) return;
    rafRef.current=requestAnimationFrame(loop);
    st.frame++;
    const keys=keysRef.current;
    const p1=st.p1,p2=st.p2;

    const handleP=(p,other,left,right,up,grab,charge)=>{
      if(p.stunned>0){p.stunned--;return;}
      if(p.grabbed) return; // controlled by grabber
      const spd=p.charging>0?8:4;
      if(keys[left]){p.x=Math.max(RING_L,p.x-spd);p.dir=-1;}
      if(keys[right]){p.x=Math.min(RING_R,p.x+spd);p.dir=1;}
      if(keys[up]&&p.onGround){p.vy=JUMP;p.onGround=false;}

      // Grab/Grapple
      if(keys[grab]&&p.grappleCd<=0){
        const dist=Math.abs(p.x-other.x);
        if(dist<80&&!other.grabbed){
          p.grappling=30;p.grappleCd=60;
          other.grabbed=true;other.grabber=p;
          playPunch();
          setMsg(p.name+' grabs '+other.name+'!');
          setTimeout(()=>setMsg(''),1500);
        }
      }
      // While grappling - slam
      if(p.grappling>0){
        p.grappling--;
        if(other.grabbed&&other.grabber===p){
          other.x=p.x+p.dir*50;
          other.y=RING_Y-20+Math.sin(st.frame*0.3)*10;
        }
        if(p.grappling===0&&other.grabbed&&other.grabber===p){
          // SLAM
          other.grabbed=false;other.grabber=null;
          other.vy=-8;other.vx=p.dir*6;
          other.hp=Math.max(0,other.hp-20);
          other.stunned=25;
          playPunch();playPunch();
          setMsg('💥 BODY SLAM!');
          setTimeout(()=>setMsg(''),1500);
        }
      } else if(other.grabbed&&other.grabber===p){
        other.grabbed=false;other.grabber=null;
      }

      // Charge tackle
      if(keys[charge]&&p.chargeCd<=0&&p.onGround){
        p.charging=18;p.chargeCd=80;
        const dist=Math.abs(p.x-other.x);
        if(dist<120&&!other.grabbed){
          other.hp=Math.max(0,other.hp-15);
          other.vy=-6;other.vx=p.dir*8;
          other.stunned=15;
          playPunch();
          setMsg('🚂 TACKLE!');
          setTimeout(()=>setMsg(''),1200);
        }
      }
      if(p.charging>0)p.charging--;
      if(p.grappleCd>0)p.grappleCd--;
      if(p.chargeCd>0)p.chargeCd--;
    };

    handleP(p1,p2,'a','d','w','f','e');
    if(st.mode==='2p') handleP(p2,p1,'ArrowLeft','ArrowRight','ArrowUp','k','i');
    else {
      // CPU AI
      if(!p2.grabbed&&p2.stunned<=0){
        const dist=p2.x-p1.x,absDist=Math.abs(dist);
        p2.dir=dist>0?-1:1;
        if(absDist>90) p2.x+=p2.dir*-3.5;
        // Grab
        if(absDist<80&&p2.grappleCd<=0&&Math.random()<0.06){
          p2.grappling=30;p2.grappleCd=60;p1.grabbed=true;p1.grabber=p2;
          playPunch();
          setMsg('CPU grabs you!');
          setTimeout(()=>setMsg(''),1500);
        }
        if(p2.grappling>0){
          p2.grappling--;
          if(p1.grabbed&&p1.grabber===p2){p1.x=p2.x+p2.dir*50;p1.y=RING_Y-20;}
          if(p2.grappling===0&&p1.grabbed&&p1.grabber===p2){
            p1.grabbed=false;p1.grabber=null;
            p1.vy=-8;p1.vx=p2.dir*6;p1.hp=Math.max(0,p1.hp-20);p1.stunned=25;
            playPunch();playPunch();
          }
        }
        if(absDist<120&&p2.chargeCd<=0&&Math.random()<0.02){
          p2.charging=18;p2.chargeCd=80;
          p1.hp=Math.max(0,p1.hp-12);p1.vy=-5;p1.vx=p2.dir*7;p1.stunned=12;
          playPunch();
        }
        if(p2.charging>0)p2.charging--;
        if(p2.grappleCd>0)p2.grappleCd--;
        if(p2.chargeCd>0)p2.chargeCd--;
        if(Math.random()<0.005&&p2.onGround){p2.vy=JUMP;p2.onGround=false;}
      }
    }

    // Physics
    [p1,p2].forEach(p=>{
      if(p.grabbed) return;
      p.vy+=GRAVITY; p.y+=p.vy;
      if(p.y>=RING_Y){p.y=RING_Y;p.vy=0;p.onGround=true;} else p.onGround=false;
      if(p.vx){p.x+=p.vx;p.vx*=0.85;}
    });

    // Ring-out check
    const checkRingOut=(p,other,name)=>{
      if(p.x<RING_L-30||p.x>RING_R+30){
        other.hp=Math.max(0,other.hp); // other wins
        p.hp=0;
        playKO();
        setKo(`📤 ${name} falls out of the ring!`);
      }
    };
    checkRingOut(p1,p2,'P1');
    checkRingOut(p2,p1,mode==='cpu'?'CPU':'P2');

    // HP depleted
    if((p1.hp<=0||p2.hp<=0)&&!st.roundOver){
      st.roundOver=true;
      const winner=p1.hp<=0?'p2':'p1';
      st.wins[winner]++;
      playKO();
      if(!ko) setKo(p1.hp<=0?`🏆 ${mode==='cpu'?'CPU':'P2'} Wins!`:'🏆 P1 Wins!');
      setTimeout(()=>{
        if(st.wins.p1>=2||st.wins.p2>=2){
          st.running=false;
          const sc=Math.round(p1.hp*12);
          setFinalScore(sc);audio.stopMusic();setShowSubmit(true);
        } else {
          st.p1=mkWrestler(200,1,'#a855f7','Crusher','💪');
          st.p2=mkWrestler(500,-1,'#f97316',mode==='cpu'?'Ironclad':'Smasher','🦾');
          st.round++;st.roundOver=false;setKo('');
          playRoundStart();playWrestleMusic();
        }
      },2500);
    }
    setUi({hp1:p1.hp,hp2:p2.hp,round:st.round,wins1:st.wins.p1,wins2:st.wins.p2});
    draw();
  };

  const draw=()=>{
    const canvas=canvasRef.current; if(!canvas)return;
    const ctx=canvas.getContext('2d');
    const st=state.current; if(!st)return;
    const p1=st.p1,p2=st.p2;
    // Arena BG
    ctx.fillStyle='#1a0505'; ctx.fillRect(0,0,W,H);
    // Crowd rows
    const crowdColors=['#7f1d1d','#991b1b','#b91c1c'];
    for(let row=0;row<3;row++){
      crowdColors.forEach((c,i)=>{});
      ctx.fillStyle=crowdColors[row];
      ctx.fillRect(0,row*30+20,W,28);
      // crowd dots
      for(let i=0;i<35;i++){
        ctx.fillStyle=`hsl(${(i*37+st.frame)%30+0},60%,${30+row*10}%)`;
        ctx.beginPath(); ctx.arc(i*20+10,row*30+34,8,0,Math.PI*2); ctx.fill();
      }
    }
    // Ring floor
    ctx.fillStyle='#f5e6c8';
    ctx.beginPath(); ctx.roundRect(RING_L,RING_Y,RING_W,80,8); ctx.fill();
    ctx.strokeStyle='#d4a853'; ctx.lineWidth=4;
    ctx.strokeRect(RING_L,RING_Y,RING_W,80);
    // Ring ropes
    [RING_Y-20,RING_Y-40,RING_Y-60].forEach(ry=>{
      ctx.strokeStyle='#ef4444'; ctx.lineWidth=3;
      ctx.beginPath(); ctx.moveTo(RING_L,ry); ctx.lineTo(RING_R,ry); ctx.stroke();
    });
    // Ring posts
    [RING_L,RING_R].forEach(px=>{
      ctx.fillStyle='#b45309'; ctx.fillRect(px-8,RING_Y-80,16,100);
    });

    const drawW=(p)=>{
      const x=p.x,y=p.y;
      const isGrabbed=p.grabbed;
      const isGrappling=p.grappling>0;
      // Shadow
      ctx.fillStyle='rgba(0,0,0,0.3)';
      ctx.beginPath(); ctx.ellipse(x,RING_Y+4,28,9,0,0,Math.PI*2); ctx.fill();
      const col=isGrabbed?'#ef4444':p.color;
      // Legs (wide sumo stance)
      ctx.fillStyle=col;
      if(isGrabbed){
        ctx.fillRect(x-10,y-15,20,18);
      } else {
        ctx.fillRect(x-20,y-25,16,27); ctx.fillRect(x+4,y-25,16,27);
      }
      // Big torso
      ctx.beginPath();
      ctx.ellipse(x,y-50,28,35,0,0,Math.PI*2); ctx.fill();
      // Belt
      ctx.fillStyle='rgba(0,0,0,0.4)';
      ctx.fillRect(x-28,y-38,56,12);
      ctx.fillStyle='#fbbf24'; ctx.fillRect(x-8,y-38,16,12);
      // Head
      ctx.fillStyle=col;
      ctx.beginPath(); ctx.arc(x,y-90,20,0,Math.PI*2); ctx.fill();
      // Headband
      ctx.fillStyle='rgba(255,255,255,0.6)';
      ctx.fillRect(x-20,y-98,40,8);
      // Arms
      if(isGrappling){
        ctx.strokeStyle=col; ctx.lineWidth=14; ctx.lineCap='round';
        ctx.beginPath(); ctx.moveTo(x-20,y-60); ctx.lineTo(x-50,y-40); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x+20,y-60); ctx.lineTo(x+50,y-40); ctx.stroke();
      } else if(p.charging>0){
        ctx.fillStyle=col;
        ctx.fillRect(x-40,y-70,16,14); ctx.fillRect(x+24,y-70,16,14);
      } else {
        ctx.fillRect(x-38,y-72,14,30); ctx.fillRect(x+24,y-72,14,30);
      }
      // Charging glow
      if(p.charging>0){
        ctx.fillStyle='rgba(251,191,36,0.3)';
        ctx.beginPath(); ctx.ellipse(x,y-45,40,50,0,0,Math.PI*2); ctx.fill();
      }
      ctx.fillStyle='#e2e8f0'; ctx.font='bold 11px monospace'; ctx.textAlign='center';
      ctx.fillText(p.emoji+' '+p.name,x,y-116);
    };
    drawW(p1); drawW(p2);
  };

  if(phase==='select') return <ModeSelect onSelect={m=>{startMatch(m);}}/>;

  return(
    <div className="flex flex-col items-center gap-3">
      {showSubmit&&<ScoreSubmit game="Wrestling" score={finalScore} onClose={()=>setShowSubmit(false)}/>}
      <div className="flex items-center gap-3 w-full max-w-2xl">
        <div className="flex-1">
          <div className="text-purple-300 text-xs font-bold">💪 Crusher {'⭐'.repeat(ui.wins1)}</div>
          <div className="h-5 bg-gray-700 rounded-full"><div className="h-full bg-purple-500 rounded-full transition-all" style={{width:`${ui.hp1}%`}}/></div>
        </div>
        <div className="text-white font-bold text-xs text-center">R{ui.round}<br/>🤼</div>
        <div className="flex-1">
          <div className="text-orange-300 text-xs font-bold text-right">{'⭐'.repeat(ui.wins2)} {mode==='cpu'?'Ironclad':'Smasher'} 🦾</div>
          <div className="h-5 bg-gray-700 rounded-full"><div className="h-full bg-orange-500 rounded-full transition-all ml-auto" style={{width:`${ui.hp2}%`}}/></div>
        </div>
      </div>
      {msg&&<div className="text-yellow-300 font-bold text-lg">{msg}</div>}
      {ko&&<div className="text-red-400 font-black text-2xl animate-bounce">{ko}</div>}
      <canvas ref={canvasRef} width={W} height={H} className="rounded-xl border-2 border-red-700"/>
      <div className="grid grid-cols-2 gap-4 text-xs text-gray-400 w-full max-w-2xl">
        <div className="bg-gray-800/60 rounded-lg p-2 text-center">
          <p className="text-purple-300 font-bold">P1 (Crusher)</p>
          <p>A/D Move • W Jump</p>
          <p><b className="text-yellow-400">F</b> Grab+Slam • <b className="text-red-400">E</b> Tackle</p>
        </div>
        <div className="bg-gray-800/60 rounded-lg p-2 text-center">
          <p className="text-orange-300 font-bold">{mode==='cpu'?'CPU (Ironclad)':'P2 (Smasher)'}</p>
          {mode==='2p'?<><p>←/→ Move • ↑ Jump</p><p><b className="text-yellow-400">K</b> Grab+Slam • <b className="text-red-400">I</b> Tackle</p></>:<p className="text-gray-500 italic">Push or throw them out!</p>}
        </div>
      </div>
    </div>
  );
}
