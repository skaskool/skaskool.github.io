// SkaSkool · música de fondo: loop de ska ORIGINAL (compuesto para este sitio), sintetizado en vivo con WebAudio.
// Sin archivos de audio ni muestras de terceros. 8 compases en Sol mayor a 152 BPM:
// guitarra/teclado a contratiempo (skank), bajo caminante, batería (bombo 1 y 3, tarola 2 y 4, hi-hat) y metales a dos voces.
// index.html crea el AudioContext dentro del primer gesto del usuario y llama a crear(ctx).

const BPM = 152;
const OCTAVO = 60 / BPM / 2;           // duración de un octavo
const PASOS = 64;                      // 8 compases x 8 octavos
const ADELANTO = 0.15;                 // segundos que se programan por adelantado

// progresión I-IV-V-I-vi-IV-V-V
const ACORDES = [[62, 67, 71], [60, 64, 67], [62, 66, 69], [62, 67, 71], [64, 67, 71], [60, 64, 67], [62, 66, 69], [62, 66, 69]];
// bajo caminante: 4 negras por compás, con notas de paso hacia el siguiente acorde
const BAJO = [[43, 47, 50, 47], [48, 52, 55, 49], [50, 54, 57, 42], [43, 47, 50, 41],
  [40, 43, 47, 47], [48, 52, 55, 49], [50, 54, 57, 54], [50, 45, 47, 42]];
// metales: [compás, octavo, nota MIDI, duración en octavos]
const METALES = [
  [0, 0, 74, 2], [0, 2, 71, 1], [0, 3, 74, 1], [0, 4, 79, 3],
  [1, 0, 76, 1], [1, 1, 74, 1], [1, 2, 72, 2], [1, 4, 76, 3],
  [2, 0, 78, 2], [2, 2, 76, 1], [2, 3, 74, 1], [2, 4, 69, 2], [2, 6, 72, 1], [2, 7, 71, 1],
  [3, 0, 71, 2], [3, 2, 67, 4],
  [4, 0, 79, 1], [4, 1, 78, 1], [4, 2, 76, 2], [4, 4, 71, 2], [4, 6, 76, 2],
  [5, 0, 79, 2], [5, 2, 76, 1], [5, 3, 72, 1], [5, 4, 76, 3],
  [6, 1, 74, 1], [6, 2, 76, 1], [6, 3, 78, 1], [6, 4, 81, 2], [6, 6, 78, 2],
  [7, 0, 81, 3], [7, 6, 74, 1], [7, 7, 74, 1],
];
const ESCALA = [0, 2, 4, 5, 7, 9, 11].map((x) => (x + 7) % 12);   // Sol mayor
function terceraAbajo(n) {             // segunda voz: una tercera diatónica abajo
  let m = n - 1, g = 0;
  while (g < 2) { if (ESCALA.includes(((m % 12) + 12) % 12)) g++; if (g < 2) m--; }
  return m;
}
const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);

