const A = window.AYARLAR;
const parametre = new URLSearchParams(location.search);
if (!window.THREE) { $("hata").hidden = false; throw new Error("three.js yüklenemedi"); }
const SAYFA = [...document.querySelectorAll(".sayfa")];
function metinYaz(m) { $("tUst").textContent = m.baslik; $("tDev").textContent = m.baslikDev; m.mektup.forEach((y, i) => { SAYFA[i].firstElementChild.textContent = y; }); }
if (!A.kilit) metinYaz(A); // yüklenen sürümde metin şifreli gelir, doğru şifreyle açılır

(() => { // kâğıdın yan kenarları hafif yırtık: her kenar küçük çentiklerle kırpılır
  let h = 7; const z = () => (h = (h * 16807) % 2147483647) / 2147483647, kenar = (n) => { const d = []; for (let y = 0; y < 100; y += 1.4 + z() * 5) { const g = z(), c = g > .86 ? 1.5 + z() * .9 : g * .7; d.push([c, y], [c, Math.min(100, y + .9 + z() * 3)]); } return d; };
  const sol = kenar(), sag = kenar().map(([x, y]) => [100 - x, y]).reverse(); $("kagit").style.clipPath = `polygon(${[[0, 0], ...sol, [0, 100], [100, 100], ...sag, [100, 0]].map(([x, y]) => x.toFixed(2) + "% " + y.toFixed(2) + "%").join(",")})`;
})();

