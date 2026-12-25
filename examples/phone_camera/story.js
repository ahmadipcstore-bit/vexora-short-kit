// story.js — «وقتی با گوشی عکس می‌گیری، داخلش چه اتفاقی می‌افته؟»
// ONE world, four stations joined by motivated light-dives:  A phone (cm) → B optics + sensor package (mm) → C pixel array (µm)
// → D phone board / ISP (mm) → A phone screen. Every sentence starts a visual event (beat), sub-beats on spoken words.
// Real-world references for colours/materials: brief.md §1.
window.SFX = [];
window.STORY = {
  build() {
    const T = THREE, M = VX3.mat, PI = Math.PI;
    const X = VX3.world({ palette: META.accent, seed: 23, strength: .065, hdri: 'studio_small_09', envIntensity: .75, exposure: .9, key: 2.2, rimI: 1.8, bloom: { strength: .3, radius: .4, threshold: 1.0 } });
    const scene = X.scene, sfx = (t, kind, gain = 1) => SFX.push({ t: +t.toFixed(3), kind, gain });
    const w = (i, f, o) => Wd(i, f, o), v3 = (x, y, z) => new T.Vector3(x, y, z);
    const R = rng(99);
    const A0 = v3(0, 0, 0), B0 = v3(100, 0, 0), C0 = v3(200, 0, 0), D0 = v3(300, 0, 0);
    // ------------------------------------------------------------------ key times
    const tOpen = beat(0, 'cover ends: title flies off, light sweep across the glass back, camera flows on', COVER);   // frames 0–14 = cover (§10.0)
    const tShut = beat(0, 'shutter press: ripple + flash', S(0));
    const tRace = beat(0, 'photon race begins', w(0, 'مسابقه'));
    const tLight = beat(0, 'light + electric pulses', w(0, 'نور'));
    const J1 = S(1) - .05;                        // dive into the main lens  A→B
    beat(1, 'dive through the lens: optics station', J1 + .05);
    const tLens = beat(1, 'rays enter the lens stack', w(1, 'عدسی'));
    const tChip = beat(1, 'image lands on the chip (inverted)', w(1, 'تصویر'));
    beat(1, 'sensor glows', w(1, 'تراشه'));
    const tAF = beat(2, 'AF: lens group hunts', S(2));
    const tMotor = beat(2, 'VCM coil energises', w(2, 'موتور'));
    beat(2, 'lens moves', w(2, 'جابه'));
    const tCon = beat(2, 'contrast rises: image sharpens', w(2, 'کنتراست'));
    const tMax = beat(2, 'max contrast lock', w(2, 'بیشترین'));
    const tSens = beat(3, 'swoop to the sensor package', S(3));
    beat(3, 'label image sensor', w(3, 'حسگر'));
    const tGrid = beat(3, 'pixel grid lights on the die', w(3, 'شبکه'));
    const J2 = w(3, 'میلیون') - .1;              // dive into the die  B→C
    beat(3, 'dive into the die: millions of pixels', J2 + .05);
    const tPD = beat(4, 'swoop to one pixel', S(4));
    const tPDl = beat(4, 'photodiode label', w(4, 'فوتودیود'));
    const tCharge = beat(4, 'charge fills the well', w(4, 'بار'));
    const tMore = beat(4, 'more light → more charge (neighbour)', w(4, 'نور', 1));
    beat(4, 'neighbour charge overtakes', w(4, 'بار', 1));
    const tBlind = beat(5, 'colour photons → grey charges', S(5));
    beat(5, 'colour-blind: everything desaturates', w(5, 'کوررنگ'));
    const tGrey = beat(5, 'grey luminance image on the grid', w(5, 'روشنایی'));
    const tMos = beat(6, 'camera rises over the grid', S(6));
    const tTiles = beat(6, 'mosaic tiles descend', w(6, 'موزاییک'));
    const tBay = beat(6, 'Bayer label + microlenses', w(6, 'بیر'));
    const tG = beat(6, 'green tiles land (half)', w(6, 'سبز'));
    const tR = beat(6, 'red tiles land (quarter)', w(6, 'قرمز'));
    const tB = beat(6, 'blue tiles land (quarter)', w(6, 'ابی'));
    const tWhy = beat(7, 'green tiles pulse', S(7));
    const tEye = beat(7, 'eye rises, green light to the eye', w(7, 'چشم'));
    beat(7, 'eye glows green', w(7, 'حساس'));
    const tRead = beat(8, 'readout starts', S(8));
    const tCol = beat(8, 'column-by-column sweep', w(8, 'ستون'));
    const tADC = beat(8, 'ADC lights up', w(8, 'مبدل'));
    beat(8, 'digital', w(8, 'دیجیتال'));
    const tNum = beat(8, 'numbers burst out', w(8, 'عدد'));
    const J3 = S(9) - .05;                        // ride the bit stream  C→D
    beat(9, 'fly the data stream onto the phone board', J3 + .05);
    const tBrain = beat(9, 'SoC / ISP wakes', w(9, 'مغز'));
    const tISP = beat(9, 'ISP label', w(9, 'پردازنده'));
    beat(9, 'ISP pulse', w(9, 'ایاسپی'));
    const tPanel = beat(10, 'Bayer image rises from the ISP', S(10));
    const tMiss = beat(10, 'missing colours blink', w(10, 'جاافتاده'));
    const tGuess = beat(10, 'demosaic sweep', w(10, 'همسایه'));
    const tDem = beat(10, 'demosaic done', w(10, 'دموزاییک'));
    const tNoise = beat(11, 'noisy image', S(11));
    const tDen = beat(11, 'denoise sweep', w(11, 'نویز'));
    const tSharp = beat(11, 'edges sharpen', w(11, 'لبه'));
    const tMulti = beat(12, 'three exposures fan out', w(12, 'چند'));
    beat(12, 'phones', S(12));
    const tEV = beat(12, 'exposure labels', w(12, 'نوردهی'));
    const tMerge = beat(12, 'exposures merge', w(12, 'ترکیب'));
    const tHDR = beat(12, 'HDR result', w(12, 'اچ'));
    const tJpg = beat(13, 'image compresses into blocks', S(13));
    const tJtile = beat(13, 'JPEG tile', w(13, 'جیپگ'));
    beat(13, 'compress', w(13, 'فشرده'));
    const tSave = beat(13, 'tile flies into memory: saved', w(13, 'ذخیره'));
    const J4 = S(14) - .05;                       // light-dive back out to the phone
    beat(14, 'back to the phone: photo on the screen', J4 + .05);
    const tMom = beat(14, 'shutter UI flash', w(14, 'لحظه'));
    beat(14, 'thumbnail pops', w(14, 'فکر'));
    beat(14, 'phone turns', w(14, 'ساده'));
    // flashes (fx layer) + whooshes at every dive
    const FL = [[J1, .6, '255,214,150'], [J2, .6, '160,230,255'], [J3, .6, '170,200,255'], [J4, .6, '255,255,255']];
    FL.forEach(([t]) => { sfx(t - 1.0, 'riser', .7); sfx(t - .15, 'whoosh'); });
    VX.on(15, t => FL.forEach(([a, d, c]) => VX.flash(t, a - d / 2, d, c, .97)));
    const station = t => t < J1 ? 'A' : t < J2 ? 'B' : t < J3 ? 'C' : t < J4 ? 'D' : 'A';

    // ================================================================== A · PHONE (cm)
    const phone = new T.Group(); scene.add(phone);
    const frameM = M.aluminium({ color: '#c9cdd3', roughness: .26 });
    const frame = new T.Mesh(VX3.slab(7.3, 15.0, .78, 1.05, .14, 16), frameM); phone.add(frame);
    const back = new T.Mesh(VX3.slab(7.0, 14.7, .05, .95, .02, 16), M.frostedGlass({ color: '#22324a', roughness: .38 })); back.position.z = .40; phone.add(back);
    const front = new T.Mesh(VX3.slab(7.05, 14.75, .05, .95, .02, 16), M.blackGlass()); front.position.z = -.40; phone.add(front);
    // screen content (camera app UI with the processed photo) — canvas, drawn once
    const scr = VX3.tex.canvas(640, 1380, (g, W2, H2) => {      // camera-app UI showing the processed (HDR) photo
      g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2);
      const im = VX3.imgs.img_hdr, ph = W2 * 4 / 3, y0 = 230;             // 3:4 portrait viewfinder, centre-cropped from the 4:3 photo
      const sw = im.height * 3 / 4; g.drawImage(im, (im.width - sw) / 2, 0, sw, im.height, 0, y0, W2, ph);
      g.fillStyle = '#ffd34d'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillText('PHOTO', W2 / 2, y0 + ph + 52);
      const cy = y0 + ph + 150;
      g.beginPath(); g.arc(W2 / 2, cy, 58, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#000'; g.beginPath(); g.arc(W2 / 2, cy, 49, 0, 7); g.stroke();
      g.save(); g.beginPath(); g.arc(120, cy, 40, 0, 7); g.clip(); g.drawImage(im, 70, cy - 40, 107, 80); g.restore();
      g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(120, cy, 40, 0, 7); g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(W2 - 120, cy, 30, .6, 5.6); g.stroke();
    });
    const screen = new T.Mesh(new T.PlaneGeometry(6.6, 14.3), new T.MeshBasicMaterial({ map: scr, toneMapped: false, transparent: true, opacity: 0 }));
    screen.rotation.y = PI; screen.position.z = -.43; phone.add(screen);
    const keyM = M.aluminium({ color: '#c3c7cd' });
    [[3.68, 3.2, 1.6], [3.68, 1.2, 1.1], [-3.68, 3.6, .9]].forEach(([x, y, h]) => { const k = new T.Mesh(VX3.rbox(.14, h, .32, .06), keyM); k.position.set(x, y, 0); phone.add(k); });
    // camera bump: frosted glass plateau with an aluminium surround
    const bump = new T.Group(); bump.position.set(-1.65, 5.15, .44); phone.add(bump);
    const bumpBase = new T.Mesh(VX3.slab(3.5, 3.6, .1, .95, .03), M.aluminium({ color: '#b8bdc4', roughness: .3 })); bump.add(bumpBase);
    const bumpGlass = new T.Mesh(VX3.slab(3.36, 3.46, .06, .88, .02), M.frostedGlass({ color: '#2a3d58', roughness: .3 })); bumpGlass.position.z = .07; bump.add(bumpGlass);
    const lensAsm = (r = .62) => {
      const g = new T.Group();
      const ring = new T.Mesh(new T.CylinderGeometry(r, r, .26, 64), M.aluminium({ color: '#d2d5da', roughness: .18 })); ring.rotation.x = PI / 2; g.add(ring);
      const lip = new T.Mesh(new T.TorusGeometry(r - .02, .035, 12, 64), M.aluminium({ roughness: .12 })); lip.position.z = .13; g.add(lip);
      const inner = new T.Mesh(new T.CylinderGeometry(r * .86, r * .86, .27, 48), M.blackAnodized()); inner.rotation.x = PI / 2; g.add(inner);
      const well = new T.Mesh(new T.CircleGeometry(r * .8, 48), new T.MeshStandardMaterial({ color: '#04060a', roughness: .4, metalness: .2, emissive: new T.Color('#0a1a3a'), emissiveIntensity: .6 })); well.position.z = .1; g.add(well);
      const el = new T.Mesh(VX3.lens(r * .62, .14, 1.2, 0), M.lensGlass({ iridescence: .9, color: '#dfe9ff', thickness: .2 })); el.position.z = .12; g.add(el);
      const cover = new T.Mesh(new T.CylinderGeometry(r * .84, r * .84, .025, 48), M.glass({ roughness: 0, thickness: .05 })); cover.rotation.x = PI / 2; cover.position.z = .14; g.add(cover);
      g.userData.well = well; return g;
    };
    const lenses = [[-.75, .8, .66], [-.75, -.85, .66], [.82, .3, .58]].map(([x, y, r]) => { const L = lensAsm(r); L.position.set(x, y, .12); bump.add(L); return L; });
    const flashM = new T.MeshStandardMaterial({ color: '#f6efd8', emissive: new T.Color('#fff1c4'), emissiveIntensity: .25, roughness: .3 });
    const flash = new T.Mesh(new T.CylinderGeometry(.22, .22, .06, 32), flashM); flash.rotation.x = PI / 2; flash.position.set(.85, -.85, .12); bump.add(flash);
    const mic = new T.Mesh(new T.CircleGeometry(.06, 16), M.blackPlastic()); mic.position.set(.85, 1.25, .11); bump.add(mic);
    const flashLight = new T.PointLight(0xfff0d0, 0, 30, 2); flashLight.position.set(.85, -.85, 1.2); bump.add(flashLight);
    VX3.shadowy(phone);
    const mainLensW = () => lenses[0].getWorldPosition(v3());
    // shutter ripple rings + electric pulse ring
    const ripM = new T.MeshBasicMaterial({ color: '#9fe9ff', transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
    const ripples = [0, 1, 2].map(() => { const r = new T.Mesh(new T.TorusGeometry(1, .03, 8, 96), ripM.clone()); lenses[0].add(r); r.position.z = .2; return r; });
    const elecM = new T.MeshBasicMaterial({ color: '#56e3ff', transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
    const elecRings = lenses.map(L => { const r = new T.Mesh(new T.TorusGeometry(.64, .025, 8, 64), elecM.clone()); r.position.z = .16; L.add(r); return r; });
    // photon streaks racing into the main lens (amber sunlight)
    const NP = 70, phM = new T.MeshBasicMaterial({ color: new T.Color('#ffc46b').multiplyScalar(3), toneMapped: false, transparent: true, opacity: .95, depthWrite: false });
    const phot = new T.InstancedMesh(new T.CylinderGeometry(.03, .03, 1, 6), phM, NP); phot.frustumCulled = false; scene.add(phot);
    const phSeed = Array.from({ length: NP }, () => ({ a: R() * PI * 2, r: 1.5 + R() * 6, ph: R(), sp: .55 + R() * .5, len: 1.2 + R() * 2.2 }));
    const dummy = new T.Object3D();

    // ================================================================== B · OPTICS + SENSOR PACKAGE (mm)
    const Bg = new T.Group(); Bg.position.copy(B0); scene.add(Bg);
    const lensGroup = new T.Group(); Bg.add(lensGroup);
    const ELS = [{ y: 7.3, r: 1.45, tc: .62, R1: 2.6, R2: -12 }, { y: 6.35, r: 1.55, tc: .34, R1: -7, R2: 3.4 }, { y: 5.45, r: 1.8, tc: .5, R1: 4.6, R2: -6 },
      { y: 4.5, r: 2.05, tc: .32, R1: -9, R2: 3.6 }, { y: 3.55, r: 2.35, tc: .42, R1: 6, R2: -2.9 }];
    const elMeshes = ELS.map((e, i) => {
      const geo = VX3.lens(e.r, e.tc, e.R1, e.R2, 64); geo.rotateX(-PI / 2);
      const mesh = new T.Mesh(geo, M.lensGlass({ thickness: .8, envMapIntensity: .8, iridescence: .6 + .08 * i, color: '#f6faff', attenuationColor: new T.Color('#e8f4ff'), attenuationDistance: 6 }));
      mesh.position.y = e.y; lensGroup.add(mesh);
      const sp = new T.Mesh(new T.TorusGeometry(e.r + .08, .09, 10, 64), M.blackPlastic({ roughness: .5 })); sp.rotation.x = PI / 2; sp.position.y = e.y; lensGroup.add(sp);
      return mesh;
    });
    const barrel = new T.Mesh(new T.CylinderGeometry(2.62, 2.62, 5.6, 72, 1, true, PI * .625, PI * 1.25), M.blackPlastic({ side: T.DoubleSide, roughness: .6 })); barrel.position.y = 5.3; lensGroup.add(barrel);
    const barrelTop = new T.Mesh(new T.RingGeometry(1.5, 2.65, 64, 1, PI * .125, PI * 1.25), M.blackPlastic({ side: T.DoubleSide })); barrelTop.rotation.x = -PI / 2; barrelTop.position.y = 8.1; lensGroup.add(barrelTop);
    // VCM (voice-coil motor): copper coil + nickel-plated magnets in a steel housing (two walls, open towards the camera)
    const coil = new T.Group(); Bg.add(coil); coil.position.y = 5.2;
    const coilM = M.copper({ roughness: .32 });
    for (let k = 0; k < 7; k++) { const tr = new T.Mesh(new T.TorusGeometry(2.86, .07, 10, 96, PI * 1.3), coilM); tr.rotation.set(PI / 2, 0, PI * .1); tr.position.y = -.45 + k * .15; coil.add(tr); }
    const coilGlowM = new T.MeshBasicMaterial({ color: '#ff9a4a', transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
    const coilGlow = new T.Mesh(new T.TorusGeometry(2.86, .22, 12, 96, PI * 1.3), coilGlowM); coilGlow.rotation.set(PI / 2, 0, PI * .1); coil.add(coilGlow);
    const steel = M.steel({ roughness: .35 });
    const wallA = new T.Mesh(VX3.rbox(7, 6.2, .18, .05), steel); wallA.position.set(0, 5.1, -3.4); Bg.add(wallA);
    const wallB = new T.Mesh(VX3.rbox(.18, 6.2, 7, .05), steel); wallB.position.set(-3.4, 5.1, 0); Bg.add(wallB);
    [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6]].forEach(([x, z]) => { const mg = new T.Mesh(VX3.rbox(.9, 1.4, .9, .08), M.tin({ color: '#d8dce0', roughness: .25 })); mg.position.set(x, 5.2, z); Bg.add(mg); });
    // IR-cut filter: thin glass plate with a cyan-red dichroic sheen
    const irf = new T.Mesh(VX3.rbox(4.8, .14, 4.8, .04), M.glass({ color: '#bff0ff', iridescence: .35, iridescenceIOR: 1.8, iridescenceThicknessRange: [300, 700], thickness: .14, envMapIntensity: .5 })); irf.position.y = 2.05; // (IR-cut filter left out of the scene: it hid the image on the die; not narrated)
    // ceramic package + die + gold
    const pkg = new T.Mesh(VX3.rbox(8, .8, 8, .12), M.ceramic()); pkg.position.y = 0; Bg.add(pkg);
    const cav = new T.Mesh(VX3.rbox(6.2, .05, 6.2, .02), M.ceramic({ color: '#b9ad97', roughness: .7 })); cav.position.y = .41; Bg.add(cav);
    const die = new T.Mesh(VX3.rbox(4.9, .22, 3.9, .03), M.siliconDie({ color: '#2a2440', roughness: .26, envMapIntensity: .55 })); die.position.y = .52; Bg.add(die);
    const gold = M.gold({ roughness: .22 });
    const padsDie = [], padsPkg = [];
    for (let k = 0; k < 14; k++) { const x = -2.1 + k * (4.2 / 13); padsDie.push([x, .64, -1.78], [x, .64, 1.78]); padsPkg.push([x * 1.28, .45, -2.85], [x * 1.28, .45, 2.85]); }
    for (let k = 0; k < 10; k++) { const z = -1.5 + k * (3 / 9); padsDie.push([-2.28, .64, z], [2.28, .64, z]); padsPkg.push([-2.85, .45, z * 1.5], [2.85, .45, z * 1.5]); }
    const padG = new T.BoxGeometry(.16, .03, .16), padIM = new T.InstancedMesh(padG, gold, padsDie.length * 2);
    [...padsDie, ...padsPkg].forEach((p, i) => { dummy.position.set(...p); dummy.rotation.set(0, 0, 0); dummy.scale.set(i < padsDie.length ? 1 : 1.8, 1, i < padsDie.length ? 1 : 1.8); dummy.updateMatrix(); padIM.setMatrixAt(i, dummy.matrix); });
    Bg.add(padIM);
    padsDie.forEach((a, i) => { const b = padsPkg[i]; const mid = [(a[0] + b[0]) / 2, .64 + .55, (a[2] + b[2]) / 2]; const wire = new T.Mesh(VX3.tube([a, mid, b], .018, 24, 6), gold); Bg.add(wire); });
    // outer gold lands on the package edge (LGA style)
    for (let k = 0; k < 18; k++) { const x = -3.6 + k * (7.2 / 17); [-4.01, 4.01].forEach(z => { const l = new T.Mesh(new T.BoxGeometry(.22, .5, .04), gold); l.position.set(x, 0, z); Bg.add(l); }); }
    // projected image on the die (inverted — lenses flip the image), blurred → sharp during AF
    const photoT = VX3.img('photo');
    const blurT = VX3.tex.canvas(512, 384, (g) => { g.filter = 'blur(14px)'; g.drawImage(VX3.imgs.photo, -20, -15, 552, 414); });
    const projGeo = new T.PlaneGeometry(4.5, 3.4);
    const projSharp = new T.Mesh(projGeo, new T.MeshStandardMaterial({ color: '#000', emissive: new T.Color('#ffffff'), emissiveMap: photoT, emissiveIntensity: .5, roughness: .6, transparent: true, opacity: 0, depthWrite: false }));
    const projBlur = new T.Mesh(projGeo, new T.MeshStandardMaterial({ color: '#000', emissive: new T.Color('#ffffff'), emissiveMap: blurT, emissiveIntensity: .5, roughness: .6, transparent: true, opacity: 0, depthWrite: false }));
    [projBlur, projSharp].forEach((p, i) => { p.rotation.set(-PI / 2, 0, PI); p.position.y = .64 + i * .002; Bg.add(p); });
    // pixel-grid shimmer on the die (foreshadows station C)
    const gridT = VX3.tex.canvas(512, 408, (g, w2, h2) => { const n = 64; for (let yy = 0; yy < h2 / (w2 / n); yy++) for (let xx = 0; xx < n; xx++) { g.fillStyle = (xx % 2) ^ (yy % 2) ? '#3dff7a' : (yy % 2 ? '#4d8bff' : '#ff4d5a'); g.globalAlpha = .9; const s = w2 / n; g.fillRect(xx * s + 1, yy * s + 1, s - 2, s - 2); } });
    const dieGrid = new T.Mesh(new T.PlaneGeometry(4.6, 3.6), new T.MeshBasicMaterial({ map: gridT, transparent: true, opacity: 0, toneMapped: false, depthWrite: false, blending: T.AdditiveBlending }));
    dieGrid.rotation.x = -PI / 2; dieGrid.position.y = .645; Bg.add(dieGrid);
    // light rays (glowing tubes) converging through the stack onto the die; revealed along their length
    const rayM = new T.MeshBasicMaterial({ color: new T.Color('#ffbf6a').multiplyScalar(2.2), toneMapped: false, transparent: true, opacity: .9, depthWrite: false });
    const rays = [];
    for (let k = 0; k < 11; k++) {
      const a = k / 11 * PI * 2, r0 = 1.25 * (k % 2 ? .55 : 1), x0 = Math.cos(a) * r0, z0 = Math.sin(a) * r0;
      const pts = [[x0, 15, z0], [x0, 7.9, z0]];
      ELS.forEach((e, i) => { const f = (i + 1) / ELS.length; pts.push([x0 * (1 - .55 * f), e.y, z0 * (1 - .55 * f)]); });
      pts.push([x0 * .2, 2.05, z0 * .2], [-x0 * .25, .66, -z0 * .25]);
      const g = VX3.tube(pts, .035, 120, 6); const m = new T.Mesh(g, rayM); m.userData.n = g.index.count; m.frustumCulled = false; Bg.add(m); rays.push(m);
    }
    VX3.shadowy(Bg); rays.forEach(r => { r.castShadow = false; r.receiveShadow = false; }); [projSharp, projBlur, dieGrid, coilGlow].forEach(m => { m.castShadow = m.receiveShadow = false; });

    // ================================================================== C · PIXEL ARRAY (µm, 1 unit = one pixel pitch)
    const Cg = new T.Group(); Cg.position.copy(C0); scene.add(Cg);
    const NC = 8, half = (NC - 1) / 2;
    const base = new T.Mesh(VX3.rbox(NC + 1.4, 1.2, NC + 1.4, .1), M.silicon({ color: '#3d4252' })); base.position.y = -1.1; Cg.add(base);
    const metal = M.aluminium({ color: '#c7ccd4', roughness: .35 });
    for (let k = 0; k <= NC; k++) {
      const a = new T.Mesh(new T.BoxGeometry(NC + .14, .5, .14), metal); a.position.set(0, -.25, k - NC / 2); Cg.add(a);
      const b = new T.Mesh(new T.BoxGeometry(.14, .5, NC + .14), metal); b.position.set(k - NC / 2, -.25, 0); Cg.add(b);
    }
    const pdM = new T.MeshPhysicalMaterial({ color: '#141a28', metalness: .4, roughness: .35, envMapIntensity: .35, iridescence: .35, iridescenceIOR: 1.7, iridescenceThicknessRange: [200, 600] });
    const chargeM = new T.MeshStandardMaterial({ color: '#06121c', emissive: new T.Color('#1aa8ff'), emissiveIntensity: 1.0, roughness: .3, transparent: true, opacity: .92 });
    const greyM = new T.MeshStandardMaterial({ color: '#111', emissive: new T.Color('#d8dde6'), emissiveIntensity: 1.2, roughness: .4 });
    const cells = [];
    // luminance + Bayer colour of each cell, sampled from the real photo (centre crop)
    const sampCv = document.createElement('canvas'); sampCv.width = NC; sampCv.height = NC; const sg = sampCv.getContext('2d'); sg.drawImage(VX3.imgs.photo, 380, 330, 300, 300, 0, 0, NC, NC);
    const samp = sg.getImageData(0, 0, NC, NC).data;
    for (let iz = 0; iz < NC; iz++) for (let ix = 0; ix < NC; ix++) {
      const x = ix - half, z = iz - half, o = (iz * NC + ix) * 4;
      const lum = (.3 * samp[o] + .59 * samp[o + 1] + .11 * samp[o + 2]) / 255;
      const col = (iz % 2 === 0) ? (ix % 2 === 0 ? 'R' : 'G') : (ix % 2 === 0 ? 'G' : 'B');
      const pd = new T.Mesh(new T.BoxGeometry(.84, .04, .84), pdM); pd.position.set(x, -.49, z); Cg.add(pd);
      const ch = new T.Mesh(new T.BoxGeometry(.7, 1, .7), chargeM.clone()); ch.position.set(x, -.5, z); ch.scale.y = .001; Cg.add(ch);
      const fc = { R: '#e0242e', G: '#1fbf4a', B: '#2a5cff' }[col];
      const fl = new T.Mesh(VX3.rbox(.9, .12, .9, .03), M.dye(fc, { emissive: new T.Color(fc), emissiveIntensity: .35 })); fl.position.set(x, .06, z); fl.visible = false; Cg.add(fl);
      const ml = new T.Mesh(new T.SphereGeometry(.45, 32, 16, 0, PI * 2, 0, PI / 2), M.glass({ roughness: .04, thickness: .3, clearcoat: 1 })); ml.scale.y = .6; ml.position.set(x, .12, z); ml.visible = false; Cg.add(ml);
      cells.push({ ix, iz, x, z, lum, col, fc, ch, fl, ml, order: R() });
    }
    // far field: «millions» of pixels receding to the horizon (instanced Bayer tiles), coloured from the photo
    const FF = 96, ffIM = new T.InstancedMesh(new T.BoxGeometry(.86, .1, .86), new T.MeshStandardMaterial({ color: '#ffffff', roughness: .35, metalness: .1, emissive: new T.Color('#ffffff'), emissiveIntensity: .0 }), FF * FF);
    const ffCv = document.createElement('canvas'); ffCv.width = FF; ffCv.height = FF; const fg = ffCv.getContext('2d'); fg.drawImage(VX3.imgs.photo, 128, 0, 768, 768, 0, 0, FF, FF);
    const ffD = fg.getImageData(0, 0, FF, FF).data; const ffCol = new T.Color(); let ffN = 0; const ffLum = [];
    for (let iz = 0; iz < FF; iz++) for (let ix = 0; ix < FF; ix++) {
      const x = ix - FF / 2 + .5, z = iz - FF / 2 + .5; if (Math.abs(x) < NC / 2 + .6 && Math.abs(z) < NC / 2 + .6) continue;
      if (Math.abs(x) < 4 && z > 3 && z < 9.5) continue;                       // clearing for the column buses + ADC
      dummy.position.set(x, -.02, z); dummy.scale.set(1, 1, 1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); ffIM.setMatrixAt(ffN, dummy.matrix);
      const o = (iz * FF + ix) * 4, lum = (.3 * ffD[o] + .59 * ffD[o + 1] + .11 * ffD[o + 2]) / 255; ffLum.push([ffN, lum, (iz % 2 === 0) ? (ix % 2 === 0 ? 0 : 1) : (ix % 2 === 0 ? 1 : 2), Math.hypot(x, z)]);
      ffIM.setColorAt(ffN, ffCol.set('#20263a')); ffN++;
    }
    ffIM.count = ffN; ffIM.instanceColor.needsUpdate = true; Cg.add(ffIM);
    // photons falling into the wells
    const NPH = 90, phIM = new T.InstancedMesh(new T.SphereGeometry(.06, 10, 8), new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), NPH); phIM.frustumCulled = false; Cg.add(phIM);
    const phC = Array.from({ length: NPH }, () => ({ cell: Math.floor(R() * NC * NC), ph: R(), ox: (R() - .5) * .5, oz: (R() - .5) * .5, rgb: Math.floor(R() * 3) }));
    // ADC block + column buses + bit stream
    const adc = new T.Mesh(VX3.rbox(5.2, .6, 1.4, .08), M.epoxy()); adc.position.set(0, -.15, NC / 2 + 2.0); Cg.add(adc);
    const adcTop = VX3.tex.canvas(512, 140, (g, w2, h2) => { g.fillStyle = '#16171a'; g.fillRect(0, 0, w2, h2); g.fillStyle = '#9aa0a8'; g.font = 'bold 64px sans-serif'; g.textAlign = 'center'; g.fillText('ADC', w2 / 2, 72); g.font = '26px monospace'; g.fillText('COLUMN  A/D', w2 / 2, 118); });
    const adcLab = new T.Mesh(new T.PlaneGeometry(5, 1.35), new T.MeshStandardMaterial({ map: adcTop, roughness: .6, emissive: new T.Color('#33d6ff'), emissiveMap: adcTop, emissiveIntensity: 0 })); adcLab.rotation.x = -PI / 2; adcLab.position.set(0, .16, NC / 2 + 2.0); Cg.add(adcLab);
    const busM = M.copper({ roughness: .3 }); const busGlowM = new T.MeshBasicMaterial({ color: '#56e3ff', toneMapped: false, transparent: true, opacity: 0 });
    const buses = [];
    for (let ix = 0; ix < NC; ix++) { const b = new T.Mesh(new T.BoxGeometry(.12, .06, 2.2), busM); b.position.set(ix - half, -.82, NC / 2 + .7); Cg.add(b); const gb = new T.Mesh(new T.BoxGeometry(.16, .08, NC + 2.4), busGlowM.clone()); gb.position.set(ix - half, -.48, .9 + .3); Cg.add(gb); buses.push(gb); }
    const NPK = 48, pkIM = new T.InstancedMesh(new T.SphereGeometry(.12, 12, 8), new T.MeshBasicMaterial({ color: new T.Color('#7feaff').multiplyScalar(2), toneMapped: false }), NPK); pkIM.frustumCulled = false; Cg.add(pkIM);
    const bitTex = ['1011 0010', '0110 1101', '1110 0101', '0011 1010', '1001 0111', '0101 1100'].map(s => VX3.tex.canvas(256, 64, (g, w2, h2) => { g.font = 'bold 46px monospace'; g.fillStyle = '#9ff0ff'; g.shadowColor = '#33d6ff'; g.shadowBlur = 12; g.textAlign = 'center'; g.fillText(s, w2 / 2, 48); }));
    const bits = Array.from({ length: 26 }, (_, i) => { const sp = new T.Sprite(new T.SpriteMaterial({ map: bitTex[i % bitTex.length], transparent: true, toneMapped: false, depthWrite: false })); sp.scale.set(2.4, .6, 1); sp.userData = { ph: R(), x: (R() - .5) * 4, y: R() * .8 }; Cg.add(sp); return sp; });
    // human eye (sclera, iris fibres, pupil, cornea) for «چشم ما به سبز حساس‌تره»
    const eye = new T.Group(); eye.position.set(0, 2.4, -2.6); Cg.add(eye);
    const sclT = VX3.tex.canvas(512, 256, (g, w2, h2) => { g.fillStyle = '#efe9e2'; g.fillRect(0, 0, w2, h2); const r2 = rng(5); g.strokeStyle = 'rgba(190,60,60,.35)'; for (let k = 0; k < 40; k++) { g.lineWidth = .6 + r2() * 1.2; g.beginPath(); let x = r2() * w2, y = r2() < .5 ? 0 : h2; g.moveTo(x, y); for (let s = 0; s < 6; s++) { x += (r2() - .5) * 40; y += (y < h2 / 2 ? 1 : -1) * r2() * 30; g.lineTo(x, y); } g.stroke(); } });
    const scl = new T.Mesh(new T.SphereGeometry(1.2, 64, 32), new T.MeshPhysicalMaterial({ map: sclT, roughness: .25, clearcoat: 1, clearcoatRoughness: .05 })); eye.add(scl);
    const irisT = VX3.tex.canvas(512, 512, (g, w2) => { const c = w2 / 2; const gr = g.createRadialGradient(c, c, 40, c, c, 250); gr.addColorStop(0, '#3a5a2a'); gr.addColorStop(.45, '#5f8a3a'); gr.addColorStop(.8, '#3c5a33'); gr.addColorStop(1, '#16201a'); g.fillStyle = gr; g.beginPath(); g.arc(c, c, 250, 0, 7); g.fill(); const r2 = rng(9); for (let k = 0; k < 360; k++) { const a = k / 360 * 7, l = 90 + r2() * 150; g.strokeStyle = `rgba(${200 + r2() * 55},${170 + r2() * 60},${90 + r2() * 40},${.15 + r2() * .2})`; g.lineWidth = 1 + r2() * 1.5; g.beginPath(); g.moveTo(c + Math.cos(a) * 70, c + Math.sin(a) * 70); g.lineTo(c + Math.cos(a + .05) * l, c + Math.sin(a + .05) * l); g.stroke(); } g.fillStyle = '#050505'; g.beginPath(); g.arc(c, c, 78, 0, 7); g.fill(); });
    const iris = new T.Mesh(new T.CircleGeometry(.62, 64), new T.MeshStandardMaterial({ map: irisT, roughness: .5, emissive: new T.Color('#2bff74'), emissiveIntensity: 0 })); iris.position.z = 1.215; eye.add(iris);
    const cornea = new T.Mesh(new T.SphereGeometry(.7, 48, 24, 0, PI * 2, 0, PI / 2.6), M.glass({ roughness: 0, thickness: .2 })); cornea.rotation.x = PI / 2; cornea.position.z = .86; eye.add(cornea);
    eye.rotation.x = -.12; eye.scale.setScalar(.001);
    const eyeBeamM = new T.MeshBasicMaterial({ color: new T.Color('#3dff7a').multiplyScalar(1.6), toneMapped: false, transparent: true, opacity: 0, depthWrite: false });
    const eyeBeam = new T.Mesh(new T.CylinderGeometry(.05, .7, 3.6, 24, 1, true), eyeBeamM); eyeBeam.position.set(0, 1.0, -1.3); eyeBeam.rotation.x = .75; Cg.add(eyeBeam);
    VX3.shadowy(Cg); [phIM, pkIM, eyeBeam, ...buses].forEach(m => { m.castShadow = false; m.receiveShadow = false; }); bits.forEach(b => b.castShadow = false);

    // ================================================================== D · PHONE BOARD + ISP (mm)
    const Dg = new T.Group(); Dg.position.copy(D0); scene.add(Dg);
    const pcbT = VX3.tex.canvas(1024, 1536, (g, w2, h2) => {
      g.fillStyle = '#0d5a31'; g.fillRect(0, 0, w2, h2); const r2 = rng(31);
      g.strokeStyle = '#1b7a45'; g.lineCap = 'round';
      for (let k = 0; k < 220; k++) { g.lineWidth = 2 + r2() * 4; let x = r2() * w2, y = r2() * h2; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 4; s++) { if (r2() < .5) x += (r2() - .5) * 300; else y += (r2() - .5) * 300; g.lineTo(x, y); } g.stroke(); }
      g.fillStyle = '#c9a24a'; for (let k = 0; k < 500; k++) { const x = r2() * w2, y = r2() * h2; g.beginPath(); g.arc(x, y, 3 + r2() * 4, 0, 7); g.fill(); }
      g.fillStyle = '#e8eee8'; g.font = '22px sans-serif'; for (let k = 0; k < 40; k++) g.fillText(['C', 'R', 'U', 'L', 'J'][k % 5] + Math.floor(r2() * 900 + 100), r2() * w2, r2() * h2);
    });
    const pcbN = VX3.tex.noise(256, 256, 4, { amp: 30, repeat: [6, 9] });
    const pcb = new T.Mesh(VX3.rbox(34, .5, 50, .3), M.pcb({ color: '#ffffff', map: pcbT, roughnessMap: pcbN })); pcb.position.y = -.25; Dg.add(pcb);
    const chipTex = (top, sub) => VX3.tex.canvas(512, 512, (g, w2) => { g.fillStyle = '#2b2d31'; g.fillRect(0, 0, w2, w2); g.fillStyle = '#b9bec6'; g.textAlign = 'center'; g.font = 'bold 70px sans-serif'; g.fillText(top, w2 / 2, sub ? 230 : 280); if (sub) { g.font = '34px monospace'; g.fillText(sub, w2 / 2, 300); } g.beginPath(); g.arc(50, 50, 14, 0, 7); g.fill(); });
    const soc = new T.Mesh(VX3.rbox(12, 1.3, 12, .25), [M.epoxy(), M.epoxy(), M.epoxy({ map: chipTex('ISP', '') }), M.epoxy(), M.epoxy(), M.epoxy()]);
    soc.position.set(2, .65, -2); Dg.add(soc);
    const socGlowM = new T.MeshBasicMaterial({ color: '#56e3ff', transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
    const socGlow = new T.Mesh(new T.BoxGeometry(12.6, .12, 12.6), socGlowM); socGlow.position.set(2, .05, -2); Dg.add(socGlow);
    const mem = new T.Mesh(VX3.rbox(11, 1.0, 8, .2), [M.epoxy(), M.epoxy(), M.epoxy({ map: chipTex('MEMORY', '') }), M.epoxy(), M.epoxy(), M.epoxy()]); mem.position.set(2, .5, 13.5); Dg.add(mem);
    const memGlowM = socGlowM.clone(); const memGlow = new T.Mesh(new T.BoxGeometry(11.6, .1, 8.6), memGlowM); memGlow.position.set(2, .05, 13.5); Dg.add(memGlow);
    { const c1 = VX3.contactShadow(16, 16, .6); c1.position.set(2, .02, -2); const c2 = VX3.contactShadow(14, 11, .55); c2.position.set(2, .02, 13.5); Dg.add(c1, c2); }
    // camera module + amber polyimide flex to the board connector
    const camMod = new T.Group(); camMod.position.set(-10, 0, -17); Dg.add(camMod);
    const cmBody = new T.Mesh(VX3.rbox(7, 3.2, 7, .3), M.blackAnodized()); cmBody.position.y = 1.6; camMod.add(cmBody);
    const cmLens = lensAsm(2.1); cmLens.rotation.x = -PI / 2; cmLens.position.y = 3.25; camMod.add(cmLens);
    const flexCurve = new T.CatmullRomCurve3([v3(-10, 1.2, -13.4), v3(-10, .8, -11), v3(-8.5, .5, -8.5), v3(-6, .35, -6.5)]);
    const flexG = new T.TubeGeometry(flexCurve, 40, 1.1, 2, false); const flex = new T.Mesh(flexG, M.polyimide({ side: T.DoubleSide })); flex.scale.set(1, 1, 1); Dg.add(flex);
    const conn = new T.Mesh(VX3.rbox(3.4, .6, 1.4, .1), M.tin()); conn.position.set(-6, .3, -6.3); conn.rotation.y = .6; Dg.add(conn);
    // shield frame around the SoC area (tin-plated steel)
    const shM = M.tin({ roughness: .4 });
    [[2, -9.2, 15.6, .3], [2, 5.2, 15.6, .3]].forEach(([x, z, w2, d2]) => { const b = new T.Mesh(new T.BoxGeometry(w2, .9, d2), shM); b.position.set(x, .45, z); Dg.add(b); });
    [[-5.8, -2], [9.8, -2]].forEach(([x, z]) => { const b = new T.Mesh(new T.BoxGeometry(.3, .9, 14.4), shM); b.position.set(x, .45, z); Dg.add(b); });
    // passives (MLCC capacitors: tan body + tin ends)
    const NCAP = 90, capIM = new T.InstancedMesh(VX3.rbox(.9, .5, .5, .06), M.mlcc(), NCAP), endIM = new T.InstancedMesh(new T.BoxGeometry(.22, .52, .52), M.tin(), NCAP * 2);
    for (let k = 0; k < NCAP; k++) {
      let x, z; do { x = (R() - .5) * 30; z = (R() - .5) * 46; } while ((Math.abs(x - 2) < 9 && Math.abs(z + 2) < 9) || (Math.abs(x - 2) < 7 && Math.abs(z - 13.5) < 6) || (x < -4 && z < -8));
      const ry = R() < .5 ? 0 : PI / 2; dummy.position.set(x, .25, z); dummy.rotation.set(0, ry, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); capIM.setMatrixAt(k, dummy.matrix);
      [-1, 1].forEach((s, j) => { dummy.position.set(x + Math.cos(ry) * s * .42, .25, z - Math.sin(ry) * s * .42); dummy.updateMatrix(); endIM.setMatrixAt(k * 2 + j, dummy.matrix); });
    }
    Dg.add(capIM, endIM);
    // data pulses on the traces: connector → SoC, SoC → memory
    const paths = [[[-6, .3, -6.3], [-3, .3, -6.3], [-3, .3, -4], [-4.2, .3, -2]], [[-6, .3, -6.0], [-2, .3, -8.5], [2, .3, -8.6]], [[-5.6, .3, -6.6], [-5.6, .3, -1], [-4.2, .3, 1]],
      [[2, .3, 4.2], [2, .3, 9.4]], [[5, .3, 4.2], [5, .3, 7], [4, .3, 9.4]], [[-1, .3, 4.2], [-1, .3, 7], [0, .3, 9.4]]].map(p => CINE.poly(T, p));
    const NDP = 60, dpIM = new T.InstancedMesh(new T.SphereGeometry(.22, 12, 8), new T.MeshBasicMaterial({ color: new T.Color('#7feaff').multiplyScalar(2.2), toneMapped: false }), NDP); dpIM.frustumCulled = false; Dg.add(dpIM);
    const dpS = Array.from({ length: NDP }, (_, i) => ({ p: i % 6, ph: R() }));
    const traceGlow = paths.map(pl => { const rb = CINE.ribbon(T, pl, { width: .35, color: '#33d6ff', y: .32, opacity: .0 }); Dg.add(rb.mesh); return rb; });
    // image panels (shader: sweep from texA to texB, frame glow), above the SoC
    const PANEL_VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }';
    const PANEL_FS = `varying vec2 vUv; uniform sampler2D A; uniform sampler2D B; uniform float sw; uniform float op; uniform float glow; uniform float edge; uniform float pix;
      void main(){ vec2 uv=vUv; if(pix>1.0){ uv=(floor(uv*vec2(4.0,3.0)*pix)+.5)/(vec2(4.0,3.0)*pix); }
        vec3 a=texture2D(A,uv).rgb, b=texture2D(B,uv).rgb; float k=smoothstep(sw-0.03, sw+0.03, 1.0-vUv.x); vec3 c=mix(b,a,k);
        float line=exp(-pow((1.0-vUv.x-sw)*60.0,2.0))*step(0.001,sw)*step(sw,0.999); c+=vec3(0.35,0.85,1.0)*line*1.6;
        vec2 d=min(vUv,1.0-vUv); float fr=1.0-smoothstep(0.0,0.012,min(d.x,d.y*1.33)); c=mix(c, vec3(0.3,0.85,1.0)*1.6, fr*glow);
        float lum=dot(c,vec3(.3,.59,.11)); c+=c*edge*0.6;
        gl_FragColor=vec4(c*0.86, op); }`;
    const panel = (a, b, wdt = 12) => { const mt = new T.ShaderMaterial({ vertexShader: PANEL_VS, fragmentShader: PANEL_FS, transparent: true, toneMapped: false, depthWrite: false, side: T.DoubleSide,
      uniforms: { A: { value: VX3.img(a) }, B: { value: VX3.img(b) }, sw: { value: 0 }, op: { value: 0 }, glow: { value: 1 }, edge: { value: 0 }, pix: { value: 0 } } });
      const m = new T.Mesh(new T.PlaneGeometry(wdt, wdt * .75), mt); m.renderOrder = 5; Dg.add(m); return m; };
    const P1 = panel('img_bayer', 'img_demosaic', 7), P2 = panel('img_noisy', 'img_clean', 7);
    const Pd = panel('img_dark', 'img_dark', 6), Pm = panel('img_clean', 'img_clean', 6), Pb = panel('img_bright', 'img_bright', 6), Ph = panel('img_hdr', 'img_hdr', 7);
    const jpgT = VX3.tex.canvas(256, 256, (g, w2) => { const gr = g.createLinearGradient(0, 0, w2, w2); gr.addColorStop(0, '#1a2a4a'); gr.addColorStop(1, '#0b1020'); g.fillStyle = gr; g.fillRect(0, 0, w2, w2); g.drawImage(VX3.imgs.img_hdr, 28, 40, 200, 150); g.fillStyle = '#fff'; g.font = 'bold 54px sans-serif'; g.textAlign = 'center'; g.fillText('JPG', w2 / 2, 236); });
    const jpg = new T.Mesh(VX3.rbox(4, .5, 4, .25), [M.anodized({ color: '#2b3550' }), M.anodized({ color: '#2b3550' }), new T.MeshStandardMaterial({ map: jpgT, emissive: new T.Color('#ffffff'), emissiveMap: jpgT, emissiveIntensity: .9, roughness: .4 }), M.anodized(), M.anodized(), M.anodized()]);
    jpg.visible = false; Dg.add(jpg);
    VX3.shadowy(Dg, true, true); [dpIM, P1, P2, Pd, Pm, Pb, Ph, socGlow, memGlow, ...traceGlow.map(r => r.mesh)].forEach(m => { m.castShadow = false; m.receiveShadow = false; });

    // ================================================================== labels (diegetic keywords)
    const LB = (text, at, t0, t1, off, o = {}) => VXL.add(Object.assign({ text, at, t0, t1, off }, o));
    LB('عدسی‌های پلاستیکی', () => v3(100 + 2.4, 6.2, 0).add(v3(0, lensGroup.position.y, 0)), tLens, tChip + .8, [0, -165], { sub: 'aspheric lens elements' });
    LB('فوکوس خودکار', () => v3(100 + 2.9, 5.2, 0), tAF + .3, tCon - .2, [-140, -70], { sub: 'motor + sensor' });
    LB('کنتراست ↑', () => v3(100, .7, 0), tCon, tSens - .1, [0, -150]);
    LB('حسگر تصویر', () => v3(100 + 1.5, .7, 1), w(3, 'حسگر'), J2 - .3, [-60, -170], { sub: 'CMOS image sensor' });
    LB('میلیون‌ها پیکسل', () => v3(200.3, 0, -.3), J2 + .4, tPD - .1, [0, -160]);
    LB('فوتودیود', () => v3(200 - .5, -.3, -.5), tPDl, tCharge + 1.1, [-130, -90]);
    LB('بار الکتریکی', () => v3(200 + .5, -.1, -.5), tCharge + .3, tBlind - .1, [140, -120]);
    LB('فقط روشنایی', () => v3(200, 0, 0), w(5, 'کوررنگ'), tMos, [0, -230], { sub: 'colour-blind photodiodes' });
    LB('فیلتر بِیِر', () => v3(200 - 1, .4, -1), tBay, tWhy - .1, [70, -200], { sub: 'Bayer · RGGB' });
    LB('سبز ×۲', () => v3(200 - .5, .25, -1.5), tWhy, tEye - .05, [120, -150]);
    LB('چشم ← سبز', () => eye.getWorldPosition(v3()).add(v3(.9, -.6, .4)), tEye + .3, tRead - .1, [-20, 140]);
    LB('مبدل آنالوگ به دیجیتال', () => v3(200, -.2, NC / 2 + 2), tADC, J3 - .3, [0, -170], { sub: 'ADC', size: 30 });
    LB('ISP', () => v3(300 + 2, 1.4, -2), tISP - .2, tPanel - .1, [0, -170], { sub: 'پردازندهٔ سیگنال تصویر', size: 44 });
    LB('دموزاییک', () => v3(300 + 2, 9 + 2.7, -2), tGuess, tNoise - .1, [0, -60]);
    LB('کاهش نویز', () => v3(300 + 2, 9 + 2.7, -2), tDen, tSharp - .05, [0, -60]);
    LB('تیز کردن لبه‌ها', () => v3(300 + 2, 9 + 2.7, -2), tSharp, tMulti - .1, [0, -60]);
    LB('HDR', () => v3(300 + 2, 9 + 2.7, -2), tHDR, tJpg - .1, [0, -60], { size: 48, sub: 'چند نوردهی ← یک عکس' });
    LB('JPEG', () => jpg.getWorldPosition(v3()), tJtile + .1, tSave, [0, 130], { size: 44 });
    LB('ذخیره', () => v3(300 + 2, 1, 13.5), tSave + .1, J4 - .3, [0, -150]);

    // ================================================================== SFX cue sheet (keyed to the same beats)
    sfx(tShut, 'shutter', 1.1); sfx(tShut + .02, 'pop', .6); sfx(tRace, 'swish'); sfx(tLight, 'zap', .7);
    sfx(tLens, 'shimmer', .8); sfx(tChip, 'chime', .6); sfx(tMotor, 'tick'); sfx(tCon, 'swish', .6); sfx(tMax, 'blip');
    sfx(tSens, 'whoosh', .7); sfx(tGrid, 'shimmer', .7); sfx(tPD, 'swish', .8); sfx(tCharge, 'blip'); sfx(tMore, 'blip', 1.2);
    sfx(tBlind, 'swish', .6); sfx(tGrey, 'tick'); sfx(tTiles, 'whoosh', .5); [tG, tR, tB].forEach(t => sfx(t, 'pop', .8)); sfx(tBay, 'shimmer', .6);
    sfx(tWhy, 'blip'); sfx(tEye, 'chime', .7); sfx(tCol, 'tick'); sfx(tADC, 'blip', 1.2); sfx(tNum, 'zap', .8);
    sfx(tBrain, 'shimmer', .7); sfx(tISP, 'blip'); sfx(tPanel, 'whoosh', .6); sfx(tGuess, 'swish'); sfx(tDem, 'chime', .5); sfx(tDen, 'swish'); sfx(tSharp, 'tick', 1.2);
    sfx(tMulti, 'whoosh', .6); sfx(tMerge, 'riser', .5); sfx(tHDR, 'chime', .8); sfx(tJtile, 'pop'); sfx(tSave, 'boom', .45); sfx(tSave, 'blip');
    sfx(tMom, 'shutter', .9); sfx(OUTRO0 + .9, 'boom', .7); sfx(OUTRO0 + .9, 'shimmer', 1.1); sfx(OUTRO0 + .2, 'whoosh', .8);

    // ================================================================== cameras (one track per station; drift keeps them alive)
    const ml = mainLensW(); const mlx = ml.x, mly = ml.y, mlz = ml.z;
    const camA1 = VX3.cam([
      { t: 0, p: [13, 1, 40], l: [-.6, .6, 0], fov: 34 },
      { t: tShut + .3, p: [8, 3, 30], l: [-.9, 2.2, 0], fov: 33 },
      { t: tRace, p: [4.5, 4.6, 17], l: [-1.2, 4.4, 0], fov: 32 },
      { t: tLight, p: [.6, 5.4, 8.5], l: [mlx, mly, mlz], fov: 30 },
      { t: J1 + .1, p: [mlx + .05, mly + .02, mlz + 1.4], l: [mlx, mly, mlz], fov: 26 }]);
    const camB = VX3.cam([
      { t: J1, p: [100 + .8, 24, 3], l: [100, 5, 0], fov: 34 },
      { t: tLens, p: [100 + 12, 15, 17], l: [100, 4.2, 0], fov: 34 },
      { t: tChip, p: [100 + 17, 9, 15], l: [100, 3.6, 0], fov: 34 },
      { t: tMotor, p: [100 + 15, 8, 9], l: [100, 4.4, 0], fov: 34 },
      { t: tCon, p: [100 + 3.6, 3.0, 3.9], l: [100, .55, 0], fov: 34 },
      { t: tSens, p: [100 + 6.5, 3.6, 5.5], l: [100, .5, 0], fov: 32 },
      { t: tGrid, p: [100 + 3.4, 3.4, 3.6], l: [100, .6, 0], fov: 34 },
      { t: J2 + .1, p: [100 + .1, 1.35, .3], l: [100, .6, 0], fov: 30 }]);
    const camC = VX3.cam([
      { t: J2, p: [200 + 10, 16, 18], l: [200, 0, 0], fov: 36 },
      { t: tPD, p: [200 + 6, 8, 10], l: [200, -.3, 0], fov: 36 },
      { t: tPDl, p: [200 + 1.6, 3.4, 4.2], l: [200 - .4, -.5, -.4], fov: 34 },
      { t: tMore, p: [200 + 2.6, 3.1, 3.8], l: [200, -.5, -.5], fov: 34 },
      { t: tBlind, p: [200 + 4, 7, 8], l: [200, -.3, 0], fov: 36 },
      { t: tGrey, p: [200 + 1, 11.5, 6], l: [200, -.3, 0], fov: 36 },
      { t: tTiles, p: [200 - 4, 10.5, 8.5], l: [200, 0, 0], fov: 36 },
      { t: tB, p: [200 - 5.5, 9, 7.5], l: [200, 0, 0], fov: 36 },
      { t: tEye, p: [200 + 2, 5.5, 12.5], l: [200, 1.4, -1.6], fov: 36 },
      { t: tRead, p: [200 + 6, 7.5, 11.5], l: [200, -.5, 2], fov: 36 },
      { t: tADC, p: [200 + 3.5, 4, 13], l: [200, -.5, 5.5], fov: 34 },
      { t: tNum, p: [200 + 1.5, 3.4, 15], l: [200, .6, 8], fov: 34 },
      { t: J3 + .1, p: [200 + .4, 2.4, 16.5], l: [200, 1.4, 12], fov: 30 }]);
    const camD = VX3.cam([
      { t: J3, p: [300 - 34, 44, -40], l: [300 - 4, 0, -6], fov: 36 },
      { t: tBrain, p: [300 - 28, 46, -8], l: [300 + 1, 0, -2], fov: 36 },
      { t: tISP, p: [300 + 2, 36, 32], l: [300 + 2, 1, -2], fov: 36 },
      { t: tPanel, p: [300 + 2, 15, 21], l: [300 + 2, 7.5, -2], fov: 36 },
      { t: tDem, p: [300 + 4, 10.5, 17.5], l: [300 + 2, 9, -2], fov: 36 },
      { t: tSharp, p: [300 + .5, 10.5, 17], l: [300 + 2, 9, -2], fov: 36 },
      { t: tMerge, p: [300 + 3.5, 11, 27], l: [300 + 2, 9, -2], fov: 38 },
      { t: tHDR, p: [300 + 3, 10.5, 18.5], l: [300 + 2, 9, -2], fov: 36 },
      { t: tJtile, p: [300 + 5, 13, 20], l: [300 + 2, 7, 2], fov: 36 },
      { t: tSave, p: [300 + 6, 15, 28], l: [300 + 2, 4, 7], fov: 36 },
      { t: J4 + .1, p: [300 + 3, 30, 34], l: [300 + 2, 0, 12], fov: 40 }]);
    const camA2 = VX3.cam([
      { t: J4, p: [-3, 3, -16], l: [0, .3, 0], fov: 34 },
      { t: tMom, p: [-5, 2, -26], l: [0, .2, 0], fov: 34 },
      { t: S(14) + 3.5, p: [3, 2.5, -29], l: [0, .2, 0], fov: 34 },
      { t: TOTAL, p: [8, 4, -33], l: [0, .6, 0], fov: 34 }]);
    VX3._cam = t => { const s = station(t); return s === 'A' ? (t < J1 ? camA1(t) : camA2(t)) : s === 'B' ? camB(t) : s === 'C' ? camC(t) : camD(t); };

    // ================================================================== update (pure function of t)
    const env = (t, a, b, fi = .3, fo = .3) => cl((t - a) / fi) * (1 - cl((t - b) / fo));
    const cellCharge = (c, t) => {
      // charge ∝ light: rises after the photodiode beat; the highlighted neighbour gets more light
      const hero = c.ix === 3 && c.iz === 3, nb = c.ix === 4 && c.iz === 3;
      let q = c.lum * .3 * eo(cl((t - tPD - .4) / 2.6));
      if (hero) q = .45 * eo(cl((t - tCharge) / 1.4));
      if (nb) q = .45 * eo(cl((t - tCharge) / 1.4)) + .5 * eo(cl((t - tMore) / 1.2));
      const drain = cl((t - tCol - .1 - (c.ix) * .32) / .5);                     // column-by-column readout
      return q * (1 - drain) + .02;
    };
    VX.on(10, t => {
      const st = station(t);
      Bg.visible = st === 'B'; Cg.visible = st === 'C'; Dg.visible = st === 'D'; phone.visible = st === 'A'; phot.visible = st === 'A' && t < J1 + .3;
      // light rig per station
      if (st === 'A') X.rig([0, 2, 0], 2.4, { keyDir: t < J1 ? [4, 6, 7] : [-4, 6, -7], rimA: [-6, 3, -6], rimB: [6, -2, 6], shadow: 9 });
      else if (st === 'B') X.rig([100, 4, 0], 1.8, { keyDir: [5, 8, 6], shadow: 7 });
      else if (st === 'C') X.rig([200, 0, 0], 1.6, { keyDir: [4, 9, 5], shadow: 8 });
      else X.rig([302, 0, 2], 5, { keyDir: [3, 7, 4], shadow: 6 });
      X.bg.mat.uniforms.uDim.value = 1; X.rimA.intensity = 1.8;
      scene.environmentIntensity = { A: .75, B: .32, C: .5, D: .85 }[st];
      X.rimB.intensity = st === 'B' ? .5 : 1.35; if (st === 'B') X.rimA.intensity = .6;
      VX3.place(X.camera, VX3._cam(t));
      if (st === 'A' && t < J1) {
        phone.rotation.set(-.12 + .05 * Math.sin(t * .6), .5 - t * .07, .06);
        X.rimA.intensity = 1.8 + 5 * Math.exp(-Math.pow((t - tOpen - .5) / .45, 2)); X.rimA.position.add(v3(-12 + t * 14, 0, 0));
        const sp = cl((t - tShut) / 1.2);
        ripples.forEach((r, k) => { const q = cl((t - tShut - k * .14) / 1.0); r.scale.setScalar(.7 + q * 2.4); r.material.opacity = q > 0 && q < 1 ? (1 - q) * .9 : 0; });
        const fl = Math.exp(-Math.pow((t - tShut - .08) / .07, 2)); flashM.emissiveIntensity = .25 + 14 * fl; flashLight.intensity = 60 * fl;
        const el = (t > tLight) ? (.5 + .5 * Math.sin((t - tLight) * 26)) * env(t, tLight, J1 + .2, .1, .3) : 0;
        elecRings.forEach((r, k) => { r.material.opacity = el * (k === 0 ? 1 : .7); r.scale.setScalar(1 + .08 * Math.sin(t * 9 + k)); });
        lenses[0].userData.well.material.emissiveIntensity = .6 + 2.5 * env(t, tLight, 99, .4, .3);
        const on = env(t, tRace - .2, J1 + .4, .4, .2) * (1 + .6 * cl((t - tLight) / .4));
        for (let k = 0; k < NP; k++) {
          const s = phSeed[k], tg = mainLensW(), q = ((t * s.sp + s.ph) % 1);
          const sx = tg.x + Math.cos(s.a) * s.r * (1 - q), sy = tg.y + Math.sin(s.a) * s.r * (1 - q), sz = tg.z + 2 + (1 - q) * 30;
          dummy.position.set(sx, sy, sz); dummy.lookAt(tg.x, tg.y, tg.z); dummy.rotateX(PI / 2); dummy.scale.set(1, on > 0 ? s.len * on : .0001, 1); dummy.updateMatrix(); phot.setMatrixAt(k, dummy.matrix);
        }
        phot.instanceMatrix.needsUpdate = true;
        screen.material.opacity = 0;
      }
      if (st === 'A' && t >= J4) {
        const q = t - J4; phone.rotation.set(.05 * Math.sin(t * .5), .5 - q * .16, -.03);
        screen.material.opacity = cl(q / .4);
        const fl = Math.exp(-Math.pow((t - tMom) / .09, 2)); screen.material.color.setScalar(1 + 1.5 * fl);
        flashM.emissiveIntensity = .25;
      }
      if (st === 'B') {
        // rays travel from the top to the die
        const rp = cl((t - J1 - .1) / (tChip + .4 - J1));
        rays.forEach((r, k) => { r.geometry.setDrawRange(0, Math.floor(r.userData.n * eo(cl(rp * 1.15 - k * .012)) / 3) * 3); r.material.opacity = .85 * (1 - .6 * cl((t - tCon + .3) / .6)); });
        // autofocus: lens group hunts (damped) from «فوکوس» and locks at «بیشترین»
        const af = t < tAF ? 0 : (t < tMax ? .55 * Math.sin((t - tAF) * 4.2) * Math.exp(-(t - tAF) * .55) : 0);
        lensGroup.position.y = af; coilGlowM.opacity = env(t, tMotor - .1, tMax + .3, .2, .4) * (.55 + .35 * Math.sin(t * 22));
        const sharp = cl((t - tCon) / Math.max(.4, tMax - tCon));
        const img = env(t, tChip - .1, J2 + .5, .5, .3);
        projBlur.material.opacity = img * (1 - sharp) * .9; projSharp.material.opacity = img * sharp * .95;
        if (t < tCon) { projSharp.material.opacity = img * .25 * (1 - Math.abs(af) / .55); projBlur.material.opacity = img * .8; }
        dieGrid.material.opacity = env(t, tGrid, J2 + .3, .5, .2) * .9;
        die.material.iridescenceIOR = 1.8 + .25 * Math.sin(t * .9);
      }
      if (st === 'C') {
        const lt = t - J2;
        // far field wakes in a ripple from the centre, then shows the photo's luminance, then Bayer colours
        const col = new T.Color();
        for (const [i, lum, bc, d] of ffLum) {
          const wave = cl((lt * 14 - d) / 6), grey = cl((t - tGrey) / .8), bay = cl((t - tG - d * .02) / .6);
          const base = new T.Color('#1c2234'), lit = new T.Color().setRGB(.25 + .5 * wave, .5 + .4 * wave, .9, T.SRGBColorSpace);
          col.copy(base).lerp(lit, wave * (1 - grey) * .55);
          if (grey > 0) col.lerp(new T.Color().setScalar(lum * .5 + .03), grey);
          if (bay > 0) { const c2 = [new T.Color('#d8303a'), new T.Color('#27c552'), new T.Color('#3060ff')][bc].multiplyScalar(.15 + .5 * lum); col.lerp(c2, bay); }
          ffIM.setColorAt(i, col);
        }
        ffIM.instanceColor.needsUpdate = true;
        const blind = cl((t - tBlind) / .6);
        cells.forEach(c => {
          const q = cellCharge(c, t); c.ch.scale.y = Math.max(.001, q); c.ch.position.y = -.5 + q / 2;
          const m = c.ch.material; m.emissive.set('#9aa3ad').lerp(new T.Color('#1aa8ff'), 1 - blind); m.emissiveIntensity = (blind > 0 ? .35 : .7) + 1.1 * q;
          // filters: green first, then red, then blue (each falls from above), microlenses on «بِیِر»
          const tl = c.col === 'G' ? tG : c.col === 'R' ? tR : tB, drop = eo(cl((t - (Math.min(tl, tTiles + .5 + c.order * .9) - .35)) / .45));
          const pre = cl((t - tTiles) / .4) * .35;
          c.fl.visible = t > tTiles; c.fl.position.y = .06 + (1 - Math.max(drop, 0)) * 1.8; c.fl.material.opacity = 1;
          if (t < tl - .35) c.fl.position.y = .06 + 1.8 + Math.sin(t * 2 + c.order * 6) * .1;
          const pulse = c.col === 'G' ? env(t, tWhy, tEye + .6, .2, .4) : 0, dim = c.col !== 'G' ? env(t, tWhy, tEye + .6, .2, .4) : 0;
          c.fl.material.emissiveIntensity = .35 + 1.6 * pulse * (.6 + .4 * Math.sin(t * 8)) - .25 * dim;
          c.ml.visible = t > tBay; const mq = eo(cl((t - tBay - c.order * .5) / .4)); c.ml.scale.set(mq, .6 * mq, mq);
        });
        // photons: fall into wells from «پیکسل» (sentence 4); coloured during «کوررنگ»
        const phOn = env(t, tPD - .2, tTiles + 1.2, .3, .5); let phNear = 0;   // photons shrink away within .7 of the lens (a sphere at the near plane blows the frame out white)
        for (let k = 0; k < NPH; k++) {
          const p = phC[k], c = cells[(k % 7 === 0) ? 27 : (k % 7 === 1 ? 28 : p.cell)], q = (t * .9 + p.ph) % 1;
          dummy.position.set(c.x + p.ox * (1 - q), 4.5 - q * 5, c.z + p.oz * (1 - q)); dummy.rotation.set(0, 0, 0);
          const extra = (k % 7 === 1 && t > tMore) ? 1.5 : 1; const dc = dummy.position.clone().add(Cg.position).distanceTo(X.camera.position), fadeN = cl((dc - .25) / .45); if (fadeN < 1) phNear++; dummy.scale.setScalar(phOn > 0 && q < .98 && fadeN > 0 ? phOn * extra * fadeN : .0001); dummy.updateMatrix(); phIM.setMatrixAt(k, dummy.matrix);
          const cc = blind > 0 ? ['#ff5a5a', '#5aff7a', '#5a8cff'][p.rgb] : '#ffd27a'; phIM.setColorAt(k, new T.Color(cc).multiplyScalar(2.2));
        }
        window._VX_PHNEAR = phOn > 0 ? phNear : 0; phIM.instanceMatrix.needsUpdate = true; if (phIM.instanceColor) phIM.instanceColor.needsUpdate = true;
        // eye
        const ee = eo(cl((t - tEye + .1) / .6)) * (1 - cl((t - tRead - .3) / .5));
        eye.scale.setScalar(Math.max(.001, ee)); eye.rotation.y = .25 * Math.sin(t * .8); iris.material.emissiveIntensity = .9 * env(t, w(7, 'حساس'), tRead, .3, .4);
        eyeBeamM.opacity = .45 * env(t, tEye + .2, tRead, .4, .4);
        // readout: column buses glow in sequence, packets flow to the ADC, bits fly out
        buses.forEach((b, ix) => { const a = tCol + ix * .32; b.material.opacity = .9 * env(t, a, a + .45, .08, .35); });
        for (let k = 0; k < NPK; k++) {
          const ix = k % NC, a = tCol + ix * .32 + Math.floor(k / NC) * .07, q = cl((t - a) / .9);
          dummy.position.set(ix - half, -.42, -half + q * (NC + 1.4)); dummy.scale.setScalar(q > 0 && q < 1 ? 1 : .0001); dummy.updateMatrix(); pkIM.setMatrixAt(k, dummy.matrix);
        }
        pkIM.instanceMatrix.needsUpdate = true;
        adcLab.material.emissiveIntensity = 1.6 * env(t, tADC, J3 + .5, .15, .3) * (.75 + .25 * Math.sin(t * 15));
        bits.forEach((b, i) => { const u = b.userData, q = ((t - tNum) * .55 + u.ph) % 1, on = env(t, tNum - .1, J3 + .5, .2, .2);
          b.position.set(u.x * (1 + q), .2 + u.y + q * 2.2, NC / 2 + 2.4 + q * 11); b.material.opacity = on * (1 - q) * (t > tNum ? 1 : 0); });
      }
      if (st === 'D') {
        const lt = t - J3;
        dpS.forEach((d, i) => { const isMem = d.p >= 3, a = isMem ? tSave - .3 : J3, b = isMem ? J4 : tPanel + 1.0, pl = paths[d.p];
          const q = ((t * .8 + d.ph) % 1), on = env(t, a, b, .2, .3); const pos = pl.at(q * pl.total).p; dummy.position.copy(pos); dummy.scale.setScalar(on > .01 ? on : .0001); dummy.updateMatrix(); dpIM.setMatrixAt(i, dummy.matrix); });
        dpIM.instanceMatrix.needsUpdate = true;
        traceGlow.forEach((rb, i) => { rb.show(0, 999, (i < 3 ? env(t, J3, tPanel + 1, .3, .4) : env(t, tSave - .3, J4, .2, .3)) * .6); });
        socGlowM.opacity = env(t, tBrain, tPanel + .5, .2, .6) * (.6 + .4 * Math.sin(t * 7)); memGlowM.opacity = env(t, tSave, J4, .15, .4) * (.7 + .3 * Math.sin(t * 9));
        // panels
        const showP = (P, a, b, y = 9, z = -2, x = 2) => { P.material.uniforms.op.value = env(t, a, b, .35, .3); P.position.set(x, y, z); P.lookAt(X.camera.position); P.visible = P.material.uniforms.op.value > .001; };
        const rise = eo(cl((t - tPanel) / .7));
        P1.material.uniforms.glow.value = 1 + 2.2 * env(t, tMiss, tMiss + .7, .1, .4) * (.5 + .5 * Math.sin((t - tMiss) * 18));
        showP(P1, tPanel, tNoise + .1, 2 + 7 * rise); P1.material.uniforms.sw.value = eio(cl((t - tGuess + .2) / 1.4));
        showP(P2, tNoise, tMulti + .1); P2.material.uniforms.sw.value = eio(cl((t - tDen) / 1.0)); P2.material.uniforms.edge.value = env(t, tSharp, tMulti, .15, .5) * (1 + Math.sin((t - tSharp) * 12)) * .5;
        const fan = eo(cl((t - tMulti) / .6)), mg = eio(cl((t - tMerge) / 1.0));
        [[Pd, -1], [Pm, 0], [Pb, 1]].forEach(([P, k]) => { const f = fan * (1 - mg); showP(P, tMulti - .05, tMerge + 1.0, 9 - k * 3.6 * f, -2 + k * 3 * f, 2 + k * 2.2 * f); P.material.uniforms.glow.value = 1; });
        showP(Ph, tMerge + .7, tJpg + .9); Ph.material.uniforms.glow.value = 1 + 1.5 * env(t, tHDR, tHDR + .8, .1, .5);
        // JPEG: the HDR panel pixelates into blocks, a tile forms and dives into memory
        Ph.material.uniforms.pix.value = t > tJpg ? 40 - 34 * eo(cl((t - tJpg) / .8)) : 0;
        jpg.visible = t > tJtile - .2 && t < J4 + .2; const jq = eio(cl((t - tSave + .2) / .8));
        jpg.position.set(2, lerp(9, 1.6, jq), lerp(-2, 13.5, jq)); jpg.rotation.set(-PI / 2 * (1 - jq) + .3 * (1 - jq), (t - tJtile) * .6 * (1 - jq), 0);
        jpg.scale.setScalar(eo(cl((t - tJtile + .2) / .4)) * (1 - .6 * jq));
      }
    });
    // ================================================================== COVER (frames 0–14, §10.0): the phone's camera bump, big,
    // dramatic rim light, title in the lower-centre; the camera then flows on into camA1 (no cut). NOT render-tested (v1.3).
    VXC.cover({ title: 'داخل دوربین گوشی چه خبره؟', shot: { p: [7, 6.6, 22], l: [-.6, 3.8, 0], fov: 32 }, push: .05, move: 1.0, hero: phone,
      light: { key: 1.3, rim: 2.0, env: .8, bg: .45 } });
  }
};
