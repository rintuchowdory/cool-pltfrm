import { useEffect, useRef, useState } from "react";
import { audio } from "@/lib/audioManager";
import ScoreSubmit from "../shared/ScoreSubmit";

const W=500,H=600,PLAYER_W=40,PLAYER_H=30;

export default function SpaceShooter({ onClose }) {
  const canvasRef=useRef();
  const s=useRef({
    player:{x:W/2,y:H-60,vx:0},
    bullets:[],keys:{},enemies:[],particles:[],
    score:0,lives:3,wave:1,boss:null,
    bossHp:0,running:false,frame:0
  });
  const [ui,setUi]=useState({score:0,lives:3,wave:1});
  const [started,setStarted]=useState(false);
  const [dead,setDead]=useState(false);
  const [showSubmit,setShowSubmit]=useState(false);
  const rafRef=useRef();
  const finalScore=useRef(0);

  useEffect(()=>{
    const d=e=>{s.current.keys[e.key]=true; if(e.key===' '){e.preventDefault(); shoot();}};
    const u=e=>{s.current.keys[e.key]=false;};
    window.addEventListener('keydown',d);
    window.addEventListener('keyup',u);
    return ()=>{window.removeEventListener('keydown',d);window.removeEventListener('keyup',u);};
  },[]);

  const shoot=()=>{
    const {player,bullets}=s.current;
    if(bullets.filter(b=>!b.enemy).length>4) return;
    audio.playShoot();
    bullets.push({x:player.x,y:player.y-20,vy:-8,enemy:false,w:4,h:12});
  };

  const spawnWave=(wave)=>{
    const st=s.current;
    st.enemies=[];
    if(wave%5===0){
      // BOSS WAVE
      st.boss={x:W/2,y:80,w:80,h:50,vx:2,hp:20+wave*5,maxHp:20+wave*5};
      st.bossHp=st.boss.hp;
      audio.playBossMusic();
    } else {
      audio.playSpaceMusic();
      for(let r=0;r<2+Math.min(wave,4);r++){
        for(let c=0;c<6;c++){
          st.enemies.push({x:80+c*60,y:50+r*50,vx:1+wave*0.3,vy:0,w:32,h:24,hp:1});
        }
      }
    }
  };

  const startGame=()=>{
    const st=s.current;
    st.player={x:W/2,y:H-60,vx:0};
    st.bullets=[];st.enemies=[];st.particles=[];st.boss=null;
    st.score=0;st.lives=3;st.wave=1;st.running=true;st.frame=0;
    setUi({score:0,lives:3,wave:1});
    setDead(false);setShowSubmit(false);setStarted(true);
    spawnWave(1);
    rafRef.current=requestAnimationFrame(loop);
  };

  const loop=()=>{
    const st=s.current;
    if(!st.running) return;
    st.frame++;
    const ctx=canvasRef.current?.getContext('2d');
    if(!ctx) return;

    // Input
    if(st.keys['ArrowLeft']||st.keys['a']) st.player.x=Math.max(25,st.player.x-5);
    if(st.keys['ArrowRight']||st.keys['d']) st.player.x=Math.min(W-25,st.player.x+5);
    if(st.keys[' ']&&st.frame%8===0) shoot();

    // Move bullets
    st.bullets=st.bullets.filter(b=>{b.y+=b.vy; return b.y>0&&b.y<H;});

    // Move enemies
    let flip=false;
    st.enemies.forEach(e=>{e.x+=e.vx; if(e.x>W-20||e.x<20) flip=true;});
    if(flip){st.enemies.forEach(e=>{e.vx*=-1; e.y+=20;});}

    // Boss
    if(st.boss){
      const b=st.boss;
      b.x+=b.vx; if(b.x>W-60||b.x<60) b.vx*=-1;
      // Boss shoots
      if(st.frame%60===0){
        audio.playShoot();
        st.bullets.push({x:b.x,y:b.y+b.h,vy:4,enemy:true,w:6,h:14});
        st.bullets.push({x:b.x-20,y:b.y+b.h,vy:3.5,enemy:true,w:6,h:14});
        st.bullets.push({x:b.x+20,y:b.y+b.h,vy:3.5,enemy:true,w:6,h:14});
      }
    }

    // Enemy shoot
    if(st.frame%90===0&&st.enemies.length){
      const e=st.enemies[Math.floor(Math.random()*st.enemies.length)];
      st.bullets.push({x:e.x,y:e.y+e.h,vy:3+st.wave*0.3,enemy:true,w:4,h:10});
    }

    // Bullet-enemy collision
    st.bullets=st.bullets.filter(b=>{
      if(b.enemy) return true;
      let hit=false;
      if(st.boss){
        const bs=st.boss;
        if(b.x>bs.x-bs.w/2&&b.x<bs.x+bs.w/2&&b.y>bs.y&&b.y<bs.y+bs.h){
          bs.hp--; hit=true; audio.playExplosion();
          for(let i=0;i<5;i++) st.particles.push({x:b.x,y:b.y,vx:(Math.random()-0.5)*4,vy:(Math.random()-0.5)*4,life:20,color:'#f97316'});
          if(bs.hp<=0){ st.score+=500*st.wave; st.boss=null; st.wave++; spawnWave(st.wave); audio.playLevelUp(); setUi(u=>({...u,wave:st.wave,score:st.score})); }
        }
      }
      st.enemies=st.enemies.filter(e=>{
        if(!hit&&b.x>e.x-e.w/2&&b.x<e.x+e.w/2&&b.y>e.y&&b.y<e.y+e.h){
          e.hp--; hit=true;
          for(let i=0;i<6;i++) st.particles.push({x:e.x,y:e.y,vx:(Math.random()-0.5)*5,vy:(Math.random()-0.5)*5,life:25,color:'#a855f7'});
          if(e.hp<=0){ st.score+=10*st.wave; audio.playExplosion(); return false; }
        }
        return true;
      });
      return !hit;
    });

    // Enemy bullets hit player
    st.bullets=st.bullets.filter(b=>{
      if(!b.enemy) return true;
      const p=st.player;
      if(b.x>p.x-20&&b.x<p.x+20&&b.y>p.y-15&&b.y<p.y+15){
        st.lives--; audio.playDie();
        for(let i=0;i<10;i++) st.particles.push({x:p.x,y:p.y,vx:(Math.random()-0.5)*6,vy:(Math.random()-0.5)*6,life:30,color:'#ef4444'});
        setUi(u=>({...u,lives:st.lives}));
        if(st.lives<=0){ st.running=false; finalScore.current=st.score; audio.stopMusic(); setDead(true); setShowSubmit(true); draw(ctx); return false; }
        return false;
      }
      return true;
    });

    // Next wave
    if(!st.boss&&st.enemies.length===0){ st.wave++; spawnWave(st.wave); setUi(u=>({...u,wave:st.wave})); }

    // Particles
    st.particles=st.particles.filter(p=>{p.x+=p.vx;p.y+=p.vy;p.life--;return p.life>0;});

    setUi({score:st.score,lives:st.lives,wave:st.wave});
    draw(ctx);
    rafRef.current=requestAnimationFrame(loop);
  };

  const draw=(ctx)=>{
    const st=s.current;
    ctx.fillStyle='#0a0a1a'; ctx.fillRect(0,0,W,H);
    // Stars
    ctx.fillStyle='rgba(255,255,255,0.3)';
    for(let i=0;i<50;i++){const x=(i*97+st.frame)%W,y=(i*73+st.frame*0.3)%H; ctx.fillRect(x,y,1,1);}
    // Player
    ctx.fillStyle='#a855f7';
    ctx.beginPath(); ctx.moveTo(st.player.x,st.player.y-15); ctx.lineTo(st.player.x-18,st.player.y+12); ctx.lineTo(st.player.x+18,st.player.y+12); ctx.closePath(); ctx.fill();
    // Enemies
    st.enemies.forEach(e=>{
      ctx.fillStyle='#ef4444';
      ctx.fillRect(e.x-e.w/2,e.y,e.w,e.h);
      ctx.fillStyle='#fbbf24';
      ctx.beginPath(); ctx.arc(e.x,e.y+12,6,0,Math.PI*2); ctx.fill();
    });
    // Boss
    if(st.boss){
      const b=st.boss;
      const pct=b.hp/b.maxHp;
      ctx.fillStyle=`hsl(${pct*120},80%,50%)`;
      ctx.fillRect(b.x-b.w/2,b.y,b.w,b.h);
      ctx.fillStyle='#fff'; ctx.font='bold 14px monospace'; ctx.textAlign='center';
      ctx.fillText(`BOSS`,b.x,b.y-18);
      // HP bar
      ctx.fillStyle='#333'; ctx.fillRect(b.x-b.w/2,b.y-12,b.w,8);
      ctx.fillStyle='#ef4444'; ctx.fillRect(b.x-b.w/2,b.y-12,b.w*pct,8);
    }
    // Bullets
    st.bullets.forEach(b=>{
      ctx.fillStyle=b.enemy?'#fbbf24':'#00f5ff';
      ctx.fillRect(b.x-b.w/2,b.y,b.w,b.h);
    });
    // Particles
    st.particles.forEach(p=>{
      ctx.fillStyle=p.color; ctx.globalAlpha=p.life/30;
      ctx.fillRect(p.x-2,p.y-2,4,4);
    });
    ctx.globalAlpha=1;
  };

  return (
    <div className="flex flex-col items-center gap-4">
      {showSubmit&&<ScoreSubmit game="Space Shooter" score={finalScore.current} onClose={()=>setShowSubmit(false)}/>}
      <div className="flex gap-4 text-white text-sm">
        <span className="bg-gray-800 px-3 py-1 rounded-lg">Score: <b className="text-yellow-400">{ui.score}</b></span>
        <span className="bg-gray-800 px-3 py-1 rounded-lg">Lives: <b className="text-red-400">{'❤️'.repeat(Math.max(0,ui.lives))}</b></span>
        <span className="bg-gray-800 px-3 py-1 rounded-lg">Wave: <b className="text-purple-400">{ui.wave}</b>{ui.wave%5===0&&<span className="text-red-400 ml-1">👾BOSS!</span>}</span>
      </div>
      <canvas ref={canvasRef} width={W} height={H} className="rounded-xl border-2 border-purple-500" />
      {!started&&<button onClick={startGame} className="bg-pink-600 hover:bg-pink-700 text-white font-bold px-8 py-3 rounded-xl">▶ Play Now</button>}
      {dead&&!showSubmit&&<button onClick={startGame} className="bg-pink-600 hover:bg-pink-700 text-white font-bold px-8 py-3 rounded-xl">🔄 Play Again</button>}
      <p className="text-gray-500 text-xs">← → Move &nbsp;|&nbsp; Space to Shoot &nbsp;|&nbsp; Every 5th wave = BOSS!</p>
    </div>
  );
}