const kadraj = $("kadraj");
let cizici; try { cizici = new THREE.WebGLRenderer({ canvas: $("uc"), alpha: true, antialias: true }); } catch (e) { $("hata").hidden = false; throw e; }
cizici.outputEncoding = THREE.sRGBEncoding;
// grafik bağlamı düşerse (uygulama arka plana atılıp dönünce olabilir) sayfa kendini toparlar
for (const id of ["uc", "gok"]) { $(id).addEventListener("webglcontextlost", (e) => e.preventDefault()); $(id).addEventListener("webglcontextrestored", () => location.reload()); }
const dunya = new THREE.Scene();
const kamera = new THREE.PerspectiveCamera(35, 1, .1, 900); kamera.position.z = 10;
(() => { // boyada ve camlarda mavi gökyüzü yansısın
  const s = new THREE.Scene(), k = new THREE.SphereGeometry(50, 64, 32), p = k.attributes.position, c = [], r = new THREE.Color();
  const ust = renk("#1f5fb8"), ufuk = renk("#e4f1ff"), alt = renk("#7f97b8");
  for (let i = 0; i < p.count; i++) { const h = p.getY(i) / 50; r.copy(ufuk).lerp(h > 0 ? ust : alt, Math.min(1, Math.abs(h) * 2.1)); c.push(r.r, r.g, r.b); }
  k.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
  s.add(new THREE.Mesh(k, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  for (const [x, y, z, g, yk, siddet] of [[18, 24, 14, 10, 10, 9], [-24, 12, 6, 5, 22, 3], [0, 26, -8, 34, 6, 3], [14, 3, -28, 20, 5, 3]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(g, yk), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffffff").multiplyScalar(siddet), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  }
  dunya.environment = new THREE.PMREMGenerator(cizici).fromScene(s, .015).texture;
})();
dunya.add(new THREE.HemisphereLight(0xbfdcff, 0x8fa6c8, .45));
const gunes = new THREE.DirectionalLight(0xfff3df, 1.5); gunes.position.set(7, 11, 8); dunya.add(gunes);
const kenar = new THREE.DirectionalLight(0xa8d0ff, .9); kenar.position.set(-9, 2, -6); dunya.add(kenar);

const heli = helikopterYap(A.renk); dunya.add(heli.grup);
const ates = parcacikSistemi(dunya, 4800, THREE.AdditiveBlending);

let W = 0, H = 0, gokSay = 0;
const ust = $("ust").getContext("2d");
// yazıyı çerçeve genişliğinin belli bir oranına sığdır (pencereye göre değil)
function sigdir(el, oran, maks) { el.style.fontSize = "100px"; const w = el.offsetWidth || 1; el.style.fontSize = Math.min(maks, 100 * W * oran / w) + "px"; }
// Kalite basamakları: telefon kasarsa kendiliğinden bir alt basamağa iner (pr: çizim netliği, gok: gökyüzü çözünürlüğü, atla: gökyüzü kaç karede bir çizilir)
const KAL = [{ pr: 2.6, gok: 1.45, gk: 900000, atla: 1 }, { pr: 1.9, gok: .9, atla: 1 }, { pr: 1.5, gok: .7, atla: 1 }, { pr: 1.25, gok: .55, atla: 2 }, { pr: 1.05, gok: .42, atla: 2 }];
let kalite = 0; // herkes en yüksek kaliteyle başlar; yetişemeyen telefon kilit/kalp ekranındaki provada iner
function boyutla() {
  const K = KAL[kalite];
  W = kadraj.clientWidth; H = kadraj.clientHeight; const o = Math.min(devicePixelRatio || 1, K.pr);
  kadraj.style.setProperty("--u", (W / 100) + "px");
  kadraj.classList.toggle("hafif", kalite >= 2);
  cizici.setPixelRatio(o); cizici.setSize(W, H, false); kamera.aspect = W / H; kamera.updateProjectionMatrix();
  const sk = Math.min(K.gok, Math.sqrt((K.gk || 520000) / (W * H)));
  $("gok").width = Math.round(W * sk); $("gok").height = Math.round(H * sk);
  const o2 = Math.min(o, kalite ? 1.25 : 1.75); // üst katman (ışık, çizgiler) yumuşak olduğu için düşük çözünürlük yeter
  $("ust").width = W * o2; $("ust").height = H * o2; ust.setTransform(o2, 0, 0, o2, 0, 0);
  ates.mat.uniforms.uOlcek.value = H * o / (2 * Math.tan(kamera.fov * Math.PI / 360));
  sigdir($("tDev"), .84, 170);
  mektupOlc();
  gokSay = -1; // boyut değişince gökyüzü bir sonraki karede mutlaka yeniden çizilsin (siyah kare kalmasın)
}
const PI = Math.PI, tanF = Math.tan(35 * PI / 360);
let rz = 0; addEventListener("resize", () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(boyutla); });
document.fonts?.load('900 100px "Saira Condensed"', "İYİ KDOĞUNAŞKLM").then(boyutla).catch(() => {});
document.fonts?.ready.then(boyutla);
document.fonts?.load('italic 40px "STIX Two Text"', "ŞşĞğİıÜÖÇabc").then(() => mektupOlc()).catch(() => {});

const asp = () => Math.min(kamera.aspect, .7);
const yariY = (d) => d * tanF, yariG = (d) => d * tanF * asp();
const yer = (nx, ny, d) => new THREE.Vector3(nx * yariG(d), ny * yariY(d), 10 - d);
const uzaklik = (g, oran) => g / (2 * tanF * asp() * oran);
const yumusak = (p) => p * p * (3 - 2 * p);
const durus = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, "YXZ"));
const egri = (n) => new THREE.CatmullRomCurve3(n.map((k) => yer(...k)), false, "centripetal");
const yakin = () => uzaklik(2.3, .66) + 4.1;   // burun buruna mesafe
const boydan = () => uzaklik(10.2, .95);        // helikopterin tamamı görünen mesafe
function koy(k, q) { heli.grup.position.copy(k); heli.grup.quaternion.copy(q); }
let gdt = 0;
// helikopter gibi uç: gittiği yöne döner, hızlanırken burnunu eğer, virajda yatar
function yolda(c, p, egim, ilk) {
  const k = c.getPoint(kis(p)), t = c.getTangent(kis(p, .002, .998)), i = c.getTangent(kis(p + .07, .002, .998));
  const yaw = Math.atan2(t.x, t.z), fark = Math.atan2(Math.sin(Math.atan2(i.x, i.z) - yaw), Math.cos(Math.atan2(i.x, i.z) - yaw));
  const q = durus(egim - Math.atan2(t.y, Math.hypot(t.x, t.z)) * .4, yaw, kis(-fark * 1.7, -.65, .65));
  heli.grup.position.copy(k);
  if (ilk) heli.grup.quaternion.copy(q); else heli.grup.quaternion.slerp(q, 1 - Math.exp(-14 * gdt));
}

/* ---------- efektler ---------- */
let dalgalar = [], fisekSay = 0, sarsinti = 0;
const isaret = { x: 0, y: 0, hx: 0, hy: 0 };
addEventListener("pointermove", (e) => { const r = kadraj.getBoundingClientRect(); isaret.x = kis((e.clientX - r.left) / W * 2 - 1, -1, 1); isaret.y = kis((e.clientY - r.top) / H * 2 - 1, -1, 1); });
const bak = () => heli.grup.quaternion.multiply(durus(isaret.hy * .06, isaret.hx * .3, 0)); // asılı dururken parmağını takip eder
function tetikle(id, s) { const e = $(id); e.classList.remove(s); void e.offsetWidth; e.classList.add(s); }
function titret(d) { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(d); }
function vur(y = .5, ses = "patlama") { tetikle("flas", "cak"); tetikle("sahne", "sars"); dalgalar.push({ x: W / 2, y: H * y, t: 0 }); Ses[ses](); titret([100, 40, 180]); }
// havai fişek: parlak çakma, iki renkli küre, altın söğüt saçakları ve sönerken simli pırıltı
const TONLAR = [["#ffd45a", "#fff6d6"], ["#ffb23e", "#ff5a5f"], ["#7fd0ff", "#ffffff"], ["#ff7aa8", "#ffe08a"], ["#ffe08a", "#8fb4ff"]];
let parlamalar = [], roketler = [];
const ekranda = (p) => { const v = p.clone().project(kamera); return [(v.x * .5 + .5) * W, (.5 - v.y * .5) * H]; };
function havaiFisek(p, adet = 130, guc = 11, uzak = false) {
  const [r1, r2] = TONLAR[Math.random() * TONLAR.length | 0], az = kalite >= 3 ? .65 : kalite === 2 ? .85 : 1, b = (10 - p.z) / 70, n = adet * az | 0, [x, y] = ekranda(p);
  for (let i = 0; i < n; i++) { const ic = i % 3 === 0; ates.ekle(p, rastgeleYon().multiplyScalar(guc * (ic ? .5 : .92 + Math.random() * .16)), ic ? r2 : r1, (.34 + Math.random() * .22) * b, 1.5 + Math.random() * .9, { cekim: 2.6, surtunme: .945, par: 16 + Math.random() * 14 }); }
  for (let i = 0; i < n * .3; i++) ates.ekle(p, rastgeleYon().multiplyScalar(guc * (.55 + Math.random() * .75)), "#ffdf8a", (.2 + Math.random() * .16) * b, 2.3 + Math.random() * 1.1, { cekim: 3.8, surtunme: .955, par: 24 + Math.random() * 20 }); // altın söğüt
  ates.ekle(p, new THREE.Vector3(), "#ffffff", 7 * b, .22, { buyume: 14 * b }); // ilk çakma
  parlamalar.push({ x, y, t: 0, g: Math.min(1, guc / 13), c: r1 });
  Ses.fisek(uzak);
}
// önce göğe tırmanan kıvılcım, sonra patlama
function roket(p, adet, guc) { const a = p.clone(); a.y -= yariY(10 - p.z) * .9; a.x += (Math.random() - .5) * 5; roketler.push({ a, p, t: 0, s: .62 + Math.random() * .12, adet, guc }); }
function roketler_(dt) {
  roketler = roketler.filter((r) => {
    r.t += dt; const q = kis(r.t / r.s), k = r.a.clone().lerp(r.p, 1 - Math.pow(1 - q, 1.7)), b = (10 - r.p.z) / 70;
    for (let i = 0; i < 3; i++) ates.ekle(k, new THREE.Vector3((Math.random() - .5) * 1.6, -2 - Math.random() * 3, 0), i ? "#ffcf70" : "#ffffff", (i ? .22 : .42) * b, .25 + Math.random() * .35, { par: 30 });
    if (q >= 1) havaiFisek(r.p, r.adet, r.guc, true); return q < 1;
  });
}
function gosteri(dt, ara, roketli) { if ((fisekSay -= dt) <= 0) { fisekSay = ara * (.6 + Math.random()); const p = yer((Math.random() - .5) * 1.7, .05 + Math.random() * .7, 68 + Math.random() * 24); roketli ? roket(p, 230, 16) : havaiFisek(p, 120, 13, true); } }
function gunesParlama(k) { // lens parlaması: gökyüzündeki güneşten ekranın ortasına doğru
  const sx = W / 2 + .19 * H, sy = H / 2 - .4 * H, cx = W / 2, cy = H / 2; if (k < .02) return;
  ust.save(); ust.globalCompositeOperation = "lighter";
  const g = ust.createRadialGradient(sx, sy, 0, sx, sy, H * .3); g.addColorStop(0, `rgba(255,236,190,${.36 * k})`); g.addColorStop(.25, `rgba(255,200,140,${.13 * k})`); g.addColorStop(1, "rgba(255,200,140,0)");
  ust.fillStyle = g; ust.fillRect(sx - H * .3, sy - H * .3, H * .6, H * .6);
  for (const [p, r, a, c] of [[.35, .07, .1, "255,170,90"], [.62, .045, .09, "120,170,255"], [.92, .11, .06, "255,120,120"], [1.25, .035, .09, "255,230,170"]]) {
    const x = sx + (cx - sx) * p, y = sy + (cy - sy) * p, rr = H * r, gg = ust.createRadialGradient(x, y, rr * .2, x, y, rr);
    gg.addColorStop(0, `rgba(${c},${a * k})`); gg.addColorStop(1, `rgba(${c},0)`); ust.fillStyle = gg; ust.beginPath(); ust.arc(x, y, rr, 0, 7); ust.fill();
  }
  ust.restore();
}
function ustCiz(dt, h, ruzgar, yatay) {
  ust.clearRect(0, 0, W, H); ust.lineCap = "round"; gunesParlama(Math.max(0, 1 - koyu * 2.4) * (ad === "bekle0" ? 0 : 1));
  if (h > .03) for (let i = 0; i < 40 * h; i++) { const a = Math.random() * 6.283, r = H * (.25 + Math.random() * .33), u = 40 + Math.random() * 200 * h; ust.strokeStyle = `rgba(255,255,255,${.1 + Math.random() * .4 * Math.min(1, h)})`; ust.lineWidth = .5 + Math.random() * 1.6; ust.beginPath(); ust.moveTo(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r); ust.lineTo(W / 2 + Math.cos(a) * (r + u), H / 2 + Math.sin(a) * (r + u)); ust.stroke(); }
  if (yatay > .04) for (let i = 0; i < 46 * yatay; i++) { const y = Math.random() * H, u = 140 + Math.random() * 520 * yatay, x = Math.random() * W * 1.3 - W * .15; ust.strokeStyle = `rgba(255,255,255,${.1 + Math.random() * .42 * yatay})`; ust.lineWidth = .6 + Math.random() * 2.2; ust.beginPath(); ust.moveTo(x, y); ust.lineTo(x + u, y); ust.stroke(); }
  if (ruzgar > .03) for (let i = 0; i < 16 * ruzgar; i++) { const yon = Math.random() < .5 ? -1 : 1, x = W / 2 + yon * W * (.12 + Math.random() * .35), y = H * (.5 + Math.random() * .4), u = 30 + Math.random() * 90; ust.strokeStyle = `rgba(255,255,255,${Math.random() * .3 * ruzgar})`; ust.lineWidth = 1 + Math.random() * 2; ust.beginPath(); ust.moveTo(x, y); ust.quadraticCurveTo(x + yon * u * .5, y + u * .45, x + yon * u * 1.3, y + u * .5); ust.stroke(); }
  parlamalar = parlamalar.filter((p) => (p.t += dt) < .5); // patlamanın göğe vuran ışığı
  if (parlamalar.length) { ust.save(); ust.globalCompositeOperation = "lighter"; for (const p of parlamalar) { const k = Math.pow(1 - p.t / .5, 2) * p.g, r = H * (.16 + p.t * .25), g = ust.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); g.addColorStop(0, "#ffffff"); g.addColorStop(.12, p.c); g.addColorStop(1, p.c + "00"); ust.globalAlpha = k * .6; ust.fillStyle = g; ust.fillRect(p.x - r, p.y - r, r * 2, r * 2); } ust.restore(); }
  dalgalar = dalgalar.filter((d) => (d.t += dt) < .9);
  for (const d of dalgalar) { const p = d.t / .9; ust.strokeStyle = `rgba(255,255,255,${(1 - p) * .9})`; ust.lineWidth = 18 * (1 - p) + 1; ust.beginPath(); ust.arc(d.x, d.y, (1 - Math.pow(1 - p, 3)) * H * .85, 0, 6.283); ust.stroke(); }
}

