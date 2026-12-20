/* Gerçekçi 3D helikopter: kesitlerden örülmüş gövde, cam kokpit, iki rotor, kızaklar. */
const $ = (id) => document.getElementById(id);
const renk = (h) => new THREE.Color(h).convertSRGBToLinear();
const kis = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const karistir = (a, b, p) => a + (b - a) * p;

function tuvalDokusu(g, y, ciz) {
  const c = document.createElement("canvas"); c.width = g; c.height = y;
  ciz(c.getContext("2d"), g, y);
  const d = new THREE.CanvasTexture(c); d.encoding = THREE.sRGBEncoding; d.anisotropy = 8;
  return d;
}

/* kesit listesi: [z, yarı genişlik, yarı yükseklik, merkez y, köşelilik] */
function govdeKalibi(K) {
  const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  const ornek = (s) => {
    const i = Math.min(K.length - 2, Math.floor(s)), t = s - i;
    const al = (k) => cr(K[Math.max(0, i - 1)][k], K[i][k], K[i + 1][k], K[Math.min(K.length - 1, i + 2)][k], t);
    return { z: al(0), w: Math.max(.002, al(1)), h: Math.max(.002, al(2)), y: al(3), n: al(4) };
  };
  const nokta = (s, a, b = 1) => {
    const c = ornek(s), ca = Math.cos(a), sa = Math.sin(a), u = 2 / c.n;
    return new THREE.Vector3(c.w * Math.sign(ca) * Math.pow(Math.abs(ca), u) * b, c.y + c.h * Math.sign(sa) * Math.pow(Math.abs(sa), u) * b, c.z);
  };
  const sBul = (z) => { let a = 0, b = K.length - 1; for (let i = 0; i < 30; i++) { const o = (a + b) / 2; if (ornek(o).z < z) a = o; else b = o; } return a; };
  function yama(z0, z1, a0, a1, b, mat, ns = 80, na = 64) {
    const s0 = sBul(z0), s1 = sBul(z1), v = [], uv = [], ind = [];
    for (let i = 0; i <= ns; i++) for (let j = 0; j <= na; j++) { const p = nokta(karistir(s0, s1, i / ns), karistir(a0, a1, j / na), b); v.push(p.x, p.y, p.z); uv.push(j / na, i / ns); }
    for (let i = 0; i < ns; i++) for (let j = 0; j < na; j++) { const k = i * (na + 1) + j, l = k + na + 1; ind.push(k, k + 1, l, l, k + 1, l + 1); }
    const g = new THREE.BufferGeometry(); g.setIndex(ind);
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    if (a1 - a0 > 6.2) { const n = g.attributes.normal; for (let i = 0; i <= ns; i++) { const k = i * (na + 1), l = k + na; const t = new THREE.Vector3(n.getX(k) + n.getX(l), n.getY(k) + n.getY(l), n.getZ(k) + n.getZ(l)).normalize(); n.setXYZ(k, t.x, t.y, t.z); n.setXYZ(l, t.x, t.y, t.z); } }
    return new THREE.Mesh(g, mat);
  }
  const cizgi = (noktalar, kalinlik, mat) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(noktalar), 60, kalinlik, 10), mat);
  const boyunca = (z0, z1, a, b) => { const s0 = sBul(z0), s1 = sBul(z1); return Array.from({ length: 30 }, (_, i) => nokta(karistir(s0, s1, i / 29), a, b)); };
  const cevre = (z, a0, a1, b) => { const s = sBul(z); return Array.from({ length: 36 }, (_, i) => nokta(s, karistir(a0, a1, i / 35), b)); };
  return { yama, cizgi, boyunca, cevre };
}

