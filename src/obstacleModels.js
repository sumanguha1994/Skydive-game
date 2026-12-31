const standard = (T, color, metalness = 0, roughness = .55, emissive = 0) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, emissive, emissiveIntensity: emissive ? .4 : 0 });
const put = (T, parent, geometry, material, x = 0, y = 0, z = 0) => {
  const object = new T.Mesh(geometry, material);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
};
const oval = (T, parent, material, x, y, z, sx, sy, sz, radius = 1) => {
  const object = put(T, parent, new T.SphereGeometry(radius, 24, 16), material, x, y, z);
  object.scale.set(sx, sy, sz);
  return object;
};
const link = (T, parent, a, b, radius, material) => {
  const start = new T.Vector3(...a), end = new T.Vector3(...b), direction = end.clone().sub(start);
  const object = put(T, parent, new T.CylinderGeometry(radius * .82, radius, direction.length(), 10), material);
  object.position.copy(start).add(end).multiplyScalar(.5);
  object.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), direction.normalize());
  return object;
};

export function makeBird(T) {
  const bird = new T.Group();
  const palettes = [[0x4b372b, 0x8a633e, 0xb78150, 0xe9e4d8], [0x45484b, 0x6a7074, 0x9ba1a4, 0xd9d8d2], [0x6b3f29, 0x9a6040, 0xc5895b, 0xf0e6d3]];
  const colors = palettes[Math.random() * palettes.length | 0];
  const bodyMat = standard(T, colors[0], .02, .85), wingMat = standard(T, colors[1], .02, .86), featherMat = standard(T, colors[2], .01, .88), bellyMat = standard(T, colors[3], 0, .9);
  const beakMat = standard(T, 0xb9752e, .05, .62), eyeMat = standard(T, 0x101416, .1, .16);
  oval(T, bird, bodyMat, 0, 0, 0, .8, .47, 1.25);
  oval(T, bird, bellyMat, 0, -.13, .46, .54, .33, .77);
  oval(T, bird, bodyMat, 0, .29, 1.03, .45, .42, .48);
  bird.wings = [];
  for (const side of [-1, 1]) {
    oval(T, bird, eyeMat, side * .36, .37, 1.34, .11, .105, .09);
    oval(T, bird, new T.MeshBasicMaterial({ color: 0xffffff }), side * .38, .41, 1.405, .035, .035, .035);
    const wing = new T.Group();
    wing.position.set(side * .46, .16, .05);
    bird.add(wing);
    bird.wings.push(wing);
    oval(T, wing, wingMat, side * .67, 0, -.08, 1, .105, .38);
    for (let i = 0; i < 5; i++) oval(T, wing, i < 2 ? featherMat : wingMat, side * (1.18 + (i % 2) * .12), -.025, -.3 - i * .16, .48 - i * .025, .068, .16);
    link(T, bird, [side * .22, -.35, .12], [side * .22, -.66, .12], .045, beakMat);
    const foot = put(T, bird, new T.CylinderGeometry(.025, .035, .35, 7), beakMat, side * .22, -.68, .25);
    foot.rotation.x = 1.18;
  }
  const bill = put(T, bird, new T.ConeGeometry(.18, .52, 12), beakMat, 0, .19, 1.62);
  bill.rotation.x = Math.PI / 2;
  const tail = new T.Group();
  tail.position.set(0, -.02, -1);
  tail.rotation.x = -.18;
  bird.add(tail);
  for (let i = -1; i <= 1; i++) {
    const feather = put(T, tail, new T.ConeGeometry(.19, 1.05, 10), i ? wingMat : featherMat, i * .19, -.02, -.42);
    feather.rotation.x = -1.48;
    feather.rotation.z = i * -.16;
  }
  bird.userData.bird = true;
  return bird;
}

