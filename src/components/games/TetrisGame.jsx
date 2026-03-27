import { useState, useEffect, useCallback, useRef } from "react";
import { audio } from "@/lib/audioManager";
import ScoreSubmit from "../shared/ScoreSubmit";

const BOARD_W = 10, BOARD_H = 20;
const PIECES = {
  I: { shape: [[1,1,1,1]], color: '#00f5ff' },
  O: { shape: [[1,1],[1,1]], color: '#ffd700' },
  T: { shape: [[0,1,0],[1,1,1]], color: '#a855f7' },
  S: { shape: [[0,1,1],[1,1,0]], color: '#22c55e' },
  Z: { shape: [[1,1,0],[0,1,1]], color: '#ef4444' },
  J: { shape: [[1,0,0],[1,1,1]], color: '#3b82f6' },
  L: { shape: [[0,0,1],[1,1,1]], color: '#f97316' },
};
const PIECE_KEYS = Object.keys(PIECES);

const emptyBoard = () => Array.from({length:BOARD_H}, ()=>Array(BOARD_W).fill(null));

function randomPiece() {
  const k = PIECE_KEYS[Math.floor(Math.random()*PIECE_KEYS.length)];
  return { key: k, shape: PIECES[k].shape, color: PIECES[k].color, x: 3, y: 0 };
}

function rotate(shape) {
  return shape[0].map((_,i) => shape.map(r=>r[i]).reverse());
}

function isValid(board, piece, dx=0, dy=0, shape=null) {
  const s = shape || piece.shape;
  for (let r=0; r<s.length; r++) for (let c=0; c<s[r].length; c++) {
    if (!s[r][c]) continue;
    const nx = piece.x+c+dx, ny = piece.y+r+dy;
    if (nx<0||nx>=BOARD_W||ny>=BOARD_H) return false;
    if (ny>=0 && board[ny][nx]) return false;
  }
  return true;
}

function merge(board, piece) {
  const b = board.map(r=>[...r]);
  piece.shape.forEach((row,r) => row.forEach((v,c) => {
    if (v) b[piece.y+r][piece.x+c] = piece.color;
  }));
  return b;
}

function clearLines(board) {
  const kept = board.filter(r => r.some(c=>!c));
  const cleared = BOARD_H - kept.length;
  const newBoard = [...Array.from({length:cleared},()=>Array(BOARD_W).fill(null)), ...kept];
  return { board: newBoard, cleared };
}

