import * as THREE from 'three';
import { makeBird, makeDrone, makeSatellite, makePlane, makeRocket, makeUfo, makeUfoShot, makeHelicopter, makeMissile } from './obstacleModels.js';

const entries = [
  ['Bird', 'Feathered wings · animated flight', makeBird],
  ['Camera drone', 'Four spinning rotors · metal shell', makeDrone],
  ['Helicopter', 'Glass cockpit · spinning rotors', makeHelicopter],
  ['Guided missile', 'Metal shell · swept stabilizer fins', makeMissile],
  ['Passenger aircraft', 'Swept wing · glazed cockpit · propeller', T => makePlane(T, 'plane')],
  ['Jet aircraft', 'Turbine nacelles · swept tail', T => makePlane(T, 'jet')],
  ['Rocket', 'Ceramic body · hot exhaust plume', makeRocket],
  ['Satellite', 'Solar panels · dish antenna', T => makeSatellite(T, 'sat')],
  ['Space station', 'Orbital truss · panel arrays', T => makeSatellite(T, 'station')],
  ['UFO · level 40+', 'Patrolling saucer · plasma attack', makeUfo],
  ['Plasma bolt', 'Animated energy projectile', makeUfoShot],
];
const grid = document.querySelector('#grid');
const scenes = [];
for (const [title, detail, factory] of entries) {
  const card = document.createElement('section'); card.className = 'card';
  const canvas = document.createElement('canvas');
  const badge = document.createElement('span'); badge.className = 'badge'; badge.textContent = title.startsWith('UFO') ? 'LEVEL 40+' : 'AERIAL';
  const label = document.createElement('div'); label.className = 'label'; label.innerHTML = `<b>${title}</b><span>${detail}</span>`;
  card.append(canvas, badge, label); grid.append(card);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.18;
  const scene = new THREE.Scene(); scene.background = null;
  scene.add(new THREE.HemisphereLight(0xcde9ff, 0x1b2534, 1.6));
  const key = new THREE.DirectionalLight(0xfff1d7, 3.2); key.position.set(-6, 9, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0x45cfff, 2); rim.position.set(6, 2, -7); scene.add(rim);
  const object = factory(THREE); scene.add(object);
  const camera = new THREE.PerspectiveCamera(34, 1, .1, 100);
  if (title === 'Plasma bolt') camera.position.set(2, 1.5, 4);
  camera.position.set(10, 7, 16); camera.lookAt(0, 0, 0);
  scenes.push({ card, renderer, scene, camera, object, title });
}
function frame(now) {
  for (const item of scenes) {
    const { card, renderer, scene, camera, object, title } = item;
    const width = card.clientWidth, height = card.clientHeight;
    if (renderer.domElement.width !== Math.round(width * renderer.getPixelRatio()) || renderer.domElement.height !== Math.round(height * renderer.getPixelRatio())) {
      renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix();
    }
    object.rotation.y = Math.sin(now * .00022) * .25 + (title === 'Jet aircraft' ? Math.PI : 0);
    if (object.userData.bird) object.wings.forEach((wing, index) => wing.rotation.z = (index ? 1 : -1) * Math.sin(now * .009) * .42);
    if (object.userData.drone) object.rotors.forEach((rotor, index) => rotor.rotation.y += .045 * (index % 2 ? -1 : 1));
    if (object.userData.propeller) object.userData.propeller.rotation.x += .08;
    if (object.userData.mainRotor) object.userData.mainRotor.rotation.y += .06;
    if (object.userData.tailRotor) object.userData.tailRotor.rotation.x += .09;
    if (object.userData.rocketPlume) object.userData.rocketPlume.scale.setScalar(.9 + Math.sin(now * .018) * .1);
    if (object.userData.satellite) { object.rotation.y += .002; object.rotation.z = Math.sin(now * .0007) * .09; }
    if (object.userData.ufo) { object.userData.lights.forEach((light, index) => light.material.opacity = .5 + .5 * Math.sin(now * .004 + index * .6)); object.userData.emitter.material.opacity = .45 + .4 * Math.sin(now * .003); }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