function helikopterYap(secim) {
  const grup = new THREE.Group();
  const boya = (h, ek = {}) => new THREE.MeshPhysicalMaterial(Object.assign({ color: renk(h), roughness: .34, metalness: .5, clearcoat: 1, clearcoatRoughness: .1, side: THREE.DoubleSide }, ek));
  const ana = boya(secim === "siyah" ? "#15171b" : "#1d4030"), koyu = boya(secim === "siyah" ? "#090a0d" : "#0f241b", { roughness: .45 });
  const cam = boya("#16303f", { metalness: .95, roughness: .03 }), metal = boya("#8d969f", { metalness: 1, roughness: .28 });
  const siyah = boya("#0b0c0f", { roughness: .55, clearcoat: .3 }), altin = boya("#d6a43c", { metalness: .9, roughness: .25 });
  const sari = boya("#f2c230", { metalness: .2 });
  const isikMat = (h, s) => new THREE.MeshBasicMaterial({ color: new THREE.Color(h).multiplyScalar(s) });
  const ekle = (geo, m, x = 0, y = 0, z = 0, e = grup) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); e.add(o); return o; };
  const PI = Math.PI;

  /* gövde ve kuyruk kirişi */
  const G = govdeKalibi([[-5.95, .02, .02, .62, 2], [-5.6, .13, .16, .61, 2], [-4.3, .19, .22, .55, 2], [-2.8, .27, .3, .46, 2], [-2.1, .46, .5, .33, 2.2], [-1.45, .8, .8, .17, 2.5], [-.65, .98, .97, .08, 2.7], [.45, 1.02, 1.02, .08, 2.7], [1.45, .97, .94, .04, 2.5], [2.15, .84, .77, -.04, 2.3], [2.7, .6, .53, -.12, 2.15], [3.0, .34, .29, -.18, 2], [3.12, .02, .02, -.2, 2]]);
  grup.add(G.yama(-5.95, 3.12, -PI / 2, PI * 1.5, 1, ana, 160, 96));
  grup.add(G.yama(-1.9, 2.9, -PI / 2 - .75, -PI / 2 + .75, 1.006, koyu)); // karın
  // ön cam ve çerçeveleri
  grup.add(G.yama(1.08, 3.02, -.08, PI + .08, 1.012, cam));
  for (const a of [PI / 2, PI / 2 - .055, PI / 2 + .055]) grup.add(G.cizgi(G.boyunca(1.08, 3.02, a, 1.02), a === PI / 2 ? .035 : .014, ana));
  for (const a of [-.08, PI + .08]) grup.add(G.cizgi(G.boyunca(1.08, 3.02, a, 1.018), .035, ana));
  grup.add(G.cizgi(G.cevre(1.08, -.08, PI + .08, 1.018), .04, ana));
  grup.add(G.cizgi(G.cevre(2.12, -.08, PI + .08, 1.02), .028, ana));
  // alt burun camları
  for (const [a0, a1] of [[-.72, -.28], [PI + .28, PI + .72]]) grup.add(G.yama(2.1, 2.85, a0, a1, 1.014, cam, 30, 20));
  // yan kapı camları ve kapı çizgileri
  for (const ayna of [false, true]) {
    const cevir = (a) => ayna ? PI - a : a;
    for (const [z0, z1] of [[-1.12, -.28], [-.14, .86]]) {
      const [a0, a1] = [cevir(.06), cevir(.66)].sort((x, y) => x - y);
      grup.add(G.yama(z0, z1, a0, a1, 1.012, cam, 30, 24));
      for (const a of [a0, a1]) grup.add(G.cizgi(G.boyunca(z0, z1, a, 1.016), .022, siyah));
      for (const z of [z0, z1]) grup.add(G.cizgi(G.cevre(z, a0, a1, 1.016), .022, siyah));
    }
    for (const z of [-1.22, -.21, .96]) grup.add(G.cizgi(G.cevre(z, cevir(-.8), cevir(.78), 1.008), .011, siyah));
    grup.add(G.cizgi(G.boyunca(-5.4, 2.75, cevir(-.25), 1.012), .018, altin));
    grup.add(G.cizgi(G.boyunca(-5.4, 2.75, cevir(-.34), 1.012), .007, altin));
  }

  /* motor kaportası, hava girişleri, egzoz */
  const M = govdeKalibi([[-2.35, .03, .03, .78, 2], [-1.8, .4, .27, .92, 2.4], [-1.0, .66, .43, 1.08, 2.8], [0, .68, .47, 1.1, 2.8], [.65, .6, .42, 1.04, 2.6], [1.1, .36, .22, .94, 2.3], [1.3, .02, .02, .87, 2]]);
  grup.add(M.yama(-2.35, 1.3, -PI / 2, PI * 1.5, 1, ana, 80, 64));
  for (const yon of [1, -1]) {
    const giris = ekle(new THREE.SphereGeometry(.22, 24, 16), siyah, yon * .5, 1.14, .66); giris.scale.set(.75, .8, 1.25);
    const e = ekle(new THREE.CylinderGeometry(.17, .15, .62, 24, 1, true), metal, yon * .47, 1.14, -1.68); e.rotation.set(PI / 2 - .12, 0, yon * -.24);
    ekle(new THREE.CircleGeometry(.14, 24), siyah, yon * .54, 1.12, -1.9).rotation.y = PI;
    for (let i = 0; i < 5; i++) ekle(new THREE.BoxGeometry(.025, .26, .055), siyah, yon * .675, 1.08, -.72 + i * .14);
  }

  /* ana rotor */
  ekle(new THREE.CylinderGeometry(.13, .19, .62, 24), metal, 0, 1.75, -.12);
  const rotorYuva = new THREE.Group(); rotorYuva.position.set(0, 2.08, -.12); grup.add(rotorYuva);
  const rotor = new THREE.Group(); rotorYuva.add(rotor);
  ekle(new THREE.CylinderGeometry(.27, .27, .17, 32), siyah, 0, 0, 0, rotor);
  ekle(new THREE.SphereGeometry(.17, 24, 12, 0, PI * 2, 0, PI / 2), metal, 0, .08, 0, rotor);
  const pal = new THREE.BoxGeometry(5.45, .036, .3); pal.translate(3.05, 0, 0);
  const ucG = new THREE.BoxGeometry(.34, .042, .306); ucG.translate(5.95, 0, 0);
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      const k = new THREE.Group(); k.rotation.y = i * PI / 2 + j * .085; rotor.add(k);
      const soluk = (m) => { if (!j) return m; const c = m.clone(); c.transparent = true; c.opacity = .26 / j; c.depthWrite = false; return c; };
      ekle(pal, soluk(siyah), 0, 0, 0, k); ekle(ucG, soluk(sari), 0, 0, 0, k);
      if (!j) ekle(new THREE.BoxGeometry(.55, .09, .13), metal, .42, 0, 0, k);
    }
  }
  const diskDoku = (halka) => tuvalDokusu(512, 512, (x) => {
    const r = x.createRadialGradient(256, 256, 20, 256, 256, 255);
    r.addColorStop(0, "rgba(20,24,30,0)"); r.addColorStop(.12, "rgba(20,24,30,.13)"); r.addColorStop(.9, "rgba(20,24,30,.1)"); r.addColorStop(.935, `rgba(${halka},.3)`); r.addColorStop(.975, `rgba(${halka},.05)`); r.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = r; x.fillRect(0, 0, 512, 512);
  });
  const diskMat = new THREE.MeshBasicMaterial({ map: diskDoku("242,194,48"), transparent: true, depthWrite: false, side: THREE.DoubleSide });
  ekle(new THREE.CircleGeometry(6.2, 96), diskMat, 0, -.01, 0, rotorYuva).rotation.x = -PI / 2;

  /* kuyruk: dikey ve yatay yüzeyler, kuyruk rotoru */
  const s = new THREE.Shape(); s.moveTo(-5.05, .62); s.lineTo(-5.72, 2.05); s.lineTo(-6.18, 2.05); s.lineTo(-5.98, .62); s.lineTo(-6.0, -.14); s.lineTo(-5.62, -.1); s.lineTo(-5.28, .45); s.closePath();
  const fin = new THREE.ExtrudeGeometry(s, { depth: .07, bevelEnabled: true, bevelThickness: .03, bevelSize: .025, bevelSegments: 3 }); fin.rotateY(-PI / 2);
  ekle(fin, ana, .035, 0, 0);
  ekle(new THREE.BoxGeometry(2.55, .06, .42), ana, 0, .54, -4.4);
  for (const yon of [1, -1]) {
    ekle(new THREE.BoxGeometry(.06, .66, .38), koyu, yon * 1.28, .58, -4.42).rotation.x = -.2;
    ekle(new THREE.SphereGeometry(.055, 16, 12), isikMat(yon > 0 ? "#2dff7e" : "#ff2438", 2.2), yon * 1.33, .55, -4.28);
  }
  const kr = new THREE.Group(); kr.position.set(.27, 1.12, -5.7); grup.add(kr);
  ekle(new THREE.CylinderGeometry(.09, .09, .22, 16), metal, -.06, 0, 0, kr).rotation.z = PI / 2;
  const krDon = new THREE.Group(); krDon.position.x = .08; kr.add(krDon);
  for (let i = 0; i < 4; i++) { const k = new THREE.Group(); k.rotation.x = i * PI / 2; krDon.add(k); ekle(new THREE.BoxGeometry(.025, .86, .13), siyah, 0, .47, 0, k); ekle(new THREE.BoxGeometry(.03, .14, .135), sari, 0, .83, 0, k); }
  ekle(new THREE.CircleGeometry(.95, 48), new THREE.MeshBasicMaterial({ map: diskDoku("242,194,48"), transparent: true, depthWrite: false, side: THREE.DoubleSide }), .09, 0, 0, kr).rotation.y = PI / 2;

  /* iniş kızakları */
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  for (const x of [1.02, -1.02]) {
    grup.add(G.cizgi([v(x, -1.42, -1.65), v(x, -1.5, -1.25), v(x, -1.5, .3), v(x, -1.5, 1.65), v(x, -1.43, 2.15), v(x, -1.17, 2.5)], .08, siyah));
  }
  for (const z of [1.12, -.72]) grup.add(G.cizgi([v(-1.02, -1.49, z), v(-.87, -1.08, z), v(-.45, -.84, z), v(0, -.82, z), v(.45, -.84, z), v(.87, -1.08, z), v(1.02, -1.49, z)], .068, siyah));

  /* ayrıntılar: anten, kamera küresi, ışıklar */
  ekle(new THREE.CylinderGeometry(.015, .02, .55, 8), siyah, 0, 1.0, -2.55).rotation.x = -.5;
  ekle(new THREE.SphereGeometry(.24, 32, 24), siyah, 0, -.82, 2.2);
  ekle(new THREE.CircleGeometry(.09, 24), cam, 0, -.85, 2.442);
  ekle(new THREE.SphereGeometry(.105, 20, 16), isikMat("#fff6dc", 3), .52, -.76, 1.98);
  const parlama = tuvalDokusu(256, 256, (x) => {
    const r = x.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.12, "rgba(255,244,214,.75)"); r.addColorStop(.45, "rgba(255,225,170,.12)"); r.addColorStop(1, "rgba(255,225,170,0)");
    x.fillStyle = r; x.fillRect(0, 0, 256, 256);
    const c = x.createLinearGradient(0, 0, 256, 0); c.addColorStop(0, "rgba(255,255,255,0)"); c.addColorStop(.5, "rgba(255,255,255,.9)"); c.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = c; x.fillRect(0, 126, 256, 4);
  });
  const far = new THREE.Sprite(new THREE.SpriteMaterial({ map: parlama, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  far.position.set(.52, -.76, 2.14); grup.add(far);
  const cakar = ekle(new THREE.SphereGeometry(.075, 16, 12), isikMat("#ffffff", 3), 0, 2.12, -5.95);
  const fener = ekle(new THREE.SphereGeometry(.09, 16, 12), isikMat("#ff1f2e", 3), 0, 1.56, -1.35);

  const dis = new THREE.Group(); grup.position.z = 1.15; dis.add(grup);
  let t = 0;
  const heli = {
    grup: dis, farGucu: .25,
    guncelle(dt) {
      t += dt;
      rotor.rotation.y -= dt * 23; krDon.rotation.x += dt * 41;
      cakar.visible = t % 1.2 < .07; fener.visible = t % .9 < .18;
      far.scale.setScalar(.3 + heli.farGucu * 1.9); far.material.opacity = kis(.35 + heli.farGucu * .6);
    }
  };
  return heli;
}