/* ---------- mektup: üst rulo sabit, alt rulo aşağı yuvarlandıkça yaprak açılır ---------- */
const M = { sayfa: 0, asama: "yok", t: 0, ac: 0, boy: [0, 0], r: 0, ust: 0, hy: -.33, hd: 1.1 };
function mektupOlc() { // sayfa boylarını ve yazı boyutlarını ekrana göre ayarla
  const u = W / 100, m = $("mektup"), dugme = Math.max(48, u * 14) + u * 6;
  M.r = u * 14; M.ust = u * 4; const pay = M.r + u * 10.5;
  const enCok = m.offsetHeight - M.ust - M.r - u * 4.6 - dugme - u * 2; // alt ruloya, süse ve düğmeye yer bırak
  const p = SAYFA.map((x) => x.firstElementChild); let a = 3.4, b = 6; // iki sayfa da aynı boyutta: uzun olanın sığdığı en büyük yazı
  for (let k = 0; k < 10; k++) { const f = (a + b) / 2; p.forEach((e) => e.style.fontSize = f * u + "px"); if (Math.max(...p.map((e) => e.offsetHeight)) + pay <= enCok) a = f; else b = f; }
  p.forEach((e, i) => { e.style.fontSize = a * u + "px"; M.boy[i] = Math.min(enCok, e.offsetHeight + pay); });
  M.enCok = enCok; mektupCiz();
}
function mektupCiz() {
  const h = M.boy[M.sayfa], kapali = M.r * .92, y = kapali + (h - kapali) * M.ac, anahtar = M.sayfa + ":" + y.toFixed(1);
  if (anahtar === M.cizilen) return; M.cizilen = anahtar;
  $("yaprak").style.height = h + "px"; $("yaprak").style.clipPath = `inset(0 0 ${Math.max(0, h - y)}px 0)`;
  $("ruloAlt").style.transform = `translateY(${y}px) scaleY(${1.08 - M.ac * .08})`; // sarılıyken biraz daha kalın
  $("ruloAlt").style.setProperty("--don", y * .9 + "px"); $("ruloUst").style.setProperty("--don", -y * .9 + "px");
}
function sayfaAc(i) {
  M.sayfa = i; M.asama = "ac"; M.t = 0; M.ac = 0; SAYFA.forEach((s, k) => s.classList.toggle("acik", k === i)); SAYFA[i].scrollTop = 0;
  $("ileri").classList.toggle("son", i === SAYFA.length - 1); $("ileri").setAttribute("aria-label", i === SAYFA.length - 1 ? "Mektubu kapat" : "Sonraki sayfa");
  Ses.kagit(true, 1);
}

