import { useEffect, useRef, useState } from "react";
import { playSwordSlash, playBlock, playKO, playRoundStart, playSwordMusic } from "@/lib/fightAudio";
import { audio } from "@/lib/audioManager";
import ScoreSubmit from "../shared/ScoreSubmit";
import ModeSelect from "../shared/ModeSelect";

const W=700,H=400,GROUND=330,GRAVITY=0.6,JUMP=-13;

function mkDuelist(x,dir,color,name){
  return {x,y:GROUND,vy:0,hp:100,stamina:100,onGround:true,dir,color,name,
    slashing:0,slashCd:0,blocking:false,parrying:0,parryCd:0,lunging:0,
    lungeVx:0,knocked:0,sparks:[]};
}

export default function SwordDuel({onClose}){
  const canvasRef=useRef();
  const state=useRef(null);
  const keysRef=useRef({});
  const [mode,setMode]=useState(null);
  const [phase,setPhase]=useState('select');
  const [ui,setUi]=useState({hp1:100,hp2:100,st1:100,st2:100,round:1});
  const [ko,setKo]=useState('');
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
      p1:mkDuelist(180,1,'#a855f7','Knight'),
      p2:mkDuelist(520,-1,'#f97316',m==='cpu'?'Dark Knight':'Knight 2'),
      sparks:[],running:true,mode:m,frame:0,round:1,wins:{p1:0,p2:0},roundOver:false,timer:75*60
    };
    state.current=st;
    setPhase('fight');
    playRoundStart();
    playSwordMusic();
    rafRef.current=requestAnimationFrame(loop);
  };

  const loop=()=>{
    const st=state.current;
    if(!st||!st.running) return;
    rafRef.current=requestAnimationFrame(loop);
    st.frame++;
    const keys=keysRef.current;
    const p1=st.p1,p2=st.p2;

    // Stamina regen
    if(st.frame%20===0){p1.stamina=Math.min(100,p1.stamina+3);p2.stamina=Math.min(100,p2.stamina+3);}

    const handleInput=(p,other,left,right,up,slash,block,lunge)=>{
      if(p.knocked>0){p.knocked--;return;}
      const spd=3.5;
      if(keys[left]){p.x=Math.max(30,p.x-spd);p.dir=-1;}
      if(keys[right]){p.x=Math.min(W-30,p.x+spd);p.dir=1;}
      if(keys[up]&&p.onGround){p.vy=JUMP;p.onGround=false;}
      p.blocking=!!keys[block]&&p.stamina>0;
      if(p.blocking) p.stamina=Math.max(0,p.stamina-0.5);
      // Parry window (tap block)
      if(keys[block]&&p.parryCd<=0&&!p.parrying){p.parrying=8;p.parryCd=50;}
      if(p.parrying>0)p.parrying--;
      if(p.parryCd>0)p.parryCd--;

      if(keys[slash]&&p.slashCd<=0&&p.stamina>15){
        p.slashing=14;p.slashCd=22;p.stamina-=15;
        const dist=Math.abs(p.x-other.x);
        if(dist<90&&Math.abs(p.y-other.y)<60){
          // Parry check
          if(other.parrying>0){
            playSwordSlash();playBlock();
            p.knocked=20;p.slashing=0;
            for(let i=0;i<10;i++) st.sparks.push({x:(p.x+other.x)/2,y:p.y-60,vx:(Math.random()-0.5)*7,vy:-Math.random()*5,life:18,color:'#fde68a'});
          } else if(other.blocking&&other.stamina>0){
            playBlock();other.stamina-=25;
            for(let i=0;i<6;i++) st.sparks.push({x:(p.x+other.x)/2,y:p.y-55,vx:(Math.random()-0.5)*4,vy:-Math.random()*3,life:12,color:'#fff'});
          } else {
            playSwordSlash();
            const dmg=p.lunging>0?22:12;
            other.hp=Math.max(0,other.hp-dmg);
            other.knocked=12;other.x+=other.dir*-20;
            for(let i=0;i<14;i++) st.sparks.push({x:other.x,y:other.y-50,vx:(Math.random()-0.5)*6,vy:-Math.random()*4,life:20,color:'#ef4444'});
          }
        }
      }
      // Lunge (forward dash attack)
      if(keys[lunge]&&p.slashCd<=0&&p.stamina>25&&p.onGround){
        p.slashCd=35;p.lunging=10;p.lungeVx=p.dir*9;p.stamina-=25;
        playSwordSlash();
        if(Math.abs(p.x-other.x)<140&&!other.parrying&&!other.blocking){
          other.hp=Math.max(0,other.hp-18);other.knocked=18;
          for(let i=0;i<16;i++) st.sparks.push({x:other.x,y:other.y-50,vx:(Math.random()-0.5)*7,vy:-Math.random()*5,life:22,color:'#ef4444'});
        }
      }
    };

    handleInput(p1,p2,'a','d','w','f','s','e');
    if(st.mode==='2p') handleInput(p2,p1,'ArrowLeft','ArrowRight','ArrowUp','k','ArrowDown','i');
    else {
      // CPU AI
      const dist=p2.x-p1.x, absDist=Math.abs(dist);
      p2.dir=dist>0?-1:1;
      if(absDist>100) p2.x+=p2.dir*-3;
      else if(absDist<50) p2.x-=p2.dir*-2;
      if(absDist<100&&p2.slashCd<=0&&Math.random()<0.07){
        p2.slashing=14;p2.slashCd=25;p2.stamina-=15;
        if(absDist<90&&!p1.parrying&&!p1.blocking){
          playSwordSlash();p1.hp=Math.max(0,p1.hp-10);p1.knocked=10;
          for(let i=0;i<10;i++) st.sparks.push({x:p1.x,y:p1.y-50,vx:(Math.random()-0.5)*5,vy:-3,life:18,color:'#ef4444'});
        } else if(p1.blocking){playBlock();p1.stamina-=20;}
      }
      if(Math.random()<0.03&&p2.parryCd<=0){p2.parrying=8;p2.parryCd=50;}
      p2.blocking=Math.random()<0.1&&p1.slashing>0&&p2.stamina>20;
      if(Math.random()<0.005&&p2.onGround){p2.vy=JUMP;p2.onGround=false;}
    }

    // Physics
    [p1,p2].forEach(p=>{
      p.vy+=GRAVITY; p.y+=p.vy;
      if(p.y>=GROUND){p.y=GROUND;p.vy=0;p.onGround=true;}
      if(p.lunging>0){p.x+=p.lungeVx;p.lunging--;} else p.lungeVx=0;
      p.x=Math.max(30,Math.min(W-30,p.x));
      if(p.slashing>0)p.slashing--;
      if(p.slashCd>0)p.slashCd--;
    });
    st.sparks=st.sparks.filter(sp=>{sp.x+=sp.vx;sp.y+=sp.vy;sp.vy+=0.3;sp.life--;return sp.life>0;});
    st.timer--;

    // Round end
    if((p1.hp<=0||p2.hp<=0||st.timer<=0)&&!st.roundOver){
      st.roundOver=true;
      const winner=p1.hp<=p2.hp?'p2':'p1';
      st.wins[winner]++;
      playKO();
      const msg=p1.hp<=0?'⚔️ Dark Knight Wins!':'⚔️ Knight Wins!';
      setKo(p1.hp===p2.hp?"⏱ Draw!":msg);
      setTimeout(()=>{
        if(st.wins.p1>=2||st.wins.p2>=2){
          st.running=false;
          const sc=Math.round(p1.hp*10+(st.timer/60)*20);
          setFinalScore(sc);audio.stopMusic();setShowSubmit(true);
        } else {
          st.p1=mkDuelist(180,1,'#a855f7','Knight');
          st.p2=mkDuelist(520,-1,'#f97316',mode==='cpu'?'Dark Knight':'Knight 2');
          st.timer=75*60;st.round++;st.roundOver=false;
          setKo('');playRoundStart();playSwordMusic();
        }
      },2500);
    }
    setUi({hp1:p1.hp,hp2:p2.hp,st1:p1.stamina,st2:p2.stamina,round:st.round});
    draw();
  };

  const draw=()=>{
    const canvas=canvasRef.current; if(!canvas)return;
    const ctx=canvas.getContext('2d');
    const st=state.current; if(!st)return;
    const p1=st.p1,p2=st.p2;
    // BG - castle hall
    ctx.fillStyle='#1a1209'; ctx.fillRect(0,0,W,H);
    // Pillars
    [100,300,W-300,W-100].forEach(px=>{
      ctx.fillStyle='#2d2010';
      ctx.fillRect(px-15,0,30,GROUND);
      ctx.fillStyle='#3d3020';
      ctx.fillRect(px-18,GROUND-20,36,20);
    });
    // Torches
    [150,W-150].forEach(tx=>{
      ctx.fillStyle='#92400e'; ctx.fillRect(tx-4,60,8,20);
      const flicker=Math.sin(st.frame*0.3)*5;
      const tg=ctx.createRadialGradient(tx,50+flicker,0,tx,50+flicker,30);
      tg.addColorStop(0,'rgba(251,191,36,0.9)');
      tg.addColorStop(0.5,'rgba(239,68,68,0.4)');
      tg.addColorStop(1,'transparent');
      ctx.fillStyle=tg; ctx.beginPath(); ctx.arc(tx,50+flicker,30,0,Math.PI*2); ctx.fill();
    });
    // Floor
    ctx.fillStyle='#2d2010'; ctx.fillRect(0,GROUND,W,H-GROUND);
    ctx.strokeStyle='#4a3520'; ctx.lineWidth=2;
    for(let i=0;i<W;i+=60){ctx.beginPath();ctx.moveTo(i,GROUND);ctx.lineTo(i,H);ctx.stroke();}

    // Sparks
    st.sparks.forEach(sp=>{
      ctx.fillStyle=sp.color; ctx.globalAlpha=sp.life/20;
      ctx.fillRect(sp.x-2,sp.y-2,4,4);
    });
    ctx.globalAlpha=1;

    // Draw duelist
    const drawD=(p)=>{
      const x=p.x,y=p.y,d=p.dir;
      // Shadow
      ctx.fillStyle='rgba(0,0,0,0.4)';
      ctx.beginPath(); ctx.ellipse(x,GROUND+4,22,7,0,0,Math.PI*2); ctx.fill();
      const color=p.blocking?'#6b7280':p.color;
      // Legs
      ctx.fillStyle=color;
      if(p.knocked>0){
        ctx.fillRect(x-15,y-30,12,32); ctx.fillRect(x+3,y-15,12,17);
      } else {
        ctx.fillRect(x-14,y-30,11,32); ctx.fillRect(x+3,y-30,11,32);
      }
      // Armor torso
      ctx.fillStyle=color;
      ctx.beginPath(); ctx.roundRect(x-18,y-75,36,47,4); ctx.fill();
      // Chest plate highlight
      ctx.fillStyle='rgba(255,255,255,0.15)';
      ctx.beginPath(); ctx.roundRect(x-12,y-70,24,30,3); ctx.fill();
      // Head/Helmet
      ctx.fillStyle=color;
      ctx.beginPath(); ctx.roundRect(x-14,y-100,28,28,3); ctx.fill();
      // Visor
      ctx.fillStyle='rgba(0,0,0,0.6)';
      ctx.fillRect(x-10,y-90,20,8);
      ctx.fillStyle='rgba(200,200,255,0.3)';
      ctx.fillRect(x-8,y-89,16,5);
      // Sword
      const sAngle=p.slashing>0?(-d*Math.PI/3):0;
      const sx=x+d*18, sy=y-60;
      ctx.save(); ctx.translate(sx,sy); ctx.rotate(sAngle);
      ctx.fillStyle='#94a3b8'; ctx.fillRect(d*0,-3,d*60,6); // blade
      ctx.fillStyle='#fbbf24'; ctx.fillRect(d*-4,-8,8,16); // guard
      ctx.fillStyle='#92400e'; ctx.fillRect(d*-10,-4,d>0?-8:8,8); // grip
      ctx.restore();
      // Shield
      if(p.blocking||p.parrying>0){
        ctx.fillStyle=p.parrying>0?'#fde68a':'#4b5563';
        ctx.strokeStyle=p.parrying>0?'#fbbf24':'#9ca3af';
        ctx.lineWidth=2;
        ctx.beginPath();
        ctx.moveTo(x-d*20,y-80); ctx.lineTo(x-d*40,y-65);
        ctx.lineTo(x-d*42,y-30); ctx.lineTo(x-d*20,y-25);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      // Parry flash
      if(p.parrying>0){
        ctx.fillStyle='rgba(253,224,71,0.3)';
        ctx.beginPath(); ctx.arc(x,y-52,38,0,Math.PI*2); ctx.fill();
      }
      // Name
      ctx.fillStyle='#e2e8f0'; ctx.font='bold 11px monospace'; ctx.textAlign='center';
      ctx.fillText(p.name,x,y-108);
    };
    drawD(p1); drawD(p2);
  };

  if(phase==='select') return <ModeSelect onSelect={m=>{startMatch(m);}}/>;

  return(
    <div className="flex flex-col items-center gap-3">
      {showSubmit&&<ScoreSubmit game="Sword Duel" score={finalScore} onClose={()=>setShowSubmit(false)}/>}
      <div className="flex items-center gap-3 w-full max-w-2xl">
        <div className="flex-1 space-y-1">
          <div className="text-purple-300 text-xs font-bold">⚔️ Knight</div>
          <div className="h-4 bg-gray-700 rounded-full"><div className="h-full bg-purple-500 rounded-full transition-all" style={{width:`${ui.hp1}%`}}/></div>
          <div className="h-2 bg-gray-700 rounded-full"><div className="h-full bg-yellow-400 rounded-full transition-all" style={{width:`${ui.st1}%`}}/></div>
        </div>
        <div className="text-white text-xs font-bold text-center">R{ui.round}<br/>⚔️</div>
        <div className="flex-1 space-y-1">
          <div className="text-orange-300 text-xs font-bold text-right">{mode==='cpu'?'Dark Knight':'Knight 2'} ⚔️</div>
          <div className="h-4 bg-gray-700 rounded-full"><div className="h-full bg-orange-500 rounded-full transition-all ml-auto" style={{width:`${ui.hp2}%`}}/></div>
          <div className="h-2 bg-gray-700 rounded-full"><div className="h-full bg-yellow-400 rounded-full transition-all ml-auto" style={{width:`${ui.st2}%`}}/></div>
        </div>
      </div>
      {ko&&<div className="text-yellow-400 font-black text-3xl animate-bounce">{ko}</div>}
      <canvas ref={canvasRef} width={W} height={H} className="rounded-xl border-2 border-yellow-700"/>
      <div className="grid grid-cols-2 gap-4 text-xs text-gray-400 w-full max-w-2xl">
        <div className="bg-gray-800/60 rounded-lg p-2 text-center">
          <p className="text-purple-300 font-bold">P1</p>
          <p>A/D Move • W Jump</p>
          <p><b className="text-yellow-400">F</b> Slash • <b className="text-orange-400">E</b> Lunge • <b className="text-blue-400">S</b> Block/Parry</p>
        </div>
        <div className="bg-gray-800/60 rounded-lg p-2 text-center">
          <p className="text-orange-300 font-bold">{mode==='cpu'?'CPU (AI)':'P2'}</p>
          {mode==='2p'?<><p>←/→ Move • ↑ Jump</p><p><b className="text-yellow-400">K</b> Slash • <b className="text-orange-400">I</b> Lunge • <b className="text-blue-400">↓</b> Block/Parry</p></>:<p className="text-gray-500 italic">Tip: Parry (tap S) to counter!</p>}
        </div>
      </div>
    </div>
  );
}