export function crear(ctx) {
  const master = ctx.createGain(); master.gain.value = 0.16;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
  master.connect(comp).connect(ctx.destination);
  // ruido compartido para tarola y hi-hat
  const ruido = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
  { const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }

  function env(g, t, a, pico, dur, rel = 0.04) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(pico, t + a);
    g.gain.setValueAtTime(pico, t + Math.max(a, dur - rel));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function skank(t, acorde) {          // golpe corto a contratiempo, tipo órgano/guitarra
    const g = ctx.createGain(), f = ctx.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = 500;
    g.connect(f).connect(master);
    env(g, t, 0.004, 0.11, 0.11, 0.06);
    for (const n of acorde) for (const det of [-7, 7]) {
      const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = hz(n); o.detune.value = det;
      o.connect(g); o.start(t); o.stop(t + 0.13);
    }
  }
  function bajo(t, n, dur) {
    const g = ctx.createGain(), f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 700; f.Q.value = 2;
    g.connect(f).connect(master);
    env(g, t, 0.008, 0.5, dur * 0.92, 0.05);
    for (const [tipo, mult, vol] of [['triangle', 1, 1], ['sine', 0.5, 0.6]]) {
      const o = ctx.createOscillator(), gv = ctx.createGain(); gv.gain.value = vol;
      o.type = tipo; o.frequency.value = hz(n) * mult; o.connect(gv).connect(g); o.start(t); o.stop(t + dur);
    }
  }
  function bombo(t) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    o.connect(g).connect(master); env(g, t, 0.003, 0.8, 0.2, 0.15); o.start(t); o.stop(t + 0.22);
  }
  function tarola(t) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = ruido; f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.8;
    s.connect(f).connect(g).connect(master); env(g, t, 0.002, 0.35, 0.16, 0.12); s.start(t); s.stop(t + 0.17);
    const o = ctx.createOscillator(), go = ctx.createGain(); o.type = 'triangle'; o.frequency.value = 196;
    o.connect(go).connect(master); env(go, t, 0.002, 0.18, 0.08, 0.06); o.start(t); o.stop(t + 0.09);
  }
  function hihat(t, vol) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = ruido; f.type = 'highpass'; f.frequency.value = 7000;
    s.connect(f).connect(g).connect(master); env(g, t, 0.001, vol, 0.045, 0.035); s.start(t, Math.random() * 0.3); s.stop(t + 0.05);
  }
  function metal(t, n, dur, vol) {     // metal sintético: dos sierras con filtro que se abre
    const g = ctx.createGain(), f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.Q.value = 1.5;
    f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(2600, t + 0.05); f.frequency.linearRampToValueAtTime(1500, t + Math.max(0.1, dur));
    g.connect(f).connect(master);
    env(g, t, 0.025, vol, dur, 0.06);
    for (const det of [-6, 6]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = det;
      o.connect(g); o.start(t); o.stop(t + dur + 0.02);
    }
  }

  const porPaso = Array.from({ length: PASOS }, () => []);
  for (const [c, o, n, d] of METALES) porPaso[c * 8 + o].push([n, d]);

  let paso = 0, siguiente = 0, timer = 0, vuelta = 0;
  function programar(p, t) {
    const c = p >> 3, o = p & 7;
    if (o % 2 === 1) skank(t, ACORDES[c]);
    if (o % 2 === 0) bajo(t, BAJO[c][o >> 1], OCTAVO * 2);
    if (o === 0 || o === 4) bombo(t);
    if (o === 2 || o === 6) tarola(t);
    hihat(t, o % 2 ? 0.07 : 0.035);
    for (const [n, d] of porPaso[p]) {
      metal(t, n, d * OCTAVO * 0.95, 0.09);
      metal(t, terceraAbajo(n) - 12, d * OCTAVO * 0.95, 0.06);   // trombón: tercera abajo, una octava más grave
    }
  }
  function tic() {
    while (siguiente < ctx.currentTime + ADELANTO) {
      // ligero swing: los octavos a contratiempo se retrasan un poco
      programar(paso, siguiente + (paso % 2 ? OCTAVO * 0.06 : 0));
      siguiente += OCTAVO; paso = (paso + 1) % PASOS; if (paso === 0) vuelta++;
    }
  }
  return {
    activo(si) {
      if (si && !timer) { siguiente = Math.max(siguiente, ctx.currentTime + 0.05); tic(); timer = setInterval(tic, 25); }
      else if (!si && timer) { clearInterval(timer); timer = 0; }
    },
    get sonando() { return !!timer; },
    // para pruebas con OfflineAudioContext: programa todo hasta 'seg' de una vez
    _programarHasta(seg) { while (siguiente < seg) { programar(paso, siguiente + (paso % 2 ? OCTAVO * 0.06 : 0)); siguiente += OCTAVO; paso = (paso + 1) % PASOS; } },
  };
}