export function makeDrone(T) {
  const drone = new T.Group(), frame = standard(T, 0x252b32, .68, .32), shell = standard(T, 0x454e56, .6, .3), glass = standard(T, 0x172c3b, .22, .18, 0x0c2633);
  oval(T, drone, shell, 0, 0, 0, .78, .26, .86);
  oval(T, drone, frame, 0, .18, 0, .56, .17, .62);
  oval(T, drone, glass, 0, -.02, .69, .28, .22, .13);
  drone.rotors = [];
  const bladeMat = standard(T, 0x171b1f, .5, .35);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    link(T, drone, [x * .34, .02, z * .34], [x * 1.37, .04, z * 1.37], .105, frame);
    const rotor = new T.Group();
    rotor.position.set(x * 1.42, .08, z * 1.42);
    drone.add(rotor);
    drone.rotors.push(rotor);
    put(T, rotor, new T.CylinderGeometry(.17, .2, .16, 12), shell);
    const blade = put(T, rotor, new T.BoxGeometry(1.55, .045, .14), bladeMat, 0, .11, 0);
    put(T, rotor, new T.BoxGeometry(.14, .045, 1.55), bladeMat, 0, .115, 0);
  }
  drone.userData.drone = true;
  return drone;
}

export function makeSatellite(T, kind = 'sat') {
  const satellite = new T.Group(), scale = kind === 'station' ? 2.2 : kind === 'starlink' ? .72 : 1;
  const foil = standard(T, 0xc8a86a, .72, .34), alloy = standard(T, 0xaeb8c2, .82, .28);
  const panel = standard(T, 0x142d56, .56, .3, 0x071326), grid = standard(T, 0x4b83ba, .4, .38, 0x102946);
  put(T, satellite, new T.BoxGeometry(2.6 * scale, 2.2 * scale, 3.1 * scale), foil);
  put(T, satellite, new T.BoxGeometry(2.1 * scale, 1.8 * scale, 2.4 * scale), alloy, 0, 0, .12 * scale);
  for (const side of [-1, 1]) {
    const wing = new T.Group();
    wing.position.x = side * 1.35 * scale;
    wing.rotation.z = side * .035;
    satellite.add(wing);
    put(T, wing, new T.BoxGeometry(4.1 * scale, .14 * scale, 2.65 * scale), panel, side * 2.05 * scale);
    for (let i = 1; i < 5; i++) put(T, wing, new T.BoxGeometry(.045 * scale, .035 * scale, 2.57 * scale), grid, side * i * .82 * scale, .09 * scale);
    for (let i = 1; i < 3; i++) put(T, wing, new T.BoxGeometry(4.05 * scale, .035 * scale, .045 * scale), grid, side * 2.05 * scale, .09 * scale, (i - 1.5) * .88 * scale);
    link(T, satellite, [side * .9 * scale, 0, 0], [side * 1.35 * scale, 0, 0], .075 * scale, alloy);
  }
  const dish = put(T, satellite, new T.SphereGeometry(.78 * scale, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: 0xdce3e9, metalness: .62, roughness: .27, side: T.DoubleSide }), .9 * scale, .78 * scale, 1.65 * scale);
  dish.rotation.x = Math.PI / 2;
  link(T, satellite, [.25 * scale, .65 * scale, 1.25 * scale], [.9 * scale, .78 * scale, 1.65 * scale], .055 * scale, alloy);
  oval(T, satellite, new T.MeshBasicMaterial({ color: 0x74d7ff }), 0, -.2 * scale, 1.58 * scale, .16 * scale, .16 * scale, .16 * scale);
  if (kind === 'station') for (const side of [-1, 1]) {
    link(T, satellite, [side * .8 * scale, -.75 * scale, 0], [side * 1.8 * scale, -1.15 * scale, 0], .09 * scale, alloy);
    put(T, satellite, new T.BoxGeometry(4.1 * scale, .13 * scale, .09 * scale), alloy, side * 3.8 * scale, -1.15 * scale);
  }
  satellite.userData.satellite = true;
  return satellite;
}

function wingGeometry(T, points, depth = .16) {
  const shape = new T.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (const [x, z] of points.slice(1)) shape.lineTo(x, z);
  shape.closePath();
  const geometry = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: .045, bevelThickness: .045, bevelSegments: 2, curveSegments: 12 });
  geometry.rotateX(Math.PI / 2);
  return geometry;
}

