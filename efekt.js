/* ================= SES =================
   Her şey tarayıcıda sentezlenir. Telefon hoparlörü 300 Hz altını zor verdiği için
   motor ve darbeler orta frekansta da gövde taşır; müzik ayrı bir kanaldan çalar ve tek hamlede susturulabilir. */
const Ses = (() => {
  let ac = null, ana, master, motorG, motorO, motorO2, gurultu, sessizMi = false, sonMotor = "";
  let patG = null, muzikG = null, tonG = null, ritimZ = null;
  function ac_() {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {} // iPhone sessiz modda da çalsın
    if (!ac) {
      ac = new C();
      ana = ac.createDynamicsCompressor();
      ana.threshold.value = -18; ana.knee.value = 12; ana.ratio.value = 4; ana.attack.value = .005; ana.release.value = .2;
      const hp = ac.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 55;
      master = ac.createGain(); master.gain.value = sessizMi ? 0 : .9;
      ana.connect(hp).connect(master);
      const sinir = ac.createDynamicsCompressor(); sinir.threshold.value = -4; sinir.knee.value = 3; sinir.ratio.value = 20; sinir.attack.value = .002; sinir.release.value = .12; // son sınırlayıcı: gür ama çatlamasız
      patG = ac.createGain(); patG.gain.value = 1.25; patG.connect(master); const cikis = ac.createGain(); cikis.gain.value = .78; master.connect(sinir).connect(cikis).connect(ac.destination);
      gurultu = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const v = gurultu.getChannelData(0); for (let i = 0; i < v.length; i++) v[i] = Math.random() * 2 - 1;

      // rotor: motor tonu + gövde gürültüsü + kanat şaplağı, hepsi kanat vuruşuyla (14.6 Hz) nabız gibi atar
      motorO = ac.createOscillator(); motorO2 = ac.createOscillator();
      motorO.type = "sawtooth"; motorO2.type = "square";
      const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 760; f.Q.value = .7;
      const titre = ac.createOscillator(), tg = ac.createGain(), vur = ac.createGain();
      titre.setPeriodicWave(ac.createPeriodicWave(new Float32Array([0, 1, .85, .65, .45, .28, .14]), new Float32Array(7))); // sivri darbe biçimi
      titre.frequency.value = 14.6; tg.gain.value = .55; vur.gain.value = .55;
      motorG = ac.createGain(); motorG.gain.value = 0;
      titre.connect(tg).connect(vur.gain);
      motorO.connect(f); motorO2.connect(f); f.connect(vur).connect(motorG).connect(ana);
      const govde = ac.createBufferSource(), gf = ac.createBiquadFilter(), gg = ac.createGain();
      govde.buffer = gurultu; govde.loop = true; gf.type = "lowpass"; gf.frequency.value = 320; gg.gain.value = 1.6; govde.connect(gf).connect(gg).connect(vur);
      const sap = ac.createBufferSource(), sf = ac.createBiquadFilter(), sg = ac.createGain();
      sap.buffer = gurultu; sap.loop = true; sf.type = "bandpass"; sf.frequency.value = 900; sf.Q.value = 1.5; sg.gain.value = .45; sap.connect(sf).connect(sg).connect(vur);
      motorO.start(); motorO2.start(); titre.start(); govde.start(); sap.start(.0, .7);
    }
    klipHazirla(); uzakHazirla();
    if (ac.state !== "running" && ac.state !== "closed") ac.resume();
  }
  const hazir = () => ac && ac.state === "running";
  const calar = () => ac && ac.state !== "closed"; // askıdaki bağlama da planlanabilir: resume() ile çalar (iPhone kesintisinde ses kaybolmasın)
  function motor(siddet, perde = 80) {
    if (!hazir()) return;
    const k = siddet.toFixed(3) + perde.toFixed(1); if (k === sonMotor) return; sonMotor = k; // değişmediyse yeni otomasyon ekleme
    motorG.gain.setTargetAtTime(siddet, ac.currentTime, .08);
    motorO.frequency.setTargetAtTime(perde, ac.currentTime, .08);
    motorO2.frequency.setTargetAtTime(perde * .503, ac.currentTime, .08);
  }
  function motorKis(sure = .3) { // büyük darbede motor bir an geri çekilir, darbe nefes alır
    if (!hazir()) return; const t = ac.currentTime, v = motorG.gain.value;
    motorG.gain.cancelScheduledValues(t); motorG.gain.setValueAtTime(v, t); motorG.gain.linearRampToValueAtTime(v * .5, t + .03); motorG.gain.setTargetAtTime(v, t + sure, .12); sonMotor = "";
  }
  function nota(f, bas = 0, sure = .3, siddet = .18, tip = "triangle", son = f, hedef = ana) {
    if (!calar()) return;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + bas; g.gain.value = 0; // çıt sesi olmasın
    o.type = tip; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(son, t + sure);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(siddet, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + sure);
    o.connect(g).connect(hedef); o.start(t); o.stop(t + sure + .05);
  }
  function hisirti(sure, f1, f2, siddet, tip = "bandpass", bas = 0, hedef = ana) {
    if (!calar()) return;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + bas; g.gain.value = 0;
    s.buffer = gurultu; s.loop = true; f.type = tip; f.Q.value = 1.1;
    f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + sure);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(siddet, t + sure * .3); g.gain.exponentialRampToValueAtTime(.0001, t + sure);
    s.connect(f).connect(g).connect(hedef); s.start(t, Math.random() * 1.5); s.stop(t + sure + .05);
  }
  function tik(siddet = .05, bas = 0, hedef = ana) { // kuru, kısa tık (bip yerine)
    if (!calar()) return;
    const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + bas; g.gain.value = 0;
    n.buffer = gurultu; f.type = "bandpass"; f.frequency.value = 2800 + Math.random() * 1400; f.Q.value = 3;
    g.gain.setValueAtTime(siddet * (.6 + Math.random() * .4), t); g.gain.exponentialRampToValueAtTime(.0001, t + .018);
    n.connect(f).connect(g).connect(hedef); n.start(t, Math.random() * 1.5); n.stop(t + .03);
  }
  // yanından geçen bir şey gibi: önce yükselir sonra düşer, soldan sağa (ya da tersine) kayar
  function vinn(p0 = -1, p1 = 1, gecikme = 0, guc = .55) {
    if (!calar()) return;
    const d = 1, t = ac.currentTime + gecikme, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); g.gain.value = 0;
    s.buffer = gurultu; s.loop = true; f.type = "bandpass"; f.Q.value = 1.2;
    f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(2400, t + d * .45); f.frequency.exponentialRampToValueAtTime(600, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(guc, t + d * .45); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    let son = g;
    if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.setValueAtTime(p0, t); p.pan.linearRampToValueAtTime(p1, t + d); g.connect(p); son = p; }
    s.connect(f).connect(g); son.connect(ana); s.start(t, Math.random() * 1.5); s.stop(t + d + .05);
  }
  const darbe = () => { nota(90, 0, .6, .6, "sine", 40); hisirti(.5, 1200, 150, .35, "lowpass"); motorKis(.35); }; // tok fren darbesi
  /* ---- uzaktan duyulan havai fişek: ışığın ardından gelen boğuk "gümm", kısa uğultu ve uzak çıtırtı; açılışta bir kez hesaplanır ---- */
  const UZ_HZ = 32000, uzakVeri = []; let uzaklar = null;
  function uzakUret() {
    const n = UZ_HZ * 2 | 0, d = new Float32Array(n), ton = 62 + Math.random() * 16; let a1 = 0, a2 = 0, c1 = 0, c2 = 0, h = 0, faz = 0, kiv = 0;
    for (let i = 0; i < n; i++) {
      const t = i / UZ_HZ, g = Math.random() * 2 - 1, fc = 230 + 1250 * Math.exp(-t / .07), k = 1 - Math.exp(-6.283 * fc / UZ_HZ); // mesafe tizleri yutar: ses açılışta biraz parlak, hemen boğuklaşır
      a1 += (g - a1) * k; a2 += (a1 - a2) * k;
      const zarf = Math.min(1, t / .007) * (Math.exp(-t / .17) + .34 * Math.exp(-t / .6)); faz += 6.283 * ton * (1 + 1.1 * Math.exp(-t / .05)) / UZ_HZ;
      if (t > .3 && t < 1.7 && Math.random() < 34 * Math.pow(1 - (t - .3) / 1.4, 1.4) / UZ_HZ) kiv = .35 + Math.random() * .65; // uzak çıtırtı
      kiv *= .9955; c1 += (g * kiv - c1) * .34; c2 += (c1 - c2) * .34; h += (c2 - h) * .12;
      d[i] = a2 * zarf * 3.4 + Math.sin(faz) * zarf * .34 + (c2 - h) * .5;
    }
    let tepe = 0; for (const v of d) tepe = Math.max(tepe, Math.abs(v)); for (let i = 0; i < n; i++) d[i] *= .9 / tepe * Math.min(1, (n - i) / 3200);
    uzakVeri.push(d);
  }
  for (let i = 0; i < 4; i++) setTimeout(() => { if (uzakVeri.length < 4) uzakUret(); }, 500 + i * 300);
  function uzakHazirla() { if (uzaklar && uzaklar.length === 4) return; if (!uzakVeri.length) uzakUret(); uzaklar = uzakVeri.map((d) => { const b = ac.createBuffer(1, d.length, UZ_HZ); b.getChannelData(0).set(d); return b; }); }
  // müziğin altında kalır; ışıktan biraz sonra gelir, yeri sağa sola değişir
  function fisek(uzak = false) {
    if (!calar() || !uzaklar) return;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = uzaklar[Math.random() * uzaklar.length | 0]; s.playbackRate.value = .85 + Math.random() * .35;
    g.gain.value = FISEK * (uzak ? .85 : 1) * (.8 + Math.random() * .35); let son = g; if (ac.createStereoPanner) { son = ac.createStereoPanner(); son.pan.value = Math.random() * 1.2 - .6; g.connect(son); }
    s.connect(g); son.connect(patG); s.start(ac.currentTime + .16 + Math.random() * .1);
  }
  const FISEK = .52; // patlamaların yüksekliği (müzik hep önde kalır)
  // başlık anı: yumuşak, derin bir vuruş
  const patlama = () => { nota(120, 0, 1, .6, "sine", 30); hisirti(.5, 900, 120, .35, "lowpass"); motorKis(.4); };
  function sayimTik(son) { nota(son ? 240 : 180, 0, .16, .26, "sine", son ? 110 : 90); tik(.08); }
  function nefes(guc = 1) { hisirti(1, 650, 1400, .045 * guc, "bandpass"); } // cümle geçişinde yumuşak hava
  function kagit(ac_, sure) { hisirti(sure, ac_ ? 900 : 2400, ac_ ? 2600 : 800, .13, "bandpass"); for (let i = 0; i < 7; i++) tik(.02, Math.random() * sure * .9); if (!ac_) nota(120, sure, .12, .18, "sine", 70); } // mektubun açılıp sarılması

  /* ---- müzik kanalı ---- */
  function kanal() {
    if (!muzikG) { muzikG = ac.createGain(); muzikG.connect(ana); tonG = ac.createBiquadFilter(); tonG.type = "lowpass"; tonG.frequency.value = 1500; tonG.connect(muzikG); }
    return { m: muzikG, ton: tonG };
  }
  // hareketli ritim: başlıkla girer ve sona kadar aynı tempoda, hiç değişmeden sürer
  function ritim(bas = .55) {
    if (!calar() || ritimZ) return;
    const v = .46, kok = [55, 55, 65.4, 49]; let sira = ac.currentTime + bas, i = 0;
    const planla = () => {
      while (sira < ac.currentTime) { sira += v; i++; } // geride kalındıysa vuruş ızgarası bozulmadan yetiş
      const { m, ton } = kanal();
      for (; sira < ac.currentTime + 1.6; sira += v, i++) {
        const t = sira - ac.currentTime, f = kok[(i >> 3) % 4];
        nota(140, t, .32, .5, "sine", 38, m); hisirti(.09, 7000, 9000, .1, "highpass", t + v / 2, m);
        if (i % 2) hisirti(.2, 1800, 900, .2, "bandpass", t, m);
        nota(f * 2, t + v / 2, .2, .13, "sawtooth", f * 2, ton);
        if (i % 8 === 0) [4, 6, 8].forEach((k) => nota(f * k, t, v * 5, .035, "sawtooth", f * k, ton));
      }
    };
    planla(); ritimZ = setInterval(() => { if (hazir()) planla(); }, 200);
  }

  /* ---- helikopter karşımızda durduğunda çalan özel ses (ses-klip.js) ---- */
  let klipB = null, klipS = null;
  function klipHazirla() { // ilk dokunuşta açılır; çözücüye ihtiyaç duymadan her telefonda aynı çalar
    if (klipB || !window.KLIP || !ac) return;
    const h = atob(KLIP.veri), n = h.length >> 2; klipB = ac.createBuffer(2, n, KLIP.hz);
    const L = klipB.getChannelData(0), R = klipB.getChannelData(1), al = (k) => { const x = h.charCodeAt(k) | h.charCodeAt(k + 1) << 8; return (x > 32767 ? x - 65536 : x) / 32768; };
    for (let i = 0; i < n; i++) { L[i] = al(i * 4); R[i] = al(i * 4 + 2); }
  }
  function klip(gecikme = 0) {
    if (!calar() || !klipB) return;
    const t = ac.currentTime + gecikme, d = klipB.duration, s = ac.createBufferSource(), g = ac.createGain(), yank = ac.createDelay(1), yg = ac.createGain(), yol = ac.createGain();
    s.buffer = klipB; g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1.8, t + .03); g.gain.setValueAtTime(1.8, t + d - .22); g.gain.linearRampToValueAtTime(0, t + d);
    yank.delayTime.value = .31; yg.gain.value = .42; yol.gain.value = 0; yol.gain.setValueAtTime(0, t + d - .8); yol.gain.linearRampToValueAtTime(.5, t + d - .25); // son vuruş yankılanarak sönsün, kesilmiş gibi durmasın (kullanıcı böyle istedi)
    s.connect(g); g.connect(ana); g.connect(yol).connect(yank); yank.connect(yg).connect(yank); yank.connect(ana);
    s.start(t); klipS = { s, g, yank }; const benim = klipS; setTimeout(() => { try { benim.yank.disconnect(); } catch (e) {} }, (gecikme + d + 3) * 1000);
  }
  function kes() { // tüm müziği tek hamlede sustur (tekrar izlerken üst üste binmesin)
    clearInterval(ritimZ); ritimZ = null;
    if (klipS) { try { klipS.s.stop(); klipS.g.disconnect(); klipS.yank.disconnect(); } catch (e) {} klipS = null; }
    if (muzikG && ac) { const g = muzikG; g.gain.setTargetAtTime(0, ac.currentTime, .06); setTimeout(() => g.disconnect(), 400); }
    muzikG = tonG = null;
  }
  const sessiz = (b) => { sessizMi = b; if (master) master.gain.setTargetAtTime(b ? 0 : .9, ac.currentTime, .05); };
  const dondur = () => { if (ac && ac.state === "running") ac.suspend(); };
  const surdur = () => { if (ac && ac.state !== "running" && ac.state !== "closed") ac.resume(); };
  return { ac: ac_, hazir, motor, nota, hisirti, tik, vinn, darbe, patlama, fisek, sayimTik, nefes, kagit, ritim, klip, kes, sessiz, dondur, surdur, sessizMi: () => sessizMi };
})();