/* ================= SAHNELER ================= */
const SIRA = ["sayim", "gelis", "siyir", "hucum", "burun", "tur", "kalp", "patla", "zafer", "mesaj", "final"];
const KLIP_T = .3, KLIP_V = [.06, .68, 1.22, 1.58, 2.12, 2.5]; // özel sesin başlama anı ve vuruşları (sn)
let ad = "bekle0", t = 0, toplam = 0, olay = {}, yolC = null, koyu = 0, koyuH = 0, yol = 0, kilit = 0, sonMb = 0, sonCubuk = "";
const bir = (a, k, is) => { if (k && !olay[a]) { olay[a] = 1; is(); } };
function gec(y) { ad = y; t = 0; olay = { bas: heli.grup.position.clone(), q: heli.grup.quaternion.clone() }; SAHNE[ad].gir?.(); }
const ilkKare = () => { const i = !olay.ilk; olay.ilk = 1; return i; };

const SAHNE = {
  // açılış: helikopter ekranda görünmeden tam boy çizilir; telefon en yüksek kaliteyi kaldırıyor mu burada anlaşılır
  bekle0: {
    gir() { heli.grup.visible = true; $("uc").style.opacity = 0; },
    kare() { koy(yer(0, -.08, yakin() + 1), durus(0, .6 + Math.sin(t) * .3, 0)); return { bulut: .35, km: 0, m: 0 }; }
  },

  // 3-2-1: temiz, tek tempoda; motor yavaşça uyanır
  sayim: {
    sure: 3.1, sonra: "gelis",
    gir() { heli.grup.visible = false; $("uc").style.opacity = ""; $("hud").classList.add("acik"); $("sayim").classList.add("acik"); },
    kare() {
      const i = Math.floor((t - .25) / .9);
      if (t >= .25 && i >= 0 && i < 3) bir("s" + i, true, () => {
        $("sNo").textContent = 3 - i; const h = $("sHal"); h.classList.remove("tik"); void h.offsetWidth; h.classList.add("tik");
        Ses.sayimTik(i === 2);
      });
      bir("son", t > 2.95, () => $("sayim").classList.remove("acik"));
      Ses.motor(.02 + kis(t / 3.1) * .06, 45 + kis(t / 3.1) * 17);
      return { bulut: .5 + t * .4, km: 0, m: 900 };
    }
  },
  // ufuktan yaklaşır, sonra sola doğru fişek gibi geçer
  gelis: {
    sure: 3, sonra: "siyir",
    gir() { $("sayim").classList.remove("acik"); heli.grup.visible = true; heli.farGucu = .5; yolC = egri([[.2, .02, 430], [-.5, .12, 180], [.55, .12, 95], [-.2, -.04, 50], [-4.8, -.2, 17]]); },
    kare(p) {
      const q = Math.pow(p, 2.4); yolda(yolC, q, .22, ilkKare()); Ses.motor(.025 + q * .3, 48 + q * 70);
      bir("v", p > .9, () => Ses.vinn(0, -1, 0, .45));
      const son = kis((p - .7) / .3); return { h: son * 1.3, yatay: son * son, bulut: 1 + q * 12, km: 120 + q * 360, m: 900 - p * 250 };
    }
  },
  // sağdan sola yıldırım gibi geçiş
  siyir: {
    sure: 1.9, sonra: "hucum",
    gir() { heli.grup.visible = true; heli.farGucu = .15; yolC = egri([[5.2, .12, 13], [1.8, .06, 17], [-1.8, .05, 17], [-5.2, .15, 13]]); Ses.vinn(1, -1, .2, .45); tetikle("sahne", "sars"); },
    kare(p) {
      const q = kis(p / .52); yolda(yolC, q, .2, ilkKare()); heli.grup.visible = p < .56;
      const f = Math.sin(kis(q) * PI); Ses.motor(.1 + f * .22, 105 + 45 * Math.cos(kis(q) * PI)); // yaklaşırken tiz, uzaklaşırken pes (Doppler)
      return { h: f, yatay: f, ruzgar: f * .4, bulut: 4 + f * 11, km: 480 + f * 120, m: 700 };
    }
  },
  // döner ve dosdoğru üstümüze gelir, burnunu kaldırıp frenler
  hucum: {
    sure: 3.4, sonra: "burun",
    gir() { heli.grup.visible = true; yolC = egri([[2.9, .4, 80], [1.2, .3, 64], [-.5, .05, 54], [0, -.06, 36], [0, -.07, yakin()]]); },
    kare(p) {
      const q = 1 - Math.pow(1 - p, 1.9); yolda(yolC, q, .26, ilkKare());
      const f = yumusak(kis((p - .62) / .38)); heli.grup.quaternion.slerp(durus(-.24 * Math.sin(f * PI)), f);
      heli.farGucu = .2 + p * p * .8; Ses.motor(.05 + p * .23, 52 + p * 28);
      bir("v", p > .78, () => { Ses.vinn(0, 0, 0, .5); tetikle("sahne", "sars"); });
      return { h: Math.sin(p * PI) * .9, ruzgar: f, bulut: 1 + (1 - p) * 3, km: 290 * (1 - p) + 20, m: 950 - p * 500 };
    }
  },
  // karşımızda asılı duruyor: far patlıyor, rüzgâr ekranı sallıyor
  burun: {
    sure: 4.9, sonra: "tur",
    gir() { vur(.52, "darbe"); Ses.klip(KLIP_T); }, // durduğu an özel ses başlar
    kare(p) {
      const yay = Math.exp(-t * 4) * Math.cos(t * 13), e = yumusak(kis((t - KLIP_T - 2.5) / 2.1)); // sesin son güçlü vuruşunda uzaklaşmaya başlar
      const vurus = KLIP_V.reduce((a, v) => { const g = t - KLIP_T - v; return a + (g > 0 ? Math.exp(-g * 6) : 0); }, 0); // farlar ve burun sesin vuruşlarıyla atar
      const k = yer(0, -.07 - e * .05, yakin() - yay * 1.3 + e * 2.6);
      k.y += Math.sin(t * 2.3) * .12; k.x += Math.sin(t * 1.5) * .09;
      koy(k, durus(Math.sin(t * 1.9) * .025 + yay * .1 + vurus * .022, Math.sin(t * .9) * .09 + e * .75, Math.sin(t * 1.4) * .035));
      heli.farGucu = Math.max(1.15 - t * 2, .35) + vurus * .5; sarsinti = .9 - p * .5; Ses.motor(t < KLIP_T ? .2 : .06 + e * .07, 64);
      return { ruzgar: 1 - p * .5, bulut: .3, km: 0, m: 450 };
    }
  },
  // geri çekilip kendi etrafında tam tur: her açıdan görünür
  tur: {
    sure: 4.6, sonra: "kalp",
    kare(p) {
      const e = yumusak(kis(p / .35)), k = yer(0, karistir(-.12, .02, e) + Math.sin(p * PI) * .05, karistir(yakin() + 2.6, boydan(), e));
      k.y += Math.sin(toplam * 2) * .16;
      const g = yumusak(kis(t / .5)); // önceki sahneden hem konumda hem dönüşte yumuşak devral (sıçrama olmasın)
      koy(olay.bas.clone().lerp(k, g), olay.q.clone().slerp(durus(.05 * Math.sin(p * PI), .75 + yumusak(p) * PI * 2, -.07 * Math.sin(p * PI)), g));
      heli.farGucu = .25; sarsinti = .2; Ses.motor(.11, 61);
      return { ruzgar: .25, bulut: .6, km: 35, m: 480 + p * 220 };
    }
  },
  // aşağıda bekler; ortada atan bir kalp belirir, dokununca sürpriz açılır
  kalp: {
    gir() { $("kalpDugme").classList.add("acik"); Ses.nefes(.8); },
    kare() {
      const e = yumusak(kis(t / 1.5)), k = yer(0, -.3, boydan()); k.y += Math.sin(t * 1.9) * .2; k.x += Math.sin(t * 1.1) * .18;
      koy(olay.bas.clone().lerp(k, e), olay.q.clone().slerp(durus(.04 + Math.sin(t * 1.3) * .02, .68 + Math.sin(t * .7) * .13, Math.sin(t * 1.2) * .035), e)); bak();
      Ses.motor(.06, 58); return { bulut: .5, km: 0, m: 700 };
    }
  },
  // başlık: helikopter hızla tırmanır, yazı patlar, havai fişekler
  patla: {
    sure: 1.7, sonra: "zafer",
    gir() { $("kalpDugme").classList.remove("acik"); $("hud").classList.remove("acik"); ates.temizle(); vur(.28); Ses.ritim(.55); $("baslik").classList.add("acik"); koyuH = .66; },
    kare(p) {
      const q = p * p * p; koy(olay.bas.clone().lerp(yer(2.4, .9, 30), q), olay.q.clone().slerp(durus(.36, 1.4, -.35), yumusak(p)));
      heli.farGucu = .8; bir("f", p > .35, () => { havaiFisek(yer(0, .45, 60), 190, 18); havaiFisek(yer(-.6, -.12, 65)); havaiFisek(yer(.65, .02, 68)); });
      Ses.motor(.24 - p * .12, 66 + p * 24); return { h: (1 - p) * 1.2, bulut: 5 * (1 - p) + .8, km: 180, m: 900 };
    }
  },
  // iki hızlı geçiş, sonra geri gelip durur
  zafer: {
    sure: 5.6, sonra: "mesaj",
    kare(p, dt) {
      const ph = t < 1.2 ? 0 : t < 2.4 ? 1 : 2, yeni = olay.ph !== ph;
      if (yeni) {
        olay.ph = ph; heli.grup.visible = true;
        yolC = ph === 0 ? egri([[-5.2, -.4, 15], [-1.8, -.3, 17], [1.8, -.22, 17], [5.2, -.1, 15]])
          : ph === 1 ? egri([[5.2, .02, 14], [1.8, -.2, 16], [-1.8, -.34, 16], [-5.2, -.3, 13]])
          : egri([[-4.6, -.1, 60], [-1, -.45, 44], [.4, -.36, boydan() + 6], [0, -.31, boydan()]]);
        if (ph === 0) Ses.vinn(-1, 1, .25, .4); else if (ph === 1) Ses.vinn(1, -1, .25, .4); else Ses.vinn(-1, 0, 0, .3);
        if (ph < 2) tetikle("sahne", "sars");
      }
      const q = ph < 2 ? (t - ph * 1.2) / 1.2 : (t - 2.4) / 3.2, f = ph < 2 ? Math.sin(kis(q) * PI) : 0;
      yolda(yolC, ph < 2 ? kis(q) : 1 - Math.pow(1 - kis(q), 1.8), .22, yeni);
      if (ph === 2 && q > .65) heli.grup.quaternion.slerp(durus(-.05, .6), yumusak((q - .65) / .35));
      heli.farGucu = .35; gosteri(dt, .55); Ses.motor(.07 + f * .2, 64 + f * 60);
      return { h: f * .9, yatay: f, bulut: ph < 2 ? 4 + f * 11 : 1.4, km: 210, m: 600 };
    }
  },
  // mektup: başlık çekilir, 2 sayfa ok düğmesiyle geçilir, çarpıyla kapanır; helikopter boş kalan yerde süzülür
  mesaj: {
    gir() {
      koyuH = .5; kadraj.classList.add("okuma"); $("baslik").classList.add("cik"); mektupOlc(); Object.assign(M, { sayfa: 0, asama: "gir", t: 0, ac: 0, hy: -.31, hd: 1 });
      SAYFA.forEach((s, k) => s.classList.toggle("acik", k === 0)); mektupCiz(); $("mektup").classList.add("acik");
    },
    kare(p, dt) {
      M.t += dt; const son = M.sayfa === SAYFA.length - 1;
      if (M.asama === "gir" && M.t > .45) sayfaAc(0);
      else if (M.asama === "ac") {
        const q = kis(M.t / 1.15); M.ac = 1 - Math.pow(1 - q, 3);
        if (q === 1) { M.asama = "acik"; M.t = 0; }
      } else if (M.asama === "acik") {
        if (M.t > .3) $("ileri").classList.add("acik");
      } else if (M.asama === "kapa") {
        const q = kis(M.t / .5); M.ac = 1 - q * q * (3 - 2 * q);
        if (q === 1) { if (son) { $("mektup").classList.remove("acik"); gec("final"); } else sayfaAc(M.sayfa + 1); }
      }
      mektupCiz();
      // helikopter: mektubun altında yer varsa orada, yoksa mektubun arkasında uzakta süzülür
      const u = W / 100, alt = $("mektup").offsetTop + M.ust + M.r + M.boy[M.sayfa] + u * 5, dug = H - u * 8 - Math.max(48, u * 14), bos = dug - alt, sig = bos > u * 30;
      const hy = sig ? 1 - 2 * (alt + bos / 2) / H : .12, hd = sig ? Math.max(1.08, u * 47 / bos) : 2.6, s = 1 - Math.exp(-dt * 1.7);
      M.hy += (hy - M.hy) * s; M.hd += (hd - M.hd) * s;
      const e = yumusak(kis(t / 2)), k = yer(Math.sin(t * .23) * .1, M.hy + Math.sin(t * .31) * .015, boydan() * M.hd); k.y += Math.sin(t * 1.7) * .12;
      koy(olay.bas.clone().lerp(k, e), olay.q.clone().slerp(durus(.03 + Math.sin(t * .9) * .015, .6 + Math.sin(t * .2) * .5, Math.sin(t * 1.1) * .035), e)); bak();
      heli.farGucu = .3; Ses.motor(.02, 56); // okurken motor geri çekilir
      return { bulut: .45, km: 0, m: 0 };
    }
  },
  // mektup kapandı: helikopter öne gelip tam tur atar, başlık göğe geri döner, havai fişekler
  final: {
    gir() {
      kadraj.classList.remove("okuma"); const b = $("baslik"); b.style.transition = "none"; b.classList.remove("acik", "cik"); void b.offsetWidth; b.style.transition = "";
    },
    kare(p, dt) {
      bir("baslik", t > .35, () => { $("baslik").classList.add("acik"); tetikle("flas", "yumusak"); havaiFisek(yer(-.5, .5, 68), 270, 19); });
      bir("f2", t > .75, () => havaiFisek(yer(.55, .34, 72), 250, 18)); bir("f3", t > 1.15, () => havaiFisek(yer(0, .05, 78), 250, 18));
      bir("tekrar", t > 3.2, () => $("tekrar").classList.add("acik"));
      if (t > 1.2) gosteri(dt, t < 9 ? .75 : 1.7, true);
      const e = yumusak(kis(t / 2.4)), k = yer(Math.sin(t * .4) * .06, -.26 + Math.sin(t * .31) * .02, boydan() + .4); k.y += Math.sin(t * 1.8) * .16;
      const hedef = durus(.03, .6 + Math.sin(t * .35) * .5 * e + yumusak(kis((t - .6) / 4.6)) * PI * 2, -.08 * Math.sin(kis((t - .6) / 4.6) * PI) + Math.sin(t * 1.1) * .03);
      koy(olay.bas.clone().lerp(k, e), olay.q.clone().slerp(hedef, yumusak(kis(t / .8)))); bak();
      heli.farGucu = .3; Ses.motor(.05, 58);
      return { bulut: .7, km: 0, m: 0 };
    }
  }
};

