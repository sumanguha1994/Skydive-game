import { useEffect, useRef } from 'react';
import startGame from './game.js';

export default function App() {
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    startGame();

    const installButton = document.getElementById('install');
    let installPrompt;
    const onInstallPrompt = event => {
      event.preventDefault();
      installPrompt = event;
      installButton.hidden = false;
    };
    const onInstall = async () => {
      if (!installPrompt) return;
      installPrompt.prompt();
      await installPrompt.userChoice;
      installPrompt = null;
      installButton.hidden = true;
    };
    const onInstalled = () => { installButton.hidden = true; };
    window.addEventListener('beforeinstallprompt', onInstallPrompt);
    window.addEventListener('appinstalled', onInstalled);
    installButton.addEventListener('click', onInstall);
    return () => {
      window.removeEventListener('beforeinstallprompt', onInstallPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      installButton.removeEventListener('click', onInstall);
    };
  }, []);

  return (
    <>
      <div id="fx"></div>
      <div className="p" id="top"><span id="brand"><img src="/icon.svg" alt="" /><b>SKY DIVE 3D</b></span><span id="skins"></span><button id="pause">⏸️</button><button id="mute">🔊</button><button id="cam">🎥</button><button id="reset">🔄</button><button id="petToggle" hidden aria-label="Toggle sky buddy">&#x1F43E;</button><button id="network" aria-label="Open group flight">&#128246;</button><b id="info"></b></div>
      <div className="p" id="dist"><span>🏁</span><div id="bar"><div id="fill"></div><span id="riv"></span><span id="you">🪂</span></div><small id="m"></small></div>
      <div className="p" id="side"><button id="S" className="on" aria-label="Solo flight">S</button><button id="M" aria-label="Race mode">M</button><button id="intro" aria-label="Open game tutorial">i</button><button id="gear" aria-label="Open color and coin shop">&#x1F3A8;</button></div>
      <div className="p" id="steer"><span>↔</span><input id="x" type="range" min="-100" max="100" defaultValue="0" aria-label="steer" /><span>💨</span><input id="w" type="range" min="0" max="100" defaultValue="50" aria-label="wind" /></div>
      <div className="p" id="act"><button id="left" aria-label="Steer left">&#x25C0;<small>LEFT</small></button><button id="lift" aria-label="Lift up">&#x25B2;<small>UP</small></button><button id="brake" aria-label="Brake">BRAKE<small>HOLD</small></button><button id="dive" aria-label="Go down">&#x25BC;<small>DOWN</small></button><button id="right" aria-label="Steer right">&#x25B6;<small>RIGHT</small></button></div>
      <button id="dep" className="deploy-button" style={{ display: 'none' }} aria-label="Deploy parachute">&#x1FA82; OPEN PARACHUTE</button>
      <div className="p" id="options"><button id="motion" aria-label="toggle motion steering" aria-pressed="false">Tilt: off</button><button id="music" aria-label="toggle background music" aria-pressed="false">Music: off</button><button id="install" hidden>Install app</button></div>
      <div className="p" id="shop"></div>
      <div className="p" id="tele"></div><div id="msg"></div><div id="toast" aria-live="polite"></div>
      <div id="spectateHud" hidden><span id="spectateName">Spectating</span><button id="spectateNext">Next flyer</button><button id="spectateExit">Exit</button></div>
      <div id="networkModal" hidden>
        <section className="network-card" role="dialog" aria-modal="true" aria-labelledby="networkTitle">
          <header><div><small>SKY DIVE 3D</small><h2 id="networkTitle">Group flight</h2></div><button id="networkClose" aria-label="Close group flight">&times;</button></header>
          <p className="network-help">Create a room and share its code, or enter a friend's code. Everyone in the room can fly together.</p>
          <label className="network-name">Your name<input id="networkName" maxLength="18" autoComplete="nickname" placeholder="Sky flyer" /></label>
          <button id="networkCreate" className="network-primary">Create group</button>
          <div className="network-join"><input id="networkCode" maxLength="8" placeholder="ROOM CODE" aria-label="Room code" /><button id="networkJoin">Join</button></div>
          <p id="networkStatus" className="network-status" aria-live="polite">Not connected</p>
          <div id="networkRoom" hidden>
            <div className="network-code-row"><div><small>INVITE CODE</small><strong id="networkRoomCode"></strong></div><button id="networkCopy">Copy invite</button></div>
            <div id="networkPlayers" className="network-players"></div>
            <button id="networkStart" className="network-primary" disabled>Start group flight</button>
            <button id="networkLeave" className="network-leave">Leave group</button>
          </div>
          <details className="social-panel">
            <summary>Account · Friends · Leaderboard</summary>
            <div id="accountGate">
              <label className="network-name">Username<input id="accountUsername" maxLength="24" autoComplete="username" placeholder="your_name" /></label>
              <label className="network-name">Email<input id="accountEmail" type="email" autoComplete="email" placeholder="you@example.com" /></label>
              <label className="network-name">Password<input id="accountPassword" type="password" minLength="8" autoComplete="current-password" placeholder="At least 8 characters" /></label>
              <div className="account-actions"><button id="accountCreate">Create account</button><button id="accountLogin">Sign in</button></div>
            </div>
            <div id="accountHub" hidden>
              <div className="account-identity"><span id="accountIdentity"></span><button id="accountLogout">Sign out</button></div>
              <div className="account-search"><input id="friendSearch" maxLength="24" placeholder="Find username" aria-label="Find a player by username" /><button id="friendSearchButton">Search</button></div>
              <div id="friendSearchResults" className="social-list"></div>
              <h3>Friend requests</h3><div id="friendRequests" className="social-list"></div>
              <h3>Friends</h3><div id="socialFriends" className="social-list"></div>
              <div className="leaderboard-heading"><h3>Online leaderboard</h3><button id="leaderboardRefresh">Refresh</button></div>
              <div id="leaderboardRows" className="leaderboard-list"></div>
              <div id="playInviteBanner" className="play-invite" hidden><span id="playInviteText"></span><button id="playInviteJoin">Join game</button></div>
            </div>
            <p id="accountStatus" className="network-status" aria-live="polite">Sign in to add friends and save online scores.</p>
          </details>
        </section>
      </div>
      <div id="tour" hidden><section><small id="tourCount"></small><h2 id="tourTitle"></h2><p id="tourText"></p><footer><button id="tourSkip">Skip</button><span><button id="tourBack">Back</button><button id="tourNext">Next</button></span></footer></section></div>
    </>
  );
}