export function makePlane(T, kind = 'plane') {
  const plane = new T.Group(), jet = kind === 'jet';
  const skin = standard(T, jet ? 0x65717b : 0xcbd2d7, .64, .3), paint = standard(T, jet ? 0x28323c : 0xe5e8e9, .4, .36), trim = standard(T, 0xc73335, .3, .4), glass = new T.MeshPhysicalMaterial({ color: 0x203848, metalness: .16, roughness: .14, clearcoat: .9, transparent: true, opacity: .92 });
  oval(T, plane, skin, 0, 0, 0, 6.4, .78, .82);
  const nose = put(T, plane, new T.ConeGeometry(.78, 2.4, 24), paint, 5.25, 0, 0);
  nose.rotation.z = -Math.PI / 2;
  oval(T, plane, glass, 2.6, .51, 0, 1.35, .29, .5);
  const wing = put(T, plane, wingGeometry(T, [[.5, -.75], [-.9, -5.7], [-2.2, -5.7], [-1.55, -.75], [-1.55, .75], [-2.2, 5.7], [-.9, 5.7], [.5, .75]]), paint, 0, .13);
  wing.material.side = T.DoubleSide;
  const tailplane = put(T, plane, wingGeometry(T, [[-4.25, -.42], [-5.05, -2.55], [-5.95, -2.55], [-5.45, -.42], [-5.45, .42], [-5.95, 2.55], [-5.05, 2.55], [-4.25, .42]], .12), skin, 0, .18);
  tailplane.material.side = T.DoubleSide;
  const fin = put(T, plane, new T.BoxGeometry(1.75, 1.55, .16), trim, -4.55, .82, 0);
  fin.rotation.z = -.18;
  for (const side of [-1, 1]) {
    oval(T, plane, standard(T, side < 0 ? 0xff5148 : 0x55d99c, .08, .35, side < 0 ? 0x5a100c : 0x0b3520), -.9, .02, side * 5.35, .13, .1, .12);
    if (jet) {
      const engine = put(T, plane, new T.CylinderGeometry(.5, .66, 2.1, 24), skin, -1.45, -.7, side * 1.25);
      engine.rotation.z = Math.PI / 2;
      const intake = put(T, plane, new T.TorusGeometry(.49, .07, 10, 24), paint, -.4, -.7, side * 1.25);
      intake.rotation.z = Math.PI / 2;
    } else {
      const prop = new T.Group(); prop.position.set(6.15, 0, 0); plane.add(prop);
      for (let i = 0; i < 3; i++) { const blade = put(T, prop, new T.BoxGeometry(.12, 1.9, .2), skin, 0, 0, 0); blade.rotation.x = i * Math.PI / 3; }
      plane.userData.propeller = prop;
    }
  }
  oval(T, plane, trim, -5.25, -.02, 0, .28, .12, .15);
  plane.userData.plane = true;
  return plane;
}

export function makeRocket(T) {
  const rocket = new T.Group(), shell = standard(T, 0xd9dee2, .48, .32), noseMat = standard(T, 0x202a32, .38, .27), accent = standard(T, 0xd74835, .42, .34), windowMat = new T.MeshPhysicalMaterial({ color: 0x183144, metalness: .2, roughness: .12, clearcoat: 1 });
  put(T, rocket, new T.CylinderGeometry(.76, .88, 5.4, 28, 1), shell, 0, 0, 0);
  put(T, rocket, new T.ConeGeometry(.78, 1.75, 28), noseMat, 0, 3.5, 0);
  put(T, rocket, new T.CylinderGeometry(.79, .79, .24, 28), accent, 0, -1.7, 0);
  put(T, rocket, new T.TorusGeometry(.77, .055, 10, 32), shell, 0, 2.15, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 3; i++) {
    const window = put(T, rocket, new T.SphereGeometry(.19, 16, 12), windowMat, 0, .4 + i * .7, .73);
    window.scale.set(1, .85, .5);
  }
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2;
    const finShape = new T.Shape();
    finShape.moveTo(.65, -1.5); finShape.lineTo(1.58, -2.65); finShape.lineTo(1.42, -.85); finShape.lineTo(.72, -.55); finShape.closePath();
    const fin = put(T, rocket, new T.ExtrudeGeometry(finShape, { depth: .14, bevelEnabled: true, bevelSize: .045, bevelThickness: .04, bevelSegments: 2 }), accent, 0, 0, -.07);
    fin.rotation.y = angle; fin.material.side = T.DoubleSide;
  }
  const plume = new T.Group(); plume.position.y = -2.65; rocket.add(plume);
  const orange = new T.MeshBasicMaterial({ color: 0xff6a19, transparent: true, opacity: .76, depthWrite: false, blending: T.AdditiveBlending });
  const core = new T.MeshBasicMaterial({ color: 0xffdf9a, transparent: true, opacity: .9, depthWrite: false, blending: T.AdditiveBlending });
  const outer = put(T, plume, new T.ConeGeometry(.78, 2.7, 20), orange); outer.rotation.z = Math.PI;
  const inner = put(T, plume, new T.ConeGeometry(.34, 1.8, 18), core, 0, -.15); inner.rotation.z = Math.PI;
  rocket.userData.rocketPlume = plume;
  return rocket;
}