function kare(dt) {
  gdt = dt; t += dt; toplam += dt; kilit += dt; sarsinti = 0;
  let s = SAHNE[ad];
  if (s.sure && t >= s.sure) { gec(s.sonra); s = SAHNE[ad]; }
  const d = s.kare(s.sure ? kis(t / s.sure) : 0, dt);
  kamera.position.x = Math.sin(toplam * 47) * .018 * sarsinti; kamera.position.y = Math.sin(toplam * 59) * .018 * sarsinti;
  isaret.hx += (isaret.x - isaret.hx) * Math.min(1, dt * 3); isaret.hy += (isaret.y - isaret.hy) * Math.min(1, dt * 3);
  yol += d.bulut * dt; koyu += (koyuH - koyu) * Math.min(1, dt * 2.2);
  if (kilit > .09) { kilit = 0; $("hiz").textContent = String(d.km ? d.km + Math.random() * 4 | 0 : 0).padStart(3, "0"); $("irtifa").textContent = String(d.m | 0).padStart(4, "0"); }
  const cubuk = Math.min(100, Math.max(0, SIRA.indexOf(ad)) / 6 * 100) + "%"; if (cubuk !== sonCubuk) { sonCubuk = cubuk; $("cubuk").style.width = cubuk; }
  heli.guncelle(dt); roketler_(dt); ates.guncelle(dt);
  const mb = d.yatay && kalite < 2 ? Math.round(d.yatay * 6) / 2 : 0; if (mb !== sonMb) { sonMb = mb; $("uc").style.filter = mb ? `blur(${mb}px)` : ""; }
  if (++gokSay % KAL[kalite].atla === 0) gokCiz(yol, toplam, koyu, Math.sin(toplam * .45) * .012 + (ad === "siyir" ? Math.sin(t * .9) * .07 : 0));
  ustCiz(dt, d.h || 0, d.ruzgar || 0, d.yatay || 0);
}
let onceki = null, durdu = false;
// akıcılık bekçisi: kararı yavaş karelerin oranına göre verir, kalite yalnız gerçekten yetişemeyince iner.
// Ekran 30 Hz'e kilitliyse (iPhone düşük güç modu) kaliteyi düşürmek işe yaramaz: bir kez dener, fark etmezse en yüksek kaliteye geri döner.
const olc = { n: 0, t: 0, y: 0, min: 1, bekle: 1500, eski: -1, kilit30: false };
function kaliteIzle(ham, simdi) {
  if (document.hidden || ham > .25 || simdi < olc.bekle) { olc.n = olc.t = olc.y = 0; olc.min = 1; return; }
  olc.n++; olc.t += ham; olc.min = Math.min(olc.min, ham); if (ham > 1 / 40) olc.y++;
  if (olc.n < (ad === "bekle0" ? 40 : 75)) return;
  const ort = olc.t / olc.n, yavas = olc.y / olc.n, otuz = olc.min > .029 && ort < .036;
  olc.n = olc.t = olc.y = 0; olc.min = 1; const ayarla = (k) => { kalite = k; olc.bekle = simdi + 900; boyutla(); };
  if (otuz) { if (olc.kilit30) return; if (olc.eski < 0 && kalite < 2) { olc.eski = kalite; ayarla(2); } else { olc.kilit30 = true; if (olc.eski >= 0) ayarla(olc.eski); } return; }
  if (ort > 1 / 44 && yavas > .3 && kalite < KAL.length - 1) ayarla(kalite + 1);
}
function dongu(simdi) {
  if (durdu) return;
  const ham = onceki === null ? 0 : (simdi - onceki) / 1000, dt = ham > .25 ? 1 / 60 : Math.min(.1, ham);
  if (onceki !== null) kaliteIzle(ham, simdi);
  onceki = simdi; kare(dt); cizici.render(dunya, kamera); requestAnimationFrame(dongu);
}