export default function TetrisGame({ onClose }) {
  const [board, setBoard] = useState(emptyBoard());
  const [piece, setPiece] = useState(null);
  const [next, setNext] = useState(null);
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [level, setLevel] = useState(1);
  const [gameOver, setGameOver] = useState(false);
  const [started, setStarted] = useState(false);
  const [showSubmit, setShowSubmit] = useState(false);
  const boardRef = useRef(board);
  const pieceRef = useRef(piece);
  boardRef.current = board;
  pieceRef.current = piece;

  const speed = Math.max(100, 600 - (level-1)*50);

  const spawnPiece = useCallback((nextP, currentBoard) => {
    const p = nextP || randomPiece();
    const n = randomPiece();
    if (!isValid(currentBoard || boardRef.current, p)) {
      audio.playDie();
      setGameOver(true);
      setShowSubmit(true);
      audio.stopMusic();
      return;
    }
    setPiece(p);
    setNext(n);
  }, []);

  const lockPiece = useCallback(() => {
    const p = pieceRef.current;
    const b = boardRef.current;
    if (!p) return;
    const merged = merge(b, p);
    const { board: newBoard, cleared } = clearLines(merged);
    if (cleared > 0) {
      cleared >= 4 ? audio.playTetrisTetris() : audio.playTetrisLine();
      const pts = [0,100,300,500,800][cleared] * level;
      setScore(s => s + pts);
      setLines(l => {
        const nl = l + cleared;
        const newLevel = Math.floor(nl/10)+1;
        if (newLevel > level) { audio.playLevelUp(); setLevel(newLevel); }
        return nl;
      });
    }
    setBoard(newBoard);
    spawnPiece(null, newBoard);
  }, [level, spawnPiece]);

  // Drop timer
  useEffect(() => {
    if (!started || gameOver || !piece) return;
    const t = setInterval(() => {
      if (isValid(boardRef.current, pieceRef.current, 0, 1)) {
        setPiece(p => p ? {...p, y: p.y+1} : p);
      } else {
        lockPiece();
      }
    }, speed);
    return () => clearInterval(t);
  }, [started, gameOver, piece, speed, lockPiece]);

  // Keys
  useEffect(() => {
    const handle = e => {
      if (!started || gameOver || !pieceRef.current) return;
      const p = pieceRef.current;
      const b = boardRef.current;
      if (e.key==='ArrowLeft' && isValid(b,p,-1)) { audio.playBounce(); setPiece(pp=>({...pp,x:pp.x-1})); }
      if (e.key==='ArrowRight' && isValid(b,p,1)) { audio.playBounce(); setPiece(pp=>({...pp,x:pp.x+1})); }
      if (e.key==='ArrowDown') { if(isValid(b,p,0,1)) setPiece(pp=>({...pp,y:pp.y+1})); else lockPiece(); }
      if (e.key==='ArrowUp') {
        const r = rotate(p.shape);
        if (isValid(b,{...p,shape:r})) { audio.playBounce(); setPiece(pp=>({...pp,shape:r})); }
      }
      if (e.key===' ') {
        let ny = p.y;
        while (isValid(b,p,0,ny-p.y+1)) ny++;
        setPiece(pp=>({...pp,y:ny}));
        setTimeout(lockPiece, 50);
      }
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [started, gameOver, lockPiece]);

  const start = () => {
    setBoard(emptyBoard()); setScore(0); setLines(0); setLevel(1);
    setGameOver(false); setShowSubmit(false); setStarted(true);
    audio.playTetrisMusic();
    const p = randomPiece(); const n = randomPiece();
    setPiece(p); setNext(n);
  };

  // Render board with active piece
  const displayBoard = board.map(r=>[...r]);
  if (piece) {
    piece.shape.forEach((row,r) => row.forEach((v,c) => {
      if (v && piece.y+r>=0) displayBoard[piece.y+r][piece.x+c] = piece.color;
    }));
  }

  return (
    <div className="flex flex-col items-center gap-4 p-4">
      {showSubmit && <ScoreSubmit game="Tetris" score={score} onClose={()=>{setShowSubmit(false);}} />}
      <div className="flex gap-6 items-start">
        {/* Board */}
        <div className="border-2 border-purple-500 rounded-lg overflow-hidden" style={{display:'grid',gridTemplateRows:`repeat(${BOARD_H},1fr)`}}>
          {displayBoard.map((row,r)=>(
            <div key={r} style={{display:'flex'}}>
              {row.map((cell,c)=>(
                <div key={c} style={{width:28,height:28,background:cell||'#1a1a2e',border:'1px solid #16213e',boxSizing:'border-box',borderRadius:2}} />
              ))}
            </div>
          ))}
        </div>
        {/* Side panel */}
        <div className="flex flex-col gap-4 min-w-28">
          <div className="bg-gray-800 rounded-xl p-3 text-center">
            <p className="text-gray-400 text-xs">SCORE</p>
            <p className="text-white font-bold text-xl">{score}</p>
          </div>
          <div className="bg-gray-800 rounded-xl p-3 text-center">
            <p className="text-gray-400 text-xs">LEVEL</p>
            <p className="text-purple-400 font-bold text-xl">{level}</p>
          </div>
          <div className="bg-gray-800 rounded-xl p-3 text-center">
            <p className="text-gray-400 text-xs">LINES</p>
            <p className="text-green-400 font-bold text-xl">{lines}</p>
          </div>
          {next && (
            <div className="bg-gray-800 rounded-xl p-3 text-center">
              <p className="text-gray-400 text-xs mb-2">NEXT</p>
              <div className="flex flex-col items-center gap-0.5">
                {next.shape.map((row,r)=>(
                  <div key={r} className="flex gap-0.5">
                    {row.map((v,c)=>(
                      <div key={c} style={{width:16,height:16,background:v?next.color:'transparent',borderRadius:2}} />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      {!started && !gameOver && (
        <button onClick={start} className="bg-purple-600 hover:bg-purple-700 text-white font-bold px-8 py-3 rounded-xl">▶ Start Tetris</button>
      )}
      {gameOver && !showSubmit && (
        <button onClick={start} className="bg-purple-600 hover:bg-purple-700 text-white font-bold px-8 py-3 rounded-xl">🔄 Play Again</button>
      )}
      <p className="text-gray-500 text-xs">← → Move &nbsp;|&nbsp; ↑ Rotate &nbsp;|&nbsp; ↓ Soft Drop &nbsp;|&nbsp; Space Hard Drop</p>
    </div>
  );
}
