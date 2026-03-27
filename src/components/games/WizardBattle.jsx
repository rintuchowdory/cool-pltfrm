import { useEffect, useRef, useState } from "react";
import { playSpell, playKO, playRoundStart, playWizardMusic } from "@/lib/fightAudio";
import { audio } from "@/lib/audioManager";
import ScoreSubmit from "../shared/ScoreSubmit";
import ModeSelect from "../shared/ModeSelect";

const W=700,H=400,GROUND=320,GRAVITY=0.55,JUMP=-13;

const SPELLS={
  fire:{color:'#ef4444',radius:14,speed:9,dmg:18,cooldown:40,trail:'#f97316',type:'fire'},
  ice:{color:'#60a5fa',radius:12,speed:6,dmg:12,cooldown:25,trail:'#93c5fd',type:'ice',slow:true},
  lightning:{color:'#fde68a',radius:8,speed:14,dmg:22,cooldown:60,trail:'#fbbf24',type:'lightning'},
};

function mkWizard(x,dir,color,spells,name){
  return {x,y:GROUND,vy:0,hp:120,mana:100,onGround:true,dir,color,name,spells,
    casting:0,castType:null,cooldowns:{fire:0,ice:0,lightning:0},slowed:0,shield:0,shieldCd:0};
}

export default function WizardBattle({onClose}){
  const canvasRef=useRef();
  const state=useRef(null);
  const keysRef=useRef({});
  const [mode,setMode]=useState(null);
  const [phase,setPhase]=useState('select');
  const [ui,setUi]=useState({hp1:120,hp2:120,mana1:100,mana2:100});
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
      p1:mkWizard(120,1,'#a855f7',['fire','ice','lightning'],'Wizard'),
      p2:mkWizard(580,-1,'#f97316',['fire','ice','lightning'],m==='cpu'?'Dark Mage':'Mage 2'),
      projectiles:[],particles:[],running:true,mode:m,frame:0,timer:90*60
    };
    state.current=st;
    setPhase('fight');
    playRoundStart();
    playWizardMusic();
    rafRef.current=requestAnimationFrame(loop);
  };

  const castSpell=(caster,other,type)=>{
    const st=state.current;
    const sp=SPELLS[type];
    if(caster.cooldowns[type]>0||caster.mana<20) return;
    caster.cooldowns[type]=sp.cooldown;
    caster.mana=Math.max(0,caster.mana-20);
    caster.casting=15; caster.castType=type;
    playSpell(type);
    const angle=type==='lightning'?-0.1:0;
    st.projectiles.push({
      x:caster.x+caster.dir*30,y:caster.y-50,
      vx:caster.dir*sp.speed,vy:angle*sp.speed,
      color:sp.color,trail:sp.trail,radius:sp.radius,
      dmg:sp.dmg,owner:caster===st.p1?'p1':'p2',type:sp.type,
      slow:sp.slow||false,life:80
    });
  };

  const loop=()=>{
    const st=state.current;
    if(!st||!st.running) return;
    rafRef.current=requestAnimationFrame(loop);
    st.frame++;
    const keys=keysRef.current;
    const p1=st.p1,p2=st.p2;

    // Regen mana
    if(st.frame%30===0){p1.mana=Math.min(100,p1.mana+5);p2.mana=Math.min(100,p2.mana+5);}

    // P1 input
    const spd1=p1.slowed>0?2:4;
    if(keys['a']){p1.x=Math.max(30,p1.x-spd1);p1.dir=-1;}
    if(keys['d']){p1.x=Math.min(W-30,p1.x+spd1);p1.dir=1;}
    if(keys['w']&&p1.onGround){p1.vy=JUMP;p1.onGround=false;}
    if(keys['f']) castSpell(p1,p2,'fire');
    if(keys['r']) castSpell(p1,p2,'ice');
    if(keys['t']) castSpell(p1,p2,'lightning');
    if(keys['s']&&p1.shieldCd<=0){p1.shield=40;p1.shieldCd=120;}

    // P2 input / AI
    if(st.mode==='2p'){
      const spd2=p2.slowed>0?2:4;
      if(keys['ArrowLeft']){p2.x=Math.max(30,p2.x-spd2);p2.dir=-1;}
      if(keys['ArrowRight']){p2.x=Math.min(W-30,p2.x+spd2);p2.dir=1;}
      if(keys['ArrowUp']&&p2.onGround){p2.vy=JUMP;p2.onGround=false;}
      if(keys['k']) castSpell(p2,p1,'fire');
      if(keys['i']) castSpell(p2,p1,'ice');
      if(keys['o']) castSpell(p2,p1,'lightning');
      if(keys['ArrowDown']&&p2.shieldCd<=0){p2.shield=40;p2.shieldCd=120;}
    } else {
      // CPU AI
      const dist=p2.x-p1.x;
      const targetDist=200;
      if(Math.abs(dist)<targetDist-20) p2.x=Math.min(W-30,p2.x+(dist>0?2:-2)*-1);
      else if(Math.abs(dist)>targetDist+20) p2.x=Math.max(30,p2.x+(dist>0?-2:2)*-1);
      p2.dir=dist>0?-1:1;
      if(Math.random()<0.02&&p2.onGround&&Math.abs(dist)<150){p2.vy=JUMP;p2.onGround=false;}
      const spellTypes=['fire','ice','lightning'];
      if(Math.random()<0.04){
        const sp=spellTypes[Math.floor(Math.random()*3)];
        castSpell(p2,p1,sp);
      }
      if(Math.random()<0.008&&p2.shieldCd<=0){p2.shield=40;p2.shieldCd=120;}
    }

    // Physics
    [p1,p2].forEach(p=>{
      p.vy+=GRAVITY; p.y+=p.vy;
      if(p.y>=GROUND){p.y=GROUND;p.vy=0;p.onGround=true;}
      Object.keys(p.cooldowns).forEach(k=>{if(p.cooldowns[k]>0)p.cooldowns[k]--;});
      if(p.casting>0)p.casting--;
      if(p.slowed>0)p.slowed--;
      if(p.shield>0)p.shield--;
      if(p.shieldCd>0)p.shieldCd--;
    });

    // Move projectiles
    st.projectiles=st.projectiles.filter(proj=>{
      proj.x+=proj.vx; proj.y+=proj.vy; proj.life--;
      if(proj.life<=0||proj.x<0||proj.x>W) return false;
      // Hit check
      const target=proj.owner==='p1'?p2:p1;
      if(Math.abs(proj.x-target.x)<30&&Math.abs(proj.y-(target.y-50))<40){
        if(target.shield>0){
          for(let i=0;i<8;i++) st.particles.push({x:proj.x,y:proj.y,vx:(Math.random()-0.5)*5,vy:(Math.random()-0.5)*5,life:20,color:'#60a5fa'});
          return false;
        }
        target.hp=Math.max(0,target.hp-proj.dmg);
        if(proj.slow) target.slowed=60;
        for(let i=0;i<12;i++) st.particles.push({x:proj.x,y:proj.y,vx:(Math.random()-0.5)*6,vy:(Math.random()-0.5)*6,life:25,color:proj.color});
        return false;
      }
      // Trail
      if(st.frame%3===0) st.particles.push({x:proj.x,y:proj.y,vx:0,vy:-0.5,life:12,color:proj.trail});
      return true;
    });
    st.particles=st.particles.filter(p=>{p.x+=p.vx;p.y+=p.vy;p.life--;return p.life>0;});

    // Check end
    st.timer--;
    if(p1.hp<=0||p2.hp<=0||st.timer<=0){
      st.running=false;
      const msg=p1.hp<=p2.hp?'🔥 Dark Mage Wins!':'✨ Wizard Wins!';
      setKo(p1.hp===p2.hp?"⏱ Draw!":msg);
      playKO(); audio.stopMusic();
      const sc=Math.round(p1.hp*8+(st.timer/60)*15);
      setFinalScore(sc);
      setTimeout(()=>setShowSubmit(true),1500);
    }

    setUi({hp1:p1.hp,hp2:p2.hp,mana1:p1.mana,mana2:p2.mana});
    draw();
  };

  const draw=()=>{
    const canvas=canvasRef.current; if(!canvas)return;
    const ctx=canvas.getContext('2d');
    const st=state.current; if(!st)return;
    const p1=st.p1,p2=st.p2;
    // BG
    const bg=ctx.createLinearGradient(0,0,0,H);
    bg.addColorStop(0,'#0a0018'); bg.addColorStop(1,'#1a0a2e');
    ctx.fillStyle=bg; ctx.fillRect(0,0,W,H);
    // Stars
    ctx.fillStyle='rgba(255,255,255,0.4)';
    for(let i=0;i<60;i++){ctx.beginPath();ctx.arc((i*137)%W,(i*89)%GROUND,1,0,Math.PI*2);ctx.fill();}
    // Floor
    ctx.fillStyle='#2d1b4e'; ctx.fillRect(0,GROUND,W,H-GROUND);
    ctx.strokeStyle='#7c3aed'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(0,GROUND); ctx.lineTo(W,GROUND); ctx.stroke();

    // Particles
    st.particles.forEach(p=>{
      ctx.globalAlpha=p.life/25; ctx.fillStyle=p.color;
      ctx.beginPath(); ctx.arc(p.x,p.y,3,0,Math.PI*2); ctx.fill();
    });
    ctx.globalAlpha=1;

    // Projectiles
    st.projectiles.forEach(proj=>{
      const grd=ctx.createRadialGradient(proj.x,proj.y,0,proj.x,proj.y,proj.radius*1.5);
      grd.addColorStop(0,'#fff'); grd.addColorStop(0.4,proj.color); grd.addColorStop(1,'transparent');
      ctx.fillStyle=grd;
      ctx.beginPath(); ctx.arc(proj.x,proj.y,proj.radius*1.5,0,Math.PI*2); ctx.fill();
    });

    // Draw wizard
    const drawW=(p)=>{
      const x=p.x,y=p.y;
      // Shield
      if(p.shield>0){
        ctx.strokeStyle=`rgba(96,165,250,${p.shield/40})`;
        ctx.lineWidth=4;
        ctx.beginPath(); ctx.arc(x,y-50,40,0,Math.PI*2); ctx.stroke();
      }
      // Robe
      ctx.fillStyle=p.color;
      ctx.beginPath(); ctx.moveTo(x-20,y); ctx.lineTo(x+20,y); ctx.lineTo(x+14,y-70); ctx.lineTo(x-14,y-70); ctx.closePath(); ctx.fill();
      // Head
      ctx.beginPath(); ctx.arc(x,y-82,16,0,Math.PI*2); ctx.fill();
      // Hat
      ctx.fillStyle=p.color==='#a855f7'?'#7c3aed':'#c2410c';
      ctx.beginPath(); ctx.moveTo(x-18,y-92); ctx.lineTo(x+18,y-92); ctx.lineTo(x,y-128); ctx.closePath(); ctx.fill();
      // Staff
      const sx=x+p.dir*18, sy=y-60;
      ctx.strokeStyle='#92400e'; ctx.lineWidth=5;
      ctx.beginPath(); ctx.moveTo(sx,sy); ctx.lineTo(sx+p.dir*18,sy-40); ctx.stroke();
      // Staff orb glow
      const orbColor=p.casting>0?SPELLS[p.castType||'fire'].color:p.color;
      const grd=ctx.createRadialGradient(sx+p.dir*20,sy-42,0,sx+p.dir*20,sy-42,10);
      grd.addColorStop(0,'#fff'); grd.addColorStop(0.5,orbColor); grd.addColorStop(1,'transparent');
      ctx.fillStyle=grd;
      ctx.beginPath(); ctx.arc(sx+p.dir*20,sy-42,10,0,Math.PI*2); ctx.fill();
      // Slowed indicator
      if(p.slowed>0){ctx.fillStyle='rgba(147,197,253,0.3)';ctx.beginPath();ctx.arc(x,y-50,35,0,Math.PI*2);ctx.fill();}
      // Name
      ctx.fillStyle='#fff'; ctx.font='bold 11px monospace'; ctx.textAlign='center';
      ctx.fillText(p.name,x,y-134);
    };
    drawW(p1); drawW(p2);
  };

  if(phase==='select') return <ModeSelect onSelect={m=>{startMatch(m);}}/>;

  return(
    <div className="flex flex-col items-center gap-3">
      {showSubmit&&<ScoreSubmit game="Wizard Battle" score={finalScore} onClose={()=>setShowSubmit(false)}/>}
      <div className="flex items-center gap-3 w-full max-w-2xl">
        <div className="flex-1 space-y-1">
          <div className="text-purple-300 text-xs font-bold">✨ Wizard</div>
          <div className="h-4 bg-gray-700 rounded-full overflow-hidden"><div className="h-full bg-purple-500 rounded-full transition-all" style={{width:`${(ui.hp1/120)*100}%`}}/></div>
          <div className="h-2 bg-gray-700 rounded-full overflow-hidden"><div className="h-full bg-blue-400 rounded-full transition-all" style={{width:`${ui.mana1}%`}}/></div>
        </div>
        <div className="text-center text-white font-bold text-xs">⚔️<br/>VS</div>
        <div className="flex-1 space-y-1">
          <div className="text-orange-300 text-xs font-bold text-right">{mode==='cpu'?'Dark Mage 🔥':'Mage 2 🔥'}</div>
          <div className="h-4 bg-gray-700 rounded-full overflow-hidden"><div className="h-full bg-orange-500 rounded-full transition-all ml-auto" style={{width:`${(ui.hp2/120)*100}%`}}/></div>
          <div className="h-2 bg-gray-700 rounded-full overflow-hidden"><div className="h-full bg-blue-400 rounded-full transition-all ml-auto" style={{width:`${ui.mana2}%`}}/></div>
        </div>
      </div>
      {ko&&<div className="text-yellow-400 font-black text-3xl animate-bounce">{ko}</div>}
      <canvas ref={canvasRef} width={W} height={H} className="rounded-xl border-2 border-purple-500"/>
      <div className="grid grid-cols-2 gap-4 text-xs text-gray-400 w-full max-w-2xl">
        <div className="bg-gray-800/60 rounded-lg p-2 text-center">
          <p className="text-purple-300 font-bold">P1</p>
          <p>A/D Move • W Jump • S Shield</p>
          <p><b className="text-red-400">F</b> Fire • <b className="text-blue-400">R</b> Ice • <b className="text-yellow-400">T</b> Lightning</p>
        </div>
        <div className="bg-gray-800/60 rounded-lg p-2 text-center">
          <p className="text-orange-300 font-bold">{mode==='cpu'?'CPU (AI)':'P2'}</p>
          {mode==='2p'?<><p>←/→ Move • ↑ Jump • ↓ Shield</p><p><b className="text-red-400">K</b> Fire • <b className="text-blue-400">I</b> Ice • <b className="text-yellow-400">O</b> Lightning</p></>:<p className="text-gray-500 italic">Dodge the spells!</p>}
        </div>
      </div>
    </div>
  );
}
