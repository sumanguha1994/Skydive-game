import * as T from 'three';
import { createMultiplayer } from './multiplayer.js';
import { createSocial } from './social.js';
import { makeBird, makeDrone, makeSatellite, makePlane, makeRocket, makeUfo, makeUfoShot, makeHelicopter, makeMissile } from './obstacleModels.js';

export default function startGame() {
    const $ = id => document.getElementById(id), R = (a, b) => a + Math.random() * (b - a), MAX_STAGE = 500, BALANCE_STAGE = 50;
    let save = { coins: 0, stage: 1, max: 1, level: 0, turn: 0, up: 0, c1: '#ff5a36', c2: '#ffd23f', suit: '#2458d6', best: {}, flights: 0, spd: 0, chute: 0, shield: 0, cond: 100, pet: 0, petBuddy: 'bird', petLv: 1, petHealth: 0 };
    try { Object.assign(save, JSON.parse(localStorage.sky || '{}')) } catch (e) { }
    const keep = () => { try { localStorage.sky = JSON.stringify(save) } catch (e) { } };
    save.stage = Math.max(1, Math.min(MAX_STAGE, Number(save.stage) || 1)); save.max = Math.max(1, Math.min(MAX_STAGE, Number(save.max) || 1));
    save.petLv = Math.max(1, Math.min(10, Number(save.petLv) || 1)); save.petHealth = Math.max(0, Number(save.petHealth) || 0); save.petBuddy = ['bird', 'drone', 'heli', 'plane', 'jet', 'rocket', 'missile', 'sat', 'station', 'starlink'].includes(save.petBuddy) ? save.petBuddy : 'bird'; if (save.pet && !save.petHealth) save.petHealth = 1;
    // name, sky, ground, sea, road, prop
    const TH = [['Tropical Beach', 0x6fd0ff, 0xf2d99a, 0x0aa5b5, 0x555a66, 0x1f9d4c, 'palm', 0xffffff], ['Golden Desert', 0xffd08a, 0xe8b45c, 0xd99a45, 0xc08a4a, 0x3f8f4a, 'cactus', 0xf6cf86], ['Snowy Mountains', 0xbcd8f0, 0xeef6ff, 0x8fb4d8, 0xc9d6e4, 0x8793a8, 'peak', 0xffffff], ['Island Paradise', 0x7ae7ff, 0xffe6a8, 0x00c2c7, 0xb07b45, 0x22b455, 'island', 0xffffff], ['Heaven', 0xbfe0ff, 0xfff6d8, 0xf4f0ff, 0xffe08a, 0xffd35c, 'pillar', 0xffffff], ['Hell', 0x4a0d0d, 0x2a1414, 0xd63a00, 0x3b2a2a, 0x1d1010, 'spike', 0xffd000], ['Neon Night City', 0x14113a, 0x2a2350, 0x101b55, 0x25252f, 0xff3fd0, 'city', 0x22e5ff], ['Deep Jungle', 0x9fe3c0, 0x2f7d3a, 0x2f7f6a, 0x5a5148, 0x0f6b2c, 'jungle', 0xcfeee0], ['Cherry Blossom', 0xffd3e2, 0xc9dc9a, 0x4aa9c9, 0x6a6478, 0xff8fc0, 'blossom', 0xffffff], ['Candy Land', 0xffc4f0, 0xa8f0c6, 0xff7ac8, 0x8a63d2, 0xff4d6d, 'candy', 0xffffff], ['Village Roads', 0xa9d9ff, 0x94ad67, 0x4d91a8, 0x514d4b, 0x3c8b45, 'village', 0xffd98b], ['Amazon Rainforest', 0x71cba2, 0x39734b, 0x26766b, 0x464d47, 0x176b43, 'jungle', 0xb2e89b]];
    let tm = 0, M = null;
    function prog(k, n) { if (!M || M.done || M.k != k) return; M.n += n; if (M.n >= M.goal) { M.done = true; save.coins += 100; keep(); hud(); beep(700, .5, 'triangle', 1400); if (st == 'fly') { show('<div class="big">🏅</div>+100 🪙', false); setTimeout(() => st == 'fly' && show('', false), 1200) } } }
    const DRY = ['cactus', 'peak', 'pillar'], LANES = ['palm', 'city', 'jungle', 'blossom', 'candy'];
    const ren = new T.WebGLRenderer({ antialias: true }); ren.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); document.body.prepend(ren.domElement);
    const cam = new T.PerspectiveCamera(65, 1, .5, 2500); let scene, world;
    const fit = () => { ren.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 72 : 65; cam.updateProjectionMatrix() }; onresize = fit; fit();
    const ramp = new T.DataTexture(new Uint8Array([120, 120, 120, 255, 200, 200, 200, 255, 255, 255, 255, 255]), 3, 1, T.RGBAFormat); ramp.needsUpdate = true;
    const mat = c => new T.MeshToonMaterial({ color: c, gradientMap: ramp, side: T.DoubleSide }), ink = new T.MeshBasicMaterial({ color: 0x14142b, side: T.BackSide });
    function outline(g) { const a = []; g.traverse(m => { if (m.isMesh && !m.material.transparent && m.material !== ink) { m.geometry.computeBoundingSphere(); if (m.geometry.boundingSphere.center.length() < .2) a.push(m) } }); a.forEach(m => { const o = new T.Mesh(m.geometry, ink); o.scale.setScalar(1.15); m.add(o) }) }
    ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap;
    let sun, dome, streak, blob, tod = 0, torch, rescue;
    function tex(w, h, draw, rx = 1, ry = 1) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t }
    const speck = (x, w, h, n) => { for (let i = 0; i < n; i++) { x.fillStyle = Math.random() < .5 ? '#0002' : '#fff2'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2) } };
    const puff = tex(128, 128, x => { const g = x.createRadialGradient(64, 64, 8, 64, 64, 62); g.addColorStop(0, '#ffff'); g.addColorStop(.6, '#fffb'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 128, 128) });
    const limb = (p, a, b, r1, r2, c) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), m = mesh(new T.CylinderGeometry(r2, r1, d.length(), 12), c, p); m.position.copy(A).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); mesh(new T.SphereGeometry(r2, 10, 8), m.material, p, ...b); return m };
    function mesh(g, c, p, x = 0, y = 0, z = 0) { const m = new T.Mesh(g, typeof c == 'object' ? c : mat(c)); m.position.set(x, y, z); p.add(m); return m }
    const box = (p, w, h, d, c, x, y, z) => mesh(new T.BoxGeometry(w, h, d), c, p, x, y, z), ball = (p, r, c, x, y, z) => mesh(new T.SphereGeometry(r, 10, 8), c, p, x, y, z), cone = (p, r, h, c, x, y, z) => mesh(new T.ConeGeometry(r, h, 8), c, p, x, y, z);
    function grad(a, b, name = '') { return new T.MeshToonMaterial({ gradientMap: ramp, side: T.DoubleSide, map: tex(576, 64, x => { const l = x.createLinearGradient(0, 0, 576, 0); l.addColorStop(0, a); l.addColorStop(.5, b); l.addColorStop(1, a); x.fillStyle = l; x.fillRect(0, 0, 576, 64); for (let i = 0; i <= 18; i++) { x.fillStyle = i % 2 ? '#0002' : '#0007'; x.fillRect(i * 32 - 1, 0, i % 2 ? 2 : 4, 64) } x.fillStyle = '#fff5'; x.fillRect(0, 30, 576, 3); if (name) { const label = name.slice(0, 24), size = Math.min(21, 520 / Math.max(1, label.length * .62)); x.save(); x.translate(288, 32); x.rotate(Math.PI); x.font = '900 ' + size + 'px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 4; x.strokeStyle = '#111827'; x.strokeText(label, 0, 0); x.fillStyle = '#fff'; x.fillText(label, 0, 0); x.restore() } }) }) }
    const rib = (s, c, t) => { const a = s * .66, r = 8.4, up = Math.sin(c), th = (up > 0 ? .75 * up : .18 * up) * (1 - .3 * Math.cos(c)) * t; return new T.Vector3((r + th) * Math.sin(a), (r + th) * Math.cos(a) - 1.4, -1.7 * Math.cos(c)) };
    function diver(c1, c2, suit, displayName = '') {
        const g = new T.Group(), body = new T.Group(); g.add(body); const gm = grad(c1, c2, displayName), sm = mat(suit, .8), dk = mat(0x171a20, .6);
        const torso = limb(body, [0, -.6, 0], [0, .75, 0], .34, .48, sm); torso.scale.z = .7;
        ball(body, .55, mat(0xffd23f), 0, 1.35, 0); mesh(new T.SphereGeometry(.57, 14, 10, 3.6, 2.2, 1.1, .8), mat(0x0b1420, .05, .9), body, 0, 1.28, 0);
        box(body, .72, 1, .38, mat(c1, .7), 0, .15, .42); box(body, .8, .12, .62, dk, 0, -.35, 0);
        for (const x of [-.24, .24]) { limb(body, [x, -.6, 0], [x * 1.3, -1.35, -.15], .23, .18, sm); limb(body, [x * 1.3, -1.35, -.15], [x * 1.5, -2.1, .05], .18, .13, sm); box(body, .28, .22, .5, dk, x * 1.5, -2.2, -.05) }
        const arms = [-1, 1].map(k => { const a = new T.Group(); a.position.set(k * .52, .6, 0); body.add(a); limb(a, [0, 0, 0], [k * .08, .62, -.1], .19, .14, sm); limb(a, [k * .08, .62, -.1], [0, 1.2, 0], .14, .1, sm); ball(a, .15, dk, 0, 1.28, 0); return a });
        const chute = new T.Group(); g.add(chute);
        for (let n = 0; n < 9; n++) { const q = new T.PlaneGeometry(1, 1, 8, 20), P0 = q.attributes.position, uv = q.attributes.uv; for (let i = 0; i < P0.count; i++) { const u = uv.getX(i), v = uv.getY(i), w = rib((n + u) / 4.5 - 1, v * 6.283, .62 + .38 * Math.sin(u * 3.14)); P0.setXYZ(i, w.x, w.y, w.z); uv.setXY(i, (n + u) / 9, v) } q.computeVertexNormals(); mesh(q, gm, chute) }
        const pts = []; for (let n = 0; n <= 9; n++)for (const c of [5.6, 4.7, 3.6]) { const a = rib(n / 4.5 - 1, c, .62), r = new T.Vector3(n < 4.5 ? -.6 : .6, 2.6, 0); pts.push(a, r, r, new T.Vector3(Math.sign(r.x) * .4, .7, .2)) }
        chute.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: 0x1b2430 })));
        const toggles = [-1, 1].map(k => { const l = new T.Line(new T.BufferGeometry().setFromPoints([rib(k * .9, 6, .6), new T.Vector3()]), new T.LineBasicMaterial({ color: 0xffd23f })); chute.add(l); return l });
        const wing = new T.Group(); body.add(wing); for (const k of [-1, 1]) for (const t of [[[.4, .8], [2.7, .45], [.35, -.7]], [[.15, -.6], [.8, -2], [0, -1.3]]]) { const q = new T.BufferGeometry().setFromPoints(t.map(v => new T.Vector3(k * v[0], v[1], .1))); q.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, .5, 1], 2)); q.computeVertexNormals(); mesh(q, gm, wing) }
        outline(body); return { g, body, arms, chute, wing, toggles }
    }
    function dress(d, w) { d.chute.visible = !w; d.wing.visible = w; d.body.rotation.x = w ? -1.4 : 0 }
    // obstacles
    function make0(k) {
        const g = new T.Group(), wheels = (x, z) => [-x, x].forEach(a => [-z, z].forEach(b => ball(g, .7, 0x111111, a, .6, b)));
        if (k == 'car' || k == 'taxi' || k == 'auto' || k == 'toto') {
            const c = { car: 0xd6343f, taxi: 0xffcc00, auto: 0x1f9d4c, toto: 0x2f80ed }[k]; box(g, 3, 1.4, 5, c, 0, 1.3, 0); box(g, 2.8, 1.3, 2.6, k == 'taxi' || k == 'auto' ? 0x111111 : 0xbfe8ff, 0, 2.6, 0); wheels(1.5, 1.6);
            if (k == 'taxi') { const v = document.createElement('canvas'); v.width = 128; v.height = 48; const x = v.getContext('2d'); x.fillStyle = '#fc0'; x.fillRect(0, 0, 128, 48); x.fillStyle = '#000'; x.font = 'bold 34px sans-serif'; x.fillText('TAXI', 24, 36); box(g, 2.4, .9, .2, new T.MeshBasicMaterial({ map: new T.CanvasTexture(v) }), 0, 3.7, 1) }
        }
        else if (k == 'bike') { [-1.2, 1.2].forEach(z => mesh(new T.TorusGeometry(1, .18, 6, 14), 0x111111, g, 0, 1, z).rotation.y = 1.57); box(g, .2, .2, 2.4, 0xff3355, 0, 1.8, 0) }
        else if (k == 'ufo') return makeUfo(T);
        else if (k == 'heli') return makeHelicopter(T);
        else if (k == 'missile') return makeMissile(T);
        else if (k == 'sat' || k == 'station' || k == 'starlink') return makeSatellite(T, k);
        else if (k == 'plane' || k == 'jet') return makePlane(T, k);
        else if (k == 'kite') {
            const palette = [[0xf24452, 0xffd24a, 0x2f8fff, 0x42d5a3], [0x7755d9, 0xff7998, 0xffd24a, 0x51d9df], [0xff7b32, 0x35b8cf, 0xffd24a, 0xf4f4f0]], colors = palette[Math.random() * palette.length | 0];
            const sail = (points, color, z) => { const shape = new T.Shape(); shape.moveTo(points[0][0], points[0][1]); for (const [x, y] of points.slice(1)) shape.lineTo(x, y); shape.closePath(); const material = new T.MeshStandardMaterial({ color, roughness: .82, side: T.DoubleSide }); return mesh(new T.ShapeGeometry(shape), material, g, 0, 0, z) };
            sail([[0, 5.2], [4.1, 0], [0, -5.2], [-4.1, 0]], colors[3], 0);
            sail([[0, 4.8], [3.7, 0], [0, 0]], colors[0], .035); sail([[0, 4.8], [0, 0], [-3.7, 0]], colors[1], .04); sail([[0, 0], [3.7, 0], [0, -4.8]], colors[2], .045); sail([[0, 0], [0, -4.8], [-3.7, 0]], colors[3], .05);
            limb(g, [0, 5.1, .09], [0, -5.1, .09], .055, .055, mat(0xd7e0e5, .1)); limb(g, [-4, 0, .09], [4, 0, .09], .045, .045, mat(0xe6ecef, .1));
            for (let i = 0; i < 3; i++) { const tail = mesh(new T.PlaneGeometry(.72, 1.8), new T.MeshStandardMaterial({ color: colors[i], side: T.DoubleSide, roughness: .86 }), g, (i - 1) * .62, -6.1 - i * .65, .02); tail.rotation.z = (i - 1) * .17 }
            const string = new T.BufferGeometry().setFromPoints([new T.Vector3(0, -5, .1), new T.Vector3(0, -9, .12)]); g.add(new T.Line(string, new T.LineBasicMaterial({ color: 0xe8e8df, transparent: true, opacity: .8 }))); g.userData.kite = true;
        }
        else if (k == 'ship') { box(g, 9, 4, 24, 0x8c2f2f, 0, 1, 0); for (let i = 0; i < 5; i++)box(g, 7, 3, 3.5, [0x2f80ed, 0xf2b134, 0x1f9d4c][i % 3], 0, 4.5, i * 4 - 8); box(g, 6, 9, 3, 0xffffff, 0, 7, 10) }
        else if (k == 'sat' || k == 'station' || k == 'starlink') {
            const s = k == 'station' ? 2.2 : k == 'starlink' ? .72 : 1, foil = new T.MeshStandardMaterial({ color: 0xc8a86a, metalness: .72, roughness: .34 }), alloy = new T.MeshStandardMaterial({ color: 0xaeb8c2, metalness: .82, roughness: .28 }), panelMat = new T.MeshStandardMaterial({ color: 0x142d56, metalness: .56, roughness: .3, emissive: 0x071326, emissiveIntensity: .28 }), gridMat = new T.MeshStandardMaterial({ color: 0x4b83ba, metalness: .4, roughness: .38, emissive: 0x102946, emissiveIntensity: .35 });
            box(g, 2.6 * s, 2.2 * s, 3.1 * s, foil, 0, 0, 0); box(g, 2.1 * s, 1.8 * s, 2.4 * s, alloy, 0, 0, .12 * s);
            for (const side of [-1, 1]) {
                const wing = new T.Group(); wing.position.x = side * 1.35 * s; wing.rotation.z = side * .035; g.add(wing);
                box(wing, 4.1 * s, .14 * s, 2.65 * s, panelMat, side * 2.05 * s, 0, 0);
                for (let i = 1; i < 5; i++) box(wing, .045 * s, .035 * s, 2.57 * s, gridMat, side * i * .82 * s, .09 * s, 0);
                for (let i = 1; i < 3; i++) box(wing, 4.05 * s, .035 * s, .045 * s, gridMat, side * 2.05 * s, .09 * s, (i - 1.5) * .88 * s);
                limb(g, [side * .9 * s, 0, 0], [side * 1.35 * s, 0, 0], .075 * s, .075 * s, alloy);
            }
            const dish = mesh(new T.SphereGeometry(.78 * s, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: 0xdce3e9, metalness: .62, roughness: .27, side: T.DoubleSide }), g, .9 * s, .78 * s, 1.65 * s); dish.rotation.x = 1.5708;
            limb(g, [.25 * s, .65 * s, 1.25 * s], [.9 * s, .78 * s, 1.65 * s], .055 * s, .04 * s, alloy);
            ball(g, .16 * s, new T.MeshBasicMaterial({ color: 0x74d7ff }), 0, -.2 * s, 1.58 * s);
            if (k == 'station') { for (const side of [-1, 1]) { limb(g, [side * .8 * s, -.75 * s, 0], [side * 1.8 * s, -1.15 * s, 0], .09 * s, .09 * s, alloy); box(g, 4.1 * s, .13 * s, .09 * s, alloy, side * 3.8 * s, -1.15 * s, 0) } }
            g.userData.satellite = true;
        }
        else if (k == 'meteor') { const geo = new T.IcosahedronGeometry(2.25, 1), pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) { const f = .88 + ((i * 17 + 3) % 11) * .018; pos.setXYZ(i, pos.getX(i) * f, pos.getY(i) * f, pos.getZ(i) * f) } geo.computeVertexNormals(); const rock = mesh(geo, new T.MeshStandardMaterial({ color: 0x554b47, roughness: .96, metalness: .04, emissive: 0x26100a, emissiveIntensity: .28, flatShading: true }), g); rock.scale.set(1.12, .86, .92); const hot = ball(g, .68, new T.MeshBasicMaterial({ color: 0xff8b38 }), .25, .12, 1.32); hot.scale.set(1.35, .62, .35); const streak = (width, color, alpha) => { const positions = [], colors = [], indices = [], c = new T.Color(color), stations = [[-29, .025, 0], [-15, width * .58, alpha * .28], [-2, width, alpha]]; for (const [x, w, a] of stations) for (const [y, fade] of [[0, .58], [1, .08], [-1, .08]]) { positions.push(x, y * w, .12); colors.push(c.r, c.g, c.b, a * fade) } for (let j = 0; j < 2; j++) { const a = j * 3, b = a + 3; indices.push(a, b, a + 1, a + 1, b, b + 1, a, a + 2, b, a + 2, b + 2, b) } const shape = new T.BufferGeometry(); shape.setAttribute('position', new T.Float32BufferAttribute(positions, 3)); shape.setAttribute('color', new T.Float32BufferAttribute(colors, 4)); shape.setIndex(indices); return mesh(shape, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false }), g) }; const trail = new T.Group(); g.add(trail); for (const layer of [[5.5, 0xc9341a, .3], [2.8, 0xff822f, .34], [.45, 0xffd995, .32]]) { const part = streak(...layer); trail.add(part) } g.userData.meteorHot = hot; g.userData.meteorTrail = trail }
        else if (k == 'missile') { mesh(new T.CylinderGeometry(.6, .6, 4, 8), 0xdddddd, g).rotation.z = 1.57; cone(g, .6, 1.4, 0xd6343f, 2.7, 0, 0).rotation.z = -1.57; for (let i = 1; i < 9; i++)ball(g, .4 + i * .18, new T.MeshBasicMaterial({ color: i < 3 ? 0xff8a1f : 0x999999, transparent: true, opacity: .75 - i * .07 }), -1.6 - i * 1.5, 0, 0) }
        else if (k == 'cyclone') { for (let i = 0; i < 10; i++) { const t = mesh(new T.TorusGeometry(2 + i * 1.1, .6, 6, 20), new T.MeshBasicMaterial({ color: 0x9fb0c0, transparent: true, opacity: .45 }), g, Math.sin(i) * 1.5, i * 3 - 14, 0); t.rotation.x = 1.57 } }
        else if (k == 'cloud') { for (let i = 0; i < 6; i++)ball(g, R(3, 6), new T.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: .65 }), R(-8, 8), R(-2, 2), R(-4, 4)) }
        else if (k == 'tree') { const foliage = season == 'Autumn' ? 0xc87832 : season == 'Winter' ? 0xe2edf3 : season == 'Rainy' ? 0x1c6c3b : TH[tm][5]; if (TH[tm][6] == 'jungle') { box(g, 1.5, 12, 1.5, 0x65452f, 0, 6, 0); for (let i = 0; i < 3; i++) { const crown = ball(g, 5.5 - i * .5, foliage, (i - 1) * 3, 11 + i * 1.6, 0); crown.scale.set(1.35, .75, 1.1) } } else { box(g, 1, 4, 1, 0x6b4a2f, 0, 2, 0); const crown = cone(g, 3, 7, foliage, 0, 7, 0); if (season == 'Autumn') crown.scale.set(1.12, .88, 1.12) } }
        else if (k == 'fire' || k == 'gold') { mesh(new T.TorusGeometry(9, 1.5, 14, 48), new T.MeshBasicMaterial({ color: k == 'fire' ? 0xff4a00 : 0xffdd33 }), g) }
        else if (k == 'bird') { ball(g, .7, 0xffffff); g.rotor = box(g, 4, .15, .7, 0xffffff, 0, 0, 0) }
        else if (k == 'drone') { box(g, 1.5, .6, 1.5, 0x22e5ff, 0, 0, 0); g.rotor = box(g, 4, .1, .3, 0x111111, 0, .6, 0) }
        return g
    }
    function make(k) {
        const g = new T.Group();
        if (k == 'coin' || k == 'shield-pickup' || k == 'magnet-pickup' || k == 'slow-pickup') { const colors = { coin: 0xffd23f, 'shield-pickup': 0x4cc9f0, 'magnet-pickup': 0xff4d6d, 'slow-pickup': 0xb56bff }; mesh(new T.TorusGeometry(k == 'coin' ? 1.25 : 1.5, .28, 10, 24), new T.MeshStandardMaterial({ color: colors[k], metalness: .65, roughness: .25, emissive: colors[k], emissiveIntensity: .22 }), g); ball(g, .34, 0xffffff, 0, 0, .1); g.userData.pickup = k; return g }
        const oval = (r, x, y, z, sx, sy, sz, c) => { const m = ball(g, r, c, x, y, z); m.scale.set(sx, sy, sz); return m };
        if (['car', 'taxi', 'auto', 'toto'].includes(k)) {
            const paint = mat({ car: 0xc4202c, taxi: 0xffc400, auto: 0x15803d, toto: 0x1d6fd8 }[k], .25, .5), glass = mat(0x1a2c3d, .05, .9);
            const side = (a, w, m, y) => { const sh = new T.Shape(a.map(v => new T.Vector2(...v))); const q = new T.ExtrudeGeometry(sh, { depth: w, bevelSize: .25, bevelThickness: .25, bevelSegments: 3 }); q.translate(0, 0, -w / 2); mesh(q, m, g, 0, y, 0).rotation.y = 1.5708 };
            side([[-2.6, 0], [2.6, 0], [2.5, .9], [1.3, 1.1], [-2.5, 1.1]], 2.5, paint, .8); side([[-1.5, 0], [1.4, 0], [.6, 1.1], [-1.1, 1.1]], 2.2, glass, 2); box(g, 2.3, .15, 1.7, k == 'taxi' || k == 'auto' ? mat(0x111111) : paint, 0, 3.3, .3);
            for (const x of [-1.4, 1.4]) for (const z of [-1.7, 1.7]) { mesh(new T.CylinderGeometry(.65, .65, .45, 16), mat(0x101010, .9), g, x, .65, z).rotation.z = 1.5708; mesh(new T.CylinderGeometry(.3, .3, .5, 10), mat(0xcccccc, .2, .8), g, x, .65, z).rotation.z = 1.5708 }
            if (k == 'taxi') { box(g, 1.8, .6, .5, new T.MeshBasicMaterial({ map: tex(128, 48, x => { x.fillStyle = '#fc0'; x.fillRect(0, 0, 128, 48); x.fillStyle = '#000'; x.font = 'bold 34px sans-serif'; x.fillText('TAXI', 24, 36) }) }), 0, 3.8, .3) } return g
        }
        if (k == 'plane' || k == 'jet') return makePlane(T, k); if (k == 'heli') return makeHelicopter(T); if (k == 'missile') return makeMissile(T);
        if (k == 'plane-old' || k == 'jet-old') {
            const c = mat(k == 'jet-old' ? 0x6b7682 : 0xf2f4f7, .3, .6), red = mat(0xc4202c, .4, .3); oval(1, 0, 0, 0, 7, 1, 1, c);
            for (const z of [-1, 1]) { const w = box(g, 2.2, .2, 6, c, -.5, 0, z * 3.2); w.rotation.y = -z * (k == 'jet' ? .6 : .3); box(g, 1, .15, 2.4, c, -5.6, .1, z * 1.4).rotation.y = -z * .4; oval(.5, .3, -.6, z * 2.8, 2.4, 1, 1, red) }
            box(g, 1.6, 2.6, .2, red, -5.8, 1.4, 0).rotation.z = .5; oval(.55, 4.6, .6, 0, 2, .8, 1, mat(0x14283c, .05, .9)); return g
        }
        if (k == 'heli') {
            const c = mat(0xd92d20, .25, .5); oval(2, 0, 0, 0, 1.6, 1, 1, c); oval(1.55, 1.7, .15, 0, 1.1, .95, 1, mat(0x14283c, .05, .9)); limb(g, [-2, .3, 0], [-8, 1, 0], .55, .22, c); box(g, .9, 2.2, .2, mat(0xffc400), -8, 1.5, 0);
            for (const z of [-1.6, 1.6]) { limb(g, [-2, -2.6, z], [2.4, -2.6, z], .16, .16, mat(0x222222)); limb(g, [0, -1.4, z * .6], [0, -2.6, z], .12, .12, mat(0x222222)) }
            limb(g, [0, 1.8, 0], [0, 2.7, 0], .2, .2, c); g.rotor = new T.Group(); g.rotor.position.y = 2.75; g.add(g.rotor); box(g.rotor, 13, .08, .5, mat(0x22252b), 0, 0, 0); box(g.rotor, .5, .08, 13, mat(0x22252b), 0, 0, 0); return g
        }
        if (k == 'tree') {
            const y = TH[tm][6], c = mat(TH[tm][5]), wood = mat(0x7a5232), cone = (r, h, m, py, n = 10) => mesh(new T.ConeGeometry(r, h, n), m, g, 0, py, 0), cyl = (a, b, h, m, x, py) => mesh(new T.CylinderGeometry(a, b, h, 10), m, g, x, py, 0);
            if (y == 'palm' || y == 'island') { let a = [0, 0, 0]; for (let i = 1; i < 5; i++) { const b = [i * i * .12, i * 2, 0]; limb(g, a, b, .5, .4, wood); a = b } for (let i = 0; i < 7; i++) { const l = new T.Group(); l.position.set(...a); l.rotation.y = i * .9; g.add(l); const f = mesh(new T.ConeGeometry(.8, 5, 4), c, l, 2.2, -.3, 0); f.rotation.z = -1.85; f.scale.z = .15 } }
            else if (y == 'cactus') { if (Math.random() < .15) cone(8, 9, mat(0xd9a04e), 4.5, 4); else { cyl(.9, .9, 8, c, 0, 4); for (const q of [-1, 1]) { cyl(.5, .5, 2, c, q * 1.4, 4 + q).rotation.z = 1.57; cyl(.5, .5, 3, c, q * 2.2, 5.5 + q) } } }
            else if (y == 'peak') { cone(7, 13, c, 6.5, 7); cone(3.3, 6, mat(0xffffff), 10.2, 7) }
            else if (y == 'pillar') { cyl(1, 1, 10, mat(0xffffff), 0, 5); box(g, 3, .8, 3, c, 0, 10.4, 0); mesh(new T.TorusGeometry(2, .3, 8, 20), c, g, 0, 13, 0).rotation.x = 1.57; ball(g, 2.5, 0xffffff, 0, 0, 0) }
            else if (y == 'spike') { cone(3, 11, c, 5.5, 5); const f = new T.MeshBasicMaterial({ color: 0xff6a00 }); mesh(new T.ConeGeometry(1, 4, 7), f, g, 3, 2, 1); ball(g, .8, f, -3, .5, 0) }
            else if (y == 'city') { const h = R(10, 22); box(g, 6, h, 6, mat(0x2b2a55), 0, h / 2, 0); const l = new T.MeshBasicMaterial({ color: Math.random() < .5 ? 0xff3fd0 : 0x22e5ff }); for (let i = 2; i < h; i += 3)box(g, 6.2, .6, 6.2, l, 0, i, 0) }
            else if (y == 'candy') { cyl(.35, .35, 8, mat(0xffffff), 0, 4); ball(g, 3, [0xff4d6d, 0xffd23f, 0x4cc9f0][Math.random() * 3 | 0], 0, 9, 0); mesh(new T.TorusGeometry(2, .4, 8, 20), mat(0xffffff), g, 0, 9, 2.4) }
            else { cyl(.4, .6, 4, wood, 0, 2); if (y == 'pine') for (let i = 0; i < 3; i++)cone(3 - i * .6, 3.5, c, 4 + i * 1.7); else { ball(g, 3, c, 0, 6, 0); ball(g, 2.2, c, 1.8, 5, 0); ball(g, 2.2, c, -1.8, 5, .5) } } return g
        }
        if (k == 'cloud') { for (let i = 0; i < 14; i++) { const c = new T.Sprite(new T.SpriteMaterial({ map: puff, transparent: true, opacity: .6, depthWrite: false, color: wx == 'storm' ? 0x66707c : 0xffffff })); c.position.set(R(-10, 10), R(-2, 3), R(-5, 5)); c.scale.setScalar(R(7, 13)); g.add(c) } return g }
        return make0(k)
    }
    function critter(k) {
        if (k == 'bird') return makeBird(T); if (k == 'drone') return makeDrone(T); if (k == 'rocket') return makeRocket(T); if (!['dragon', 'fireball', 'angel', 'donut'].includes(k)) return make(k); const g = new T.Group(), dk = mat(0x2b2d42);
        const eyes = (y, z, d) => { for (const x of [-d, d]) { ball(g, .4, 0xffffff, x, y, z); ball(g, .18, 0x14142b, x, y, z + .35) } }, flap = (c, y, w) => g.wings = [-1, 1].map(q => { const a = new T.Group(); a.position.y = y; g.add(a); box(a, w, .2, 1.4, mat(c), q * (w / 2 + .6), 0, 0); return a });
        if (k == 'dragon') { ball(g, 1.4, mat(0x2f9e44), 0, 0, 0).scale.z = 1.5; ball(g, 1, mat(0x37b24d), 0, 1, 2); for (const x of [-.5, .5]) mesh(new T.ConeGeometry(.25, 1, 8), mat(0xffd43b), g, x, 2.1, 1.8); limb(g, [0, 0, -1.5], [0, -.5, -5], .7, .15, mat(0x2f9e44)); eyes(1.3, 2.8, .4); flap(0xc92a2a, .6, 4); return g }
        if (k == 'fireball') { ball(g, 1.6, new T.MeshBasicMaterial({ color: 0xffd000 }), 0, 0, 0); eyes(.3, 1.4, .55); for (let i = 1; i < 7; i++)ball(g, 1.6 - i * .18, new T.MeshBasicMaterial({ color: i < 3 ? 0xff7a00 : 0xd6280a, transparent: true, opacity: .85 - i * .11 }), 0, i * .25, -i * 1.5); return g }
        if (k == 'angel') { mesh(new T.ConeGeometry(1.3, 3, 14), mat(0xffffff), g, 0, -.6, 0); ball(g, .85, mat(0xffd2a8), 0, 1.5, 0); mesh(new T.TorusGeometry(.8, .14, 8, 24), new T.MeshBasicMaterial({ color: 0xffd43b }), g, 0, 2.7, 0).rotation.x = 1.57; eyes(1.6, .7, .3); flap(0xfff3bf, .3, 3); return g }
        if (k == 'donut') { mesh(new T.TorusGeometry(2, .9, 12, 28), mat(0xd9984a), g); mesh(new T.TorusGeometry(2, .75, 12, 28), mat(0xff6fb5), g, 0, 0, .35); eyes(2, 1.1, .5); return g }
        if (k == 'bird') {
            const choices = [[0x4b372b, 0x8a633e, 0xb78150, 0xe9e4d8], [0x45484b, 0x6a7074, 0x9ba1a4, 0xd9d8d2], [0x6b3f29, 0x9a6040, 0xc5895b, 0xf0e6d3]], colors = choices[Math.random() * choices.length | 0], feather = new T.MeshStandardMaterial({ color: colors[0], roughness: .82 }), wingMat = new T.MeshStandardMaterial({ color: colors[1], roughness: .84 }), edgeMat = new T.MeshStandardMaterial({ color: colors[2], roughness: .86 }), breast = new T.MeshStandardMaterial({ color: colors[3], roughness: .9 }), beak = new T.MeshStandardMaterial({ color: 0xb9752e, roughness: .65 }), eye = new T.MeshStandardMaterial({ color: 0x111619, roughness: .16, metalness: .08 });
            const body = mesh(new T.SphereGeometry(1, 24, 16), feather, g, 0, 0, 0); body.scale.set(.78, .48, 1.25);
            const chest = mesh(new T.SphereGeometry(1, 20, 14), breast, g, 0, -.14, .48); chest.scale.set(.54, .34, .78);
            const head = mesh(new T.SphereGeometry(1, 24, 16), feather, g, 0, .29, 1.02); head.scale.set(.45, .43, .48);
            for (const side of [-1, 1]) {
                ball(g, .105, eye, side * .36, .37, 1.34); ball(g, .034, new T.MeshBasicMaterial({ color: 0xffffff }), side * .38, .41, 1.405);
                const wing = new T.Group(); wing.position.set(side * .46, .16, .05); g.add(wing); g.wings ||= []; g.wings.push(wing);
                const panel = mesh(new T.SphereGeometry(1, 20, 12), wingMat, wing, side * .67, 0, -.08); panel.scale.set(1.0, .105, .38);
                for (let i = 0; i < 5; i++) { const f = mesh(new T.SphereGeometry(1, 14, 10), i < 2 ? edgeMat : wingMat, wing, side * (1.18 + (i % 2) * .12), -.025, -.3 - i * .16); f.scale.set(.48 - i * .025, .068, .16) }
                const leg = mesh(new T.CylinderGeometry(.045, .055, .48, 8), beak, g, side * .22, -.43, .12); leg.rotation.z = side * -.08; const foot = mesh(new T.CylinderGeometry(.025, .035, .35, 7), beak, g, side * .22, -.68, .25); foot.rotation.x = 1.18;
            }
            const bill = mesh(new T.ConeGeometry(.18, .52, 12), beak, g, 0, .19, 1.62); bill.rotation.x = 1.5708;
            const tail = new T.Group(); tail.position.set(0, -.02, -1); tail.rotation.x = -.18; g.add(tail);
            for (let i = -1; i <= 1; i++) { const f = mesh(new T.ConeGeometry(.19, 1.05, 10), i ? wingMat : edgeMat, tail, i * .19, -.02, -.42); f.rotation.x = -1.48; f.rotation.z = i * -.16 }
            g.userData.bird = true;
        }
        else if (k == 'drone') {
            const frame = new T.MeshStandardMaterial({ color: 0x252b32, metalness: .68, roughness: .32 }), shell = new T.MeshStandardMaterial({ color: 0x454e56, metalness: .6, roughness: .3 }), glass = new T.MeshStandardMaterial({ color: 0x172c3b, metalness: .22, roughness: .18, emissive: 0x0c2633, emissiveIntensity: .4 });
            const body = mesh(new T.SphereGeometry(1, 20, 12), shell, g); body.scale.set(.78, .26, .86);
            const top = mesh(new T.SphereGeometry(1, 18, 10), frame, g, 0, .18, 0); top.scale.set(.56, .17, .62);
            const lens = mesh(new T.SphereGeometry(.28, 18, 12), glass, g, 0, -.02, .69); lens.scale.set(1, .78, .45);
            g.rotors = [];
            for (const x of [-1, 1]) for (const z of [-1, 1]) {
                limb(g, [x * .34, .02, z * .34], [x * 1.37, .04, z * 1.37], .105, .09, frame);
                const rotor = new T.Group(); rotor.position.set(x * 1.42, .08, z * 1.42); g.add(rotor); g.rotors.push(rotor);
                mesh(new T.CylinderGeometry(.17, .2, .16, 12), shell, rotor);
                const blade = new T.MeshStandardMaterial({ color: 0x171b1f, metalness: .5, roughness: .35 }); box(rotor, 1.55, .045, .14, blade, 0, .11, 0); box(rotor, .14, .045, 1.55, blade, 0, .115, 0);
                ball(g, .095, new T.MeshBasicMaterial({ color: x == z ? 0xff453a : 0x32d583 }), x * 1.42, -.01, z * 1.42);
            }
            g.userData.drone = true;
        }
        else {
            mesh(new T.CylinderGeometry(1, 1, 5, 14), mat(0xffffff), g); mesh(new T.ConeGeometry(1, 2, 14), mat(0xef233c), g, 0, 3.5, 0); ball(g, .5, mat(0x4cc9f0), 0, .8, .85); for (const x of [-1.2, 1.2]) box(g, .9, 1.6, .3, mat(0xef233c), x, -2, 0);
            for (let i = 0; i < 5; i++)ball(g, .8 + i * .2, new T.MeshBasicMaterial({ color: i < 2 ? 0xffb703 : 0xbbbbbb, transparent: true, opacity: .8 - i * .13 }), 0, -3.2 - i * 1.4, 0)
        } return g
    }
    function shade() { scene.traverse(o => { if (o.isMesh && !o.material.transparent && !o.userData.flat) o.castShadow = true }) }
    const OCEAN = {
        v: `uniform float t;varying vec3 w;varying float h;void main(){vec4 q=modelMatrix*vec4(position,1.);h=sin(q.x*.09+t*1.6)*.5+sin(q.z*.13+q.x*.05+t)*.45;q.y+=h;w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
        f: `uniform float t;uniform vec3 c,fogC,k;varying vec3 w;varying float h;
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=fract(sin(dot(i,vec2(12.9,78.2)))*437.5),b=fract(sin(dot(i+vec2(1,0),vec2(12.9,78.2)))*437.5),d=fract(sin(dot(i+vec2(0,1),vec2(12.9,78.2)))*437.5),e=fract(sin(dot(i+1.,vec2(12.9,78.2)))*437.5);return mix(mix(a,b,f.x),mix(d,e,f.x),f.y);}
void main(){vec2 p=w.xz;float a=n(p*.18+vec2(t*.5,t*.2)),b=n(p*.55-vec2(t*.6,0.));
vec3 N=normalize(vec3((a-.5)*.9+(b-.5)*.5,1.,(n(p*.21+9.+t*.4)-.5)*.9));vec3 V=normalize(cameraPosition-w);
vec3 col=mix(c*.65,c*1.25,a*.7+h*.25);col=mix(col,fogC,pow(1.-max(dot(N,V),0.),3.)*.6);
col+=vec3(1.,.95,.8)*pow(max(dot(reflect(-normalize(vec3(.3,.7,-.5)),N),V),0.),60.)*.8;
float d=abs(w.x)-145.-sin(w.z*.09+t)*3.-sin(w.z*.31-t*1.7)*1.5;
float foam=smoothstep(7.,0.,d)*smoothstep(.25,.7,b+a*.4)+smoothstep(.55,.9,sin(d*.55-t*2.+a*4.))*smoothstep(30.,4.,d)*b+smoothstep(.78,.92,a*.6+b*.45)*.5;
col=mix(col,k,clamp(foam,0.,1.));col=mix(col,fogC,smoothstep(400.,950.,distance(cameraPosition,w)));gl_FragColor=vec4(col,1.);}`};
    // audio
    let AC, master, windG, muted = false, musicOsc = null, musicGain = null, musicTimer = null, musicToken = 0;
    function audio() { if (AC) { AC.resume(); return } AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = muted ? 0 : .5; master.connect(AC.destination); windG = noise(9999, 0, 500) }
    function toggleMusic(on) {
        musicOn = on;
        const button = $('music');
        button.classList.toggle('on', on);
        button.setAttribute('aria-pressed', String(on));
        button.textContent = on ? 'Music: on' : 'Music: off';
        musicToken++;
        clearTimeout(musicTimer);
        if (!AC || !master) { if (!on) return; audio() }
        if (!on) {
            if (musicGain) { const t = AC.currentTime; musicGain.gain.cancelScheduledValues(t); musicGain.gain.setValueAtTime(musicGain.gain.value, t); musicGain.gain.linearRampToValueAtTime(0, t + .08) }
            const old = musicOsc; musicOsc = null;
            setTimeout(() => { if (old) { try { old.stop() } catch (e) { } } }, 100);
            return;
        }
        const token = musicToken, notes = [220, 261.63, 329.63, 392, 329.63, 261.63];
        musicOsc = AC.createOscillator(); musicGain = AC.createGain(); musicOsc.type = 'sine'; musicOsc.frequency.value = notes[0];
        musicGain.gain.setValueAtTime(0, AC.currentTime); musicGain.gain.linearRampToValueAtTime(.035, AC.currentTime + .2);
        musicOsc.connect(musicGain); musicGain.connect(master); musicOsc.start(); let i = 0;
        const tick = () => { if (!musicOn || token !== musicToken || !musicOsc) return; musicOsc.frequency.setTargetAtTime(notes[i++ % notes.length], AC.currentTime, .12); musicTimer = setTimeout(tick, 520) };
        tick();
    }
    function noise(d, v, f) { const b = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++)a[i] = Math.random() * 2 - 1; const s = AC.createBufferSource(), l = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; s.loop = true; l.type = 'lowpass'; l.frequency.value = f; g.gain.value = v; s.connect(l); l.connect(g); g.connect(master); s.start(); if (d < 9999) { g.gain.setTargetAtTime(0, AC.currentTime + d / 3, d / 4); s.stop(AC.currentTime + d * 2) } return g }
    function beep(f, d = .15, type = 'sine', end = f) { if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(end, t + d); g.gain.setValueAtTime(.3, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(master); o.start(); o.stop(t + d) }
    const boom = () => { if (AC) { noise(1.2, .9, 700); beep(150, .8, 'sawtooth', 30) } };
    // game
    let st, P, me, obs, bots, D, target, pin, sea, rain, helper, boat, parts, ufoShots = [], mode = 'S', pov = false, paused = false, keys = {}, wx, season = 'Summer';
    let tilt = false, tiltValue = 0, musicOn = false, toastTimer = 0;
    let multiplayer = null, roomProfile = null, onlineRoster = [], peerActors = new Map(), peerStates = new Map(), groupFlightId = null, groupStage = null, groupSeed = 0, groupIsActive = false, groupChoiceLocked = false, spectatingId = null, groupFinishedIds = new Set(), groupParticipants = new Set(), groupResults = new Map(), lastNetworkSend = 0, connectionStatus = 'CLOSED';
    let social = null, socialUser = null, pendingPlayInvite = null, spectatorPreviousMarkup = '', spectatorPreviousClass = 'card';
    const dayKey = () => new Date().toISOString().slice(0, 10);
    if (!save.daily || save.daily.date !== dayKey()) save.daily = { date: dayKey(), near: 0, done: false };
    function toast(text) { const el = $('toast'); el.textContent = text; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 1300) }
    const stageForFlight = () => groupIsActive && groupStage ? groupStage : save.stage;
    function spawnRemoteActors() {
        if (!scene || !roomProfile) return; peerActors.clear();
        for (const peer of onlineRoster) { if (!peer.id || peer.id == roomProfile.id) continue; const actor = diver(peer.c1 || '#4cc9f0', peer.c2 || '#ffffff', peer.suit || '#2458d6', peer.name || ''); dress(actor, false); actor.g.visible = false; scene.add(actor.g); peerActors.set(peer.id, { actor, state: peerStates.get(peer.id) || null, wing: false }) }
    }
    function startGroupFlight(packet) {
        spectatingId = null;
        if (!roomProfile || !multiplayer?.isConnected()) return; groupFlightId = packet.id; groupSeed = Number(packet.seed) || 1; groupChoiceLocked = false; groupFinishedIds.clear(); groupResults.clear(); groupParticipants = new Set(packet.memberIds || onlineRoster.map(player => player.id)); groupStage = Math.max(1, Math.min(MAX_STAGE, packet.stage || save.stage)); groupIsActive = true; mode = 'S'; $('S').className = 'on'; $('M').className = ''; $('networkModal').hidden = true; build(true); toast('Group flight starting');
    }
    function spectateNext() {
        const now = Date.now(), live = [...peerActors.entries()].filter(([, peer]) => peer.state?.flightId == groupFlightId && peer.state?.status == 'fly' && now - peer.state.sentAt < 2600);
        if (!live.length) { if (spectatingId) exitSpectator(); toast('No other group flyers are still flying'); return }
        if (!spectatingId) { spectatorPreviousMarkup = $('msg').innerHTML; spectatorPreviousClass = $('msg').className }
        const current = live.findIndex(([id]) => id == spectatingId); spectatingId = live[(current + 1) % live.length][0]; document.body.classList.add('spectating'); me.g.visible = false; $('msg').replaceChildren(); $('msg').className = ''; $('spectateHud').hidden = false; $('spectateName').textContent = 'Watching ' + (peerActors.get(spectatingId)?.state?.name || 'group flyer');
    }
    function exitSpectator() { spectatingId = null; document.body.classList.remove('spectating'); if (me?.g) me.g.visible = true; $('spectateHud').hidden = true; $('msg').innerHTML = spectatorPreviousMarkup; $('msg').className = spectatorPreviousClass }
    function renderGroupScoreboard() {
        const board = $('groupScoreboard'); if (!board || !groupIsActive) return;
        board.replaceChildren(); const ids = [...groupParticipants];
        const entries = ids.map(id => { const result = groupResults.get(id), player = onlineRoster.find(item => item.id === id); return result || { id, name: id === roomProfile?.id ? roomProfile?.name || 'You' : player?.name || 'Sky flyer', score: null } });
        const complete = ids.length > 0 && ids.every(id => groupFinishedIds.has(id)), finished = entries.filter(entry => Number.isFinite(entry.score));
        const title = document.createElement('h3'); title.textContent = '🏁 Group flight scores'; board.append(title);
        const status = document.createElement('div'); status.className = 'group-scoreboard-status'; status.textContent = complete ? 'Everyone has finished!' : `${ids.length - finished.length} flyer${ids.length - finished.length === 1 ? '' : 's'} still flying · scores update live`; board.append(status);
        const highScore = finished.length ? Math.max(...finished.map(entry => entry.score)) : null;
        entries.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
        entries.forEach((entry, index) => {
            const row = document.createElement('div'), winner = complete && entry.score !== null && entry.score === highScore;
            row.className = 'group-score-row' + (winner ? ' winner' : '');
            const rank = document.createElement('span'); rank.textContent = winner ? '👑' : entry.score === null ? '⏳' : `${index + 1}.`;
            const name = document.createElement('span'); name.className = 'group-player-name'; name.textContent = entry.name + (entry.id === roomProfile?.id ? ' (You)' : '');
            const score = document.createElement('span'); score.className = 'group-player-score'; score.textContent = Number.isFinite(entry.score) ? `${entry.score.toLocaleString()} pts` : 'Flying…'; row.append(rank, name, score);
            if (complete && highScore !== null && entry.score !== highScore) { const treat = document.createElement('small'); treat.className = 'group-treat'; treat.textContent = '🍗 Treat for the winner'; row.append(treat) }
            board.append(row);
        });
        if (complete && finished.length) { const winner = finished.find(entry => entry.score === highScore); const callout = document.createElement('div'); callout.className = 'group-scoreboard-winner'; callout.textContent = `👑 ${winner.name} wins! The rest owe the winner a treat 🍗`; board.append(callout) }
    }
    const buddyKinds = ['bird', 'drone', 'heli', 'plane', 'jet', 'rocket', 'missile', 'sat', 'station', 'starlink'];
    const buddyNames = { bird: 'Bird', drone: 'Drone', heli: 'Helicopter', plane: 'Prop plane', jet: 'Jet', rocket: 'Rocket', missile: 'Missile', sat: 'Satellite', station: 'Space station', starlink: 'Starlink' };
    const buddyMaxHits = () => Math.min(3, 1 + Math.floor(Math.max(1, save.petLv || 1) / 5));
    function makeBuddy(kind = save.petBuddy) { const type = buddyKinds.includes(kind) ? kind : 'bird', buddy = critter(type); if (!buddy?.isObject3D) throw new Error('Buddy model did not return a Three.js object: ' + type); const size = type == 'station' ? .23 : type == 'sat' || type == 'starlink' ? .36 : type == 'plane' || type == 'jet' ? .42 : type == 'heli' || type == 'rocket' || type == 'missile' ? .45 : .5; buddy.scale.setScalar(size); return buddy }
    function replaceBuddy(kind = save.petBuddy) {
        if (!scene) return true;
        let next;
        try { next = makeBuddy(kind) } catch (error) { console.error('Could not create sky buddy:', error); return false }
        if (P && Number.isFinite(P.x) && Number.isFinite(P.y) && Number.isFinite(P.z)) next.position.set(P.x + 3.8, P.y + 2.5, P.z - 2.8);
        next.visible = !!(save.pet && save.petHealth > 0 && save.petOn !== false);
        const previous = helper; helper = next; scene.add(next);
        if (previous) { scene.remove(previous); releaseTree(previous) }
        return true;
    }
    function syncPetToggle() {
        const button = $('petToggle'); if (!button) return; const active = save.petOn !== false, owned = !!save.pet && save.petHealth > 0; button.hidden = false; button.innerHTML = '&#x1F43E; ' + (owned ? active ? 'ON ' + save.petHealth + '/' + buddyMaxHits() : 'OFF' : 'BUY'); button.classList.toggle('off', !active || !owned); button.setAttribute('aria-pressed', String(owned && active)); button.setAttribute('aria-label', owned ? 'Sky buddy shield ' + (active ? 'on' : 'off') : 'Sky buddy not owned; open shop to buy');
    }
    function absorbHit(obstacle = null) {
        const consume = () => { if (obstacle) { obstacle.done = true; obstacle.o.visible = false } };
        if (P && P.shieldGrace > 0) { consume(); return true }
        if (save.pet && save.petHealth > 0 && save.petOn !== false) {
            consume();
            save.petHealth--; P.shieldGrace = 1.05; burst(0x4cc9f0); beep(440, .22, 'triangle', 1100);
            if (save.petHealth <= 0) { save.petHealth = 0; save.pet = 0; if (helper) helper.visible = false; toast('Buddy saved you and used its last life. Buy it again in Shop.') }
            else toast('Buddy shield hit - ' + save.petHealth + ' life left');
            keep(); hud(); syncPetToggle(); return true;
        }
        if (save.shield > 0) { consume(); save.shield--; P.shieldGrace = .75; burst(0x4cc9f0); boom(); keep(); hud(); toast('Crash shield used'); return true }
        return false;
    }
    function refreshNetworkRoster(players) {
        onlineRoster = players.filter(player => player && player.id);
        if (groupIsActive) for (const id of groupParticipants) if (!onlineRoster.some(player => player.id === id)) groupParticipants.delete(id);
        const room = $('networkRoom'), list = $('networkPlayers'), start = $('networkStart');
        if (roomProfile && multiplayer?.isConnected()) { room.hidden = false; $('networkRoomCode').textContent = multiplayer.getRoomCode(); } else room.hidden = true;
        list.replaceChildren();
        for (const player of onlineRoster) { const row = document.createElement('div'); row.className = 'network-player'; const name = document.createElement('span'); name.textContent = player.name || 'Sky flyer'; const tag = document.createElement('small'); tag.textContent = player.host ? 'HOST' : player.id == roomProfile?.id ? 'YOU' : 'READY'; row.append(name, tag); list.append(row) }
        const host = !!roomProfile?.host, ready = onlineRoster.length >= 2, groupDone = groupIsActive && [...groupParticipants].every(id => groupFinishedIds.has(id)); start.disabled = !host || connectionStatus != 'SUBSCRIBED' || !ready || (groupIsActive && !groupDone); start.textContent = host ? groupIsActive ? groupDone ? 'Start next group flight' : 'Waiting for group to finish' : ready ? 'Start group flight' : 'Waiting for another flyer' : 'Waiting for host';
        if (connectionStatus == 'SUBSCRIBED') $('networkStatus').textContent = `Connected | ${onlineRoster.length} flyer${onlineRoster.length == 1 ? '' : 's'}`;
        for (const [id, peer] of peerActors) if (!onlineRoster.some(player => player.id == id)) { scene?.remove(peer.actor.g); releaseTree(peer.actor.g); peerActors.delete(id); peerStates.delete(id) }
        for (const player of onlineRoster) if (player.id != roomProfile?.id && !peerActors.has(player.id) && scene) { const avatar = diver(player.c1 || '#4cc9f0', player.c2 || '#ffffff', player.suit || '#2458d6', player.name || ''); dress(avatar, false); avatar.g.visible = false; scene.add(avatar.g); peerActors.set(player.id, { actor: avatar, state: peerStates.get(player.id) || null, wing: false }) }
        renderGroupScoreboard();
    }
    function networkPacket(type, packet) {
        if (!packet) return;
        if (type == 'player-state') { if (!packet.id || packet.id == roomProfile?.id) return; peerStates.set(packet.id, packet); const peer = peerActors.get(packet.id); if (peer) peer.state = packet; return }
        if (type == 'group-start' && packet.hostId != roomProfile?.id) { startGroupFlight(packet); return }
        if (type == 'group-choice-request' && groupIsActive && roomProfile?.host && packet.flightId == groupFlightId && !groupChoiceLocked) { choose(!!packet.wing); return }
        if (type == 'group-choice' && groupIsActive && packet.flightId == groupFlightId) choose(!!packet.wing, true, packet.startAt);
        if (type == 'group-finished' && groupIsActive && packet.flightId == groupFlightId && packet.id) { const score = Number(packet.score), player = onlineRoster.find(item => item.id === packet.id); groupFinishedIds.add(packet.id); groupResults.set(packet.id, { id: packet.id, name: packet.name || (packet.id === roomProfile?.id ? roomProfile.name : player?.name) || 'Sky flyer', score: Number.isFinite(score) ? score : 0 }); refreshNetworkRoster(onlineRoster); renderGroupScoreboard() }
    }
    function networkStatus(status) {
        connectionStatus = status; $('network').classList.toggle('on', status == 'SUBSCRIBED'); const labels = { SUBSCRIBED: 'Connected', CLOSED: 'Not connected', CHANNEL_ERROR: 'Connection failed. Check the Supabase project and Realtime settings.', TIMED_OUT: 'Connection timed out. Try again.' };
        $('networkStatus').textContent = labels[status] || (status == 'CLOSING' ? 'Disconnecting...' : String(status)); if (status == 'SUBSCRIBED') refreshNetworkRoster(onlineRoster);
    }
    function withSeed(seed, callback) { const old = Math.random; let state = (Number(seed) || 1) >>> 0; Math.random = () => { state = (state + 0x6d2b79f5) | 0; let value = state; value = Math.imul(value ^ value >>> 15, value | 1); value ^= value + Math.imul(value ^ value >>> 7, value | 61); return ((value ^ value >>> 14) >>> 0) / 4294967296 }; try { return callback() } finally { Math.random = old } }
    function build(fromNetwork = false) { if (groupIsActive && !fromNetwork) { $('networkModal').hidden = false; toast('Leave the group to start a solo flight'); return } return groupIsActive ? withSeed(groupSeed, buildWorld) : buildWorld() }
    function buildWorld() {
        document.body.classList.remove('spectating'); const levelStage = stageForFlight(); spectatingId = null; peerActors.clear(); releaseTree(scene); scene = new T.Scene(); tm = (Math.max(1, Math.min(MAX_STAGE, levelStage)) - 1) % TH.length; season = ['Summer', 'Rainy', 'Autumn', 'Winter'][(Math.max(1, Math.min(MAX_STAGE, levelStage)) - 1) % 4]; const th = TH[tm]; D = 2200 + (Math.min(BALANCE_STAGE, Math.max(1, levelStage)) - 1) * 35;
        save.flights++; keep(); const weatherPool = season == 'Winter' || th[6] == 'peak' ? ['snow', 'sunny', 'breeze'] : season == 'Rainy' ? ['storm', 'storm', 'breeze'] : season == 'Autumn' ? ['breeze', 'sunny', 'storm'] : ['sunny', 'sunny', 'breeze', 'storm']; wx = groupIsActive ? (season == 'Rainy' ? 'storm' : season == 'Winter' || th[6] == 'peak' ? 'snow' : season == 'Autumn' ? 'breeze' : 'sunny') : (season == 'Rainy' ? 'storm' : season == 'Winter' || th[6] == 'peak' ? 'snow' : weatherPool[(save.flights - 1) % weatherPool.length]);
        tod = groupIsActive ? (th[6] == 'city' ? 2 : season == 'Autumn' ? 1 : levelStage % 3) : (th[6] == 'city' ? 2 : season == 'Autumn' ? 1 : th[6] == 'pillar' || th[6] == 'spike' ? 0 : ((save.flights - 1) / 3 | 0) % 3); const sky = new T.Color(th[1]); if (wx == 'storm') sky.multiplyScalar(.45); if (wx == 'breeze') sky.lerp(new T.Color(0x8899aa), .5); scene.background = sky; const fogProgress = Math.max(0, Math.min(1, (levelStage - 10) / 40)); scene.fog = new T.Fog(sky, 400 + fogProgress * 20, 950 - fogProgress * 90);
        scene.add(new T.HemisphereLight(0xdcefff, 0x66553f, .5)); sun = new T.DirectionalLight(0xfff1d6, wx == 'storm' ? .35 : .9); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, far: 700 }); sun.shadow.bias = -.0005; scene.add(sun, sun.target);
        dome = new T.Mesh(new T.SphereGeometry(1500, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { s: { value: new T.Color(0xffe9a0) }, a: { value: sky.clone() }, b: { value: sky.clone().multiplyScalar(.5) }, e: { value: 0 } }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 a,b,s;uniform float e;varying vec3 d;void main(){vec3 c=mix(a,b,pow(max(d.y,0.),.5));float q=max(dot(d,normalize(vec3(.17,.07,-.98))),0.);float disc=step(.99922,q);float corona=smoothstep(.99865,.99918,q)*(1.-disc);c+=s*disc*(1.-e);c=mix(c,vec3(.008,.012,.035),disc*e);c+=vec3(1.,.62,.26)*corona*e*1.7;c+=s*pow(q,200.)*.4*(1.-e);gl_FragColor=vec4(c,1.);}' })); scene.add(dome);
        const L = D * 1.5, hex = n => '#' + n.toString(16).padStart(6, '0');
        sea = mesh(new T.PlaneGeometry(1800, 1800, 90, 90), new T.ShaderMaterial({ uniforms: { t: { value: 0 }, c: { value: new T.Color(th[3]) }, fogC: { value: sky }, k: { value: new T.Color(th[7]) } }, vertexShader: OCEAN.v, fragmentShader: OCEAN.f }), scene, 0, -1, 0); sea.rotation.x = -1.5708; sea.userData.flat = 1;
        const slab = (w, y, map) => { const m = box(scene, w, 1, L, new T.MeshStandardMaterial({ map, roughness: .95 }), 0, y, -L / 2 + 150); m.receiveShadow = true; m.userData.flat = 1 };
        slab(290, -.8, tex(256, 256, x => { x.fillStyle = hex(th[2]); x.fillRect(0, 0, 256, 256); speck(x, 256, 256, 3000) }, 4, L / 45));
        slab(180, -.6, tex(512, 512, x => {
            x.fillStyle = hex(th[4]); x.fillRect(0, 0, 512, 512); speck(x, 512, 512, 9000); const t = x.createLinearGradient(0, 0, 512, 0); t.addColorStop(0, '#00000030'); t.addColorStop(.5, '#ffffff22'); t.addColorStop(1, '#00000030'); x.fillStyle = t; x.fillRect(0, 0, 512, 512);
            const g = x.createLinearGradient(0, 0, 0, 512);['#22e5ff', '#b56bff', '#ff4fa3', '#ffd23f', '#22e5ff'].forEach((c, n) => g.addColorStop(n / 4, c)); x.fillStyle = g;[4, 502].forEach(a => x.fillRect(a, 0, 6, 512)); for (let n = 1; n < 10; n++) { if (n == 5) continue; for (let y = 0; y < 512; y += 128)x.fillRect(n * 51.2 - 3, y, 6, 80) } x.fillRect(249, 0, 5, 512); x.fillRect(259, 0, 5, 512)
        }, 1, L / 88));

        for (let i = 0; i < 30; i++) { const q = i % 2 ? 1 : -1, x = q * R(160, 330), z = -i * D / 24, a = make('tree'); a.scale.setScalar(R(2.5, 5)); a.position.set(x, 0, z); const d = mesh(new T.CylinderGeometry(R(20, 35), 40, 6, 14), mat(th[2]), scene, x, -2, z); scene.add(a) }
        for (let z = -40; z > -D * 1.3; z -= 180) {
            const s = Math.random() < .5 ? -1 : 1; for (let i = 0, treeCount = th[6] == 'jungle' ? 18 : 11; i < treeCount; i++) { const t = make('tree'); t.position.set(s * R(100, 135), 0, z - i * 9); t.scale.setScalar(R(1.2, 1.9)); scene.add(t) } if (Math.random() < .4) { const t = make('tree'); t.position.set(0, 0, z - 60); scene.add(t) }
            if (th[6] == 'peak') [-92, 92].forEach(x => box(scene, 3, .5, 70, 0xffffff, x, 0, z))
        }
        if (th[6] == 'city' || th[6] == 'village') {
            const city = th[6] == 'city', colors = city ? [0x50677f, 0x776b8f, 0x556b62, 0x796852] : [0xd6b783, 0xe2cc9a, 0xb5c78a, 0xd5a78c];
            for (let z = -180; z > -D * 1.18; z -= city ? 240 : 300) for (const side of [-1, 1]) {
                const x = side * (city ? R(112, 128) : R(110, 130)), wall = colors[Math.random() * colors.length | 0];
                if (city) { const w = R(15, 23), h = R(28, 86), depth = R(18, 30); box(scene, w, h, depth, wall, x, h / 2, z); for (let y = 8; y < h - 3; y += 9) for (const dz of [-depth * .26, depth * .26]) box(scene, .35, 2.4, 3.5, tod == 2 ? 0xffdc83 : 0x8ed8e8, x - side * (w / 2 + .03), y, z + dz) }
                else { box(scene, 14, 7, 15, wall, x, 3.5, z); const roof = cone(scene, 10, 7, season == 'Autumn' ? 0xb85c37 : 0x974b3e, x, 10.5, z); roof.rotation.y = Math.PI / 4; box(scene, .35, 1.7, 2.5, 0x84c9da, x - side * 7.1, 4, z + 2.5); box(scene, .5, 3.2, 2, 0x644732, x - side * 7.1, 1.6, z - 4) }
            }
        }
        P = { x: 0, y: 380 * R(.97, 1.08), z: 0, vx: 0, t: 0, score: 0, spin: 0, slow: 0, magnet: 0, i: 1, wing: false, open: true, nears: 0, history: [], eclipseStart: tod == 2 ? D : R(12, D / 32 * .42), eclipseDuration: 23, eclipseNotified: false }; P.h = P.y; P.v = 32; P.k = 380 * 32 / D; P.s = P.k; P.dr = 0; $('w').value = 50; P.f = 6; P.wt = groupIsActive ? 999 : save.flights % 2 ? 30 : 999;
        target = -D; pin = new T.Group(); cone(pin, 6, 14, 0xff1f3d, 0, 24, 0).rotation.x = Math.PI; ball(pin, 6, 0xff1f3d, 0, 32, 0);[14, 8, 3].forEach((r, i) => mesh(new T.CircleGeometry(r, 32), i % 2 ? 0xffffff : 0xff1f3d, pin, 0, .2 + i * .1, 0).rotation.x = -1.5708); scene.add(pin);
        const pl = make('plane'); pl.scale.setScalar(2); pl.position.set(0, P.y + 6, 8); scene.add(pl); P.plane = pl;
        me = diver(save.c1, save.c2, save.suit, groupIsActive ? roomProfile?.name || '' : ''); dress(me, false); me.chute.visible = false; scene.add(me.g); spawnRemoteActors();
        bots = mode == 'M' ? ['#9b4dff', '#00c48c', '#ff3f8e'].map((c, i) => { const b = diver(c, '#ffffff', c); dress(b, false); b.x = [-14, 12, 22][i]; b.T = D / 32 * R(.94, 1.12); scene.add(b.g); return b }) : [];
        const n = D * 1.3, pos = [], rn = []; for (let i = 0; i < 900; i++)pos.push(new T.Vector3(R(-60, 60), R(-30, 60), R(-120, 20))); rain = new T.Points(new T.BufferGeometry().setFromPoints(pos), new T.PointsMaterial({ color: wx == 'snow' ? 0xffffff : 0xaaccff, size: wx == 'snow' ? .6 : .35, map: puff, transparent: true, depthWrite: false })); rain.visible = wx == 'snow' || wx == 'storm'; scene.add(rain);
        obs = []; boat = null; parts = []; ufoShots = []; M = null; const q = []; for (let i = 0; i < 50; i++) { const x = (i % 2 ? 1 : -1) * R(7, 32), y = R(-25, 25), z = R(-60, 0); q.push(new T.Vector3(x, y, z), new T.Vector3(x, y + 3, z)) } for (let i = 0; i < 70; i++) { const c = new T.Sprite(new T.SpriteMaterial({ map: puff, transparent: true, opacity: .55, depthWrite: false })); c.position.set((i % 2 ? 1 : -1) * R(28, 80), R(5, 380), -R(30, D)); c.scale.set(R(10, 22), R(5, 9), 1); scene.add(c) }
        blob = mesh(new T.CircleGeometry(5, 24), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .35, depthWrite: false }), scene); blob.rotation.x = -1.5708;
        streak = new T.LineSegments(new T.BufferGeometry().setFromPoints(q), new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .45 })); scene.add(streak);
        helper = makeBuddy(); helper.visible = false; scene.add(helper);
        const pollution = []; const hazeCount = Math.round(fogProgress * 26); for (let i = 0; i < hazeCount; i++) { const side = i % 2 ? 1 : -1, z = -80 - R(0, D * .92), y = Math.max(8, P.h * (1 + z / D)) + R(9, 35), puffSprite = new T.Sprite(new T.SpriteMaterial({ map: puff, color: season == 'Winter' ? 0xb8c6cf : 0x8d9693, transparent: true, opacity: 1, depthWrite: false, fog: true })); const base = (.045 + fogProgress * .045) * (th[6] == 'city' || th[6] == 'village' ? 1.25 : 1); puffSprite.position.set(side * R(74, 132), y, z); puffSprite.scale.set(R(20, 42), R(9, 19), 1); puffSprite.userData.baseOpacity = base; puffSprite.userData.phase = i * .71; puffSprite.material.opacity = base; scene.add(puffSprite); pollution.push(puffSprite) } scene.userData.pollution = pollution;
        P.snowy = wx == 'snow' ? .6 : 0; P.rainy = wx == 'storm' ? .6 : 0; ground(); shade(); night(); hud(); $('info').textContent = '🚩' + save.stage + '/' + MAX_STAGE + ' 🪙' + save.coins; st = 'jump'; P.clock = 0; $('msg').className = ''; $('msg').innerHTML = ''
    }
    function hud() { const buddy = save.pet ? ` | Buddy ${save.petHealth}/${buddyMaxHits()}` : ''; $('tele').innerHTML = `<b>${season} | ${TH[tm][0]}</b><b>${{ sunny: 'Sunny', snow: 'Snow', breeze: 'Breeze', storm: 'Rain' }[wx]} | ${['Day', 'Sunset', 'Night'][tod]}</b><b id="live"></b><b>Daily: 3 close calls | ${save.daily.near || 0}/3</b><b class="gold">Coins ${save.coins} | Shields ${save.shield} | Suit ${save.cond}%${buddy}</b>` }
    function night() {
        if (tod == 2) {
            dome.material.uniforms.s.value.set(0xdde8ff); sea.material.uniforms.c.value.multiplyScalar(.35); scene.background.set(0x0a1438);
            const a = []; for (let i = 0; i < 300; i++)a.push(new T.Vector3(R(-700, 700), R(-40, 300), -800)); dome.add(new T.Points(new T.BufferGeometry().setFromPoints(a), new T.PointsMaterial({ color: 0xffffff, size: 3, fog: false })))
        }
        torch = new T.SpotLight(0xfff3c4, tod == 2 ? 2.2 : 0, 600, .45, .5); scene.add(torch, torch.target)
    }
    function weather() { const cold = TH[tm][6] == 'peak' || season == 'Winter', list = (cold ? ['sunny', 'snow', 'breeze'] : season == 'Rainy' ? ['storm', 'storm', 'breeze', 'sunny'] : season == 'Autumn' ? ['breeze', 'sunny', 'storm'] : ['sunny', 'sunny', 'breeze', 'storm']).filter(w => w != wx); wx = list[Math.random() * list.length | 0]; hud(); if (wx == 'storm') noise(2, .6, 250) }
    let snowG, pool;
    function ground() {
        const d = new T.Object3D(), mk = (color, n, edge, a, b) => { const m = new T.InstancedMesh(new T.CircleGeometry(1, 14), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false }), n); for (let i = 0; i < n; i++) { const e = edge && i % 2; d.position.set(e ? (i % 4 < 2 ? -1 : 1) * R(82, 92) : R(-85, 85), .05 + Math.random() * .05, -D * 1.3 * i / n); d.rotation.set(-1.5708, 0, 0); const r = R(a, b); d.scale.set(e ? r * .8 : r, e ? r * 3 : r * 1.7, 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix) } m.frustumCulled = false; scene.add(m); return m };
        snowG = mk(0xffffff, 900, true, 3, 8); pool = mk(0x8fd3ff, 420, false, 2.5, 7)
    }
    function puddles(dt) { const step = (v, on) => Math.max(0, Math.min(1, v + (on ? dt * .15 : -dt * .04))); P.snowy = step(P.snowy, wx == 'snow'); P.rainy = step(P.rainy, wx == 'storm'); snowG.material.opacity = P.snowy * .92; pool.material.opacity = P.rainy * (.6 + Math.sin(performance.now() / 150) * .08); snowG.visible = P.snowy > .01; pool.visible = P.rainy > .01 }
    function sky2(dt) {
        puddles(dt); const eclipse = Math.max(0, Math.min(1, (P.t - P.eclipseStart) / 4, (P.eclipseStart + P.eclipseDuration - P.t) / 4));
        const c = new T.Color(TH[tm][1]); if (tod == 2) c.set(0x0a1438); if (tod == 1) c.lerp(new T.Color(0xff8a5c), .6); if (wx == 'storm') c.multiplyScalar(.55); if (wx == 'breeze' || wx == 'snow') c.lerp(new T.Color(0x9fb4c8), .45); c.lerp(new T.Color(0x090f20), eclipse * .9);
        if (eclipse > .2 && !P.eclipseNotified) { P.eclipseNotified = true; toast('Solar eclipse'); }
        const bg = scene.background, k = Math.min(1, dt * .8); bg.lerp(c, k); scene.fog.color.copy(bg); const u = dome.material.uniforms; u.a.value.copy(bg); u.b.value.copy(bg).multiplyScalar(.55); u.e.value = eclipse; const daylight = (wx == 'storm' ? .25 : wx == 'sunny' ? .95 : .55) * (tod == 2 ? .3 : 1) * (1 - eclipse * .88); sun.intensity += (daylight - sun.intensity) * k; torch.intensity = (tod == 2 ? 2.2 : 0) + eclipse * .75;
        const wet = wx == 'storm', m = rain.material; rain.visible = wet || wx == 'snow'; m.map = wet ? drop : puff; m.size = wet ? 2.2 : .7; m.color.set(wet ? 0xcfe6ff : 0xffffff)
    }
    const drop = tex(64, 64, x => { x.fillStyle = '#fff'; x.fillRect(30, 4, 4, 56) });
    function releaseTree(root, clearRenderLists = true) {
        if (!root) return; const geometries = new Set(), materials = new Set(), textures = new Set(), shared = new Set([ramp, puff, drop]);
        root.traverse(object => { if (object.isLight) object.shadow?.dispose?.(); if (object.geometry) geometries.add(object.geometry); const list = Array.isArray(object.material) ? object.material : object.material ? [object.material] : []; for (const material of list) { materials.add(material); for (const value of Object.values(material)) { if (value?.isTexture) textures.add(value); else if (value?.value?.isTexture) textures.add(value.value) } if (material.uniforms) for (const uniform of Object.values(material.uniforms)) if (uniform?.value?.isTexture) textures.add(uniform.value) } });
        geometries.forEach(geometry => geometry.dispose()); materials.forEach(material => { if (material !== ink) material.dispose() }); textures.forEach(texture => { if (!shared.has(texture)) texture.dispose() }); root.clear(); if (clearRenderLists) ren.renderLists?.dispose?.();
    }
    function add(k, x, y, z, r, v = 0) { const o = ['coin', 'shield-pickup', 'magnet-pickup', 'slow-pickup'].includes(k) ? make(k) : critter(k); if (k != 'cyclone' && k != 'cloud' && k != 'tree' && k != 'fire' && k != 'gold' && k != 'meteor' && k != 'bird' && k != 'drone' && k != 'sat' && k != 'station' && k != 'starlink' && k != 'ufo' && k != 'kite') outline(o); o.position.set(x, y, z); scene.add(o); obs.push({ o, k, r, v, x }) }
    function populate() { return groupIsActive ? withSeed(groupSeed ^ 0x51f15e, populateWorld) : populateWorld() }
    function populateWorld() {
        const path = z => Math.max(4, P.h * (1 + z / D));
        const gnd = ['car', 'bike', 'auto', 'toto', 'taxi'], air = ['bird', 'drone', 'plane', 'missile', 'rocket', 'bird', 'heli', 'sat', 'drone', 'jet', 'station', 'starlink'];
        const activeStage = stageForFlight(), level = Math.max(0, Math.min(49, activeStage - 1)), levelProgress = level / 49, beyondBalancedStages = Math.max(0, activeStage - BALANCE_STAGE);
        const density = (.85 + levelProgress * .55 + Math.min(.1, beyondBalancedStages / 450 * .1)) * 1.03;
        const N = Math.max(1, Math.round((75 + Math.min(BALANCE_STAGE - 1, activeStage - 1) * 4 + beyondBalancedStages * .2) * (P.wing ? .5 : 1) * density));
        const trail = o => { for (let i = 0; i < 10; i++)ball(o, .35 + i * .12, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .7 - i * .06, depthWrite: false }), -8 - i * 2.2, 0, 0) };
        for (let i = 0; i < N; i++) {
            const k = air[i % air.length], progress = Math.pow((i + R(.2, .8)) / N, .84), z = -200 - (D - 300) * progress + R(-18, 18), m = i % 4, side = Math.random() < .5 ? 1 : -1, near = Math.random() < .3;
            let x = near ? R(-12, 12) : side * R(14, 55), y = path(z) + (near ? R(-6, 6) : R(-32, 32)), vx = 0, vy = 0, vz = 0; const fast = k == 'plane' || k == 'jet' || k == 'missile';
            if (k == 'rocket') { vy = 8 * (1 + levelProgress * .35); y -= 70 } else if (m == 1) { vx = -side * R(6, 13) * (1 + levelProgress * .45); x = -vx * 7 + R(-10, 10) } else if (m == 2 || fast) vz = R(10, fast ? 28 : 14) * (1 + levelProgress * .3); else if (m == 3) vz = -R(5, 10);
            add(k, x, Math.max(6, y), z, k == 'plane' || k == 'jet' || k == 'sat' || k == 'station' ? 3.2 : 2.5); const o = obs[obs.length - 1], seekerType = ['missile', 'rocket', 'bird', 'drone', 'heli', 'plane', 'jet'].includes(k); Object.assign(o, { vx, vy, vz, seek: seekerType && Math.random() < .22 + levelProgress * .7, seekStrength: .25 + levelProgress * 1.5 }); o.o.scale.setScalar(k == 'bird' || k == 'drone' ? 2 : 1.6);
            if (fast || k == 'heli') o.o.rotation.y = vx ? (vx < 0 ? 3.14159 : 0) : -1.5708; if (k == 'bird') o.o.rotation.y = Math.atan2(vx, vz || 1); if (k == 'plane' || k == 'jet') trail(o.o);
            if (!['bird', 'missile', 'dragon', 'fireball', 'angel', 'donut', 'sat', 'station', 'starlink', 'meteor'].includes(k)) { const e = new T.Group(); e.rotation.y = -o.o.rotation.y; o.o.add(e); for (const q of [-.6, .6]) { ball(e, .55, 0xffffff, q, .3, 1.7); ball(e, .25, 0x14142b, q, .3, 2.2) } }
        }
        for (let i = 1; i <= Math.ceil(5 * density); i++) { const g = new T.Group(), c = [0xff4d6d, 0xffd23f, 0x4cc9f0, 0x9b5de5, 0x21c07a][i - 1]; ball(g, 6, c, 0, 4, 0).scale.y = 1.2; mesh(new T.CylinderGeometry(3, 1, 3, 12), mat(c), g, 0, -3, 0); box(g, 2.4, 2, 2.4, 0x8a5a2b, 0, -7, 0); outline(g); const x = (i % 2 ? 1 : -1) * R(12, 38), z = -i * D / 6; g.position.set(x, path(z), z); scene.add(g); obs.push({ o: g, k: 'balloon', r: 7, x, vy: .6 }) }
        for (const f of [.25, .5, .75]) { const g = new T.Group(); for (const x of [-90, 90]) box(g, 3, 22, 3, 0xff5a36, x, 11, 0); box(g, 183, 9, 1, new T.MeshBasicMaterial({ map: tex(1024, 64, x => { x.fillStyle = '#2b2d6e'; x.fillRect(0, 0, 1024, 64); x.fillStyle = '#ffd23f'; x.font = 'bold 48px sans-serif'; x.textAlign = 'center'; x.fillText('🏁 ' + ((1 - f) * D | 0) + ' m', 512, 50) }) }), 0, 22, 0); g.position.z = -D * f; scene.add(g) }
        for (let f = 1; f <= Math.ceil(4 * density); f++) { const z = -f * (D - 200) / 4.6 - R(0, 90), side = f % 2 ? 1 : -1, y = path(z) + R(-8, 14); for (let j = 0; j < Math.ceil(5 * density); j++) { const a = Math.ceil(j / 2), b = j % 2 ? 1 : -1; add('bird', side * 80 + side * a * 6, Math.max(6, y + a * b * 2.5), z - a * b * 5, 2); const o = obs[obs.length - 1]; o.vx = -side * (9 + levelProgress * 6); o.seek = Math.random() < .3 + levelProgress * .65; o.seekStrength = .35 + levelProgress * 1.4; o.o.scale.setScalar(1.4); o.o.rotation.y = -side * 1.5708 } }
        if (TH[(Math.max(1, Math.min(MAX_STAGE, activeStage)) - 1) % TH.length][6] == 'city' || TH[(Math.max(1, Math.min(MAX_STAGE, activeStage)) - 1) % TH.length][6] == 'village') {
            const village = TH[(Math.max(1, Math.min(MAX_STAGE, activeStage)) - 1) % TH.length][6] == 'village', kiteCount = village ? 2 + Math.round(levelProgress) : 3;
            for (let i = 0; i < kiteCount; i++) { const z = -D * (.18 + (i + .5) * .68 / kiteCount), side = i % 2 ? 1 : -1, x = side * R(32, 50), y = path(z) + R(18, 28); add('kite', x, y, z, 4); const kite = obs[obs.length - 1]; kite.baseX = x; kite.baseY = y; kite.phase = i * 1.7 + activeStage * .13; kite.o.scale.setScalar(.9); kite.o.rotation.z = side * .06 }
        }
        const low = Math.max(1, Math.round((P.wing ? 12 : 24) * density));
        // Risky coin ribbons and occasional power-ups share the existing flight corridor.
        for (let row = 0; row < 7; row++) { const z = -260 - row * (D - 500) / 7, side = row % 2 ? 1 : -1, base = side * R(20, 48), y = path(z) + R(-8, 12); for (let j = 0; j < 6; j++)add('coin', base + (j - 2.5) * 3, y + Math.sin(j * .65) * 2, z - j * 5, 2); if (row % 2 == 0) add(['shield-pickup', 'magnet-pickup', 'slow-pickup'][row / 2 % 3 | 0], base + side * 10, y + 4, z - 28, 3) }
        for (let i = 0; i < low; i++) { const z = -350 - (D - 550) * i / low - R(0, 40), side = i % 2 ? 1 : -1, lowLane = i % 3 == 0, y = lowLane ? R(8, 25) : R(10, 70); add(['bird', 'drone', 'heli'][i % 3], side * R(8, 60), y, z, 2.5); const o = obs[obs.length - 1]; o.vx = -side * R(2, 6) * (1 + levelProgress * .5); o.seek = Math.random() < .35 + levelProgress * .6; o.seekStrength = .35 + levelProgress * 1.4; o.o.scale.setScalar(1.8); if (i % 3 == 0) o.o.rotation.y = Math.atan2(o.vx, 1) }
        for (let i = 0; i < low; i++) { const z = -250 - (D - 420) * i / low, g = make('tree'); g.scale.setScalar(R(2.5, 3.5)); const b = new T.Box3().setFromObject(g), w = b.max.x - b.min.x; if (w > 28) g.scale.multiplyScalar(28 / w); g.position.set(i % 3 == 0 ? R(-4, 4) : (i % 2 ? 1 : -1) * R(18, 80), 0, z); scene.add(g); obs.push({ o: g, k: 'tree', r: 4, x: g.position.x }) }
        for (let i = 1; i <= Math.ceil(4 * density); i++) { const z = -i * D / 5, side = i % 2 ? 1 : -1; add('cyclone', side * 75, path(z), z, 14); const o = obs[obs.length - 1]; o.vx = -side * (9 + levelProgress * 7); o.o.scale.setScalar(1.6) }
        for (let i = 0, n = Math.max(1, Math.round((P.wing ? 30 : 60) * density)); i < n; i++) { add(gnd[i % 5], [-81, -63, -45, -27, -9, 9, 27, 45, 63, 81][i * 3 % 10], 0, -120 - i * (D - 270) / n, 3.5); const o = obs[obs.length - 1]; o.o.scale.setScalar(2.2); o.o.rotation.y = o.x < 0 ? 3.14159 : 0; o.drive = o.x < 0 ? 7 + levelProgress * 6 : -7 - levelProgress * 6 }
        for (let i = 0; i < 1; i++) { const z = -D * (.3 + i * .28), x = i % 2 ? 118 : -118; add('station', x, path(z) + 95, z, 7); for (let j = 0; j < 4; j++) { const qz = z - j * 7; add('starlink', x + (j % 2 ? 5 : -5), path(qz) + 65 + Math.sin(j) * 3, qz, 2); const sat = obs[obs.length - 1]; sat.vx = x > 0 ? -1.4 : 1.4 } }
        if (activeStage >= 40) { const ufoCount = Math.min(3, 1 + Math.floor((activeStage - 40) / 5)); for (let i = 0; i < ufoCount; i++) { const z = -D * (.34 + i * .22), side = i % 2 ? 1 : -1; add('ufo', side * R(54, 78), path(z) + R(40, 62), z, 5.2); const ufo = obs[obs.length - 1]; ufo.o.scale.setScalar(1.45); ufo.o.rotation.y = side < 0 ? 0 : Math.PI; ufo.fireCooldown = 2.6 + i * 1.15; ufo.seek = true; ufo.seekStrength = .42 + levelProgress * .4 } }
        for (let i = 1; i < 5; i++)add('ship', (i % 2 ? 1 : -1) * R(75, 110), 0, -i * D / 5, 9);
        for (let i = 0; i < 2; i++) { const z = -D * (i ? .72 : .35) - R(-45, 45), side = i ? 1 : -1; add('meteor', side * R(72, 108), path(z) + R(36, 58), z, 5); const meteor = obs[obs.length - 1]; meteor.vx = -side * R(18, 28); meteor.vy = -R(12, 20); meteor.vz = R(-1, 4); meteor.o.rotation.z = side < 0 ? 0 : Math.PI; meteor.o.scale.setScalar(1.35) }
        for (let i = 1; i < 4; i++)add('cloud', R(-35, 35), path(-i * D / 4) + R(5, 20), -i * D / 4, 11);
        if (P.wing) for (let i = 1; i < 12; i++) { const z = -i * D / 12.5; add(i % 2 ? 'fire' : 'gold', Math.sin(i * 1.7) * 18, path(z), z, 9) } shade()
    }
    function show(h, card = true) { $('msg').className = card ? 'card' : ''; $('msg').innerHTML = h }
    function choose(w, fromNetwork = false, startAt = 0) {
        if (groupIsActive && multiplayer?.isConnected()) {
            if (fromNetwork) { if (groupChoiceLocked) return; groupChoiceLocked = true }
            else if (!roomProfile?.host) { multiplayer.send('group-choice-request', { flightId: groupFlightId, wing: !!w }).catch(() => {}); toast('Choice sent to group host'); return }
            else { if (groupChoiceLocked) return; groupChoiceLocked = true; startAt = Date.now() + 4000; multiplayer.send('group-choice', { flightId: groupFlightId, wing: !!w, startAt }).catch(() => {}); fromNetwork = true }
        }
        audio(); P.wing = w; const list = [['near', 'Near misses', 4], ['dive', 'Dive seconds', 6], ['land', 'Land 80%+', 1], ['nobrake', 'Land without brake', 1]]; if (w) list.push(['ring', 'Catch rings', 4]); const q = groupIsActive ? withSeed(groupSeed ^ 0x2f6e2b1, () => list[Math.random() * list.length | 0]) : list[Math.random() * list.length | 0]; M = { k: q[0], t: q[1], goal: q[2], n: 0, done: false }; dress(me, w); bots.forEach(b => dress(b, w)); populate(); st = 'count'; P.countdownEndAt = groupIsActive ? (startAt || Date.now() + 4000) : Date.now() + 3000; P.clock = Math.max(0, (P.countdownEndAt - Date.now()) / 1000); P.n = 0; beep(160, .25, 'triangle', 600); beep(600)
    }
    function crash() { save.cond = Math.max(25, save.cond - 25); keep(); st = 'crash'; P.clock = 0; boom(); show('<div class="big">💥</div>', false); burst(0xff7a1a) }
    function help() {
        rescue = new T.Group(); const wet = Math.abs(P.x) > 145 && !DRY.includes(TH[tm][6]), c = new T.Group(); rescue.add(c);
        if (wet) { box(c, 7, 2.5, 13, 0xff5a1f, 0, 1, 0); box(c, 4, 3, 4, 0xffffff, 0, 3.5, 2) } else { box(c, 6, 4, 10, 0xffffff, 0, 3, 0); box(c, 6.2, 1, 4, 0xe5202e, 0, 3.5, 0); ball(c, .8, 0x2f80ed, 0, 5.6, 0); for (const x of [-3, 3]) for (const z of [-3, 3]) ball(c, 1.2, 0x111111, x, 1.2, z) }
        for (let i = 0; i < 3; i++) { const m = new T.Group(); box(m, 1.4, 2.4, .9, [0xffa51f, 0x2f80ed, 0x21c07a][i], 0, 2.8, 0); ball(m, .9, 0xffd2a8, 0, 4.9, 0); for (const x of [-.4, .4]) box(m, .5, 1.7, .5, 0x22263a, x, .8, 0); m.userData.i = i; rescue.add(m) }
        rescue.children.forEach((m, i) => m.position.set(P.x + (i % 2 ? -1 : 1) * (35 + i * 8), 0, P.z + i * 5 - 6)); scene.add(rescue)
    }
    function burst(c) { for (let i = 0; i < 40; i++) { const m = ball(scene, R(.3, 1), c, P.x, Math.max(P.y, 0), P.z); m.v = [R(-15, 15), R(2, 24), R(-15, 15)]; parts.push(m) } }
    function finish(crashed) {
        st = 'end'; const e = Math.hypot(P.x, P.z - target), acc = crashed ? 0 : Math.max(0, Math.round(100 - Math.max(0, e - 3) * 1.2));
        if (!crashed) { if (acc >= 80) prog('land', 1); if (!P.braked && acc >= 50) prog('nobrake', 1) } const levelStage = stageForFlight(); let coins = acc >= 70 ? Math.round(acc / 2) + levelStage * 5 : 0, place = ''; if (bots.length && !crashed) { const r = 1 + bots.filter(b => b.T < P.t).length; place = ['🥇 1st', '🥈 2nd', '🥉 3rd', '4th'][r - 1]; coins += [60, 35, 20, 0][r - 1] }
        coins += P.score / 20 | 0; const pts = Math.round(P.score + acc * 10), tm = (P.t / 60 | 0).toString().padStart(2, '0') + ':' + (P.t % 60 | 0).toString().padStart(2, '0');
        save.coins += coins; if (acc >= 70) save.level++; if (groupIsActive && roomProfile && multiplayer?.isConnected()) { groupFinishedIds.add(roomProfile.id); groupResults.set(roomProfile.id, { id: roomProfile.id, name: roomProfile.name || 'You', score: pts }); multiplayer.send('group-finished', { flightId: groupFlightId, id: roomProfile.id, name: roomProfile.name || 'Sky flyer', score: pts }).catch(() => {}); refreshNetworkRoster(onlineRoster) } if (socialUser) social.saveScore(pts, levelStage).then(refreshLeaderboard).catch(error => socialMessage('Score could not be saved: ' + (error.message || 'unknown error'))); const b = save.best[levelStage] || { s: 0, t: null }; b.s = Math.max(b.s, pts); if (acc >= 70 && (!b.t || P.t < b.t)) b.t = P.t; save.best[levelStage] = b; const insideTarget = !crashed && e <= 15, next = (acc >= 90 || insideTarget) && levelStage < MAX_STAGE; if (next) save.max = Math.max(save.max, levelStage + 1); keep();
        if (!crashed) { beep(500, .6, 'triangle', 1000); if (acc >= 90) burst(0xffd23f) }
        show(`<h2>${crashed ? 'Crashed' : acc >= 90 ? 'Great landing' : 'Landed'} ${place}</h2><p>Landing ${acc}% | Score ${pts} | Coins +${coins} | Time ${tm}<br>Best ${b.s}${b.t ? ' | ' + b.t.toFixed(0) + 's' : ''} | Practice ${save.level}<br>Daily: ${Math.min(save.daily.near, 3)}/3 close calls ${save.daily.done ? 'complete' : 'in progress'}<br>${M ? M.t + (M.done ? ' complete +100 coins' : ' incomplete') : ''}</p>${groupIsActive ? '<div id="groupScoreboard" class="group-scoreboard"></div>' : ''}<button onclick="playReplay()">Slow replay</button>${groupIsActive ? '<button onclick="spectateNext()">Spectate next player</button><button onclick="openGroupLobby()">Continue with group</button>' : '<button onclick="build()">New flight</button>'}${next && !groupIsActive ? '<button onclick="save.stage++;keep();build()">Next level</button>' : ''}`); if (groupIsActive) renderGroupScoreboard()
    }
    function playReplay() { if (!P.history || P.history.length < 2) return; P.replay = 0; st = 'replay'; show('<b>Slow motion landing replay</b>', false) }
        function replayFrame(dt) { const h = P.history; if (!h || h.length < 2) { st = 'end'; return } P.replay = Math.min(h.length - 1, P.replay + dt * 18); const i = Math.floor(P.replay), a = h[i], b = h[Math.min(i + 1, h.length - 1)], f = P.replay - i; P.x = a.x + (b.x - a.x) * f; P.y = a.y + (b.y - a.y) * f; P.z = a.z + (b.z - a.z) * f; me.g.position.set(P.x, P.y + 2, P.z); me.g.rotation.set(a.rx + (b.rx - a.rx) * f, 0, a.rz + (b.rz - a.rz) * f); cam.position.set(P.x, P.y + 15, P.z + 19); cam.lookAt(P.x, P.y - 3, P.z - 24); if (P.replay >= h.length - 1) { st = 'end'; show('<b>Replay complete</b><br><button onclick="playReplay()">Replay again</button><button onclick="build()">New flight</button>') } }
        function touch(o) {
            if (!o.min) { const b = new T.Box3(), a = new T.Box3(); o.o.updateMatrixWorld(true); o.o.traverse(m => { if (m.isMesh && !m.material.transparent && m.material !== ink) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); b.union(a.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)) } }); o.min = b.min.sub(o.o.position); o.max = b.max.sub(o.o.position) }
            const q = o.o.position;
            if (q.x + o.min.x > P.x + 8 || q.x + o.max.x < P.x - 8 || q.y + o.min.y > P.y + 14 || q.y + o.max.y < P.y - 3 || q.z + o.min.z > P.z + 5 || q.z + o.max.z < P.z - 5) return false;
            // near enough: test the player's shape against each real part of the obstacle
            const pts = playerShape(), inv = new T.Matrix4(), v = new T.Vector3(), c = new T.Vector3(), h = new T.Vector3(); let hit = false;
            o.o.updateMatrixWorld(true);
            o.o.traverse(m => {
                if (hit || !m.isMesh || m.material.transparent || m.material === ink) return; const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox();
                g.boundingBox.getCenter(c); g.boundingBox.getSize(h); inv.copy(m.matrixWorld).invert();
                for (const [x, y, z, r] of pts) {
                    v.set(x, y, z).applyMatrix4(inv).sub(c);
                    const nearest = v.clone();
                    if (g.type == 'SphereGeometry' || g.type == 'IcosahedronGeometry') {
                        if (!g.boundingSphere) g.computeBoundingSphere(); const radius = g.parameters.radius || g.boundingSphere.radius, length = v.length();
                        if (length > radius && length > 0) nearest.copy(v).multiplyScalar(radius / length);
                    } else if (g.type == 'TorusGeometry') {
                        const major = g.parameters.radius, tube = g.parameters.tube, radial = Math.hypot(v.x, v.y), delta = Math.hypot(radial - major, v.z);
                        if (delta > tube && delta > 0) { const ratio = tube / delta, ringRadius = major + (radial - major) * ratio; const around = radial > 0 ? ringRadius / radial : 0; nearest.set(radial > 0 ? v.x * around : Math.max(0, major - tube), radial > 0 ? v.y * around : 0, v.z * ratio) }
                    } else if (g.type == 'CylinderGeometry' || g.type == 'ConeGeometry') {
                        const p = g.parameters, half = p.height / 2, bottom = p.radiusBottom ?? p.radius, top = p.radiusTop ?? 0, radial = Math.hypot(v.x, v.z);
                        const t = Math.max(0, Math.min(1, (v.y + half) / p.height)), radiusAtY = bottom + (top - bottom) * t;
                        if (Math.abs(v.y) <= half && radial <= radiusAtY) nearest.copy(v);
                        else {
                            let best = Infinity, qx = 0, qy = 0, qz = 0;
                            const consider = (cx, cy, cz) => { const dist = (v.x - cx) ** 2 + (v.y - cy) ** 2 + (v.z - cz) ** 2; if (dist < best) { best = dist; qx = cx; qy = cy; qz = cz } };
                            const slopeX = top - bottom, slopeY = p.height, profT = Math.max(0, Math.min(1, ((radial - bottom) * slopeX + (v.y + half) * slopeY) / (slopeX * slopeX + slopeY * slopeY)));
                            const sideRadius = bottom + slopeX * profT, sideY = -half + slopeY * profT, unitX = radial ? v.x / radial : 0, unitZ = radial ? v.z / radial : 0;
                            consider(unitX * sideRadius, sideY, unitZ * sideRadius);
                            const capRadial = Math.min(radial, bottom); consider(unitX * capRadial, -half, unitZ * capRadial);
                            const capTopRadial = Math.min(radial, top); consider(unitX * capTopRadial, half, unitZ * capTopRadial);
                            nearest.set(qx, qy, qz);
                        }
                    } else {
                        nearest.set(Math.max(-h.x / 2, Math.min(h.x / 2, v.x)), Math.max(-h.y / 2, Math.min(h.y / 2, v.y)), Math.max(-h.z / 2, Math.min(h.z / 2, v.z)));
                    }
                    nearest.add(c).applyMatrix4(m.matrixWorld);
                    if ((nearest.x - x) ** 2 + (nearest.y - y) ** 2 + (nearest.z - z) ** 2 <= r * r) { hit = true; break }
                }
            });
            return hit
        }
        function playerShape() {
            const y = P.y + 2, a = [];
            if (P.wing) { for (const z of [-1.2, 0, 1.1, 2]) a.push([0, y, z, .55]); for (const x of [-2, -1, 1, 2]) a.push([x, y, .2, .45]) }
            else { for (const d of [-1.6, -.5, .6]) a.push([0, y + d, 0, .6]); a.push([0, y + 1.35, 0, .5]); for (let i = -4; i <= 4; i++) { const n = i / 4 * .66; for (const z of [-.8, .8]) a.push([8.4 * Math.sin(n), y + 8.4 * Math.cos(n) - 1.4, z, .65]) } }
            return a.map(([x, y, z, r]) => [P.x + x, y, P.z + z, r])
        }
        function update(dt) {
            const watched = spectatingId ? peerActors.get(spectatingId)?.state : null, spectatorLive = !!watched && watched.flightId == groupFlightId && watched.status == 'fly' && Date.now() - watched.sentAt < 2600, focus = spectatorLive ? watched : P, worldActive = st == 'fly' || spectatorLive;
            if (!held && $('x').value != 0) { const v = $('x').value * Math.exp(-dt * 9); $('x').value = Math.abs(v) < .5 ? 0 : v } const t = performance.now() / 1000, wind = ($('w').value - 50) / 50, wet = wx == 'storm';
            sea.material.uniforms.t.value = t; (scene.userData.foam || []).forEach(f => f.position.x = f.userData.f * (45 + Math.sin(t + f.position.z * .07) * 7)); (scene.userData.pollution || []).forEach(h => { h.position.x += Math.sin(t * .22 + h.userData.phase) * dt * .8; h.material.opacity = h.userData.baseOpacity * (.92 + .08 * Math.sin(t * .34 + h.userData.phase)) });
            pin.position.z = target; pin.visible = target - focus.z > -700;
            if (worldActive) { const a = streak.geometry.attributes.position; for (let i = 0; i < a.count; i += 2) { let y = a.getY(i) + dt * (spectatorLive ? 28 : keys.dive || keys.s ? 60 : 28); if (y > 25) y -= 50; a.setY(i, y); a.setY(i + 1, y + 3) } a.needsUpdate = true } streak.visible = worldActive; streak.position.set(focus.x, focus.y, focus.z);
            for (const o of obs) {
                if (o.drive && worldActive) o.o.position.z += o.drive * dt; if (o.seek && worldActive) { const gap = focus.z - o.o.position.z; if (gap >= 0 && gap < 280) { const close = 1 - gap / 280, lead = Math.min(1.5, gap / Math.max(20, focus.v || 32)), aimX = focus.x + (focus.vx || 0) * lead * .55, aimY = Math.max(4, focus.y - (focus.s || 5) * lead * .35), pull = (2 + Math.min(49, stageForFlight() - 1) / 49 * 6.5) * (o.seekStrength || 1) * (.25 + close * .75) * dt; o.o.position.x += Math.max(-pull, Math.min(pull, aimX - o.o.position.x)); o.o.position.y += Math.max(-pull * .7, Math.min(pull * .7, aimY - o.o.position.y)); o.o.position.z += (1.5 + close * (1 + Math.min(49, save.stage - 1) / 49 * 5)) * dt } } if (!o.done) o.o.visible = o.o.position.z - focus.z > -320; if (o.k == 'meteor') { const pulse = .9 + Math.sin(t * 13 + o.o.position.z) * .1; if (o.o.userData.meteorHot) o.o.userData.meteorHot.scale.y = .68 * pulse; if (o.o.userData.meteorTrail) o.o.userData.meteorTrail.children.forEach(part => { part.material.opacity = .7 + pulse * .18 }) } if (o.o.rotor) o.o.rotor.rotation.y += dt * 30; if (o.o.rotors) o.o.rotors.forEach((rotor, index) => rotor.rotation.y += dt * (index % 2 ? -72 : 72)); if (o.o.userData.satellite) { o.o.rotation.y += dt * .22; o.o.rotation.z += dt * .045 } if (o.o.userData.propeller) o.o.userData.propeller.rotation.x += dt * 42; if (o.o.userData.mainRotor) o.o.userData.mainRotor.rotation.y += dt * 20; if (o.o.userData.tailRotor) o.o.userData.tailRotor.rotation.x += dt * 33; if (o.o.userData.rocketPlume) { const pulse = .9 + Math.sin(t * 19 + o.o.position.z) * .12; o.o.userData.rocketPlume.scale.set(pulse, .82 + pulse * .22, pulse) } if (o.o.userData.ufo) { o.o.rotation.y += dt * .28; o.o.userData.lights.forEach((light, i) => { light.material.opacity = .48 + .48 * (.5 + .5 * Math.sin(t * 5 + i * .7)); light.scale.setScalar(.86 + .22 * Math.sin(t * 5 + i * .7)) }); o.o.userData.emitter.material.opacity = .58 + .34 * Math.sin(t * 3); if (worldActive && focus.z - o.o.position.z > 14 && focus.z - o.o.position.z < 330) { o.fireCooldown -= dt; if (o.fireCooldown <= 0 && ufoShots.length < 7) { const shot = makeUfoShot(T); shot.position.copy(o.o.localToWorld(new T.Vector3(0, -1.6, 0))); const aim = new T.Vector3(focus.x + (focus.vx || 0) * .48, Math.max(3, focus.y - (focus.s || 5) * .4), focus.z - 7); shot.userData.velocity = aim.sub(shot.position).normalize().multiplyScalar(76 + Math.min(16, stageForFlight() * .28)); shot.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), shot.userData.velocity.clone().normalize()); shot.userData.life = 6; scene.add(shot); ufoShots.push(shot); o.fireCooldown = 3.4 + Math.random() * 1.4 } } } if (o.o.userData.pickup) { o.o.rotation.y += dt * 2; o.o.position.y += Math.sin(t * 3 + o.o.position.z) * dt * .7 } if (o.k == 'kite') { o.o.position.x = o.baseX + Math.sin(t * .7 + o.phase) * 5; o.o.position.y = o.baseY + Math.sin(t * 1.15 + o.phase) * 2.6; o.o.rotation.z = Math.sin(t * .55 + o.phase) * .13 } if (o.k == 'cyclone') o.o.rotation.y += dt * 7;
                if (worldActive && o.o.position.z - focus.z > -260) { o.o.position.x += (o.vx || 0) * dt; o.o.position.y += (o.vy || 0) * dt; o.o.position.z += (o.vz || 0) * dt }
                if ((o.k == 'fire' || o.k == 'gold') && worldActive) { const z = o.o.position.z, d = focus.z - z; if (d > 60 && d < 320 && focus.z > target) { const y = Math.max(8, focus.y * (z - target) / (focus.z - target)) + 2; o.o.position.y += (y - o.o.position.y) * Math.min(1, dt * 1.5) } }
                if (st == 'fly' && !o.passed && !o.drive && !['cloud', 'cyclone', 'fire', 'gold', 'coin'].includes(o.k) && !o.k.endsWith('-pickup') && o.o.position.z > P.z + 2) { o.passed = 1; if (Math.abs(o.o.position.x - P.x) < 18 && Math.abs(o.o.position.y - P.y - 2) < 16) { P.score += 50; P.nears++; prog('near', 1); toast('Close call +50'); if (save.daily.date === dayKey() && !save.daily.done) { save.daily.near++; if (save.daily.near >= 3) { save.daily.done = true; save.coins += 100; keep(); toast('Daily challenge complete! +100 coins') } else keep(); hud() } } }
                if (o.o.wings) o.o.wings.forEach((w, i) => w.rotation.z = (i ? 1 : -1) * Math.sin(t * 11) * .6)
            }
            for (let i = ufoShots.length - 1; i >= 0; i--) { const shot = ufoShots[i], velocity = shot.userData.velocity; shot.position.addScaledVector(velocity, dt); shot.userData.life -= dt; shot.rotation.y += dt * 8; shot.rotation.z += dt * 3; if (shot.userData.life <= 0 || Math.hypot(shot.position.x - focus.x, shot.position.y - focus.y, shot.position.z - focus.z) > 460) { scene.remove(shot); releaseTree(shot, false); ufoShots.splice(i, 1); continue } if (st == 'fly' && shot.position.distanceTo(new T.Vector3(P.x, P.y + 2, P.z)) < 3.7) { scene.remove(shot); releaseTree(shot, false); ufoShots.splice(i, 1); if (!absorbHit()) { crash(); break } } }
            for (const m of parts) { m.v[1] -= 30 * dt; m.position.x += m.v[0] * dt; m.position.y += m.v[1] * dt; m.position.z += m.v[2] * dt }
            if (st == 'replay') { replayFrame(dt) }
            else if (st == 'jump') { P.clock += dt; me.g.rotation.z += dt * 3; P.plane.position.x += dt * 25; if (P.clock > 1.8) { st = 'choose'; me.g.rotation.z = 0; show('<h3>' + season + ' | ' + TH[tm][0] + '</h3><button onclick="choose(false)">🪂 Parachute</button><button onclick="choose(true)">🦅 Wingsuit</button>') } }
            else if (st == 'count') { if (groupIsActive && P.countdownEndAt) P.clock = Math.max(0, (P.countdownEndAt - Date.now()) / 1000); else P.clock -= dt; const n = groupIsActive ? Math.min(3, Math.ceil(P.clock)) : Math.ceil(P.clock); if (n !== P.n) { P.n = n; if (n > 0) { beep(700); show('<div class="big">' + n + '</div>', false) } } if (n <= 0) { P.countdownEndAt = 0; st = 'fly'; show('', false) } }
            else if (st == 'fly') {
                P.t += dt; P.plane.visible = false; P.history.push({ x: P.x, y: P.y, z: P.z, rx: me.g.rotation.x, rz: me.g.rotation.z }); if (P.history.length > 90) P.history.shift();
                const brake = keys[' '] || keys.brake, dive = keys.ArrowDown || keys.s || keys.dive, lift = keys.ArrowUp || keys.w || keys.lift;
                let steer = (tilt ? tiltValue : $('x').value / 100) + ((keys.ArrowRight || keys.d || keys.right) ? 1 : 0) - ((keys.ArrowLeft || keys.a || keys.left) ? 1 : 0); steer = Math.max(-1, Math.min(1, steer)); P.in = (P.in || 0) + (steer - (P.in || 0)) * (1 - Math.exp(-dt * 7));
                P.vx += (P.in * (18 + save.turn * 3) - P.vx) * (1 - Math.exp(-dt * (3 + Math.min(save.level, 10) * .3)));
                P.slow = Math.max(0, P.slow - dt); P.magnet = Math.max(0, P.magnet - dt); P.spin = Math.max(0, P.spin - dt); if (lift) P.spin = 0;
                if (dive) prog('dive', dt); if (brake) P.braked = 1; const up = lift && P.y < 450;
                let v = 32 * (brake ? .35 : dive ? 1.5 : 1) * (P.slow ? .6 : 1), sink = up ? -(3 + save.up * .6) : P.k * (brake ? .45 : dive ? 3 : 1) * (wet ? 1.2 : 1);
                if (P.shieldGrace > 0) P.shieldGrace = Math.max(0, P.shieldGrace - dt); if (save.pet && save.petHealth > 0 && save.petOn !== false) { const tx = P.x + 3.8 + Math.sin(t * .55) * .18, ty = P.y + 2.5 + Math.sin(t * 1.15) * .16, tz = P.z - 2.8; if (!helper.visible) helper.position.set(tx, ty, tz); helper.visible = true; const follow = 1 - Math.exp(-dt * 6); helper.position.x += (tx - helper.position.x) * follow; helper.position.y += (ty - helper.position.y) * follow; helper.position.z += (tz - helper.position.z) * follow; if (helper.rotor) helper.rotor.rotation.y += dt * 30; if (helper.rotors) helper.rotors.forEach((rotor, index) => rotor.rotation.y += dt * (index % 2 ? -72 : 72)); if (helper.mainRotor) helper.mainRotor.rotation.y += dt * 20; if (helper.tailRotor) helper.tailRotor.rotation.x += dt * 33; if (helper.userData.propeller) helper.userData.propeller.rotation.x += dt * 42; if (helper.userData.satellite) helper.rotation.y += dt * .3; if (helper.userData.rocketPlume) helper.userData.rocketPlume.scale.setScalar(.96 + Math.sin(t * 8) * .035); if (helper.wings) helper.wings.forEach((w, i) => w.rotation.z = (i ? 1 : -1) * Math.sin(t * 7) * .32) } else if (helper && (!save.pet || save.petOn === false)) helper.visible = false;
                P.dr += (wind * 16 - P.dr) * Math.min(1, dt * 1.2); P.x += (P.vx + P.dr + Math.sin(t * 1.3) * wind * (wet ? 5 : 2) + (P.spin ? Math.sin(t * 9) * 25 : 0)) * dt; P.x = Math.max(-200, Math.min(200, P.x)); const ease = Math.min(1, dt * 3); P.v += (v * (1 + save.spd * .05) - P.v) * ease; P.s += ((sink > 0 ? sink * [1, .9, .8][save.chute] * (1 + (100 - save.cond) / 250) : sink) - P.s) * ease; P.z -= P.v * dt; P.y -= P.s * dt;
                for (const o of obs) {
                    if (o.done || (o.drive && Math.abs(o.o.position.z - target) < 60)) continue; const q = o.o.position, dx = q.x - P.x, dz = q.z - P.z, dy = q.y + (q.y < 1 ? 2 : 0) - P.y;
                    if (o.k == 'coin' || o.k.endsWith('-pickup')) { if (Math.hypot(dx, dy, dz) < (o.k == 'coin' ? 5 : 6)) { o.done = true; o.o.visible = false; if (o.k == 'coin') { P.score += 20; save.coins++; beep(880, .12, 'sine', 1320) } else if (o.k == 'shield-pickup') { save.shield = Math.min(3, save.shield + 1); toast('Shield +1'); beep(660, .2, 'triangle', 990) } else if (o.k == 'magnet-pickup') { P.magnet = 12; toast('Magnet active: 12s'); beep(520, .3, 'sine', 1040) } else { P.slow = 4; toast('Slow motion: 4s'); beep(360, .3, 'sine', 720) } keep(); hud() } else if (o.k == 'coin' && P.magnet > 0 && Math.abs(dz) < 45) { o.o.position.x += (P.x - o.o.position.x) * Math.min(1, dt * 4); o.o.position.y += (P.y + 2 - o.o.position.y) * Math.min(1, dt * 4) } }
                    else if (o.k == 'cloud') { if (Math.hypot(dx, dy, dz) < o.r) $('fx').style.opacity = .8 }
                    else if (o.k == 'cyclone') { const h = Math.hypot(dx, dz); if (h < 45 && Math.abs(dy) < 28) P.x += Math.sign(dx) * (45 - h) * .35 * dt; if (h < 20 && Math.abs(dy) < 25) { o.done = true; P.spin = 3.5; P.y = Math.max(3, P.y - 6); noise(3, 1, 350); beep(90, 1.5, 'sawtooth', 300) } }
                    else if (o.k == 'fire' || o.k == 'gold') { if (Math.abs(dz) < 3 && Math.hypot(dx, dy) < o.r) { o.done = true; o.o.visible = false; P.score += o.k == 'gold' ? 150 : 100; prog('ring', 1); save.coins += 5; beep(800, .35, 'sine', 1600) } }
                    else { if (o.k == 'missile' && Math.abs(dy) < 4 && Math.abs(dz) < 4 && dx > 0 && dx < 18) P.slow = 1.5; if (touch(o)) { if (!absorbHit(o)) return crash() } }
                }
                if (P.z < target - 30 && P.y > 6 && P.i < 3) { P.i++; target -= D * .1; beep(400, .3, 'square', 800); show('<div class="big">🎯 ' + P.i + '</div>', false); setTimeout(() => st == 'fly' && show('', false), 1200) }
                $('dep').style.display = P.wing && P.y < 40 ? '' : 'none';
                if (P.y <= 0) { P.y = 0; if (P.wing) return crash(); if (Math.abs(P.x) > 145 && !DRY.includes(TH[tm][6])) { st = 'splash'; P.clock = 0; burst(0xbfefff); noise(1, .8, 1500); boat = new T.Group(); box(boat, 4, 2, 9, 0xff5a1f, 0, 1, 0); box(boat, 3, 2, 3, 0xffffff, 0, 3, 0); boat.position.set(P.x + 50, 0, P.z); scene.add(boat); show('🚤', false) } else finish(false) }
            }
            else if (st == 'crash') { P.clock += dt; P.y = Math.max(0, P.y - Math.min(75, 12 + P.clock * 30) * dt); me.g.rotation.x += dt * 5; me.g.rotation.z += dt * 3; me.chute.scale.set(Math.max(.25, 1 - P.clock * .6), Math.max(.4, 1 - P.clock * .3), 1); if (P.y <= 0) { st = 'rescue'; P.clock = 0; boom(); burst(Math.abs(P.x) > 66 ? 0xbfefff : 0xffb347); help(); show('<div class="big">🆘</div>', false) } }
            else if (st == 'rescue') { P.clock += dt; me.g.rotation.set(1.5, 0, 0); rescue.children.forEach((m, i) => { const tx = P.x + (i ? (i == 1 ? -3 : 3) : 8), tz = P.z + (i == 2 ? 3 : -1), k = Math.min(1, dt * 1.1); m.position.x += (tx - m.position.x) * k; m.position.z += (tz - m.position.z) * k; if (i) m.position.y = Math.abs(Math.sin(P.clock * 9 + i)) * .6 }); if (P.clock > 4) finish(true) }
            else if (st == 'splash') { P.clock += dt; boat.position.x += (P.x + 5 - boat.position.x) * dt * 1.5; if (P.clock > 3) finish(false) }
            me.g.position.set(P.x, P.y + 2, P.z); if (st == 'fly' || st == 'count') {
                const br = keys[' '] || keys.brake, dv = keys.s || keys.ArrowDown || keys.dive, lf = keys.w || keys.ArrowUp || keys.lift, k = Math.min(1, dt * 6);
                me.g.rotation.set(me.g.rotation.x + ((st != 'fly' ? 0 : dv ? -.45 : br ? .3 : lf ? .15 : 0) - me.g.rotation.x) * k, P.spin ? t * 12 : 0, -P.vx * .018 + Math.sin(t * 1.8) * .05 * Math.abs(wind) - P.dr * .012);
                [br || P.vx < -3 ? 2.6 : dv ? 1.3 : .5, br || P.vx > 3 ? -2.6 : dv ? -1.3 : -.5].forEach((r, i) => me.arms[i].rotation.z += (r - me.arms[i].rotation.z) * k); if (P.wing) me.arms.forEach((a, i) => a.rotation.z = i ? -1.5 : 1.5)
            }
            bots.forEach((b, i) => { const f = Math.min(1, P.t / b.T); b.g.position.set(b.x * (1 - f * .8) + Math.sin(t + i) * 3, P.h * (1 - f) + 2, -D * f) });
            const networkNow = Date.now();
            if (multiplayer?.isConnected() && groupIsActive && groupFlightId && st == 'fly' && networkNow - lastNetworkSend > 100) { lastNetworkSend = networkNow; multiplayer.send('player-state', { id: roomProfile.id, name: roomProfile.name, flightId: groupFlightId, stage: stageForFlight(), x: P.x, y: P.y, z: P.z, vx: P.vx, v: P.v, s: P.s, rx: me.g.rotation.x, rz: me.g.rotation.z, wing: !!P.wing, c1: save.c1, c2: save.c2, suit: save.suit, status: st, sentAt: networkNow }).catch(() => {}) }
            for (const peer of peerActors.values()) { const state = peer.state, actor = peer.actor.g; if (!state || state.flightId != groupFlightId || state.status != 'fly' || networkNow - state.sentAt > 2600) { actor.visible = false; continue } actor.visible = true; if (peer.wing != !!state.wing) { dress(peer.actor, !!state.wing); peer.wing = !!state.wing } actor.position.lerp(new T.Vector3(state.x, state.y + 2, state.z), 1 - Math.exp(-dt * 14)); actor.rotation.x += (state.rx - actor.rotation.x) * Math.min(1, dt * 14); actor.rotation.z += (state.rz - actor.rotation.z) * Math.min(1, dt * 14) }
            if (st == 'fly' && !groupIsActive && (P.wt -= dt) < 0) { P.wt = 999; weather() } sky2(dt); torch.position.set(focus.x, focus.y + 4, focus.z); torch.target.position.set(focus.x, 0, focus.z - 70); blob.position.set(focus.x, .6, focus.z); dome.position.copy(cam.position); sun.position.set(focus.x + 40, focus.y + 90, focus.z + 30); sun.target.position.set(focus.x, focus.y, focus.z);
            me.toggles.forEach((l, i) => { const k = i ? 1 : -1, r = me.arms[i].rotation.z, a = l.geometry.attributes.position; a.setXYZ(1, k * .52 - Math.sin(r) * 1.28, 2.6 - 2 + Math.cos(r) * 1.28, 0); a.needsUpdate = true });
            rain.position.set(focus.x, focus.y, focus.z); if (rain.visible) { const a = rain.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - dt * (wet ? 60 : 8); a.setY(i, y < -30 ? 60 : y) } a.needsUpdate = true }
            const fx = $('fx'); fx.style.opacity = Math.max(0, fx.style.opacity - dt * .8); if (wet && Math.random() < dt * .12) { fx.style.opacity = .9; noise(1.5, .7, 200) }
            if (windG) windG.gain.value = st == 'end' ? 0 : .04 + Math.abs(wind) * .2 + (wet ? .12 : 0);
            const sh = P.spin ? Math.sin(t * 37) * 1.2 : 0; if (st == 'replay') { } else if (pov == 2 && st == 'fly') { cam.position.set(P.x + 34, P.y + 8, P.z + 6); cam.lookAt(P.x, P.y + 2, P.z - 6) } else if (pov == 1 && st == 'fly') { cam.position.set(P.x, P.y + 3.4, P.z - .8); cam.lookAt(P.x, P.y - 4, P.z - 35) } else { P.camx = (P.camx ?? P.x) + (P.x - (P.camx ?? P.x)) * (1 - Math.exp(-dt * 6)); cam.position.set(P.camx, P.y + 15, P.z + 19); cam.lookAt(P.camx + sh, P.y - 3 - 15 * Math.min(1, P.y / P.h), P.z - 24) }
            if (spectatingId) {
                const peer = peerActors.get(spectatingId), state = peer?.state;
                if (!peer || !state || state.status != 'fly' || Date.now() - state.sentAt > 2600) { exitSpectator(); toast('Spectator target finished') }
                else { const g = peer.actor.g; cam.position.set(g.position.x, g.position.y + 15, g.position.z + 19); cam.lookAt(g.position.x, g.position.y - 3, g.position.z - 24) }
            }
            const left = Math.max(0, P.z - target); $('m').textContent = (left | 0) + 'm'; $('info').textContent = '🚩' + save.stage + '/' + MAX_STAGE; const lv = $('live'); if (lv) lv.innerHTML = `📏 ${P.y | 0} m<br>💨 ${P.dr < -1 ? '⬅️' : P.dr > 1 ? '➡️' : ''} ${Math.abs(P.dr) | 0} m/s<br>⚡ ${(P.v * 3.6) | 0} km/h<br>👁️ ${['Back', 'First person', 'Side'][+pov]}${M ? '<br>📋 ' + M.t + ' ' + (M.done ? '✅' : Math.floor(M.n) + '/' + M.goal) : ''}`;
            const done = Math.max(0, Math.min(100, 100 - left / D * 100)); $('fill').style.height = done + '%'; $('you').style.bottom = done + '%';
            if (groupIsActive) {
                const riders = [{ id: roomProfile?.id, name: roomProfile?.name || 'You', z: P.z, color: save.c1, self: true }, ...onlineRoster.filter(player => player.id != roomProfile?.id).map(player => ({ id: player.id, name: player.name || 'Sky flyer', z: peerStates.get(player.id)?.z, color: player.c1 || '#4cc9f0' })).filter(player => Number.isFinite(player.z) && peerStates.get(player.id)?.flightId == groupFlightId)];
                $('riv').replaceChildren(...riders.map((player, index) => { const marker = document.createElement('i'); marker.className = 'group-marker'; marker.style.bottom = Math.max(0, Math.min(100, -player.z / D * 100)) + '%'; marker.style.background = player.color; marker.style.setProperty('--rider-index', String(index)); marker.title = player.name; const label = document.createElement('b'); label.textContent = player.name; marker.append(label); return marker }));
            } else $('riv').innerHTML = bots.map((b, n) => `<i style="bottom:${Math.min(100, P.t / b.T * 100)}%;background:${['#9b4dff', '#00c48c', '#ff3f8e'][n]}"></i>`).join('')
        }
        const TOUR = [
            ['#left', 'Steer left', 'Hold this button to move the skydiver left.'],
            ['#lift', 'Lift up', 'Hold to slow the descent and gain a little height.'],
            ['#brake', 'Brake', 'Hold BRAKE to slow forward speed and prepare a safer landing.'],
            ['#dive', 'Dive down', 'Hold to dive faster through the course. A deploy button appears near landing in wingsuit mode.'],
            ['#right', 'Steer right', 'Hold this button to move the skydiver right.'],
            ['#motion', 'Tilt steering', 'Turn Tilt on to steer by moving your phone. The distance meter hides while tilt steering is on.'],
            ['#x', 'Steer slider', 'When tilt is off, drag this slider to steer.'],
            ['#w', 'Wind', 'Set wind strength here; wind pushes the skydiver sideways.'],
            ['#music', 'Background music', 'Tap to start or stop the music. The button label and color show its current state.'],
            ['#mute', 'Sound effects', 'Mute or restore the wind and game sound effects.'],
            ['#cam', 'Camera', 'Cycle between the available camera views.'],
            ['#pause', 'Pause', 'Pause or resume the flight.'],
            ['#S', 'Solo flight', 'Play a solo run without the rival flyers.'],
            ['#M', 'Race mode', 'Race against the other flyers and compare landing results.'],
            ['#inf', 'Flight information', 'Open the live flight details panel.'],
            ['#gear', 'Coin shop', 'Spend coins on upgrades, repairs, and a buddy that blocks hits.'],
            ['#dist', 'Distance to landing', 'Track how far you are from the landing target.'],
            ['#skins', 'Suit colors', 'Tap a color swatch to change your canopy and suit colors.'],
            ['#info', 'Level and coins', 'See your current stage and coin count.'],
            ['#reset', 'Reset layout', 'Return the movable HUD panels to their default positions.'],
            ['#network', 'Group flight', 'Open the Wi-Fi button to create a group, copy an invite link, or join with a room code.'],
            ['#intro', 'Tutorial again', 'Tap this i button any time to replay this introduction.']
        ];
        let tourIndex = -1;
        function showTour(index) {
            document.querySelectorAll('.tour-highlight').forEach(el => el.classList.remove('tour-highlight'));
            if (index < 0 || index >= TOUR.length) { $('tour').hidden = true; document.body.classList.remove('touring'); paused = false; try { localStorage.setItem('sky.tour.seen', '1') } catch (e) { } return }
            tourIndex = index; paused = true; const [selector, title, text] = TOUR[index], target = document.querySelector(selector);
            $('tourTitle').textContent = title; $('tourText').textContent = text; $('tourCount').textContent = `CONTROL ${index + 1} / ${TOUR.length}`; $('tourBack').disabled = index === 0; $('tourNext').textContent = index === TOUR.length - 1 ? 'Finish' : 'Next';
            $('tour').hidden = false; document.body.classList.add('touring'); const panel = target ? target.closest('.p') || target : null; if (panel) panel.classList.add('tour-highlight');
        }
        $('tourNext').onclick = () => showTour(tourIndex + 1);
        $('tourBack').onclick = () => showTour(tourIndex - 1);
        $('tourSkip').onclick = () => showTour(TOUR.length);
        try { if (!localStorage.getItem('sky.tour.seen')) setTimeout(() => showTour(0), 500) } catch (e) { setTimeout(() => showTour(0), 500) }
        // Group flight lobby uses a public room code; keep the controls inside a modal.
        multiplayer = createMultiplayer({ onStatus: networkStatus, onRoster: refreshNetworkRoster, onPacket: networkPacket });
        const networkModal = $('networkModal');
        const accountStatus = $('accountStatus');
        function socialMessage(message) {
            const text = String(message || '');
            accountStatus.textContent = /permission denied|relation .* does not exist|schema cache/i.test(text)
                ? 'Supabase social tables need setup. Re-run the project SQL migration in Supabase SQL Editor, then reload.'
                : text;
        }
        function socialRow(name, detail, action, disabled = false) {
            const row = document.createElement('div'); row.className = 'social-row';
            const label = document.createElement('span'); label.textContent = name;
            const info = document.createElement('small'); info.textContent = detail;
            row.append(label, info);
            if (action) { const button = document.createElement('button'); button.textContent = action.label; button.disabled = !!disabled; button.onclick = action.onClick; row.append(button) }
            return row;
        }
        async function refreshLeaderboard() {
            const list = $('leaderboardRows'); list.replaceChildren();
            try {
                const rows = await social.leaderboard();
                if (!rows.length) { list.textContent = 'No online scores yet.'; return }
                rows.forEach((row, i) => { const item = document.createElement('div'); item.className = 'leaderboard-row'; const rank = document.createElement('strong'); rank.textContent = '#' + (i + 1); const player = document.createElement('span'); player.textContent = row.player + ' · Stage ' + row.stage; const score = document.createElement('b'); score.textContent = row.score.toLocaleString(); item.append(rank, player, score); list.append(item) });
            } catch (error) { list.textContent = /permission denied|relation .* does not exist|schema cache/i.test(error.message || '') ? 'Run the Supabase social migration to enable the leaderboard.' : error.message || 'Leaderboard is unavailable.' }
        }
        function renderSocial(state) {
            socialUser = state.user;
            $('accountGate').hidden = !!state.user;
            $('accountHub').hidden = !state.user;
            if (!state.user) { $('accountIdentity').textContent = ''; return }
            $('accountIdentity').textContent = '@' + (state.profile?.username || state.user.email || 'sky flyer');
            if (state.error) socialMessage(state.error); else socialMessage('Account connected. Friend presence is live.');
            const req = $('friendRequests'); req.replaceChildren();
            for (const item of state.incoming || []) {
                const name = item.profile?.username || 'Sky flyer';
                req.append(socialRow('@' + name, 'REQUEST', { label: 'Accept', onClick: async () => { try { await social.answerRequest(item.id, true); socialMessage('Friend request accepted.') } catch (error) { socialMessage(error.message) } } }));
            }
            if (!req.childElementCount) req.textContent = 'No pending requests.';
            const list = $('socialFriends'); list.replaceChildren();
            for (const friend of state.friends || []) {
                const row = socialRow('@' + friend.username, friend.online ? 'ONLINE' : 'OFFLINE', { label: 'Invite', onClick: async () => {
                    try {
                        if (!multiplayer.isConnected()) { const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let code = ''; for (let i = 0; i < 6; i++) code += alphabet[Math.random() * alphabet.length | 0]; await connectToRoom(code, true) }
                        await social.inviteFriend(friend.id, multiplayer.getRoomCode(), state.profile?.display_name || 'Sky flyer');
                        socialMessage('Play invite sent to @' + friend.username + '.');
                    } catch (error) { socialMessage(error.message || 'Could not send the invite.') }
                } }, !friend.online);
                list.append(row);
            }
            if (!list.childElementCount) list.textContent = 'Add a friend to see who is online.';
        }
        social = createSocial({ onChange: renderSocial, onPlayInvite: invite => {
            if (!invite?.roomCode) return; pendingPlayInvite = invite; $('playInviteBanner').hidden = false; $('playInviteText').textContent = (invite.fromName || 'A friend') + ' invited you to a group flight.'; networkModal.hidden = false;
        } });
        social.init().catch(error => socialMessage(error.message || 'Account service is unavailable.'));
        $('accountCreate').onclick = async () => {
            try {
                const username = $('accountUsername').value.trim().replace(/^@/, '');
                if (!/^[a-zA-Z0-9_]{3,24}$/.test(username)) throw new Error('Username: use 3–24 letters, numbers, or underscores.');
                await social.signUp({ username, email: $('accountEmail').value.trim(), password: $('accountPassword').value });
                socialMessage('Account created. Check your email if verification is enabled in Supabase.');
            } catch (error) { socialMessage(error.message || 'Could not create account.') }
        };
        $('accountLogin').onclick = async () => { try { await social.signIn({ email: $('accountEmail').value.trim(), password: $('accountPassword').value }); socialMessage('Signed in.'); await refreshLeaderboard() } catch (error) { socialMessage(error.message || 'Could not sign in.') } };
        $('accountLogout').onclick = async () => { try { await social.signOut(); socialMessage('Signed out.') } catch (error) { socialMessage(error.message) } };
        $('friendSearchButton').onclick = async () => {
            const list = $('friendSearchResults'); list.replaceChildren();
            try {
                const query = $('friendSearch').value.trim().replace(/^@/, ''); if (query.length < 2) throw new Error('Type at least 2 characters.');
                const results = await social.searchUsers(query);
                for (const person of results) list.append(socialRow('@' + person.username, person.display_name, { label: 'Add', onClick: async () => { try { await social.addFriend(person.id); socialMessage('Friend request sent to @' + person.username + '.') } catch (error) { socialMessage(error.message) } } }));
                if (!results.length) list.textContent = 'No players found.';
            } catch (error) { list.textContent = error.message || 'Search failed.' }
        };
        $('friendSearch').onkeydown = event => { if (event.key === 'Enter') $('friendSearchButton').click() };
        $('leaderboardRefresh').onclick = refreshLeaderboard;
        $('playInviteJoin').onclick = () => { if (pendingPlayInvite?.roomCode) connectToRoom(pendingPlayInvite.roomCode, false); $('playInviteBanner').hidden = true };
        $('networkName').value = localStorage.getItem('sky.player.name') || '';
        $('network').onclick = () => { networkModal.hidden = false; $('networkName').focus() };
        function openGroupLobby() { networkModal.hidden = false; $('network').focus() }
        $('networkClose').onclick = () => { networkModal.hidden = true };
        $('petToggle').onclick = () => { if (!save.pet || save.petHealth <= 0) { $('gear').click(); return } save.petOn = save.petOn === false; if (helper) helper.visible = !!save.petOn && st == 'fly'; keep(); syncPetToggle(); toast(save.petOn ? 'Buddy shield active' : 'Buddy shield inactive') };
        networkModal.onclick = event => { if (event.target === networkModal) networkModal.hidden = true };
        $('networkCreate').onclick = () => {
            const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let code = ''; for (let i = 0; i < 6; i++) code += alphabet[Math.random() * alphabet.length | 0];
            connectToRoom(code, true);
        };
        async function connectToRoom(code, host) {
            const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8), name = $('networkName').value.trim().slice(0, 18) || 'Sky flyer';
            const id = window.crypto?.randomUUID?.() || 'flyer-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
            if (clean.length < 4) { $('networkStatus').textContent = 'Room code must have at least 4 characters.'; return }
            roomProfile = { id, name, host, stage: save.stage, c1: save.c1, c2: save.c2, suit: save.suit };
            localStorage.setItem('sky.player.name', name); $('networkStatus').textContent = 'Connecting...'; $('networkCode').value = clean;
            try { await multiplayer.connect(clean, roomProfile); $('networkRoomCode').textContent = clean; $('networkModal').hidden = false }
            catch (error) { roomProfile = null; $('networkStatus').textContent = error.message || 'Could not connect to this group.' }
        }
        $('networkJoin').onclick = () => connectToRoom($('networkCode').value, false);
        $('networkCode').onkeydown = event => { if (event.key === 'Enter') $('networkJoin').click() };
        $('networkCopy').onclick = async () => {
            const invite = new URL(location.href); invite.searchParams.set('room', multiplayer.getRoomCode());
            try { await navigator.clipboard.writeText(invite.toString()); $('networkStatus').textContent = 'Invite link copied. Share it with your group.' }
            catch { $('networkStatus').textContent = 'Room code: ' + multiplayer.getRoomCode() }
        };
        $('networkLeave').onclick = async () => { await multiplayer.disconnect(); roomProfile = null; groupFlightId = null; groupStage = null; groupSeed = 0; groupIsActive = false; for (const peer of peerActors.values()) { scene?.remove(peer.actor.g); releaseTree(peer.actor.g) } peerActors.clear(); peerStates.clear(); $('networkModal').hidden = true; $('network').classList.remove('on') };
        $('networkStart').onclick = () => {
            if (!roomProfile?.host || onlineRoster.length < 2) return;
            const stages = onlineRoster.map(player => Number(player.stage) || save.stage); if (groupIsActive && ![...groupParticipants].every(id => groupFinishedIds.has(id))) return; const packet = { id: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7), seed: Math.random() * 4294967295 | 0, stage: Math.min(MAX_STAGE, save.stage, ...stages), hostId: roomProfile.id, memberIds: onlineRoster.map(player => player.id) };
            multiplayer.send('group-start', packet).catch(() => {}); startGroupFlight(packet);
        };
        const invitedRoom = new URLSearchParams(location.search).get('room');
        if (invitedRoom) { $('networkCode').value = invitedRoom.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8); networkModal.hidden = false }
        // UI
        const tele = $('tele'), inf = document.createElement('button'); inf.id = 'inf'; inf.innerHTML = '&#x2139;&#xFE0F;'; inf.setAttribute('aria-label', 'Show flight information'); $('side').prepend(inf); tele.style.display = 'none'; tele.style.right = '64px'; $('side').style.zIndex = 3; inf.onclick = () => { const open = tele.style.display == 'none'; tele.style.display = open ? '' : 'none'; inf.classList.toggle('on', open) };
        $('motion').onclick = async e => { const button = e.currentTarget; audio(); if (!tilt && typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') { try { const result = await DeviceOrientationEvent.requestPermission(); if (result !== 'granted') return } catch (err) { return } } tilt = !tilt; button.textContent = tilt ? 'Tilt: on' : 'Tilt: off'; button.setAttribute('aria-pressed', String(tilt)); button.classList.toggle('on', tilt); document.body.classList.toggle('tilt-on', tilt); if (tilt) $('x').value = 0; };
        window.addEventListener('deviceorientation', e => { if (!tilt || e.gamma == null) return; tiltValue = Math.max(-1, Math.min(1, e.gamma / 28)) }, { passive: true });
        $('music').onclick = () => { audio(); toggleMusic(!musicOn) };
        ['left', 'right'].forEach(k => { const b = $(k), off = () => { keys[k] = false; b.classList.remove('on') }; b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); keys[k] = true; b.classList.add('on'); audio() }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = off });
        onkeydown = e => keys[e.key.length > 1 ? e.key : e.key.toLowerCase()] = true; onkeyup = e => keys[e.key.length > 1 ? e.key : e.key.toLowerCase()] = false;
        ['lift', 'dive', 'brake'].forEach(k => { const b = $(k), off = () => { keys[k] = false; b.classList.remove('on') }; b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); keys[k] = true; b.classList.add('on'); audio(); beep(k == 'lift' ? 500 : k == 'dive' ? 220 : 320, .12, 'triangle') }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = off });
        oncontextmenu = e => e.preventDefault();
        let held = false; $('x').step = $('w').step = 'any'; $('x').onpointerdown = () => held = true; $('x').onpointerup = $('x').onpointercancel = $('x').onchange = () => held = false;
        $('dep').onclick = () => { P.wing = false; dress(me, false); beep(120, .3, 'square', 500) };
        $('pause').onclick = e => { paused = !paused; e.target.textContent = paused ? '▶️' : '⏸️'; if (AC) paused ? AC.suspend() : AC.resume() };
        $('mute').onclick = e => { muted = !muted; e.target.textContent = muted ? '🔇' : '🔊'; audio(); master.gain.value = muted ? 0 : .5 };
        $('cam').onclick = () => pov = (pov + 1) % 3;
        $('intro').onclick = () => showTour(0);
        ['S', 'M'].forEach(k => $(k).onclick = () => { if (groupIsActive) { $('networkModal').hidden = false; toast('Leave the group to change flight mode'); return } mode = k; $('S').className = k == 'S' ? 'on' : ''; $('M').className = k == 'M' ? 'on' : ''; build() });
        [['#ff5a36', '#ffd23f'], ['#00c2ff', '#7b2ff7'], ['#21d07a', '#f8ff6b'], ['#ff2e93', '#ffffff']].forEach(c => { const b = document.createElement('button'); b.style.background = `linear-gradient(135deg,${c})`; b.onclick = () => { [save.c1, save.c2] = c; skin() }; $('skins').append(b, ' ') });
        function skin() { keep(); const old = me, d = diver(save.c1, save.c2, save.suit, groupIsActive ? roomProfile?.name || '' : ''); dress(d, P.wing); d.chute.visible = old.chute.visible; scene.remove(old.g); releaseTree(old.g); me = d; scene.add(d.g) }
        const ITEMS = { turn: ['Turn', 5, n => 50 * (n + 1)], up: ['Up-lift', 5, n => 50 * (n + 1)], spd: ['Speed', 5, n => 60 * (n + 1)], chute: ['Better chute', 2, n => 300 * (n + 1)], shield: ['Crash shield', 3, () => 120] };
        function shop() {
            const btn = (k, c, off) => `<button data-u="${k}" ${off || save.coins < c ? 'disabled style="opacity:.4"' : ''}>&#129689; ${c}</button>`;
            const max = buddyMaxHits(), missing = Math.max(0, max - (save.petHealth || 0)), upgradeCost = 100 + save.petLv * 75, refillCost = Math.max(1, missing) * 75, owned = !!(save.pet && save.petHealth > 0);
            $('shop').innerHTML = `<b>&#128722; Shop | coins ${save.coins}</b>` + Object.entries(ITEMS).map(([k, [n, cap, cost]]) => `<label>${n} ${save[k] || 0}/${cap} ${btn(k, cost(save[k] || 0), (save[k] || 0) >= cap)}</label>`).join('') + `<label>&#128295; Repair ${save.cond}% ${btn('fix', 60, save.cond > 99)}</label><hr><b>Sky buddy shield</b><label>Buddy type<select data-pet-kind>${buddyKinds.map(k => `<option value="${k}" ${save.petBuddy == k ? 'selected' : ''}>${buddyNames[k]}</option>`).join('')}</select></label><label>${owned ? 'Buddy owned - life ' + save.petHealth + '/' + max : 'Buy or revive buddy'} ${owned ? '<button disabled>OWNED</button>' : btn('buddy-buy', 250, false)}</label><label>Life capacity - level ${save.petLv}/10 - max ${max} hits ${save.petLv >= 10 ? '<button disabled>MAX</button>' : btn('buddy-up', upgradeCost, false)}</label><label>Restore buddy life ${!owned || missing <= 0 ? '<button disabled>FULL</button>' : btn('buddy-refill', refillCost, false)}</label>` + [['c1', 'Canopy'], ['c2', 'Gradient'], ['suit', 'Suit']].map(([k, n]) => `<label>${n}<input type="color" data-c="${k}" value="${save[k]}"></label>`).join('') + `<label>Stage<select>${Array.from({ length: save.max }, (_, i) => `<option value="${i + 1}" ${i + 1 == save.stage ? 'selected' : ''}>Stage ${i + 1}</option>`).join('')}</select></label>`
        }
        $('gear').onclick = () => { const s = $('shop'); s.style.display = s.style.display == 'flex' ? 'none' : 'flex'; shop() };
        $('shop').onclick = e => {
            const k = e.target.dataset.u; if (!k) return;
            if (k == 'fix') { save.coins -= 60; save.cond = 100 }
            else if (k == 'buddy-buy') { if (save.pet && save.petHealth > 0) return; save.coins -= 250; save.pet = 1; save.petHealth = buddyMaxHits(); save.petOn = true; replaceBuddy(); toast('Buddy shield ready - ' + save.petHealth + ' lives') }
            else if (k == 'buddy-up') { if (save.petLv >= 10) return; save.coins -= 100 + save.petLv * 75; save.petLv++; if (save.pet && save.petHealth > 0) save.petHealth = Math.min(buddyMaxHits(), save.petHealth + 1); toast('Buddy max life upgraded - ' + buddyMaxHits() + ' hits') }
            else if (k == 'buddy-refill') { if (!save.pet || save.petHealth >= buddyMaxHits()) return; save.coins -= (buddyMaxHits() - save.petHealth) * 75; save.petHealth = buddyMaxHits(); toast('Buddy life restored') }
            else { save.coins -= ITEMS[k][2](save[k]); save[k]++ }
            keep(); shop(); hud(); syncPetToggle(); beep(700, .2, 'triangle', 1100)
        };
        $('shop').onchange = e => { if (e.target.matches('select[data-pet-kind]')) { const buddyKind = e.target.value, previous = save.petBuddy; if (!buddyKinds.includes(buddyKind) || !replaceBuddy(buddyKind)) { e.target.value = previous; toast('Sorry, that buddy could not load. Previous buddy kept.'); return } save.petBuddy = buddyKind; keep(); shop(); syncPetToggle(); toast(buddyNames[buddyKind] + ' selected'); return } const k = e.target.dataset.c; if (k) { save[k] = e.target.value; skin() } else if (e.target.tagName == 'SELECT') { if (groupIsActive) { e.target.value = String(groupStage || save.stage); toast('Leave the group to change stage'); return } const selectedStage = Number(e.target.value); if (!Number.isInteger(selectedStage) || selectedStage < 1 || selectedStage > save.max) { e.target.value = String(save.stage); toast('Choose an unlocked stage'); return } save.stage = selectedStage; keep(); build() } };
        document.querySelectorAll('.p').forEach(el => { if (el.id == 'steer' || el.id == 'act') return; let s; el.onpointerdown = e => { if (e.target.closest('button,input,select,label')) return; s = [e.clientX - (el.dx || 0), e.clientY - (el.dy || 0)]; el.setPointerCapture(e.pointerId) }; el.onpointermove = e => { if (!s) return; el.dx = e.clientX - s[0]; el.dy = e.clientY - s[1]; el.style.transform = `translate(${el.dx}px,${el.dy}px)` }; el.onpointerup = el.onpointercancel = () => s = null });
        $('reset').onclick = () => document.querySelectorAll('.p').forEach(el => { el.dx = el.dy = 0; el.style.transform = '' });
        build(); let last = performance.now();
        let runtimeFailed = false;
        ren.domElement.addEventListener('webglcontextlost', event => { event.preventDefault(); runtimeFailed = true; paused = true; console.error('Sky Dive 3D lost its WebGL context.'); show('<h2>Sorry, graphics paused</h2><p>Please reload once to continue.</p><button onclick="location.reload()">Reload game</button>') });
        (function loop(now) {
            if (runtimeFailed) return;
            try { const dt = Math.min(.05, ((now || last) - last) / 1000); last = now || last; if (!paused) update(dt); ren.render(scene, cam) }
            catch (error) { runtimeFailed = true; paused = true; console.error('Sky Dive 3D stopped after a runtime error:', error); show('<h2>Sorry, something went wrong</h2><p>Please reload once to continue.</p><button onclick="location.reload()">Reload game</button>') ; return }
            requestAnimationFrame(loop);
        })();

        // buttons created with innerHTML call these from the global scope
        $('spectateNext').onclick = spectateNext; $('spectateExit').onclick = exitSpectator;
        Object.assign(window, { build, choose, save, keep, playReplay, spectateNext, exitSpectator, openGroupLobby });
        syncPetToggle();
    }