export function makeUfo(T) {
  const ufo = new T.Group(), hull = standard(T, 0x7c8994, .82, .24), rim = standard(T, 0xc7d1d7, .88, .2), dark = standard(T, 0x18232d, .58, .23), glass = new T.MeshPhysicalMaterial({ color: 0x426779, metalness: .18, roughness: .12, transparent: true, opacity: .8, clearcoat: 1, emissive: 0x0b2431, emissiveIntensity: .34 });
  const saucer = oval(T, ufo, hull, 0, 0, 0, 5.1, .72, 3.6);
  const upper = put(T, ufo, new T.SphereGeometry(2.15, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2), glass, 0, .34, 0);
  upper.scale.set(1.15, .85, 1.1);
  const crown = put(T, ufo, new T.SphereGeometry(.3, 18, 12), rim, 0, 2.15, 0); crown.scale.set(1.3, .65, 1.1);
  const band = put(T, ufo, new T.TorusGeometry(3.78, .2, 14, 56), rim, 0, -.02, 0); band.rotation.x = Math.PI / 2; band.scale.set(1.28, .82, 1);
  put(T, ufo, new T.CylinderGeometry(1.35, 2.35, .7, 32), dark, 0, -.52, 0);
  ufo.userData.lights = [];
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI * 2 / 12, color = i % 3 === 0 ? 0xff9d4d : i % 3 === 1 ? 0x64e8ff : 0xa8f2cf;
    const light = put(T, ufo, new T.SphereGeometry(.2, 16, 10), new T.MeshBasicMaterial({ color, transparent: true, opacity: .85 }), Math.cos(a) * 4.15, -.2, Math.sin(a) * 2.92);
    ufo.userData.lights.push(light);
  }
  for (let i = 0; i < 3; i++) {
    const strut = put(T, ufo, new T.CylinderGeometry(.12, .18, .65, 12), rim, 0, -1.05, 0); strut.rotation.z = i * Math.PI / 3;
  }
  const emitter = put(T, ufo, new T.SphereGeometry(.46, 20, 14), new T.MeshBasicMaterial({ color: 0x44dfff, transparent: true, opacity: .85 }), 0, -1.28, 0);
  emitter.scale.set(1.2, .55, 1.2);
  ufo.userData.emitter = emitter;
  ufo.userData.ufo = true;
  return ufo;
}

export function makeUfoShot(T) {
  const shot = new T.Group();
  const halo = put(T, shot, new T.SphereGeometry(.66, 20, 14), new T.MeshBasicMaterial({ color: 0x38dfff, transparent: true, opacity: .2, depthWrite: false, blending: T.AdditiveBlending }));
  const core = put(T, shot, new T.SphereGeometry(.3, 20, 16), new T.MeshBasicMaterial({ color: 0xc6faff, toneMapped: false }));
  core.scale.set(.8, 1.4, .8);
  const ring = put(T, shot, new T.TorusGeometry(.45, .08, 10, 28), new T.MeshBasicMaterial({ color: 0x27cfff, transparent: true, opacity: .85, depthWrite: false, blending: T.AdditiveBlending }));
  ring.rotation.x = Math.PI / 2;
  const tail = put(T, shot, new T.ConeGeometry(.3, 2.2, 16), new T.MeshBasicMaterial({ color: 0x3bdcff, transparent: true, opacity: .48, depthWrite: false, blending: T.AdditiveBlending }), 0, -1.25, 0);
  tail.rotation.x = Math.PI;
  shot.userData.halo = halo;
  return shot;
}


