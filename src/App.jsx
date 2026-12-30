import { useEffect, useRef } from 'react';
import startGame from './game.js';

export default function App() {
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    startGame();
  }, []);

  return (
    <>
      <div id="fx"></div>
      <div className="p" id="top"><span id="skins"></span><button id="pause">⏸️</button><button id="mute">🔊</button><button id="cam">🎥</button><button id="reset">🔄</button><b id="info"></b></div>
      <div className="p" id="dist"><span>🏁</span><div id="bar"><div id="fill"></div><span id="riv"></span><span id="you">🪂</span></div><small id="m"></small></div>
      <div className="p" id="side"><button id="S" className="on">S</button><button id="M">M</button><button id="gear">🎨</button></div>
      <div className="p" id="steer"><span>↔</span><input id="x" type="range" min="-100" max="100" defaultValue="0" aria-label="steer" /><span>💨</span><input id="w" type="range" min="0" max="100" defaultValue="50" aria-label="wind" /></div>
      <div className="p" id="act"><button id="lift" aria-label="lift">⬆️</button><button id="dive" aria-label="dive">⬇️</button><button id="brake" aria-label="brake">✋</button><button id="dep" style={{ display: 'none' }} aria-label="deploy">🪂</button></div>
      <div className="p" id="shop"></div>
      <div className="p" id="tele"></div><div id="msg"></div>
    </>
  );
}
