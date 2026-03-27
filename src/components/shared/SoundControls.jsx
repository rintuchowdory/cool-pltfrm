import { useState } from "react";
import { audio } from "@/lib/audioManager";

export default function SoundControls() {
  const [enabled, setEnabled] = useState(true);
  const [musicVol, setMusicVol] = useState(30);
  const [sfxVol, setSfxVol] = useState(60);
  const [open, setOpen] = useState(false);

  const toggle = () => {
    const on = audio.toggleEnabled();
    setEnabled(on);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {open && (
        <div className="mb-2 bg-gray-900 border border-purple-500 rounded-xl p-4 w-56 shadow-2xl">
          <p className="text-white font-bold mb-3 text-sm">🎵 Audio Settings</p>
          <div className="mb-3">
            <label className="text-gray-400 text-xs">Music Volume</label>
            <input type="range" min="0" max="100" value={musicVol}
              onChange={e => { setMusicVol(e.target.value); audio.setMusicVolume(e.target.value/100); }}
              className="w-full accent-purple-500" />
          </div>
          <div className="mb-3">
            <label className="text-gray-400 text-xs">SFX Volume</label>
            <input type="range" min="0" max="100" value={sfxVol}
              onChange={e => { setSfxVol(e.target.value); audio.setSfxVolume(e.target.value/100); }}
              className="w-full accent-purple-500" />
          </div>
          <button onClick={toggle}
            className={`w-full py-1 rounded-lg text-sm font-bold ${enabled ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'} text-white`}>
            {enabled ? '🔊 Sound ON' : '🔇 Sound OFF'}
          </button>
        </div>
      )}
      <button onClick={() => setOpen(!open)}
        className="bg-purple-600 hover:bg-purple-700 text-white rounded-full w-12 h-12 flex items-center justify-center shadow-lg text-xl">
        {enabled ? '🔊' : '🔇'}
      </button>
    </div>
  );
}