function bastan() {
  Ses.kes(); ates.temizle(); dalgalar = []; roketler = []; parlamalar = []; koyu = koyuH = 0;
  for (const i of ["kalpDugme", "baslik", "hud", "sayim", "mektup", "ileri", "tekrar"]) $(i).classList.remove("acik", "cik");
  kadraj.classList.remove("okuma");
  $("sNo").textContent = ""; $("sHal").classList.remove("tik");
  Object.assign(M, { sayfa: 0, asama: "yok", t: 0, ac: 0 }); SAYFA.forEach((s) => s.classList.remove("acik"));
  gec("sayim");
}
/* ---------- şifre: metin AES-GCM ile kilitli; anahtar şifreden üretilir, doğru şifre bir kez girilince bu telefonda hatırlanır ---------- */
if (A.kilit) (() => {
  const K = A.kilit, f = $("kilit"), g = $("sifre"), H = Array.from({ length: K.hane }, () => document.createElement("i")), coz = (x) => Uint8Array.from(atob(x), (c) => c.charCodeAt(0)); let mesgul = false;
  const ANAHTAR = "ucak-surprizi"; const oku = () => { try { return localStorage.getItem(ANAHTAR); } catch (e) { return null; } }, sakla = (v) => { try { localStorage.setItem(ANAHTAR, v); } catch (e) {} };
  $("haneler").prepend(...H); g.maxLength = K.hane + 3; kadraj.classList.add("kilitli"); f.hidden = false;
  const temiz = (v) => v.toLocaleUpperCase("tr").replace(/[^A-ZÇĞİÖŞÜ0-9]/g, "").slice(0, K.hane);
  const ciz = () => { const v = temiz(g.value); H.forEach((h, i) => { h.textContent = v[i] || ""; h.classList.toggle("sira", i === Math.min(v.length, K.hane - 1) && document.activeElement === g); }); return v; };
  async function dene(sifre) {
    const ham = await crypto.subtle.importKey("raw", new TextEncoder().encode(sifre), "PBKDF2", false, ["deriveKey"]);
    const a = await crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: coz(K.tuz), iterations: K.tur }, ham, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: coz(K.iv) }, a, coz(K.veri))));
  }
  async function ac(sifre, sessizce) {
    if (mesgul) return; mesgul = true;
    try {
      metinYaz(await dene(sifre)); sakla(sifre); g.blur(); f.classList.add("acildi"); titret(30);
      setTimeout(() => { f.hidden = true; kadraj.classList.remove("kilitli"); boyutla(); }, sessizce ? 0 : 800);
    } catch (e) { if (!sessizce) { f.classList.remove("yanlis"); void f.offsetWidth; f.classList.add("yanlis"); titret([40, 40, 40]); setTimeout(() => { g.value = ""; f.classList.remove("yanlis"); ciz(); }, 520); } }
    mesgul = false;
  }
  g.addEventListener("input", () => { const v = ciz(); if (v.length === K.hane) ac(v); });
  for (const o of ["focus", "blur"]) g.addEventListener(o, ciz);
  f.addEventListener("submit", (e) => { e.preventDefault(); const v = ciz(); if (v) ac(v); });
  if (!window.crypto?.subtle) { $("hata").hidden = false; return; }
  const eski = oku(); if (eski) ac(eski, true);
})();
$("basla").addEventListener("click", () => { Ses.ac(); $("acilis").classList.add("gitti"); setTimeout(bastan, 700); }, { once: true }); // açılış tamamen sönsün, sonra geri sayım
$("kalpDugme").addEventListener("click", () => { if (ad !== "kalp") return; Ses.ac(); gec("patla"); });
$("tekrar").addEventListener("click", () => { if (ad !== "final" || !$("tekrar").classList.contains("acik")) return; Ses.ac(); bastan(); });
$("ileri").addEventListener("click", () => { // ok: sonraki sayfa; son sayfada çarpı: mektubu kapat
  if (ad !== "mesaj" || M.asama !== "acik" || !$("ileri").classList.contains("acik")) return;
  M.asama = "kapa"; M.t = 0; $("ileri").classList.remove("acik"); Ses.kagit(false, .45); titret(20);
});
$("ses").addEventListener("click", () => { Ses.ac(); const k = !Ses.sessizMi(); Ses.sessiz(k); $("ses").classList.toggle("kapali", k); });
document.addEventListener("visibilitychange", () => document.hidden ? Ses.dondur() : Ses.surdur()); // uygulama arka plana gidince ses de durur
let sonFisek = 0;
addEventListener("pointerdown", (e) => {
  Ses.surdur(); // iPhone'da kesintiye uğrayan sesi geri getirir
  if (e.target.closest("button")) return;
  if (ad !== "zafer" && ad !== "final") return;
  const simdi = performance.now(); if (simdi - sonFisek < 160) return; sonFisek = simdi;
  const r = kadraj.getBoundingClientRect(), nx = ((e.clientX - r.left) / W * 2 - 1), ny = 1 - (e.clientY - r.top) / H * 2;
  havaiFisek(new THREE.Vector3(nx * 40 * tanF * kamera.aspect, ny * 40 * tanF, -30), 100, 10);
});

