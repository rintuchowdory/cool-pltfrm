export default function ModeSelect({ onSelect }) {
  return (
    <div className="flex flex-col items-center gap-6 py-8">
      <h2 className="text-white text-2xl font-bold">Choose Mode</h2>
      <div className="flex gap-4">
        <button onClick={()=>onSelect('cpu')}
          className="bg-gradient-to-br from-purple-700 to-purple-900 hover:from-purple-600 hover:to-purple-800 text-white font-bold px-10 py-6 rounded-2xl text-center border border-purple-400 shadow-lg hover:scale-105 transition-all">
          <div className="text-4xl mb-2">🤖</div>
          <div className="text-lg">vs CPU</div>
          <div className="text-xs text-purple-300 mt-1">Solo challenge</div>
        </button>
        <button onClick={()=>onSelect('2p')}
          className="bg-gradient-to-br from-orange-700 to-red-900 hover:from-orange-600 hover:to-red-800 text-white font-bold px-10 py-6 rounded-2xl text-center border border-orange-400 shadow-lg hover:scale-105 transition-all">
          <div className="text-4xl mb-2">👥</div>
          <div className="text-lg">2 Players</div>
          <div className="text-xs text-orange-300 mt-1">Same keyboard</div>
        </button>
      </div>
    </div>
  );
}