export function makeHelicopter(T) {
  const helicopter = new T.Group(), paint = standard(T, 0x33434a, .62, .32), accent = standard(T, 0xe3a63b, .46, .34), glass = new T.MeshPhysicalMaterial({ color: 0x234a5a, metalness: .14, roughness: .12, transparent: true, opacity: .88, clearcoat: .9 });
  oval(T, helicopter, paint, 0, 0, 0, 2.15, 1.02, 1.12);
  const canopy = oval(T, helicopter, glass, .86, .38, .02, 1.18, .68, .93);
  canopy.rotation.z = -.1;
  oval(T, helicopter, accent, -1.05, -.08, 0, 1.02, .84, 1.04);
  link(T, helicopter, [-1.65, .1, 0], [-7.8, .36, 0], .25, paint);
  const fin = put(T, helicopter, new T.BoxGeometry(1.35, .13, 1.16), accent, -7.25, .7, 0); fin.rotation.z = -.13;
  put(T, helicopter, new T.BoxGeometry(.38, 1.75, .12), accent, -7.4, .2, 0);
  helicopter.userData.mainRotor = new T.Group(); helicopter.userData.mainRotor.position.set(-.4, 1.2, 0); helicopter.add(helicopter.userData.mainRotor);
  put(T, helicopter.userData.mainRotor, new T.CylinderGeometry(.18, .22, .45, 16), paint, 0, .13, 0);
  const blade = standard(T, 0x171d22, .55, .32);
  for (let i = 0; i < 4; i++) { const b = put(T, helicopter.userData.mainRotor, new T.BoxGeometry(6.2, .09, .36), blade); b.rotation.y = i * Math.PI / 4; }
  helicopter.userData.tailRotor = new T.Group(); helicopter.userData.tailRotor.position.set(-7.5, .35, .36); helicopter.add(helicopter.userData.tailRotor);
  for (let i = 0; i < 4; i++) { const b = put(T, helicopter.userData.tailRotor, new T.BoxGeometry(.12, 1.45, .2), blade); b.rotation.z = i * Math.PI / 4; }
  for (const z of [-.78, .78]) { link(T, helicopter, [-1.45, -.68, z], [1.2, -.68, z], .11, paint); link(T, helicopter, [-1.15, -.1, z * .82], [-1.45, -.65, z], .09, paint); link(T, helicopter, [.9, -.12, z * .82], [1.2, -.65, z], .09, paint); }
  for (const side of [-1, 1]) oval(T, helicopter, new T.MeshBasicMaterial({ color: side < 0 ? 0xe7463c : 0xffd27d }), -.28, .1, side * 1.08, .18, .12, .1);
  helicopter.userData.helicopter = true;
  return helicopter;
}

export function makeMissile(T) {
  const missile = new T.Group(), shell = standard(T, 0xb9c3c8, .66, .27), dark = standard(T, 0x333e45, .68, .28), red = standard(T, 0xb74336, .48, .34), glass = new T.MeshPhysicalMaterial({ color: 0x152934, metalness: .3, roughness: .13, clearcoat: 1 });
  const body = put(T, missile, new T.CylinderGeometry(.6, .72, 5.8, 28, 1), shell); body.rotation.z = Math.PI / 2;
  const nose = put(T, missile, new T.ConeGeometry(.6, 1.9, 28), dark, 3.8); nose.rotation.z = -Math.PI / 2;
  const band = put(T, missile, new T.CylinderGeometry(.735, .735, .22, 28), red, -1.5); band.rotation.z = Math.PI / 2;
  for (const side of [-1, 1]) for (const zSide of [-1, 1]) {
    const shape = new T.Shape(); shape.moveTo(-1.1, .55); shape.lineTo(-2.7, 1.72); shape.lineTo(-2.55, -.24); shape.lineTo(-1.1, -.58); shape.closePath();
    const fin = put(T, missile, new T.ExtrudeGeometry(shape, { depth: .12, bevelEnabled: true, bevelSize: .035, bevelThickness: .03, bevelSegments: 2 }), red, 0, 0, zSide * .42); fin.rotation.x = side < 0 ? 0 : Math.PI; fin.material.side = T.DoubleSide;
  }
  for (let i = 0; i < 3; i++) { const sensor = put(T, missile, new T.SphereGeometry(.16, 14, 10), glass, 1.45 - i * .52, .49, .2); sensor.scale.set(1.35, .62, .7); }
  const nozzle = put(T, missile, new T.TorusGeometry(.5, .09, 10, 24), dark, -2.85); nozzle.rotation.y = Math.PI / 2;
  missile.userData.missile = true;
  return missile;
}