boyutla();
// test kancası
window.sov = {
  git(sahne, sn) {
    durdu = true; $("acilis").classList.add("gitti"); bastan();
    for (const s of SIRA) { if (s === sahne) break; if (ad !== s) gec(s); for (let i = 0, n = (SAHNE[s].sure || 3) * 30 - 1; i < n; i++) kare(1 / 30); }
    if (ad !== sahne) gec(sahne);
    for (let i = 0; i < sn * 30; i++) kare(1 / 30);
    cizici.render(dunya, kamera); return ad;
  }
};
// ilk görünüşte takılmasın: helikopterin gölgelendiricilerini yükleme sırasında bir kez derle
(() => {
  const rt = new THREE.WebGLRenderTarget(8, 8); rt.texture.encoding = THREE.sRGBEncoding;
  heli.grup.visible = true; heli.grup.position.set(0, 0, -40);
  cizici.setRenderTarget(rt); cizici.render(dunya, kamera); cizici.setRenderTarget(null);
  heli.grup.visible = false; rt.dispose();
})();
gec("bekle0");
requestAnimationFrame(dongu);
// ?git=mesaj&sn=2 gibi adresle belirli ana atlar (deneme için)
if (parametre.has("git")) setTimeout(() => window.sov.git(parametre.get("git"), +parametre.get("sn") || 0), 400);