/* ================= 3D PARÇACIKLAR ================= */
function rastgeleYon() {
  const z = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - z * z);
  return new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), z);
}
function parcacikSistemi(sahne, adet, karisim) {
  const konum = new Float32Array(adet * 3), renkler = new Float32Array(adet * 3), boy = new Float32Array(adet), alfa = new Float32Array(adet);
  const geo = new THREE.BufferGeometry();
  const ozellik = (ad, dizi, n) => geo.setAttribute(ad, new THREE.BufferAttribute(dizi, n).setUsage(THREE.DynamicDrawUsage));
  ozellik("position", konum, 3); ozellik("aRenk", renkler, 3); ozellik("aBoy", boy, 1); ozellik("aAlfa", alfa, 1);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: karisim, uniforms: { uOlcek: { value: 800 } },
    vertexShader: `attribute vec3 aRenk; attribute float aBoy; attribute float aAlfa; uniform float uOlcek; varying vec3 vR; varying float vA;
      void main(){ vR=aRenk; vA=aAlfa; vec4 m=modelViewMatrix*vec4(position,1.0); gl_PointSize=aBoy*uOlcek/max(0.5,-m.z); gl_Position=projectionMatrix*m; }`,
    fragmentShader: `varying vec3 vR; varying float vA; void main(){ float d=length(gl_PointCoord-0.5)*2.0; float a=smoothstep(1.0,0.15,d)*vA; if(a<0.01) discard; float ic=smoothstep(.42,.0,d); gl_FragColor=vec4(mix(vR,vec3(1.),ic*.85),a); }`
  });
  const nesne = new THREE.Points(geo, mat); nesne.frustumCulled = false; sahne.add(nesne);
  const liste = Array.from({ length: adet }, () => ({ omur: 0 }));
  let sira = 0, canli = 0;
  const c = new THREE.Color();
  return {
    mat,
    ekle(p, hiz, renkDegeri, buyukluk, omur, ek = {}) {
      const q = liste[sira]; sira = (sira + 1) % adet;
      c.set(renkDegeri);
      Object.assign(q, { x: p.x, y: p.y, z: p.z, vx: hiz.x, vy: hiz.y, vz: hiz.z, r: c.r, g: c.g, b: c.b, boy: buyukluk, omur, tam: omur, cekim: 0, surtunme: 1, buyume: 0, alfa: 1, par: 0, faz: Math.random() * 6.28 }, ek);
      canli = 2; return q;
    },
    temizle() { liste.forEach((q) => q.omur = 0); canli = 2; },
    guncelle(dt) {
      if (canli === 0) return; // hiç parçacık yoksa GPU'ya boşuna veri gönderme
      let say = 0;
      for (let i = 0; i < adet; i++) {
        const q = liste[i];
        if (q.omur <= 0) { alfa[i] = 0; boy[i] = 0; continue; }
        say++; q.omur -= dt;
        const s = Math.pow(q.surtunme, dt * 60);
        q.vx *= s; q.vy = q.vy * s - q.cekim * dt; q.vz *= s;
        q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.boy += q.buyume * dt;
        const j = i * 3; konum[j] = q.x; konum[j + 1] = q.y; konum[j + 2] = q.z; renkler[j] = q.r; renkler[j + 1] = q.g; renkler[j + 2] = q.b;
        let al = Math.max(0, Math.min(1, q.omur / q.tam * 1.6)) * q.alfa, bo = q.boy;
        if (q.par) { const y = 1 - q.omur / q.tam, s1 = Math.sin(q.omur * q.par + q.faz), w = Math.min(1, y * 2.6); const c = s1 > .1 ? 1.3 : .28; al *= 1 - w + w * c; bo *= 1 + (s1 > .82 ? w * .9 : 0); } // sönerken simli gibi yanıp söner
        boy[i] = bo; alfa[i] = Math.min(1, al);
      }
      for (const k in geo.attributes) geo.attributes[k].needsUpdate = true;
      canli = say > 0 ? 2 : canli - 1; // son bir kez sıfırlanmış veriyi de gönder
    }
  };
}
