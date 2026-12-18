
// VIDEO 12 — "Selang Putus, Keretanya Malah Ngerem Sendiri" (nomor 5, 15 Des 2026).
// George + Sam kustom baru, 15 take, lokasi/kamera/aksi bervariasi, timing suara H nyata.
import '@fontsource/archivo-black/400.css';
import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useFrame, useThree} from '@react-three/fiber';
import {EffectComposer} from '@react-three/postprocessing';
import {Effect, EffectAttribute} from 'postprocessing';
import * as THREE from 'three';
// r127: Kuwahara post-pass saran Claude #4 (R=3, satu canvas;
// caption DOM di luar canvas tidak kena). Karakter ikut kena --
// pemisahan canvas set/tokoh belum dilakukan, dicatat jujur.
const KUWA_FRAG = `
#define R 2 // r144: Kuwahara R3->R2, tepi wide t03/t15 (paving uji terbukti menutup detail: tepi 5,0->4,4 / 5,9->4,6, dicabut)
uniform float uSeed;
float hash129(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise129(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash129(i),hash129(i+vec2(1,0)),f.x),
             mix(hash129(i+vec2(0,1)),hash129(i+vec2(1,1)),f.x), f.y); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  // r129 boil: displacement stepped tiap 3 frame (uSeed), amplitudo
  // ~7px di 1080x1920; paper grain multiply halus di akhir.
  vec2 buv = uv + vec2(noise129(uv*vec2(11.0,19.0)+uSeed*17.0)-0.5,
                        noise129(uv*vec2(11.0,19.0)+uSeed*29.0+40.0)-0.5)
             * vec2(0.013, 0.0073);
  vec3 m[4]; vec3 s[4];
  for (int k = 0; k < 4; k++) { m[k] = vec3(0.0); s[k] = vec3(0.0); }
  for (int j = 0; j <= R; j++) for (int i = 0; i <= R; i++) {
    vec2 o = vec2(float(i), float(j)); vec3 c;
    c = texture2D(inputBuffer, buv + vec2(-o.x, -o.y) * texelSize).rgb; m[0] += c; s[0] += c * c;
    c = texture2D(inputBuffer, buv + vec2( o.x, -o.y) * texelSize).rgb; m[1] += c; s[1] += c * c;
    c = texture2D(inputBuffer, buv + vec2( o.x,  o.y) * texelSize).rgb; m[2] += c; s[2] += c * c;
    c = texture2D(inputBuffer, buv + vec2(-o.x,  o.y) * texelSize).rgb; m[3] += c; s[3] += c * c;
  }
  float n = float((R + 1) * (R + 1)); float best = 1e9; vec3 col = inputColor.rgb;
  for (int k = 0; k < 4; k++) {
    vec3 mu = m[k] / n; vec3 v = abs(s[k] / n - mu * mu);
    float sig = v.r + v.g + v.b;
    if (sig < best) { best = sig; col = mu; }
  }
  float grain = noise129(uv*vec2(540.0,960.0));
  col *= 0.998 - 0.014 * (grain - 0.5);
  outputColor = vec4(col, inputColor.a);
}`;
class KuwaharaImpl extends Effect {
  constructor() { super('KuwaharaR127', KUWA_FRAG, {attributes: EffectAttribute.CONVOLUTION,
    uniforms: new Map([['uSeed', new THREE.Uniform(0)]])}); }
}
const Kuwahara: React.FC<{seed: number}> = ({seed}) => {
  const fx = React.useMemo(() => new KuwaharaImpl(), []);
  const u = (fx as any).uniforms.get('uSeed'); if (u) u.value = seed;
  return <primitive object={fx} dispose={null} />;
};
import {Character, type ActName, type PersonP} from './engine/chars/rig';
import type {Expr, Who} from './engine/chars/charparts';
import {CAPS, TAKES, TOTAL} from './timing';
export {TOTAL};
type V3 = [number, number, number];
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const sm = (t: number) => { t = cl(t); return t * t * (3 - 2 * t); };
const l3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
let MASK = '';
const MASK_MAT = new THREE.MeshBasicMaterial({color: '#ffffff', side: THREE.DoubleSide});
const MaskRig: React.FC = () => {
  useFrame(({scene}) => { if (!MASK) return;
    scene.traverse((o: any) => { if (o.isMesh) { let n: any = o, ok = false;
      while (n) { if (n.name === MASK) ok = true; n = n.parent; }
      o.visible = ok; if (ok) { o.material = MASK_MAT; o.castShadow = false; o.receiveShadow = false; } } });
  }, -1);
  return null;
};
function seg(t: number, ks: [number, number][]): number {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (t <= ks[i][0])
    return lerp(ks[i - 1][1], ks[i][1], sm((t - ks[i - 1][0]) / Math.max(1e-6, ks[i][0] - ks[i - 1][0])));
  return ks[ks.length - 1][1];
}
const denyut = (t: number, a: number, b: number, r = 0.15) => sm(cl((t - a) / r)) * (1 - sm(cl((t - b) / r)));
function peran(t: number, beats: [number, ActName, Expr][]): Pick<PersonP, 'act' | 'expr' | 'from' | 'k' | 'lf'> {
  let i = 0; while (i + 1 < beats.length && beats[i + 1][0] <= t) i++;
  const [a, act, expr] = beats[i], prev = i > 0 ? beats[i - 1] : null;
  return {act, expr, lf: Math.round((t - a) * 30), from: prev ? {act: prev[1], expr: prev[2]} : undefined,
    k: prev ? cl((t - a) * 30 / 7) : 1};
}
// ---------- tekstur kanvas painterly ----------
const texCache = new Map<string, THREE.Texture>();
function makeTex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  let t = texCache.get(key); if (t) return t;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  texCache.set(key, t); return t;
}
const sapuan = (g: CanvasRenderingContext2D, w: number, h: number, n: number, cols: string[], seed = 0) => {
  for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length];
    g.save(); g.translate(rnd(seed + i * 7) * w, rnd(seed + i * 11) * h); g.rotate((rnd(seed + i * 3) - 0.5) * 0.22);
    g.beginPath(); g.ellipse(0, 0, 60 + rnd(seed + i * 5) * 200, 7 + rnd(seed + i * 13) * 18, 0, 0, 7); g.fill(); g.restore(); }
};
// sapuan memanjang searah bidang (angle = arah bidang), alpha rendah:
// pengganti dab bintik oval r15 yang terbaca seperti bercak di langit/atap/dinding
const dab = (g: CanvasRenderingContext2D, w: number, h: number, n: number, cols: string[], seed = 0, rx = 42, ry = 9, angle = 0) => {
  for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.globalAlpha = 0.46;
    g.save(); g.translate(rnd(seed + i * 17) * w, rnd(seed + i * 19) * h); g.rotate(angle + (rnd(seed + i * 23) - 0.5) * 0.16);
    g.beginPath(); g.ellipse(0, 0, rx * (1.7 + rnd(seed + i * 29) * 1.5), ry * (0.34 + rnd(seed + i * 31) * 0.3), 0, 0, 7); g.fill(); g.restore(); }
  g.globalAlpha = 1;
};
// r29: sapuan kuas bidang subjek — goresan memanjang nada tengah terang/
// gelap bergantian rapat pada permukaan subjek dalam frame (gerbong, loko,
// bangunan, dinding, lantai). Bukan detail geometri, bukan noise: lebar
// goresan cukup besar terbaca di 720, nada gelap dijaga di tengah supaya
// gelap% tidak naik, nada terang seimbang supaya terang% tidak melonjak.
const sapuanSubjek = (g: CanvasRenderingContext2D, w: number, h: number, seed: number,
  terang: string, gelap: string, hangat: string, vertikal = true, kuat = 1) => {
  const cols = [terang, gelap, hangat, gelap, terang, hangat];
  for (let i = 0; i < 300; i++) {
    g.save();
    g.translate(rnd(seed + i * 131) * w, rnd(seed + i * 137) * h);
    g.rotate((vertikal ? Math.PI / 2 : 0) + (rnd(seed + i * 139) - 0.5) * 0.34);
    g.fillStyle = cols[i % cols.length];
    g.globalAlpha = (0.20 + rnd(seed + i * 149) * 0.16) * kuat;
    g.beginPath();
    g.ellipse(0, 0, w * (0.05 + rnd(seed + i * 151) * 0.11), 12 + rnd(seed + i * 157) * 20, 0, 0, 7);
    g.fill(); g.restore();
  }
  // goresan pendek kontras di sela papan/panel: tepi bidang terbaca
  for (let i = 0; i < 150; i++) {
    g.save();
    g.translate(rnd(seed + i * 163) * w, rnd(seed + i * 167) * h);
    g.rotate((vertikal ? Math.PI / 2 : 0) + (rnd(seed + i * 173) - 0.5) * 0.5);
    g.fillStyle = i % 2 ? terang : gelap;
    g.globalAlpha = (0.24 + rnd(seed + i * 179) * 0.16) * kuat;
    g.beginPath();
    g.ellipse(0, 0, w * (0.025 + rnd(seed + i * 181) * 0.05), 7 + rnd(seed + i * 191) * 10, 0, 0, 7);
    g.fill(); g.restore();
  }
  // r31: lapisan ketiga goresan halus multi-nada — bidang subjek wide
  // terbaca painterly berlapis di 720, bukan satu lapis sapuan kasar
  for (let i = 0; i < 240; i++) {
    g.save();
    g.translate(rnd(seed + i * 197) * w, rnd(seed + i * 199) * h);
    g.rotate((vertikal ? Math.PI / 2 : 0) + (rnd(seed + i * 211) - 0.5) * 0.42);
    g.fillStyle = cols[(i + 2) % cols.length];
    g.globalAlpha = (0.15 + rnd(seed + i * 223) * 0.11) * kuat;
    g.beginPath();
    g.ellipse(0, 0, w * (0.016 + rnd(seed + i * 227) * 0.034), 4.5 + rnd(seed + i * 229) * 6.5, 0, 0, 7);
    g.fill(); g.restore();
  }
  g.globalAlpha = 1;
};
// r29: sambungan panel/bata nada tengah pada bidang subjek — baris dan
// sambungan vertikal berselang seperti bata/papan acuan, garis cukup tebal
// terbaca di wide, nada tengah agar gelap% tidak naik.
const garisPanel = (g: CanvasRenderingContext2D, w: number, h: number,
  gelap: string, terang: string, baris = 74, kolom = 256) => {
  for (let y = baris, r = 0; y < h; y += baris, r++) {
    g.globalAlpha = 0.58; g.fillStyle = gelap; g.fillRect(0, y, w, 9);
    g.globalAlpha = 0.44; g.fillStyle = terang; g.fillRect(0, y + 9, w, 5);
    for (let x = (r % 2) * (kolom / 2); x < w; x += kolom) {
      g.globalAlpha = 0.54; g.fillStyle = gelap; g.fillRect(x, y - baris, 9, baris);
      g.globalAlpha = 0.40; g.fillStyle = terang; g.fillRect(x + 9, y - baris, 5, baris);
    }
  }
  g.globalAlpha = 1;
};
// r24: bahan painterly bidang besar TANPA garis/faset — hanya kolam nada
// radial bertepi lembut dan sapuan lebar bertumpuk (bukan tekstur kasar/
// noise, bukan poligon diagonal r21-r23 yang terbaca faset geometris).
// Variasi nada tetap ada di tiap blok, tetapi tidak ada tepi keras.
const bidangLapis = (g: CanvasRenderingContext2D, w: number, h: number, seed: number,
  terang: string, gelap: string, hangat: string, kuat = 1) => {
  // kolam nada besar lembut, tiga nada, ukuran/alpha bervariasi
  for (let i = 0; i < 52; i++) {
    const x = rnd(seed + i * 53) * w, y = rnd(seed + i * 59) * h, r = w * (0.09 + rnd(seed + i * 61) * 0.26);
    const rg = g.createRadialGradient(x, y, 4, x, y, r);
    const col = i % 3 === 0 ? terang : i % 3 === 1 ? gelap : hangat;
    rg.addColorStop(0, col); rg.addColorStop(0.62, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = (0.19 + rnd(seed + i * 67) * 0.22) * kuat; // r25: kontras kolam nada naik g.fillStyle = rg;
    g.beginPath(); g.ellipse(x, y, r, r * (0.36 + rnd(seed + i * 71) * 0.3), -0.18 + (rnd(seed + i * 73) - 0.5) * 0.4, 0, 7); g.fill();
  }
  // sapuan kuas lebar searah bidang, tiga nada, tepi lembut (alpha rendah,
  // badan sapuan tebal — bukan garis tipis)
  for (let i = 0; i < 150; i++) {
    g.save(); g.translate(rnd(seed + i * 29) * w, rnd(seed + i * 31) * h);
    g.rotate((rnd(seed + i * 37) - 0.5) * 0.3);
    g.fillStyle = i % 3 === 0 ? terang : i % 3 === 1 ? gelap : hangat;
    g.globalAlpha = (0.21 + rnd(seed + i * 41) * 0.22) * kuat;
    g.beginPath(); g.ellipse(0, 0, w * (0.08 + rnd(seed + i * 43) * 0.18), h * (0.02 + rnd(seed + i * 47) * 0.035), 0, 0, 7);
    g.fill(); g.restore();
  }
  g.globalAlpha = 1;
};
const awan = (g: CanvasRenderingContext2D, x: number, y: number, w: number, seed: number, gelap = 'rgba(150,160,205,0.85)') => {
  // sapuan datar berlapis: pita memanjang bertumpuk, dasar hampir rata,
  // lapisan bayangan bergeser turun — bukan puff bulat kartun
  const pita = (cx: number, cy: number, ww: number, hh: number, c0: string, c1: string) => {
    const gr = g.createLinearGradient(0, cy - hh, 0, cy + hh);
    gr.addColorStop(0, c0); gr.addColorStop(0.72, c1); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath();
    g.moveTo(cx - ww / 2, cy + hh * 0.55);
    g.bezierCurveTo(cx - ww * 0.34, cy - hh * 0.95, cx - ww * 0.08, cy - hh * 1.12, cx + ww * 0.1, cy - hh * 0.82);
    g.bezierCurveTo(cx + ww * 0.3, cy - hh * 1.0, cx + ww * 0.44, cy - hh * 0.35, cx + ww / 2, cy + hh * 0.5);
    g.bezierCurveTo(cx + ww * 0.26, cy + hh * 0.82, cx - ww * 0.24, cy + hh * 0.82, cx - ww / 2, cy + hh * 0.55);
    g.closePath(); g.fill(); };
  pita(x + w * 0.03, y + w * 0.075, w * 1.02, w * 0.105, gelap, 'rgba(170,180,218,0.30)');
  pita(x - w * 0.05, y + w * 0.02, w * 0.92, w * 0.115, 'rgba(255,253,248,0.96)', 'rgba(236,240,250,0.55)');
  pita(x + w * 0.14, y - w * 0.055, w * 0.66, w * 0.095, 'rgba(255,255,252,0.98)', 'rgba(240,244,252,0.5)');
  pita(x - w * 0.22, y - w * 0.035, w * 0.5, w * 0.08, 'rgba(255,254,250,0.95)', 'rgba(238,242,250,0.45)');
  // sapuan kuas mendatar di badan awan
  for (let k = 0; k < 9; k++) { const u = rnd(seed + k * 7) - 0.5;
    g.save(); g.translate(x + u * w * 0.8, y + (rnd(seed + k * 11) - 0.5) * w * 0.11);
    g.fillStyle = k % 3 ? 'rgba(255,255,255,0.35)' : gelap;
    g.beginPath(); g.ellipse(0, 0, w * (0.13 + rnd(seed + k * 13) * 0.15), w * 0.016, 0, 0, 7); g.fill(); g.restore(); }
};
type Langit = 'siang' | 'senja' | 'fajar';
const langitTex = (jenis: Langit) => makeTex('langit-' + jenis, 2048, 1152, (g) => {
  const sky = g.createLinearGradient(0, 0, 0, 1152);
  if (jenis === 'siang') { sky.addColorStop(0, '#2a5eb2'); sky.addColorStop(0.45, '#3f77c2'); sky.addColorStop(0.78, '#6796d2'); sky.addColorStop(1, '#9dbede'); }
  else if (jenis === 'senja') { sky.addColorStop(0, '#5a3a8a'); sky.addColorStop(0.35, '#c94a6a'); sky.addColorStop(0.65, '#f07a4a'); sky.addColorStop(0.88, '#ffb060'); sky.addColorStop(1, '#ffd898'); }
  else { sky.addColorStop(0, '#3a5a9a'); sky.addColorStop(0.4, '#7a8ac0'); sky.addColorStop(0.72, '#e8a878'); sky.addColorStop(1, '#ffd9a0'); }
  g.fillStyle = sky; g.fillRect(0, 0, 2048, 1152);
  sapuan(g, 2048, 900, 84, jenis === 'siang' ? ['rgba(214,234,252,0.16)', 'rgba(34,86,168,0.13)', 'rgba(150,196,244,0.14)'] : ['rgba(255,224,192,0.17)', 'rgba(128,64,116,0.14)', 'rgba(255,170,140,0.13)'], 5);
  bidangLapis(g, 2048, 1152, 301,
    jenis === 'siang' ? 'rgb(205,230,252)' : 'rgb(255,232,196)',
    jenis === 'siang' ? 'rgb(38,92,178)' : 'rgb(122,58,112)',
    jenis === 'siang' ? 'rgb(150,198,246)' : 'rgb(255,164,128)', jenis === 'siang' ? 0.52 : 0.8);
  // r30: sapuan langit bidang besar mendatar jenuh (kosong langit turun,
  // saturasi pulih) — goresan lebar nada tengah, bukan garis/noise
  sapuanSubjek(g, 2048, 1152, jenis === 'siang' ? 601 : 607,
    jenis === 'siang' ? 'rgb(196,224,250)' : 'rgb(255,226,190)',
    jenis === 'siang' ? 'rgb(34,84,176)' : 'rgb(128,62,118)',
    jenis === 'siang' ? 'rgb(64,146,232)' : 'rgb(255,146,104)', false, jenis === 'siang' ? 0.85 : 1.0);
  for (let i = 0; i < 22; i++) { g.save(); g.translate(rnd(i*53)*2048, rnd(i*59)*820); g.rotate(-0.16+rnd(i)*0.2);
    g.fillStyle = i%2 ? 'rgba(255,246,224,0.13)' : 'rgba(52,72,140,0.12)';
    g.beginPath(); g.ellipse(0,0,260+rnd(i*3)*380,26+rnd(i*5)*44,0,0,7); g.fill(); g.restore(); }
  // matahari besar + halo
  const sx = jenis === 'siang' ? 420 : 1024, sy = jenis === 'siang' ? 180 : 880, sr = jenis === 'siang' ? 120 : 300;
  const sg = g.createRadialGradient(sx, sy, 10, sx, sy, sr * 3.2);
  sg.addColorStop(0, 'rgba(255,248,216,0.55)'); sg.addColorStop(0.35, 'rgba(255,230,170,0.18)'); sg.addColorStop(1, 'rgba(255,230,170,0)');
  g.fillStyle = sg; g.fillRect(0, 0, 2048, 1152);
  g.beginPath(); g.arc(sx, sy, sr, 0, 7); g.fillStyle = jenis === 'siang' ? '#fff6d2' : '#ffe9b8'; g.fill();
  awan(g, 360, 150, 720, 11, jenis === 'siang' ? 'rgba(150,160,205,0.85)' : 'rgba(190,120,150,0.8)');
  awan(g, 1700, 120, 640, 37, jenis === 'siang' ? 'rgba(150,160,205,0.85)' : 'rgba(190,120,150,0.8)');
  awan(g, 620, 470, 560, 97, jenis === 'siang' ? 'rgba(150,160,205,0.65)' : 'rgba(200,130,160,0.6)');
  awan(g, 1520, 520, 520, 113, jenis === 'siang' ? 'rgba(150,160,205,0.6)' : 'rgba(200,130,160,0.55)');
  awan(g, 1050, 300, 620, 67, jenis === 'siang' ? 'rgba(150,160,205,0.8)' : 'rgba(200,130,160,0.75)');
  // lapis awan jauh kecil + lapis depan besar rendah: langit tidak satu bidang
  awan(g, 180, 640, 460, 131, jenis === 'siang' ? 'rgba(140,155,200,0.55)' : 'rgba(190,120,150,0.5)');
  awan(g, 1880, 700, 520, 149, jenis === 'siang' ? 'rgba(140,155,200,0.5)' : 'rgba(190,120,150,0.45)');
  awan(g, 1024, 820, 900, 167, jenis === 'siang' ? 'rgba(165,178,215,0.42)' : 'rgba(215,150,165,0.4)');
  awan(g, 480, 880, 620, 181, jenis === 'siang' ? 'rgba(175,190,222,0.38)' : 'rgba(225,165,175,0.36)');
  // r24: kolam awan lembut tanpa pita garis — gradasi radial hangat-abu
  // bertumpuk menutup sebagian langit biru (langit% turun, tanpa garis
  // mendatar r23 yang terbaca bergaris)
  for (let i = 0; i < 30; i++) { const y = 40 + rnd(i * 83 + 7) * 760, x = rnd(i * 89 + 3) * 2048;
    const r = 190 + rnd(i * 97) * 330;
    const rg = g.createRadialGradient(x, y, 8, x, y, r);
    const inti = jenis === 'siang' ? (i % 3 ? 'rgba(238,236,228,0.27)' : 'rgba(196,202,218,0.26)') : 'rgba(252,226,204,0.30)';
    rg.addColorStop(0, inti); rg.addColorStop(0.6, inti); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.beginPath(); g.ellipse(x, y, r, r * 0.34, -0.04, 0, 7); g.fill(); }
  // bayangan awan melayang di bidang langit bawah
  for (let i = 0; i < 14; i++) { g.save(); g.translate(rnd(i*61+3)*2048, 560+rnd(i*67)*430); g.rotate(-0.08);
    g.fillStyle = jenis === 'siang' ? 'rgba(58,92,160,0.13)' : 'rgba(110,58,104,0.13)';
    g.beginPath(); g.ellipse(0,0,220+rnd(i*7)*300,30+rnd(i*11)*40,0,0,7); g.fill(); g.restore(); }
  g.strokeStyle = 'rgba(40,36,60,0.75)'; g.lineWidth = 7; g.lineCap = 'round';
  for (let i = 0; i < 7; i++) { const x = 500 + i * 190 + rnd(i * 7) * 70, y = 240 + rnd(i * 11) * 190, w = 34 + rnd(i) * 22;
    g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 0.4, y - w * 0.55, x, y);
    g.quadraticCurveTo(x + w * 0.4, y - w * 0.55, x + w, y); g.stroke(); }
  // bukit jauh berlapis (3 lapis, bidang besar)
  const bukit = (yBase: number, amp: number, col: string, seed: number) => {
    g.fillStyle = col; g.beginPath(); g.moveTo(0, 1152); g.lineTo(0, yBase);
    for (let x = 0; x <= 2048; x += 128) g.lineTo(x, yBase - Math.abs(Math.sin(x * 0.0016 + seed)) * amp - rnd(seed + x) * amp * 0.25);
    g.lineTo(2048, 1152); g.closePath(); g.fill(); };
  if (jenis === 'siang') { bukit(950, 240, 'rgba(128,162,138,0.62)', 2); bukit(1010, 190, 'rgba(100,142,112,0.82)', 5); bukit(1075, 130, 'rgba(76,120,82,0.95)', 7); }
  else { bukit(950, 240, 'rgba(128,84,116,0.58)', 2); bukit(1010, 190, 'rgba(104,66,98,0.8)', 5); bukit(1075, 130, 'rgba(76,50,78,0.95)', 7); }
  // garis pohon di punggung bukit depan + dab tekstur lereng
  for (let i = 0; i < 90; i++) { const x = rnd(i*71)*2048, y = 1015 + rnd(i*73)*105, r = 16 + rnd(i*79)*30;
    g.fillStyle = jenis === 'siang' ? (i%2 ? 'rgba(52,96,58,0.55)' : 'rgba(88,136,82,0.5)') : (i%2 ? 'rgba(62,40,68,0.55)' : 'rgba(96,62,88,0.5)');
    g.beginPath(); g.ellipse(x, y, r, r*0.72, 0, 0, 7); g.fill(); }
  dab(g, 2048, 1152, 180, jenis === 'siang' ? ['rgba(220,240,200,0.12)','rgba(60,110,70,0.12)'] : ['rgba(255,214,190,0.10)','rgba(80,52,86,0.12)'], 197, 70, 13);
  sapuan(g, 2048, 1152, 46, ['rgba(255,255,255,0.09)', 'rgba(30,40,80,0.08)', 'rgba(255,226,190,0.08)'], 91);
  dab(g, 2048, 980, 150, ['rgba(255,248,232,0.10)', 'rgba(70,100,180,0.09)', 'rgba(190,220,250,0.09)'], 101, 90, 15);
  // r36: sapuan langit panjang lebar alpha rendah — bintik oval r35
  // dilembutkan jadi pita kuas mendatar; variasi blok dijaga massa tinta
  for (let i = 0; i < 650; i++) {
    g.save();
    g.translate(rnd(1201 + i * 223) * 2048, rnd(1213 + i * 227) * 1000);
    g.rotate(-0.03 + (rnd(1217 + i * 229) - 0.5) * 0.10);
    g.fillStyle = jenis === 'siang'
      ? ['rgba(255,252,244,0.12)', 'rgba(28,72,150,0.11)', 'rgba(140,190,240,0.12)'][i % 3]
      : ['rgba(255,240,214,0.12)', 'rgba(104,52,104,0.11)', 'rgba(255,170,130,0.12)'][i % 3];
    g.beginPath();
    g.ellipse(0, 0, 110 + rnd(1223 + i * 233) * 200, 10 + rnd(1229 + i * 239) * 13, 0, 0, 7);
    g.fill(); g.restore();
  }
});
const kayuTex = (key: string, base: string, gelap: string, terang: string) => { const t = makeTex(key, 1024, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, terang); gr.addColorStop(0.45, base); gr.addColorStop(1, gelap);
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  // papan vertikal besar
  for (let i = 0; i < 8; i++) { const x = i * 128;
    g.fillStyle = ['rgba(255,230,190,0.22)','rgba(52,28,16,0.22)','rgba(255,196,150,0.17)','rgba(70,40,24,0.17)'][i%4]; g.fillRect(x, 0, 128, 512);
    g.fillStyle = 'rgba(30,16,8,0.55)'; g.fillRect(x, 0, 5, 512);
    g.fillStyle = 'rgba(255,236,200,0.28)'; g.fillRect(x + 5, 0, 3, 512); }
  sapuan(g, 1024, 512, 110, ['rgba(255,226,180,0.19)', 'rgba(64,36,20,0.16)', 'rgba(255,190,120,0.14)', 'rgba(120,70,44,0.13)'], 13);
  const vg = g.createLinearGradient(0, 0, 0, 512);
  vg.addColorStop(0, 'rgba(255,244,214,0.20)'); vg.addColorStop(0.38, 'rgba(255,244,214,0)');
  vg.addColorStop(0.78, 'rgba(42,24,14,0.07)'); vg.addColorStop(1, 'rgba(42,24,14,0.22)');
  g.fillStyle = vg; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 26; i++) { g.save(); g.translate(rnd(i*29)*1024, rnd(i*31)*512); g.rotate(-0.35);
    g.fillStyle = i%2 ? 'rgba(255,232,190,0.13)' : 'rgba(44,22,10,0.13)';
    g.beginPath(); g.ellipse(0,0,150+rnd(i)*180,16+rnd(i*3)*22,0,0,7); g.fill(); g.restore(); }
  bidangLapis(g, 1024, 512, 401, 'rgb(255,234,196)', 'rgb(66,36,20)', 'rgb(255,190,130)', 0.8);
  dab(g, 1024, 512, 520, ['rgba(255,232,196,0.30)', 'rgba(84,50,30,0.27)', 'rgba(255,204,156,0.24)', 'rgba(128,84,54,0.22)'], 103, 40, 8, Math.PI / 2);
  for (let i = 0; i < 22; i++) { g.strokeStyle = i % 3 ? 'rgba(60,32,16,0.20)' : 'rgba(255,220,170,0.18)';
    g.lineWidth = 3 + rnd(i) * 5; g.beginPath(); const x = rnd(i * 3) * 1024; g.moveTo(x, 0);
    g.bezierCurveTo(x + 12, 170, x - 12, 340, x + 5, 512); g.stroke(); }
  sapuanSubjek(g, 1024, 512, 503, 'rgb(255,238,205)', 'rgb(96,62,40)', 'rgb(232,178,128)', true, 1.45);
  sapuanSubjek(g, 1024, 512, 703, 'rgb(238,204,156)', 'rgb(122,78,48)', 'rgb(210,138,88)', true, 0.48);
  garisPanel(g, 1024, 512, 'rgb(96,62,40)', 'rgb(255,238,205)');
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1); return t; };
// dinding interior berlapis: papan sempit kontras, balok mendatar, panel bawah,
// simpul kayu, sapuan cahaya jendela diagonal — kosong interior r6 73-82% vs acuan 39-59%
const dindingTex = (key: string, base: string, gelap: string, terang: string) => { const t = makeTex(key, 1024, 640, (g) => {
  const gr = g.createLinearGradient(0, 0, 1024, 640);
  gr.addColorStop(0, terang); gr.addColorStop(0.5, base); gr.addColorStop(1, gelap);
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 640);
  for (let i = 0; i < 16; i++) { const x = i * 64;
    g.fillStyle = ['rgba(255,230,186,0.15)','rgba(86,56,32,0.13)','rgba(240,204,158,0.12)','rgba(104,72,44,0.11)'][i%4]; g.fillRect(x, 0, 64, 640);
    g.fillStyle = 'rgba(70,46,26,0.55)'; g.fillRect(x, 0, 6, 640);
    g.fillStyle = 'rgba(255,240,205,0.4)'; g.fillRect(x + 6, 0, 4, 640);
    for (let k = 0; k < 3; k++) { const y = 60 + rnd(i * 7 + k * 13) * 520;
      g.strokeStyle = 'rgba(58,34,16,0.55)'; g.lineWidth = 4;
      g.beginPath(); g.ellipse(x + 32, y, 11, 17, 0, 0, 7); g.stroke();
      g.fillStyle = 'rgba(46,26,12,0.6)'; g.beginPath(); g.ellipse(x + 32, y, 4.5, 7, 0, 0, 7); g.fill(); } }
  // balok mendatar + panel bawah berbingkai
  for (const y of [118, 392]) { g.fillStyle = 'rgba(96,64,38,0.72)'; g.fillRect(0, y, 1024, 30);
    g.fillStyle = 'rgba(255,238,200,0.35)'; g.fillRect(0, y + 30, 1024, 6); }
  for (let i = 0; i < 6; i++) { const x = 28 + i * 168;
    g.strokeStyle = 'rgba(92,60,36,0.66)'; g.lineWidth = 10; g.strokeRect(x, 448, 132, 158);
    g.strokeStyle = 'rgba(255,236,196,0.4)'; g.lineWidth = 4; g.strokeRect(x + 12, 460, 108, 134); }
  // paku/baut baris balok
  for (let i = 0; i < 24; i++) for (const y of [133, 407]) {
    g.fillStyle = 'rgba(30,22,18,0.9)'; g.beginPath(); g.arc(24 + i * 43, y, 6, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,240,210,0.5)'; g.beginPath(); g.arc(22 + i * 43, y - 2, 2.4, 0, 7); g.fill(); }
  // cahaya jendela diagonal painterly
  const lg = g.createLinearGradient(0, 0, 1024, 640);
  lg.addColorStop(0, 'rgba(255,240,202,0.30)'); lg.addColorStop(0.45, 'rgba(255,240,202,0.10)');
  lg.addColorStop(0.8, 'rgba(96,64,40,0.10)'); lg.addColorStop(1, 'rgba(96,64,40,0.16)');
  g.fillStyle = lg; g.fillRect(0, 0, 1024, 640);
  sapuan(g, 1024, 640, 150, ['rgba(255,232,190,0.20)', 'rgba(110,74,46,0.17)', 'rgba(255,202,140,0.16)', 'rgba(140,110,80,0.13)'], 47);
  for (let i = 0; i < 18; i++) { const x=rnd(i*37)*1024, y=rnd(i*41)*640, r=90+rnd(i*7)*170;
    const rg=g.createRadialGradient(x,y,4,x,y,r);
    const col=i%2?'255,236,198':'122,88,58'; rg.addColorStop(0,`rgba(${col},0.19)`); rg.addColorStop(1,`rgba(${col},0)`);
    g.fillStyle=rg; g.beginPath(); g.arc(x,y,r,0,7); g.fill(); }
  bidangLapis(g, 1024, 640, 409, 'rgb(255,240,206)', 'rgb(104,70,42)', 'rgb(255,204,150)', 0.6);
  dab(g, 1024, 640, 700, ['rgba(255,238,204,0.32)', 'rgba(110,76,48,0.29)', 'rgba(246,214,170,0.25)', 'rgba(142,108,78,0.22)'], 107, 38, 8, Math.PI / 2);
  sapuanSubjek(g, 1024, 640, 509, 'rgb(255,244,216)', 'rgb(116,84,56)', 'rgb(240,202,156)', true, 1.72);
  sapuanSubjek(g, 1024, 640, 719, 'rgb(240,212,168)', 'rgb(134,96,62)', 'rgb(220,164,112)', true, 0.52);
  garisPanel(g, 1024, 640, 'rgb(116,84,56)', 'rgb(255,244,216)', 86, 220);
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t; };
// r34: tekstur skyline sapuan painterly bidang — kolam nada + sapuan lebar
// mendatar/diagonal saja. Tanpa papan vertikal, simpul, panel, atau garis
// sambungan dindingTex yang terbaca jerami pada bangunan jauh r33.
const skylineTex = (key: string, base: string, gelap: string, terang: string, hangat: string) =>
  makeTex(key, 1024, 640, (g) => {
    const gr = g.createLinearGradient(0, 0, 1024, 640);
    gr.addColorStop(0, terang); gr.addColorStop(0.48, base); gr.addColorStop(1, gelap);
    g.fillStyle = base; g.fillRect(0, 0, 1024, 640);
    g.globalAlpha = 0.58; g.fillStyle = gr; g.fillRect(0, 0, 1024, 640); g.globalAlpha = 1;
    bidangLapis(g, 1024, 640, 811, terang, gelap, hangat, 0.62);
    // r35: variasi nada skala blok diagonal — petak besar selang-seling
    // terang/gelap/hangat supaya bidang tidak mulus (kosong turun),
    // tetap sapuan bidang, bukan papan vertikal jerami
    for (let r = 0; r < 5; r++) for (let c = 0; c < 8; c++) {
      g.save(); g.translate(c * 128 + 64, r * 128 + 64); g.rotate((r + c) % 2 ? 0.10 : -0.10);
      g.fillStyle = [terang, gelap, hangat, base][(r * 3 + c) % 4];
      g.globalAlpha = 0.20 + ((r + c) % 3) * 0.07;
      g.beginPath(); g.ellipse(0, 0, 92, 54, 0, 0, 7); g.fill(); g.restore();
    }
    g.globalAlpha = 1;
    // sapuan bidang lebar searah fasad jauh: badan tebal, alpha bertumpuk,
    // tidak ada garis tipis vertikal
    for (let i = 0; i < 190; i++) {
      g.save();
      g.translate(rnd(821 + i * 131) * 1024, rnd(827 + i * 137) * 640);
      g.rotate(-0.055 + (rnd(829 + i * 139) - 0.5) * 0.17);
      g.fillStyle = [terang, gelap, hangat, base][i % 4];
      g.globalAlpha = 0.28 + rnd(839 + i * 149) * 0.26;
      g.beginPath();
      g.ellipse(0, 0, 62 + rnd(853 + i * 151) * 150, 15 + rnd(857 + i * 157) * 30, 0, 0, 7);
      g.fill(); g.restore();
    }
    // kolam cahaya/bayangan diagonal besar, tepi radial lembut
    for (let i = 0; i < 42; i++) {
      const x = rnd(863 + i * 163) * 1024, y = rnd(877 + i * 167) * 640;
      const r = 130 + rnd(881 + i * 173) * 290;
      const rg = g.createRadialGradient(x, y, 5, x, y, r);
      const col = [terang, gelap, hangat][i % 3];
      rg.addColorStop(0, col); rg.addColorStop(0.58, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = 0.24 + rnd(883 + i * 179) * 0.22;
      g.fillStyle = rg;
      g.beginPath(); g.ellipse(x, y, r, r * 0.42, -0.08, 0, 7); g.fill();
    }
    // r35: goresan kuas diagonal pendek kontras — variasi lokal skala
    // blok, arah diagonal (bukan slat vertikal jerami, bukan noise titik)
    for (let i = 0; i < 520; i++) {
      g.save();
      g.translate(rnd(901 + i * 181) * 1024, rnd(907 + i * 191) * 640);
      g.rotate(-0.30 + (rnd(911 + i * 193) - 0.5) * 0.24);
      g.fillStyle = [terang, gelap, hangat][i % 3];
      g.globalAlpha = 0.11 + rnd(919 + i * 197) * 0.10;
      g.beginPath();
      g.ellipse(0, 0, 70 + rnd(929 + i * 199) * 110, 9 + rnd(937 + i * 211) * 12, 0, 0, 7);
      g.fill(); g.restore();
    }
    g.globalAlpha = 1;
  });
// r44: bahan painterly subjek dalam frame SKALA TERBACA — blok bidang
// jauh lebih besar (512x213, 2 kolom x 3 baris per tekstur) dengan sapuan
// kuas lebar memanjang (panjang 180-380px, tebal 26-52px) yang terbaca
// di 720, mortar nada tengah #6b4a34 (bukan hitam #1c120c r39-r43 yang
// menaikkan gelap t03 ke 13,2), gradasi blok tidak jatuh ke mortar gelap,
// tepi blok cokelat tengah + highlight krem. Kontras antar-blok/sapuan
// tetap ada untuk tepi, tanpa piksel nyaris hitam.
const bataPainterlyTex = (key: string, palet: string[], mortar = '#6b4a34') =>
  makeTex(key + '-r44', 1024, 640, (g) => {
    g.fillStyle = mortar; g.fillRect(0, 0, 1024, 640);
    const bh = 213, bw = 512;
    for (let r = 0; r < 3; r++) {
      const off = r % 2 ? -bw / 2 : 0;
      for (let c = -1; c < 3; c++) {
        const x = off + c * bw, y = r * bh;
        const col = palet[Math.abs(r * 3 + c * 2) % palet.length];
        const col2 = palet[Math.abs(r * 3 + c * 2 + 1) % palet.length];
        const gr = g.createLinearGradient(x, y, x + bw, y + bh);
        gr.addColorStop(0, col2); gr.addColorStop(0.45, col); gr.addColorStop(1, col2);
        g.fillStyle = gr;
        g.beginPath(); g.roundRect(x + 9, y + 9, bw - 18, bh - 18, 26); g.fill();
        // sapuan kuas lebar skala terbaca, arah bidang miring ringan
        for (let k = 0; k < 14; k++) {
          g.save();
          g.translate(x + 50 + rnd(r * 131 + c * 37 + k * 17) * (bw - 100),
            y + 30 + rnd(r * 137 + c * 41 + k * 19) * (bh - 60));
          g.rotate(-0.10 + (rnd(r * 7 + k * 23) - 0.5) * 0.20);
          g.fillStyle = k % 3 === 0 ? 'rgba(255,240,208,0.34)'
            : k % 3 === 1 ? 'rgba(92,60,38,0.30)' : 'rgba(255,222,178,0.26)';
          g.beginPath();
          g.ellipse(0, 0, 95 + rnd(k * 29 + r * 3) * 105, 15 + rnd(k * 31) * 13, 0, 0, 7);
          g.fill(); g.restore();
        }
        g.strokeStyle = 'rgba(84,56,38,0.78)'; g.lineWidth = 10;
        g.beginPath(); g.roundRect(x + 24, y + 22, bw - 48, bh - 44, 20); g.stroke();
        g.fillStyle = 'rgba(255,242,214,0.62)'; g.fillRect(x + 22, y + 15, bw - 44, 16);
        g.fillStyle = 'rgba(96,62,40,0.55)'; g.fillRect(x + 22, y + bh - 31, bw - 44, 16);
      }
    }
    bidangLapis(g, 1024, 640, 1207, 'rgb(255,240,210)', 'rgb(122,84,58)', 'rgb(232,184,132)', 0.42);
  });
const lantaiTex = (key: string) => { const t = makeTex(key, 1024, 640, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 640);
  gr.addColorStop(0, '#c09a68'); gr.addColorStop(0.55, '#a37c50'); gr.addColorStop(1, '#86643f');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 640);
  for (let i = 0; i < 10; i++) { const y = i * 64;
    g.fillStyle = i % 2 ? 'rgba(255,234,198,0.14)' : 'rgba(96,66,40,0.13)'; g.fillRect(0, y, 1024, 64);
    g.fillStyle = 'rgba(82,56,34,0.58)'; g.fillRect(0, y, 1024, 6);
    g.fillStyle = 'rgba(255,240,205,0.32)'; g.fillRect(0, y + 6, 1024, 4);
    const sambung = rnd(i * 17) * 1024;
    g.fillStyle = 'rgba(36,20,10,0.7)'; g.fillRect(sambung, y, 6, 64); }
  for (let i = 0; i < 46; i++) { g.strokeStyle = i % 3 ? 'rgba(62,38,18,0.34)' : 'rgba(255,224,176,0.3)';
    g.lineWidth = 3 + rnd(i) * 5; g.beginPath(); const y = rnd(i * 3) * 640; g.moveTo(0, y);
    g.bezierCurveTo(340, y + 10, 680, y - 10, 1024, y + 4); g.stroke(); }
  sapuan(g, 1024, 640, 120, ['rgba(255,236,198,0.18)', 'rgba(110,78,50,0.16)', 'rgba(240,210,170,0.13)'], 59);
  bidangLapis(g, 1024, 640, 419, 'rgb(255,242,210)', 'rgb(104,72,44)', 'rgb(244,208,160)', 0.65);
  dab(g, 1024, 640, 620, ['rgba(255,240,208,0.29)', 'rgba(110,78,50,0.26)', 'rgba(242,216,176,0.22)'], 109, 42, 9);
  sapuanSubjek(g, 1024, 640, 521, 'rgb(255,246,220)', 'rgb(118,86,58)', 'rgb(242,210,168)', false, 1.72);
  sapuanSubjek(g, 1024, 640, 709, 'rgb(242,216,174)', 'rgb(138,100,66)', 'rgb(224,172,120)', false, 0.52);
  garisPanel(g, 1024, 640, 'rgb(118,86,58)', 'rgb(255,246,220)', 96, 256);
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t; };
// r73: lantai interior PAPAN MEMANJANG -- papan panjang searah kedalaman
// (kolom kanvas = arah z lantai), sambungan ujung jarang berselang-seling,
// serat memanjang + kolam nada painterly; TANPA garis panel melintang
// yang membuat lantai terbaca petak ubin (lantaiTex lama + garisPanel).
const papanLantaiR73Tex = (key: string) => { const t = makeTex(key, 1024, 1024, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 1024);
  gr.addColorStop(0, '#bd9666'); gr.addColorStop(0.55, '#a37c50'); gr.addColorStop(1, '#86643f');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 8; i++) { const x = i * 128;
    g.fillStyle = ['rgba(255,234,198,0.16)','rgba(96,66,40,0.15)','rgba(240,210,170,0.13)','rgba(110,78,50,0.13)'][i % 4];
    g.fillRect(x, 0, 128, 1024);
    g.fillStyle = 'rgba(72,48,28,0.62)'; g.fillRect(x, 0, 6, 1024);
    g.fillStyle = 'rgba(255,240,205,0.30)'; g.fillRect(x + 6, 0, 4, 1024);
    // satu sambungan ujung per papan, posisi berselang-seling
    const y = 140 + rnd(i * 23) * 740;
    g.fillStyle = 'rgba(52,34,18,0.66)'; g.fillRect(x, y, 128, 7);
    g.fillStyle = 'rgba(255,240,205,0.26)'; g.fillRect(x, y + 7, 128, 4);
    // simpul kayu jarang
    for (let k = 0; k < 2; k++) { const ky = rnd(i * 31 + k * 17) * 1024;
      g.strokeStyle = 'rgba(70,46,26,0.5)'; g.lineWidth = 4;
      g.beginPath(); g.ellipse(x + 64, ky, 13, 22, 0, 0, 7); g.stroke(); } }
  // serat memanjang searah papan
  for (let i = 0; i < 90; i++) { g.strokeStyle = i % 3 ? 'rgba(62,38,18,0.30)' : 'rgba(255,224,176,0.27)';
    g.lineWidth = 3 + rnd(i) * 5; g.beginPath(); const x = rnd(i * 3) * 1024; g.moveTo(x, 0);
    g.bezierCurveTo(x + 14, 340, x - 14, 680, x + 6, 1024); g.stroke(); }
  bidangLapis(g, 1024, 1024, 733, 'rgb(255,242,210)', 'rgb(104,72,44)', 'rgb(244,208,160)', 0.55);
  sapuanSubjek(g, 1024, 1024, 739, 'rgb(255,246,220)', 'rgb(118,86,58)', 'rgb(242,210,168)', true, 0.9);
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1); return t; };
// r73: bahan painterly BIDANG SUBJEK wide t03/t15 -- kolam nada besar +
// sapuan kuas lebar diagonal sepalet panel, tanpa jeruji/petak/corak kecil.
const bidangPainterlyR73Tex = (key: string, base: string, gelap: string, terang: string) => {
  const t = makeTex(key, 1024, 640, (g) => {
    const gr = g.createLinearGradient(0, 0, 1024, 640);
    gr.addColorStop(0, terang); gr.addColorStop(0.5, base); gr.addColorStop(1, gelap);
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 640);
    bidangLapis(g, 1024, 640, 743, 'rgb(255,240,210)', 'rgb(44,28,16)', 'rgb(240,200,150)', 0.85);
    for (let i = 0; i < 70; i++) { g.save();
      g.translate(rnd(i * 37) * 1024, rnd(i * 41) * 640); g.rotate(-0.32 + (rnd(i * 43) - 0.5) * 0.25);
      g.fillStyle = i % 3 === 0 ? 'rgba(255,238,204,0.20)' : i % 3 === 1 ? 'rgba(40,24,12,0.20)' : 'rgba(255,206,150,0.16)';
      g.beginPath(); g.ellipse(0, 0, 150 + rnd(i * 47) * 230, 17 + rnd(i * 53) * 26, 0, 0, 7);
      g.fill(); g.restore(); }
    sapuanSubjek(g, 1024, 640, 751, 'rgb(255,244,214)', 'rgb(60,38,22)', 'rgb(238,196,144)', false, 0.8);
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

// r76: bidang yang benar-benar terlihat kamera t03 -- langit sapuan awan
// kontras (bukan bidang biru datar r61), sirap lereng atap, papan dek
// foreground. Sapuan besar terang/gelap supaya tepi terbaca di 720.
const langitSapuanR76Tex = () => makeTex('langit-sapuan-r76', 1024, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, 'rgba(30,66,128,1)'); gr.addColorStop(0.6, 'rgba(44,92,158,1)');
  gr.addColorStop(0.88, 'rgba(66,116,178,0.96)'); gr.addColorStop(1, 'rgba(80,130,190,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 130; i++) { g.save();
    g.translate(rnd(7601 + i * 17) * 1024, rnd(7611 + i * 19) * 440);
    g.rotate(-0.05 + (rnd(7621 + i * 23) - 0.5) * 0.1);
    g.fillStyle = i % 3 === 0 ? 'rgba(18,44,92,0.30)' : i % 3 === 1 ? 'rgba(150,188,228,0.28)' : 'rgba(96,142,204,0.27)';
    g.beginPath(); g.ellipse(0, 0, 90 + rnd(7631 + i * 29) * 200, 10 + rnd(7641 + i * 31) * 20, 0, 0, 7);
    g.fill(); g.restore(); }
  // gumpalan awan: bawah gelap tinta-biru, atas krem-terang, tepi tegas
  for (let i = 0; i < 30; i++) { const x = rnd(7701 + i * 37) * 1024, y = 24 + rnd(7711 + i * 41) * 360;
    const w = 42 + rnd(7721 + i * 43) * 84, h = 13 + rnd(7731 + i * 47) * 17;
    g.fillStyle = 'rgba(22,48,96,0.40)';
    g.beginPath(); g.ellipse(x, y + h * 0.42, w, h * 0.72, -0.02, 0, 7); g.fill();
    g.fillStyle = i % 2 ? 'rgba(196,220,242,0.36)' : 'rgba(170,200,234,0.33)';
    g.beginPath(); g.ellipse(x, y, w, h, -0.02, 0, 7); g.fill();
    g.fillStyle = 'rgba(232,242,252,0.38)';
    g.beginPath(); g.ellipse(x - w * 0.22, y - h * 0.34, w * 0.55, h * 0.52, -0.02, 0, 7); g.fill(); }
});
const dekPapanR76Tex = () => { const t = makeTex('dek-papan-r76', 1024, 512, (g) => {
  const tones = ['#8a6248', '#6e4e34', '#9a7250', '#7c5a3c', '#86603f', '#75543a'];
  for (let r = 0; r < 6; r++) { const y = r * 86;
    g.fillStyle = tones[r]; g.fillRect(0, y, 1024, 86);
    g.fillStyle = 'rgba(255,232,190,0.34)'; g.fillRect(0, y, 1024, 7);
    g.fillStyle = 'rgba(30,18,10,0.58)'; g.fillRect(0, y + 76, 1024, 10);
    for (let i = 0; i < 46; i++) { g.save();
      g.translate(rnd(7801 + r * 131 + i * 17) * 1024, y + 12 + rnd(7811 + i * 19) * 56);
      g.fillStyle = i % 2 ? 'rgba(255,226,178,0.28)' : 'rgba(44,28,16,0.30)';
      g.beginPath(); g.ellipse(0, 0, 60 + rnd(7821 + i * 23) * 130, 4 + rnd(7831 + i * 29) * 6, 0, 0, 7);
      g.fill(); g.restore(); }
    const jx = (r % 3) * 300 + 140;
    g.fillStyle = 'rgba(30,18,10,0.8)'; g.fillRect(jx, y, 8, 86);
    g.fillStyle = 'rgba(255,232,190,0.45)'; g.fillRect(jx + 8, y, 4, 86);
    for (const dx of [36, 988]) { g.fillStyle = '#2c1c12';
      g.beginPath(); g.arc(dx, y + 43, 9, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,240,210,0.8)';
      g.beginPath(); g.arc(dx - 3, y + 40, 3.4, 0, 7); g.fill(); } }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const atapSirapR76Tex = () => { const t = makeTex('atap-sirap-r76', 1024, 512, (g) => {
  g.fillStyle = '#4e3a28'; g.fillRect(0, 0, 1024, 512);
  const tones = ['#7c5a3c', '#8a6844', '#6e4e34', '#96714c'];
  for (let r = 0; r < 7; r++) { const y = r * 74;
    for (let c = -1; c < 9; c++) { const x = c * 128 + (r % 2) * 64;
      g.fillStyle = tones[(r + c + 9) % 4];
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 124, y); g.lineTo(x + 124, y + 52);
      g.arc(x + 62, y + 52, 62, 0, Math.PI); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(28,17,9,0.60)'; g.lineWidth = 7; g.stroke();
      g.fillStyle = 'rgba(255,230,186,0.35)'; g.fillRect(x + 6, y + 4, 112, 8); } }
  for (let i = 0; i < 160; i++) { g.save();
    g.translate(rnd(7901 + i * 17) * 1024, rnd(7911 + i * 19) * 512);
    g.fillStyle = i % 2 ? 'rgba(255,226,178,0.20)' : 'rgba(36,22,12,0.24)';
    g.beginPath(); g.ellipse(0, 0, 46 + rnd(7921 + i * 23) * 90, 5 + rnd(7931 + i * 29) * 7, -0.1, 0, 7);
    g.fill(); g.restore(); }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };


// r78: bidang besar NADA RATA bertepi tinta t03 -- langit datar + awan
// siluet ber-outline, dek 3 papan lebar, lereng 3 baris sirap besar.
// Bidang rata menaikkan kosong (blok std rendah), garis tinta tebal
// menaikkan tepi, tanpa corak kecil yang membuat frame ramai.
const langitRataR78Tex = () => makeTex('langit-rata-r78', 1024, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, 'rgba(38,78,142,1)'); gr.addColorStop(0.75, 'rgba(62,110,172,1)');
  gr.addColorStop(1, 'rgba(84,132,190,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  const awan: [number,number,number][] = [[180,84,105],[540,58,130],[880,92,110],[360,178,82],[760,190,95]];
  for (const [x,y,w] of awan) {
    g.fillStyle = 'rgba(202,226,246,0.88)'; g.strokeStyle = 'rgba(20,42,84,0.80)'; g.lineWidth = 7;
    g.beginPath();
    g.moveTo(x-w, y+w*0.18);
    g.bezierCurveTo(x-w, y-w*0.16, x-w*0.55, y-w*0.30, x-w*0.30, y-w*0.20);
    g.bezierCurveTo(x-w*0.12, y-w*0.46, x+w*0.34, y-w*0.46, x+w*0.52, y-w*0.18);
    g.bezierCurveTo(x+w*0.88, y-w*0.20, x+w, y+w*0.02, x+w, y+w*0.18);
    g.closePath(); g.fill(); g.stroke();
  }
});
const dekRataR78Tex = () => { const t = makeTex('dek-rata-r78', 1024, 512, (g) => {
  const tones = ['#8a6248', '#77543a', '#93704e'];
  for (let r = 0; r < 3; r++) { const y = r * 171;
    g.fillStyle = tones[r]; g.fillRect(0, y, 1024, 171);
    g.fillStyle = 'rgba(255,232,190,0.30)'; g.fillRect(0, y, 1024, 12);
    g.fillStyle = 'rgba(26,16,9,0.88)'; g.fillRect(0, y + 156, 1024, 15);
    const jx = (r % 3) * 330 + 170;
    g.fillRect(jx, y, 13, 171);
    g.fillStyle = 'rgba(255,232,190,0.40)'; g.fillRect(jx + 13, y, 6, 171); }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const atapRataR78Tex = () => { const t = makeTex('atap-rata-r78', 1024, 512, (g) => {
  const tones = ['#7c5a3c', '#8a6844', '#6e4e34'];
  for (let r = 0; r < 3; r++) { const y = r * 171;
    for (let c = -1; c < 4; c++) { const x = c * 300 + (r % 2) * 150;
      g.fillStyle = tones[(r + c + 4) % 3];
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 292, y); g.lineTo(x + 292, y + 120);
      g.arc(x + 146, y + 120, 146, 0, Math.PI); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(26,16,9,0.85)'; g.lineWidth = 13; g.stroke();
      g.fillStyle = 'rgba(255,230,186,0.28)'; g.fillRect(x + 14, y + 10, 264, 14); } }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

// r77: langit fajar sapuan awan hangat t15 (zona langit atas terlihat)
const langitFajarR77Tex = () => makeTex('langit-fajar-r77', 1024, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, 'rgba(84,74,128,1)'); gr.addColorStop(0.55, 'rgba(176,116,118,1)');
  gr.addColorStop(0.88, 'rgba(232,164,110,0.96)'); gr.addColorStop(1, 'rgba(244,190,128,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 120; i++) { g.save();
    g.translate(rnd(8101 + i * 17) * 1024, rnd(8111 + i * 19) * 440);
    g.rotate(-0.04 + (rnd(8121 + i * 23) - 0.5) * 0.09);
    g.fillStyle = i % 3 === 0 ? 'rgba(70,54,96,0.40)' : i % 3 === 1 ? 'rgba(252,214,168,0.40)' : 'rgba(214,140,118,0.38)';
    g.beginPath(); g.ellipse(0, 0, 90 + rnd(8131 + i * 29) * 200, 10 + rnd(8141 + i * 31) * 20, 0, 0, 7);
    g.fill(); g.restore(); }
  for (let i = 0; i < 34; i++) { const x = rnd(8201 + i * 37) * 1024, y = 24 + rnd(8211 + i * 41) * 340;
    const w = 42 + rnd(8221 + i * 43) * 84, h = 13 + rnd(8231 + i * 47) * 17;
    g.fillStyle = 'rgba(84,58,96,0.50)';
    g.beginPath(); g.ellipse(x, y + h * 0.42, w, h * 0.72, -0.02, 0, 7); g.fill();
    g.fillStyle = i % 2 ? 'rgba(250,206,160,0.48)' : 'rgba(238,178,142,0.44)';
    g.beginPath(); g.ellipse(x, y, w, h, -0.02, 0, 7); g.fill(); }
});

// r79: bidang rata bertepi yang sama ke t15 -- langit fajar datar +
// awan siluet ber-outline, dek 3 papan lebar senja, lereng 3 baris
// sirap besar senja. Tujuan kosong t15 pulih seperti t03 r78.
const langitFajarRataR79Tex = () => makeTex('langit-fajar-rata-r79', 1024, 512, (g) => {
  const bands: [string,number,number][] = [['rgba(96,82,138,1)',0,150],['rgba(168,110,126,1)',150,170],['rgba(226,156,108,1)',320,120],['rgba(244,192,130,0)',440,72]];
  for (const [c,y,h] of bands) { g.fillStyle = c; g.fillRect(0, y, 1024, h); }
  g.fillStyle = 'rgba(52,38,72,0.55)'; g.fillRect(0, 146, 1024, 6); g.fillRect(0, 316, 1024, 6);
  const awan: [number,number,number][] = [[190,86,105],[560,64,128],[880,96,108],[370,206,84],[770,218,96]];
  for (const [x,y,w] of awan) {
    g.fillStyle = 'rgba(252,222,188,0.92)'; g.strokeStyle = 'rgba(64,44,80,0.82)'; g.lineWidth = 7;
    g.beginPath();
    g.moveTo(x-w, y+w*0.18);
    g.bezierCurveTo(x-w, y-w*0.16, x-w*0.55, y-w*0.30, x-w*0.30, y-w*0.20);
    g.bezierCurveTo(x-w*0.12, y-w*0.46, x+w*0.34, y-w*0.46, x+w*0.52, y-w*0.18);
    g.bezierCurveTo(x+w*0.88, y-w*0.20, x+w, y+w*0.02, x+w, y+w*0.18);
    g.closePath(); g.fill(); g.stroke();
  }
});
const dekRataSenjaR79Tex = () => { const t = makeTex('dek-rata-senja-r79', 1024, 512, (g) => {
  const tones = ['#7a5540', '#684634', '#84604a'];
  for (let r = 0; r < 3; r++) { const y = r * 171;
    g.fillStyle = tones[r]; g.fillRect(0, y, 1024, 171);
    g.fillStyle = 'rgba(255,214,170,0.28)'; g.fillRect(0, y, 1024, 12);
    g.fillStyle = 'rgba(24,14,10,0.88)'; g.fillRect(0, y + 156, 1024, 15);
    const jx = (r % 3) * 330 + 170;
    g.fillRect(jx, y, 13, 171);
    g.fillStyle = 'rgba(255,214,170,0.38)'; g.fillRect(jx + 13, y, 6, 171); }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const atapRataSenjaR79Tex = () => { const t = makeTex('atap-rata-senja-r79', 1024, 512, (g) => {
  const tones = ['#6e4e3a', '#7c5a42', '#60422e'];
  for (let r = 0; r < 3; r++) { const y = r * 171;
    for (let c = -1; c < 4; c++) { const x = c * 300 + (r % 2) * 150;
      g.fillStyle = tones[(r + c + 4) % 3];
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 292, y); g.lineTo(x + 292, y + 120);
      g.arc(x + 146, y + 120, 146, 0, Math.PI); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(24,14,10,0.85)'; g.lineWidth = 13; g.stroke();
      g.fillStyle = 'rgba(255,214,170,0.26)'; g.fillRect(x + 14, y + 10, 264, 14); } }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const tanahTex = () => { const t = makeTex('tanah', 1024, 1024, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 1024);
  gr.addColorStop(0, '#c8a878'); gr.addColorStop(0.5, '#b28e5e'); gr.addColorStop(1, '#94744c');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 240; i++) { const x = rnd(i * 7) * 1024, y = rnd(i * 11) * 1024, r = 14 + rnd(i * 3) * 42;
    g.fillStyle = ['rgba(190,175,150,0.26)', 'rgba(110,95,75,0.26)', 'rgba(150,135,110,0.23)', 'rgba(90,78,60,0.21)'][i % 4];
    g.save(); g.translate(x, y); g.rotate((rnd(i) - 0.5) * 0.24);
    g.beginPath(); g.ellipse(0, 0, r * 2.1, r * 0.34, 0, 0, 7); g.fill(); g.restore(); }
  sapuan(g, 1024, 1024, 60, ['rgba(255,240,210,0.09)', 'rgba(60,48,34,0.10)', 'rgba(210,180,140,0.08)'], 31);
  bidangLapis(g, 1024, 1024, 421, 'rgb(255,242,212)', 'rgb(92,72,50)', 'rgb(226,190,140)', 1.25);
  sapuanSubjek(g, 1024, 1024, 613, 'rgb(255,240,206)', 'rgb(104,80,54)', 'rgb(222,178,120)', false, 1.12);
  sapuanSubjek(g, 1024, 1024, 727, 'rgb(238,210,164)', 'rgb(126,96,64)', 'rgb(206,156,100)', false, 0.5);
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(8, 8); return t; };
// r19: kerikil cobble -> sapuan tanah berbutir halus (butir kecil, alpha
// rendah, streak memanjang searah rel, kolam nada besar; repeat lebih rapat)
const kerikilTex = () => { const t = makeTex('kerikil', 1024, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#b3a184'); gr.addColorStop(0.55, '#9a8768'); gr.addColorStop(1, '#847154');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  // kolam nada besar painterly
  for (let i = 0; i < 90; i++) { const x = rnd(i * 7) * 1024, y = rnd(i * 11) * 512, r = 60 + rnd(i * 3) * 190;
    const rg = g.createRadialGradient(x, y, 4, x, y, r);
    const col = ['226,208,176', '104,90,70', '188,168,134', '130,112,86'][i % 4];
    rg.addColorStop(0, `rgba(${col},0.20)`); rg.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  // sapuan streak memanjang searah bidang (arah rel), bukan batu bulat
  for (let i = 0; i < 420; i++) { g.save(); g.translate(rnd(i * 97) * 1024, rnd(i * 101) * 512);
    g.rotate((rnd(i * 103) - 0.5) * 0.22);
    g.fillStyle = ['rgba(232,216,186,0.20)', 'rgba(112,96,74,0.20)', 'rgba(196,176,144,0.18)', 'rgba(140,122,94,0.18)'][i % 4];
    g.beginPath(); g.ellipse(0, 0, 34 + rnd(i * 107) * 78, 3.5 + rnd(i * 109) * 6, 0, 0, 7); g.fill(); g.restore(); }
  // butir halus kecil kontras rendah
  for (let i = 0; i < 3400; i++) { const x = rnd(i * 7) * 1024, y = rnd(i * 11) * 512, r = 1.4 + rnd(i * 3) * 3.6;
    g.fillStyle = ['rgba(224,210,182,0.42)', 'rgba(120,106,86,0.42)', 'rgba(178,162,136,0.40)', 'rgba(98,88,72,0.38)'][i % 4];
    g.save(); g.translate(x, y); g.rotate(rnd(i * 13) * 3);
    g.beginPath(); g.ellipse(0, 0, r * 1.7, r * 0.62, 0, 0, 7); g.fill(); g.restore(); }
  bidangLapis(g, 1024, 512, 431, 'rgb(255,244,218)', 'rgb(88,76,60)', 'rgb(228,204,166)', 1.2);
  dab(g, 1024, 512, 200, ['rgba(255,240,214,0.12)', 'rgba(70,60,46,0.13)'], 211, 56, 8);
  sapuanSubjek(g, 1024, 512, 617, 'rgb(244,230,200)', 'rgb(96,84,66)', 'rgb(210,184,142)', false, 1.08);
  sapuanSubjek(g, 1024, 512, 743, 'rgb(232,212,176)', 'rgb(116,100,78)', 'rgb(194,164,120)', false, 0.48);
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 4); return t; };
const logamTex = (key: string, base: string, gelap: string, terang: string) => { const t = makeTex(key, 1024, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, terang); gr.addColorStop(0.42, base); gr.addColorStop(0.8, gelap); gr.addColorStop(1, base);
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 7; i++) { const x = i * 146;
    g.fillStyle = 'rgba(12,12,18,0.5)'; g.fillRect(x, 0, 7, 512);
    g.fillStyle = 'rgba(255,240,214,0.30)'; g.fillRect(x + 7, 0, 4, 512);
    for (let k = 0; k < 9; k++) { g.fillStyle = 'rgba(16,16,22,0.75)';
      g.beginPath(); g.arc(x + 24, 34 + k * 56, 7, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,244,220,0.55)'; g.beginPath(); g.arc(x + 21, 31 + k * 56, 2.6, 0, 7); g.fill(); } }
  sapuan(g, 1024, 512, 90, ['rgba(255,238,208,0.15)', 'rgba(18,18,28,0.16)', 'rgba(190,205,225,0.12)'], 223);
  bidangLapis(g, 1024, 512, 439, 'rgb(255,242,216)', 'rgb(24,24,38)', 'rgb(178,198,224)', 0.9);
  dab(g, 1024, 512, 420, ['rgba(255,240,214,0.20)', 'rgba(22,22,34,0.22)', 'rgba(170,190,215,0.16)'], 227, 46, 9);
  sapuanSubjek(g, 1024, 512, 523, 'rgb(255,244,218)', 'rgb(84,84,100)', 'rgb(198,210,228)', false, 1.22);
  sapuanSubjek(g, 1024, 512, 739, 'rgb(236,218,184)', 'rgb(104,104,122)', 'rgb(176,194,220)', false, 0.5);
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1); return t; };
const rumputTex = () => { const t = makeTex('rumput', 1024, 1024, (g) => {
  // bidang painterly berlapis: gradasi + kolam warna besar + sapuan arah
  // mengikuti perspektif + rumpun lengkung pendek, BUKAN garis terang lurus
  const gr = g.createLinearGradient(0, 0, 0, 1024);
  gr.addColorStop(0, '#59853f'); gr.addColorStop(0.45, '#406a32'); gr.addColorStop(1, '#274a22');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 130; i++) { const x = rnd(i * 7) * 1024, y = rnd(i * 11) * 1024, r = 70 + rnd(i * 3) * 230;
    const rg = g.createRadialGradient(x, y, 4, x, y, r);
    const col = ['196,224,150', '26,60,26', '140,184,96', '226,210,150', '72,116,56'][i % 5];
    rg.addColorStop(0, `rgba(${col},${i % 5 === 1 ? 0.22 : 0.10})`); rg.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  // petak kering/kuning besar
  for (let i = 0; i < 26; i++) { g.save(); g.translate(rnd(i*83)*1024, rnd(i*89)*1024); g.rotate((rnd(i)-0.5)*0.7);
    g.fillStyle = i%2 ? 'rgba(216,196,124,0.16)' : 'rgba(150,168,84,0.16)';
    g.beginPath(); g.ellipse(0,0,90+rnd(i*3)*170,34+rnd(i*5)*52,0,0,7); g.fill(); g.restore(); }
  // jalur tanah diagonal lembut bertepi tidak tegas
  g.save(); g.translate(512, 512); g.rotate(-0.42);
  const pg = g.createLinearGradient(-200, 0, 200, 0);
  pg.addColorStop(0, 'rgba(196,164,112,0)'); pg.addColorStop(0.3, 'rgba(205,172,118,0.30)');
  pg.addColorStop(0.7, 'rgba(188,152,102,0.30)'); pg.addColorStop(1, 'rgba(188,152,102,0)');
  g.fillStyle = pg; g.fillRect(-200, -760, 400, 1520);
  for (let i = 0; i < 150; i++) { const x = (rnd(i * 7) - 0.5) * 320, y = (rnd(i * 11) - 0.5) * 1400, r = 10 + rnd(i * 3) * 36;
    g.fillStyle = ['rgba(226,198,150,0.30)', 'rgba(150,118,78,0.27)', 'rgba(110,88,58,0.24)'][i % 3];
    g.beginPath(); g.ellipse(x, y, r, r * 0.6, rnd(i) * 3, 0, 7); g.fill(); }
  g.restore();
  // sapuan kuas searah (angin) tiga nada
  for (let i = 0; i < 340; i++) { g.save(); g.translate(rnd(i*97)*1024, rnd(i*101)*1024); g.rotate(-0.32+(rnd(i*103)-0.5)*0.3);
    g.fillStyle = ['rgba(190,222,150,0.09)','rgba(28,66,28,0.20)','rgba(138,184,100,0.10)','rgba(212,194,136,0.07)'][i%4];
    g.beginPath(); g.ellipse(0,0,52+rnd(i*107)*110,6+rnd(i*109)*11,0,0,7); g.fill(); g.restore(); }
  // rumpun: lengkung pendek berkelompok, bukan garis lurus
  g.lineCap = 'round';
  for (let i = 0; i < 260; i++) { const x = rnd(i*113)*1024, y = rnd(i*127)*1024, h = 10+rnd(i*131)*20;
    g.strokeStyle = ['rgba(196,226,158,0.16)','rgba(36,80,36,0.30)','rgba(132,182,98,0.18)'][i%3];
    g.lineWidth = 2.6+rnd(i*137)*2.6;
    for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(x+k*5, y);
      g.quadraticCurveTo(x+k*8, y-h*0.6, x+k*13+(rnd(i+k)-0.5)*8, y-h); g.stroke(); } }
  // bayangan panjang diagonal + dab akhir
  for (let i = 0; i < 22; i++) { g.save(); g.translate(rnd(i * 19) * 1024, rnd(i * 23) * 1024); g.rotate(0.65);
    g.fillStyle = 'rgba(24,52,28,0.24)'; g.beginPath(); g.ellipse(0, 0, 320, 44, 0, 0, 7); g.fill(); g.restore(); }
  bidangLapis(g, 1024, 1024, 443, 'rgb(214,238,168)', 'rgb(30,68,30)', 'rgb(226,206,140)', 1.15);
  dab(g, 1024, 1024, 650, ['rgba(190,220,150,0.13)', 'rgba(34,74,34,0.24)', 'rgba(140,186,104,0.12)', 'rgba(210,192,134,0.09)'], 113, 48, 10, -0.32);
  sapuanSubjek(g, 1024, 1024, 619, 'rgb(214,238,168)', 'rgb(38,84,38)', 'rgb(226,206,140)', false, 0.96);
  sapuanSubjek(g, 1024, 1024, 733, 'rgb(186,222,140)', 'rgb(52,98,50)', 'rgb(210,188,118)', false, 0.48);
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t; };
const papanTex = (teks: string, sub = '') => makeTex('papan-' + teks, 1024, 384, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 384);
  gr.addColorStop(0, '#f2e2bc'); gr.addColorStop(1, '#dcc294');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 384);
  g.strokeStyle = '#5a3a22'; g.lineWidth = 22; g.strokeRect(14, 14, 996, 356);
  g.fillStyle = '#3a2618'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let fs = 190; g.font = `900 ${fs}px Georgia, serif`;
  while (g.measureText(teks).width > 900 && fs > 60) { fs -= 10; g.font = `900 ${fs}px Georgia, serif`; }
  g.fillText(teks, 512, sub ? 150 : 192);
  if (sub) { g.font = '700 74px Georgia, serif'; g.fillText(sub, 512, 292); }
  sapuan(g, 1024, 384, 10, ['rgba(160,120,70,0.10)'], 71);
});
const dialTex = () => makeTex('dial', 512, 512, (g) => {
  g.fillStyle = '#f6ecd4'; g.beginPath(); g.arc(256, 256, 246, 0, 7); g.fill();
  g.strokeStyle = '#3a2c20'; g.lineWidth = 14; g.beginPath(); g.arc(256, 256, 238, 0, 7); g.stroke();
  for (let i = 0; i <= 10; i++) { const a = Math.PI * 0.75 + i * Math.PI * 1.5 / 10;
    g.lineWidth = i % 5 === 0 ? 12 : 6; g.beginPath();
    g.moveTo(256 + Math.cos(a) * 185, 256 + Math.sin(a) * 185);
    g.lineTo(256 + Math.cos(a) * 222, 256 + Math.sin(a) * 222); g.stroke(); }
  g.fillStyle = '#a63d2a'; g.beginPath(); g.arc(256, 256, 246, 0, 7);
  g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(256, 256, 205, 0, 7); g.fill();
  g.globalCompositeOperation = 'source-over';
});
// ---------- primitif ----------
type MP = {p?: V3; s?: V3; r?: V3; c?: string; map?: THREE.Texture; e?: number; name?: string; op?: number};
// r123 saran Claude: toon ramp 2-band (bayangan hue-shift dingin dari
// hemisphere tanah biru), bidang warna rata painterly bukan gradasi PBR.
// r124: ramp bayangan diangkat 70->115 supaya gelap t15 turun ke ~9,7
// sesudah outline tinta menambah piksel gelap.
const TOON_RAMP = (() => { const d = new Uint8Array([150, 255]);
  const t = new THREE.DataTexture(d, 2, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
// r125 saran Claude #3: tekstur canvas brush-stroke seeded (identik antar
// worker) netral terang sebagai map pengali warna + bumpMap sama, supaya
// terminator toon bergelombang seperti cat tangan, bukan bidang kartun rata.
// r126: bump dicabut (normal bump masuk band bayangan toon -> gelap global
// r125), base putih murni + alpha tipis 0,02-0,055 + nada gelap lebih terang,
// supaya map nyaris netral dan angka r124 pulih. Sapuan lebar 50-120 texel.
const BRUSH = makeTex('brush-r126', 512, 512, (g) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 420; i++) {
    const gelap = i % 3 !== 0;
    g.strokeStyle = gelap ? 'rgba(185,185,195,1)' : 'rgba(255,255,255,1)';
    g.globalAlpha = 0.02 + rnd(125000 + i * 17) * 0.035;
    g.lineWidth = 6 + rnd(125000 + i * 19) * 14; g.lineCap = 'round';
    const x = rnd(125000 + i * 23) * 512, y = rnd(125000 + i * 29) * 512;
    const a = (rnd(125000 + i * 31) - 0.5) * 0.7 + (i % 4 === 0 ? Math.PI / 2 : 0);
    const len = 50 + rnd(125000 + i * 37) * 70;
    for (let b = -2; b <= 2; b++) { g.beginPath();
      g.moveTo(x + Math.cos(a + Math.PI / 2) * b * 4, y + Math.sin(a + Math.PI / 2) * b * 4);
      g.lineTo(x + Math.cos(a) * len + Math.cos(a + Math.PI / 2) * b * 4,
               y + Math.sin(a) * len + Math.sin(a + Math.PI / 2) * b * 4); g.stroke(); }
  }
  g.globalAlpha = 1;
});
BRUSH.wrapS = BRUSH.wrapT = THREE.RepeatWrapping;
const Mat: React.FC<MP> = ({c = '#888', map, e = 0, op}) => (
  <meshToonMaterial color={map ? '#ffffff' : c} map={map ?? BRUSH}
    gradientMap={TOON_RAMP}
    emissive={c} emissiveIntensity={e} transparent={op !== undefined} opacity={op ?? 1} />);
// r124 saran Claude: outline inverted hull tinta #221b33 pada primitif
// set yang cukup besar (detail tipis/transparan dilewati supaya tidak
// menggumpal); tanah/langit tanpa outline. Ketebalan dunia ~0,022.
const TINTA = '#221b33'; const OT = 0.034; // r141: outline 0,022->0,034 (Claude 0,03-0,04), tepi wide t03/t15
const HullMat = () => <meshBasicMaterial color={TINTA} side={THREE.BackSide} />;
const Box: React.FC<MP> = ({p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0], name, ...m}) => (<>
  {m.op === undefined && Math.min(...s) >= 0.14 && Math.max(...s) >= 0.45 &&
    <mesh position={p} rotation={r} scale={s.map(v => (v + OT * 2) / v) as V3}>
      <boxGeometry args={s} /><HullMat /></mesh>}
  <mesh position={p} rotation={r} castShadow receiveShadow name={name}><boxGeometry args={s} /><Mat {...m} /></mesh></>);
const Cyl: React.FC<MP & {rt?: number; rb?: number; h?: number; seg?: number}> = ({p = [0, 0, 0], r = [0, 0, 0], rt = 0.5, rb, h = 1, seg = 28, name, ...m}) => (<>
  {m.op === undefined && rt >= 0.16 && h >= 0.3 &&
    <mesh position={p} rotation={r} scale={[(rt + OT) / rt, (h + OT * 2) / h, (rt + OT) / rt]}>
      <cylinderGeometry args={[rt, rb ?? rt, h, seg]} /><HullMat /></mesh>}
  <mesh position={p} rotation={r} castShadow receiveShadow name={name}>
    <cylinderGeometry args={[rt, rb ?? rt, h, seg]} /><Mat {...m} /></mesh></>);
const Sph: React.FC<MP & {rad?: number}> = ({p = [0, 0, 0], s, rad = 0.5, name, ...m}) => (<>
  {m.op === undefined && rad >= 0.24 &&
    <mesh position={p} scale={(s ?? [1, 1, 1]).map(v => v * (rad + OT) / rad) as V3}>
      <sphereGeometry args={[rad, 24, 18]} /><HullMat /></mesh>}
  <mesh position={p} scale={s} castShadow receiveShadow name={name}><sphereGeometry args={[rad, 24, 18]} /><Mat {...m} /></mesh></>);
// ---------- dunia ----------
const Langit: React.FC<{jenis: Langit; z?: number}> = ({jenis, z = -16}) => (
  <mesh position={[0, 4.4, z]}><planeGeometry args={[30, 16.9]} />
    <meshBasicMaterial map={langitTex(jenis)} /></mesh>);
const Tanah: React.FC<{rumput?: boolean; y?: number}> = ({rumput, y = 0}) => (
  <mesh position={[0, y - 0.02, -3]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
    <planeGeometry args={[60, 34]} /><meshStandardMaterial map={rumput ? rumputTex() : tanahTex()} roughness={0.95} /></mesh>);
const Rel: React.FC<{y?: number; z?: number; panjang?: number}> = ({y = 0, z = 0, panjang = 44}) => (<group position={[0, y, z]}>
  {[-0.72, 0.72].map((dz, i) => <Box key={i} p={[0, 0.16, dz]} s={[panjang, 0.14, 0.11]} c="#8a8f96" e={0.05} />)}
  {Array.from({length: 34}, (_, i) => <Box key={i} p={[-panjang / 2 + i * (panjang / 33), 0.05, 0]}
    s={[0.34, 0.1, 2.15]} map={kayuTex('bantalan', '#6e4e30', '#4e3520', '#8a653f')} />)}
  <Box p={[0, -0.06, 0]} s={[panjang, 0.14, 3.1]} c="#7d6c54" />
</group>);
const Roda: React.FC<{p: V3; rad?: number; putar?: number; c?: string}> = ({p, rad = 0.52, putar = 0, c = '#2c2c34'}) => (
  <group position={p} rotation={[0, 0, -putar]}>
    <mesh castShadow><torusGeometry args={[rad, rad * 0.16, 12, 36]} /><meshStandardMaterial color={c} roughness={0.45} metalness={0.55} /></mesh>
    <Cyl p={[0, 0, 0]} r={[Math.PI / 2, 0, 0]} rt={rad * 0.3} h={0.22} c="#4a4a54" />
    {[0, 1, 2, 3].map(i => <Box key={i} p={[0, 0, 0]} s={[rad * 1.86, rad * 0.17, 0.1]} r={[0, 0, i * Math.PI / 4]} c={c} />)}
  </group>);
const Kampas: React.FC<{p: V3; tekan: number; rad?: number}> = ({p, tekan, rad = 0.52}) => (
  <group position={[p[0] + rad + 0.34 - tekan * 0.30, p[1] + 0.05, p[2]]}>
    <Box p={[0, 0, 0]} s={[0.22, rad * 1.5, 0.34]} r={[0, 0, -0.18]} c="#5a4632" />
    <Box p={[-0.14, 0, 0]} s={[0.1, rad * 1.34, 0.3]} r={[0, 0, -0.18]} c="#8a6a44" />
    <Cyl p={[0.34, rad * 0.55, 0]} r={[0, 0, Math.PI / 2]} rt={0.055} h={0.6} c="#6a6a74" />
  </group>);
const Percikan: React.FC<{p: V3; kuat: number; t: number; n?: number}> = ({p, kuat, t, n = 26}) => kuat <= 0.02 ? null : (<group position={p}>
  {Array.from({length: n}, (_, i) => { const ph = (t * (1.6 + rnd(i * 3) * 1.4) + rnd(i * 7)) % 1;
    const a = -0.5 + rnd(i * 11) * 1.5, d = ph * (0.7 + rnd(i * 5) * 0.9) * kuat;
    return <Box key={i} p={[Math.cos(a) * d, Math.sin(a) * d - ph * ph * 0.55, (rnd(i * 13) - 0.5) * 0.3]}
      s={[0.11 * (1 - ph * 0.6), 0.032, 0.032]} r={[0, 0, a]} c="#ffb03a" e={0.95} op={1 - ph * 0.7} />; })}
</group>);
const Sembur: React.FC<{p: V3; arah?: number; kuat: number; t: number}> = ({p, arah = 1, kuat, t}) => kuat <= 0.02 ? null : (<group position={p}>
  {Array.from({length: 20}, (_, i) => { const ph = (t * (2.2 + rnd(i * 3)) + rnd(i * 7)) % 1;
    const d = ph * 1.5 * kuat, spread = (rnd(i * 11) - 0.5) * ph * 0.9;
    return <Sph key={i} p={[arah * d, spread + ph * 0.35, (rnd(i * 13) - 0.5) * ph * 0.7]}
      rad={0.07 + ph * 0.24} c="#ffffff" e={0.35} op={0.75 * (1 - ph)} />; })}
</group>);
const Uap: React.FC<{p: V3; t: number; kuat?: number}> = ({p, t, kuat = 1}) => (<group position={p}>
  {Array.from({length: 14}, (_, i) => { const ph = (t * 0.32 + i / 14) % 1;
    return <Sph key={i} p={[-ph * 1.7, ph * 2.1, (rnd(i * 7) - 0.5) * 0.5]} rad={(0.16 + ph * 0.55) * kuat}
      c="#f4f6fa" e={0.22} op={0.62 * (1 - ph * 0.85)} />; })}
</group>);

// r27: detail rapat PADA subjek gerbong yang benar-benar dalam frame
// (t03 atap, t13 stasiun, t15 fajar) — slat panel bawah, muntin jendela,
// rivet rel, slat atap, tangga ujung, pita tangki, brace bawah. Nada
// tengah/gelap tipis: tepi naik + bidang terang turun, bukan massa tepi.
const DetailSubjekGerbong: React.FC = () => (<group>
  {Array.from({length: 19}, (_, i) => -2.16 + i * 0.24).map((x, i) =>
    <Box key={'slat' + i} p={[x, 1.16, 0.955]} s={[0.06, 0.64, 0.045]} c={i % 2 ? '#4e3826' : '#8a6242'} />)}
  {[0.88, 1.44].map((y, i) => <Box key={'relb' + i} p={[0, y, 0.96]} s={[4.52, 0.07, 0.045]} c="#2c1c12" />)}
  {[-1.65, -0.55, 0.55, 1.65].map((x, i) => <group key={'jend' + i}>
    <Box p={[x, 2.08, 0.985]} s={[0.68, 0.065, 0.04]} c="#e8d9b0" />
    <Box p={[x - 0.17, 2.08, 0.98]} s={[0.05, 0.88, 0.04]} c="#d8c8a0" />
    <Box p={[x + 0.17, 2.08, 0.98]} s={[0.05, 0.88, 0.04]} c="#d8c8a0" />
    <Box p={[x, 2.47, 0.98]} s={[0.72, 0.06, 0.04]} c="#2c1c12" />
    <Box p={[x, 1.69, 0.98]} s={[0.72, 0.06, 0.04]} c="#2c1c12" />
    {[-0.24, 0, 0.24].map((dx, k) =>
      <Cyl key={k} p={[x + dx, 1.58, 0.99]} r={[Math.PI / 2, 0, 0]} rt={0.04} h={0.05} c="#17100a" />)}
  </group>)}
  {[2.73, 1.18, 0.83].map((y, r) => Array.from({length: 16}, (_, i) => -2.25 + i * 0.3).map((x, i) =>
    <Cyl key={'riv' + r + '-' + i} p={[x, y, 0.99]} r={[Math.PI / 2, 0, 0]} rt={0.038} h={0.05}
      c={(i + r) % 2 ? '#3a2a1e' : '#c8a878'} />))}
  {Array.from({length: 16}, (_, i) => -2.25 + i * 0.3).map((x, i) =>
    <Box key={'atapslat' + i} p={[x, 2.98, 0.99]} s={[0.075, 0.34, 0.05]} c={i % 2 ? '#5a4636' : '#96755c'} />)}
  {[-1.98, -1.1, -0.22, 0.66, 1.54].map((x, i) =>
    <Box key={'ventb' + i} p={[x, 2.62, 0.96]} s={[0.5, 0.2, 0.045]} c="#4a3428" />)}
  {[-2.02, 2.02].map((x, i) => <group key={'tangga' + i}>
    <Box p={[x - 0.16, 0.95, 1.0]} s={[0.07, 1.15, 0.06]} c="#2c2c34" />
    <Box p={[x + 0.16, 0.95, 1.0]} s={[0.07, 1.15, 0.06]} c="#2c2c34" />
    {[0.5, 0.78, 1.06, 1.34].map((y, k) =>
      <Box key={k} p={[x, y, 1.0]} s={[0.4, 0.065, 0.06]} c="#8a8a96" />)}
  </group>)}
  {[-1.25, -0.4, 0.45].map((x, i) =>
    <Cyl key={'pita' + i} p={[x, 0.42, 0.55]} r={[0, 0, Math.PI / 2]} rt={0.365} h={0.075} c="#3a2c1c" />)}
  {[-1.55, -0.55, 0.55, 1.55].map((x, i) =>
    <Box key={'brace' + i} p={[x, 0.62, 0.97]} s={[0.09, 0.62, 0.05]} r={[0, 0, i % 2 ? 0.65 : -0.65]} c="#2c2c34" />)}
  <Box p={[0, 1.16, 0.98]} s={[0.78, 0.36, 0.045]} c="#8a6a2e" e={0.08} />
  <Box p={[0, 1.16, 1.0]} s={[0.62, 0.07, 0.04]} c="#2c1c12" />
  <Box p={[0, 1.03, 1.0]} s={[0.62, 0.05, 0.04]} c="#2c1c12" />
</group>);
// gerbong kayu: badan, atap lengkung, jendela, roda, tangki+katup di bawah
const Gerbong: React.FC<{p: V3; putar?: number; tekan?: number; warna?: string; tangki?: boolean; atapRoda?: number; detail?: boolean}> =
({p, putar = 0, tekan = 0, warna = '#9a4030', tangki = true, atapRoda, detail}) => {
  const tex = kayuTex('gerbong' + warna, warna, '#5e2418', '#c05a40');
  return <group position={p}>
    <Box p={[0, 1.78, 0]} s={[4.5, 1.95, 1.78]} map={tex} />
    <Box p={[0, 2.73, 0.92]} s={[4.56, 0.1, 0.05]} c="#241610" />
    <Box p={[0, 0.83, 0.92]} s={[4.56, 0.1, 0.05]} c="#241610" />
    <Box p={[-2.26, 1.78, 0.92]} s={[0.1, 1.98, 0.05]} c="#241610" />
    <Box p={[2.26, 1.78, 0.92]} s={[0.1, 1.98, 0.05]} c="#241610" />
    <Box p={[0, 2.82, 0]} s={[4.7, 0.18, 2.02]} c="#6a4a40" />
    <group position={[0, 2.86, 0]} scale={[1, 0.42, 1]}>
      <Cyl r={[0, 0, Math.PI / 2]} rt={1.0} h={4.7} map={lantaiTex('atap-gerbong')} /></group>
    {[-1.7, -0.55, 0.55, 1.7].map((x, i) =>
      <Cyl key={'vent'+i} p={[x, 3.34, 0]} rt={0.13} rb={0.17} h={0.24} c="#4a4a54" />)}
    {[-2.1, -1.4, -0.7, 0, 0.7, 1.4, 2.1].map((x, i) =>
      <Box key={i} p={[x, 3.06, 0]} s={[0.09, 0.3, 1.86]} c="#4a3430" />)}
    <Box p={[0, 0.72, 0]} s={[4.6, 0.3, 1.9]} c="#54423a" />
    <Box p={[0, 0.58, 0.96]} s={[4.62, 0.09, 0.05]} c="#1c1410" />
    <Box p={[0, 2.9, 1.02]} s={[4.74, 0.1, 0.06]} c="#241610" />
    {[-1.65, -0.55, 0.55, 1.65].map((x, i) => <group key={i}>
      <Box p={[x, 2.08, 0.905]} s={[0.92, 1.12, 0.05]} c="#241610" />
      <Box p={[x, 2.08, 0.91]} s={[0.8, 1.0, 0.06]} c="#e8d9b0" />
      <Box p={[x, 2.08, 0.94]} s={[0.66, 0.86, 0.05]} c="#3a5a72" e={0.28} />
      <Box p={[x, 2.08, 0.97]} s={[0.07, 0.86, 0.04]} c="#e8d9b0" />
      <Box p={[x - 0.2, 2.3, 0.96]} s={[0.24, 0.42, 0.04]} c="#c9d8e2" e={0.35} op={0.8} />
      <Box p={[x + 0.16, 2.02, 0.96]} s={[0.1, 0.62, 0.04]} r={[0, 0, 0.45]} c="#ffe9c8" e={0.3} op={0.35} /></group>)}
    {[-2.05, -1.1, 0, 1.1, 2.05].map((x, i) =>
      <Box key={i} p={[x, 1.78, 0.9]} s={[0.15, 1.9, 0.05]} c="#381a10" />)}
    <Box p={[0, 1.18, 0.91]} s={[4.5, 0.16, 0.05]} c="#e8d9b0" />
    <Box p={[0, 1.07, 0.915]} s={[4.5, 0.07, 0.05]} c="#241610" />
    <Box p={[0, 2.62, 0.905]} s={[4.5, 0.34, 0.04]} c="#ffd9a8" e={0.12} op={0.35} />
    <Box p={[0, 0.98, 0.905]} s={[4.5, 0.42, 0.04]} c="#5a3426" op={0.24} />
    {[-1.8, -0.6, 0.6, 1.8].map((x, i) =>
      <Box key={'kilau'+i} p={[x, 2.05, 0.91]} s={[0.55, 1.7, 0.03]} r={[0, 0, 0.22]} c="#ffe2b8" e={0.1} op={0.16} />)}
    {/* r21: panel nada berlapis antar-stile — faset cahaya/bayangan besar
        pada badan gerbong, siluet terbaca berlapis bukan satu bidang */}
    {[-1.65, -0.55, 0.55, 1.65].map((x, i) => <group key={'panel' + i}>
      <Box p={[x - 0.28, 1.78, 0.9]} s={[0.5, 1.86, 0.025]} c="#ffe6c0" op={i % 2 ? 0.14 : 0.22} />
      <Box p={[x + 0.3, 1.78, 0.9]} s={[0.44, 1.86, 0.025]} c="#381a10" op={i % 2 ? 0.26 : 0.17} />
      <Box p={[x, 1.32, 0.905]} s={[0.98, 0.5, 0.025]} c="#4a2416" op={0.18} />
    </group>)}
    <Box p={[-1.1, 2.2, 0.91]} s={[2.5, 0.85, 0.025]} r={[0, 0, 0.16]} c="#ffe9c4" op={0.13} />
    <Box p={[1.25, 1.25, 0.91]} s={[2.3, 0.8, 0.025]} r={[0, 0, 0.16]} c="#2c140c" op={0.16} />
    {[-1.55, 1.55].map((x, i) => <group key={i}>
      <Roda p={[x, 0.52, 0.78]} putar={putar} /><Roda p={[x, 0.52, -0.78]} putar={putar} />
      <Kampas p={[x, 0.52, 0.78]} tekan={tekan} /></group>)}
    {tangki && <group>
      <Cyl p={[-0.4, 0.42, 0.55]} r={[0, 0, Math.PI / 2]} rt={0.34} h={1.9} map={logamTex('tangki-kuningan', '#c79a44', '#8a6428', '#ecc978')} />
      <Cyl p={[-0.4, 0.62, 0.78]} r={[0, 0, Math.PI / 2]} rt={0.09} h={1.8} c="#ffe0a0" e={0.35} op={0.75} />
      <Cyl p={[0.95, 0.42, 0.55]} r={[0, 0, Math.PI / 2]} rt={0.26} h={1.1} c="#6a6a74" />
      <Box p={[0.35, 0.62, 0.55]} s={[0.42, 0.42, 0.42]} c="#8a6a2e" e={0.06} />
      <Cyl p={[0, 0.95, 0.72]} r={[0, 0, Math.PI / 2]} rt={0.07} h={4.4} c="#4a4a54" /></group>}
    {detail && <DetailSubjekGerbong />}
    {atapRoda !== undefined && <group name="roda-rem" position={[1.9, 3.55, 0]}>
      <Cyl p={[0, -0.35, 0]} rt={0.07} h={0.75} c="#4a4a54" />
      <group rotation={[0, 0, atapRoda]}>
        <mesh castShadow><torusGeometry args={[0.42, 0.07, 10, 32]} /><meshStandardMaterial color="#7a2e2e" roughness={0.5} metalness={0.4} /></mesh>
        {[0, 1, 2].map(i => <Box key={i} s={[0.8, 0.09, 0.08]} r={[0, 0, i * Math.PI / 3]} c="#7a2e2e" />)}
      </group></group>}
  </group>;
};
// r28: detail rapat subjek loko dalam frame (t13/t15) nada tengah terang:
// pita boiler krem, rivet, slat kabin, slat running-board, brace roda
const DetailSubjekLoko: React.FC = () => (<group>
  {[-0.25, 0.45, 1.15, 1.85, 2.45].map((x, i) =>
    <Cyl key={'pita' + i} p={[x, 1.85, 0]} r={[0, 0, Math.PI / 2]} rt={0.945} h={0.07} c={i % 2 ? '#c8a878' : '#7a6a52'} />)}
  {Array.from({length: 13}, (_, i) => -0.55 + i * 0.27).map((x, i) =>
    <Cyl key={'rivb' + i} p={[x, 1.28, 0.82]} r={[Math.PI / 2, 0, 0]} rt={0.045} h={0.05} c={i % 2 ? '#d8c8a0' : '#5a4a3a'} />)}
  {Array.from({length: 7}, (_, i) => -2.72 + i * 0.26).map((x, i) =>
    <Box key={'kabinslat' + i} p={[x, 1.55, 0.995]} s={[0.09, 1.5, 0.04]} c={i % 2 ? '#5e3428' : '#a86a52'} />)}
  <Box p={[-1.95, 1.18, 0.995]} s={[1.86, 0.09, 0.04]} c="#d8c8a0" />
  {Array.from({length: 19}, (_, i) => -2.6 + i * 0.29).map((x, i) =>
    <Box key={'boardslat' + i} p={[x, 0.78, 1.0]} s={[0.1, 0.3, 0.04]} c={i % 2 ? '#5a4636' : '#96755c'} />)}
  {[-1.7, -0.15, 1.5].map((x, i) => <group key={'brace' + i}>
    <Box p={[x - 0.55, 0.42, 0.98]} s={[0.08, 0.85, 0.04]} r={[0, 0, 0.6]} c="#6a6a78" />
    <Box p={[x + 0.55, 0.42, 0.98]} s={[0.08, 0.85, 0.04]} r={[0, 0, -0.6]} c="#6a6a78" /></group>)}
  {Array.from({length: 9}, (_, i) => 1.72 + i * 0.16).map((x, i) =>
    <Box key={'cow' + i} p={[x + 0.55, 0.62, 0.72]} s={[0.07, 0.95, 0.04]} r={[0, 0, -0.62]} c={i % 2 ? '#7a4636' : '#c0785c'} />)}
</group>);
const Loko: React.FC<{p: V3; putar?: number; tekan?: number; t: number; uapKuat?: number; detail?: boolean}> =
({p, putar = 0, tekan = 0, t, uapKuat = 1, detail}) => (<group position={p}>
  <Box p={[0, 0.78, 0]} s={[5.6, 0.34, 1.95]} c="#33262a" />
  <Cyl p={[0.9, 1.85, 0]} r={[0, 0, Math.PI / 2]} rt={0.92} h={3.4} map={logamTex('boiler', '#3a3a46', '#22222c', '#5c5c6c')} />
  <Cyl p={[2.62, 1.85, 0]} r={[0, 0, Math.PI / 2]} rt={0.96} h={0.35} c="#3c3c48" />
  <Sph p={[2.82, 1.85, 0]} rad={0.3} c="#c9a13d" e={0.25} />
  <Cyl p={[2.15, 3.15, 0]} rt={0.34} rb={0.2} h={1.05} c="#2e2e38" />
  <Cyl p={[1.15, 2.92, 0]} rt={0.3} h={0.5} c="#b08a3e" e={0.1} />
  <Sph p={[0.35, 2.85, 0]} rad={0.34} c="#b08a3e" e={0.1} />
  <Box p={[-1.95, 2.05, 0]} s={[1.9, 2.5, 1.95]} map={kayuTex('kabin', '#7a3a2e', '#4e2418', '#a05240')} />
  <Box p={[-1.95, 3.42, 0]} s={[2.2, 0.2, 2.25]} c="#3a2c26" />
  {[-0.55, 0.9, 2.35].map((x, i) => <Cyl key={i} p={[x, 1.85, 0]} r={[0, 0, Math.PI / 2]} rt={0.95} h={0.13} c="#17171e" />)}
  <Box p={[-1.95, 2.5, 0.985]} s={[1.31, 1.11, 0.05]} c="#241610" />
  <Box p={[-1.95, 2.5, 0.99]} s={[1.15, 0.95, 0.06]} c="#f8d98a" e={0.55} />
  <Box p={[-1.95, 3.3, 1.0]} s={[1.94, 0.1, 0.05]} c="#241610" />
  <Box p={[0, 0.62, 0.99]} s={[5.62, 0.09, 0.05]} c="#17171e" />
  <Box p={[0, 0.97, 0.99]} s={[5.62, 0.07, 0.05]} c="#e8d9b0" />
  <Box p={[0.9, 1.08, 0.72]} s={[3.35, 0.3, 0.06]} c="#14141a" op={0.42} />
  <Box p={[-2.88, 2.05, 0.99]} s={[0.1, 2.5, 0.05]} c="#241610" />
  <Box p={[-1.02, 2.05, 0.99]} s={[0.1, 2.5, 0.05]} c="#241610" />
  <Box p={[-1.02, 2.5, 0]} s={[0.06, 0.95, 1.15]} c="#f8d98a" e={0.55} />
  <Box p={[3.15, 0.62, 0]} s={[0.9, 1.05, 1.9]} r={[0, 0, -0.62]} c="#a63d2a" />
  {[-1.7, -0.15, 1.5].map((x, i) => <group key={i}>
    <Roda p={[x, i === 2 ? 0.42 : 0.68, 0.82]} rad={i === 2 ? 0.42 : 0.68} putar={putar} c="#7a2e2e" />
    <Roda p={[x, i === 2 ? 0.42 : 0.68, -0.82]} rad={i === 2 ? 0.42 : 0.68} putar={putar} c="#7a2e2e" />
    {i < 2 && <Kampas p={[x, 0.68, 0.82]} tekan={tekan} rad={0.68} />}</group>)}
  <Box p={[0.4, 0.68, 0.95]} s={[3.3, 0.13, 0.09]} c="#c9c9d2" />
  {detail && <DetailSubjekLoko />}
  <Uap p={[2.15, 3.85, 0]} t={t} kuat={uapKuat} />
</group>);
// selang antar gerbong: utuh melengkung / putus dua ujung menyembur
const Selang: React.FC<{p: V3; putus: number; t: number}> = ({p, putus, t}) => {
  const ujung = putus * 0.55;
  return <group position={p}>
    {putus < 0.5 ? <group>
      <Cyl p={[-0.42, -0.18, 0]} r={[0, 0, 1.15]} rt={0.11} h={1.05} c="#2c2c30" />
      <Cyl p={[0.42, -0.18, 0]} r={[0, 0, -1.15]} rt={0.11} h={1.05} c="#2c2c30" />
      <Sph p={[0, -0.62, 0]} rad={0.16} c="#8a6a2e" />
    </group> : <group>
      <Cyl p={[-0.75 - ujung, -0.05, 0]} r={[0, 0, 1.85]} rt={0.11} h={1.0} c="#2c2c30" />
      <Cyl p={[0.75 + ujung, -0.05, 0]} r={[0, 0, -1.85]} rt={0.11} h={1.0} c="#2c2c30" />
      <Sph p={[-0.75 - ujung + 0.42, 0.32, 0]} rad={0.15} c="#8a6a2e" />
      <Sph p={[0.75 + ujung - 0.42, 0.32, 0]} rad={0.15} c="#8a6a2e" />
      <Sembur p={[-0.33 - ujung, 0.36, 0]} arah={1} kuat={putus} t={t} />
      <Sembur p={[0.33 + ujung, 0.36, 0]} arah={-1} kuat={putus} t={t + 0.37} />
    </group>}
  </group>;
};
const Semak: React.FC<{daftar: [number, number, number][]}> = ({daftar}) => (<group>
  {daftar.map(([x, z, sc], i) => <group key={i} position={[x, 0, z]} scale={sc}>
    <Sph p={[0, 0.32, 0]} rad={0.55} c={i % 2 ? '#4e7d3e' : '#5f9148'} />
    <Sph p={[0.42, 0.24, 0.15]} rad={0.4} c="#64954e" />
    <Sph p={[-0.4, 0.22, -0.1]} rad={0.36} c="#426e34" />
    <Sph p={[0.12, 0.62, 0.18]} s={[1.25, 0.55, 0.8]} rad={0.42} c="#7fae5c" />
    <Sph p={[-0.28, 0.5, 0.3]} s={[1.1, 0.5, 0.7]} rad={0.36} c="#557f42" />
    <Sph p={[0.4, 0.42, 0.34]} s={[1.0, 0.45, 0.65]} rad={0.32} c="#6d9c52" />
  </group>)}
</group>);
const PagarRel: React.FC<{z?: number}> = ({z = 3.1}) => (<group position={[0, 0, z]}>
  {[-7.5, -5, -2.5, 0, 2.5, 5, 7.5].map((x, i) =>
    <Box key={i} p={[x, 0.52, 0]} s={[0.17, 1.05, 0.17]} r={[0, 0, (rnd(i * 7) - 0.5) * 0.07]}
      map={kayuTex('pagar', '#8a653f', '#5e4023', '#a87c4e')} />)}
  <Box p={[0, 0.88, 0]} s={[16.5, 0.15, 0.09]} map={kayuTex('pagar2', '#96683e', '#64401f', '#b98a52')} />
  <Box p={[0, 0.42, 0]} s={[16.5, 0.13, 0.08]} map={kayuTex('pagar3', '#7a5836', '#4e3520', '#9a7448')} />
</group>);
// kedalaman/material wide sungguhan (r18): hamparan kerikil bertekstur,
// jalur rel kedua di latar, kabel telegraf, deret pohon/semak tengah,
// bayangan bentuk besar — tepi naik dari lapis nyata, bukan bingkai hitam
const Hamparan: React.FC<{z?: number; w?: number; d?: number; y?: number}> = ({z = 2.6, w = 44, d = 3.4, y = 0.005}) => (
  <mesh position={[0, y, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
    <planeGeometry args={[w, d]} /><meshStandardMaterial map={kerikilTex()} roughness={0.98} /></mesh>);
const JalurLatar: React.FC<{z?: number}> = ({z = -3.4}) => (<group>
  <Hamparan z={z} d={3.0} y={0.002} /><Rel z={z} /></group>);
const Kabel: React.FC<{dari: V3; ke: V3}> = ({dari, ke}) => {
  const a = new THREE.Vector3(...dari), b = new THREE.Vector3(...ke);
  const mid = a.clone().add(b).multiplyScalar(0.5); mid.y -= a.distanceTo(b) * 0.045;
  const segmen = (p: THREE.Vector3, q: THREE.Vector3) => {
    const d = q.clone().sub(p), len = d.length(), m = p.clone().add(q).multiplyScalar(0.5);
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion()
      .setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    return <mesh position={[m.x, m.y, m.z]} rotation={[e.x, e.y, e.z]}>
      <cylinderGeometry args={[0.022, 0.022, len, 6]} />
      <meshStandardMaterial color="#26262e" roughness={0.6} /></mesh>; };
  return <group>{segmen(a, mid)}{segmen(mid, b)}</group>;
};
const BayanganBentuk: React.FC<{daftar: [number, number, number, number][]; op?: number}> = ({daftar, op = 0.22}) => (<group>
  {daftar.map(([x, z, sx, sz], i) => <group key={i}>
    <mesh position={[x - sx * 0.07, 0.011 + i * 0.001, z - sz * 0.1]} rotation={[-Math.PI / 2, 0, 0.32]} scale={[sx, sz, 1]}>
      <circleGeometry args={[1, 28]} />
      <meshBasicMaterial color="#ffe2b8" transparent opacity={0.13} depthWrite={false} /></mesh>
    <mesh position={[x, 0.013 + i * 0.001, z]} rotation={[-Math.PI / 2, 0, 0.32]} scale={[sx, sz, 1]}>
      <circleGeometry args={[1, 28]} />
      <meshBasicMaterial color="#1e2c1c" transparent opacity={op} depthWrite={false} /></mesh>
    <mesh position={[x + sx * 0.14, 0.015 + i * 0.001, z + sz * 0.12]} rotation={[-Math.PI / 2, 0, 0.32]} scale={[sx * 0.66, sz * 0.62, 1]}>
      <circleGeometry args={[1, 28]} />
      <meshBasicMaterial color="#14200f" transparent opacity={op + 0.14} depthWrite={false} /></mesh>
  </group>)}
</group>);
// r20: bayangan bentuk memanjang dari massa subjek/pagar — pita diagonal
// gelap berinti + garis cahaya tipis di sisi matahari, siluet terbaca
const BayangPanjang: React.FC<{daftar: [number, number, number, number, number][]; op?: number}> = ({daftar, op = 0.3}) => (<group>
  {daftar.map(([x, z, len, wid, rot], i) => <group key={i} position={[x, 0.017 + i * 0.0015, z]} rotation={[0, rot, 0]}>
    <Box p={[0, 0, 0]} s={[len, 0.012, wid]} c="#22301c" op={op} />
    <Box p={[len * 0.08, 0.002, wid * 0.18]} s={[len * 0.78, 0.012, wid * 0.52]} c="#131f10" op={op + 0.13} />
    <Box p={[-len * 0.04, 0.003, -wid * 0.58]} s={[len * 0.92, 0.012, wid * 0.14]} c="#ffe2b8" op={0.16} />
  </group>)}
</group>);
// r21: bidang tanah painterly — sapuan nada lebar memanjang di permukaan
// tanah/rumput/kerikil, tumpang tindih tiga nada, bukan tekstur kasar.
// Memecah bidang datar foreground ECU/wide yang terbaca kosong oleh skrip.
const BidangTanah: React.FC<{senja?: boolean}> = ({senja}) => (<group>
  {Array.from({length: 52}, (_, i) => {
    const x = -11 + rnd(i * 7 + 3) * 22, z = -2.4 + rnd(i * 11 + 5) * 8.2;
    const sx = 1.3 + rnd(i * 13) * 2.7, sz = 0.26 + rnd(i * 17) * 0.42;
    const col = senja
      ? ['#ffd9a8', '#5e3a4a', '#e89a6a', '#7a4a52'][i % 4]
      : ['#ffe9bc', '#5c5a3a', '#d8bc84', '#6e7a4a'][i % 4];
    return <mesh key={i} position={[x, 0.006 + i * 0.0004, z]}
      rotation={[-Math.PI / 2, 0, 0.24 + (rnd(i * 19) - 0.5) * 0.5]} scale={[sx, sz, 1]}>
      <circleGeometry args={[1, 26]} />
      <meshBasicMaterial color={col} map={senja ? rumputTex() : kerikilTex()} transparent opacity={0.34 + rnd(i * 23) * 0.2} depthWrite={false} /></mesh>;
  })}
</group>);
// r21: massa lapis tengah kontinu — tanggul bertekstur + pagar + semak +
// peti/tong berderet di belakang rel, membentang penuh supaya masuk frame
// di semua titik strip (awal/tengah/akhir), bukan hanya still 62%.
const MassaTengah: React.FC<{z?: number; senja?: boolean}> = ({z = -2.95, senja}) => (<group position={[0, 0, z]}>
  <Box p={[0, 0.34, 0]} s={[30, 0.68, 0.95]} map={kayuTex(senja ? 'tanggul-senja' : 'tanggul', senja ? '#7c5648' : '#7a5c3e', '#4e3826', '#a87c50')} />
  <Box p={[0, 0.72, 0.1]} s={[30, 0.12, 1.05]} c={senja ? '#4e3a34' : '#5e4630'} />
  <Box p={[0, 0.78, 0.52]} s={[30, 0.05, 0.06]} c="#ffe2b8" op={0.45} />
  {Array.from({length: 13}, (_, i) => { const x = -12 + i * 2;
    return <group key={i} position={[x, 0.78, -0.15]}>
      <Sph p={[0, 0.22, 0]} s={[1.5, 0.55, 0.85]} rad={0.62} c={senja ? (i % 2 ? '#3c4630' : '#46543a') : (i % 2 ? '#466e36' : '#527c3e')} />
      <Sph p={[0.45, 0.42, 0.2]} s={[1.1, 0.42, 0.7]} rad={0.5} c={senja ? '#5a6a44' : '#6d9c52'} />
    </group>; })}
  {[-9.5, -4.5, 0.5, 5.5, 10.5].map((x, i) =>
    <Cyl key={'tong' + i} p={[x, 1.05, 0.42]} rt={0.34} rb={0.31} h={0.72}
      map={kayuTex('tong-tengah', '#86643f', '#5e4023', '#a87c4e')} />)}
  {[-7, -2, 3, 8].map((x, i) =>
    <Box key={'peti' + i} p={[x, 1.02, 0.4]} s={[0.78, 0.66, 0.7]} r={[0, (i % 2 ? -0.24 : 0.24), 0]}
      map={kayuTex('peti-tengah', '#9a7448', '#64401f', '#b98a52')} />)}
</group>);
// r23: bingkai tinta pada massa — garis gelap tegas + rim cahaya tipis,
// siluet terbaca berlapis seperti Ricks, bukan tekstur kasar
const BingkaiTinta: React.FC<{p: V3; s: [number, number]; terang?: boolean}> = ({p, s, terang}) => { const tinta = terang ? '#54382a' : '#1e120c'; const tinta2 = terang ? '#6b4a34' : '#2c1c12'; const tinta3 = terang ? '#7a5638' : '#3a2618'; return (<group position={p}>
  <Box p={[0, s[1] / 2, 0]} s={[s[0] + 0.14, 0.14, 0.06]} c={tinta} />
  <Box p={[0, -s[1] / 2, 0]} s={[s[0] + 0.14, 0.14, 0.06]} c={tinta} />
  <Box p={[-s[0] / 2, 0, 0]} s={[0.14, s[1] + 0.14, 0.06]} c={tinta} />
  <Box p={[s[0] / 2, 0, 0]} s={[0.14, s[1] + 0.14, 0.06]} c={tinta} />
  <Box p={[0, s[1] / 2 + 0.12, 0]} s={[s[0] + 0.14, 0.06, 0.05]} c="#ffe2b8" op={0.55} />
  <Box p={[0, 0, 0]} s={[s[0], 0.1, 0.05]} c={tinta2} op={0.9} />
  <Box p={[0, 0, 0.01]} s={[0.1, s[1], 0.05]} c={tinta2} op={0.75} />
  {/* r25: detail bingkai rapat — bingkai dalam, garis pertiga, rivet sudut */}
  <Box p={[0, s[1] / 2 - 0.17, 0.01]} s={[s[0] - 0.2, 0.06, 0.05]} c={tinta3} op={0.95} />
  <Box p={[0, -s[1] / 2 + 0.17, 0.01]} s={[s[0] - 0.2, 0.06, 0.05]} c={tinta3} op={0.95} />
  <Box p={[-s[0] / 2 + 0.17, 0, 0.01]} s={[0.06, s[1] - 0.2, 0.05]} c={tinta3} op={0.95} />
  <Box p={[s[0] / 2 - 0.17, 0, 0.01]} s={[0.06, s[1] - 0.2, 0.05]} c={tinta3} op={0.95} />
  {[-1, 1].map((u, i) => <Box key={'v' + i} p={[u * s[0] / 6, 0, 0.01]} s={[0.055, s[1] - 0.24, 0.05]} c={tinta2} op={0.85} />)}
  {[-1, 1].map((u, i) => <Box key={'h' + i} p={[0, u * s[1] / 6, 0.01]} s={[s[0] - 0.24, 0.055, 0.05]} c={tinta2} op={0.85} />)}
  {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([u, v], i) =>
    <Cyl key={'r' + i} p={[u * (s[0] / 2 - 0.17), v * (s[1] / 2 - 0.17), 0.03]} r={[Math.PI / 2, 0, 0]} rt={0.055} h={0.06} c={tinta} />)}
</group>);};
// r23: gugus siluet lapis tengah/depan — peti bertumpuk + tong berpita +
// tiang sinyal, semua berbingkai tinta
const SiluetMassa: React.FC<{p: V3; s?: number; balik?: boolean; senja?: boolean}> =
({p, s = 1, balik, senja}) => (<group position={p} scale={[balik ? -s : s, s, s]}>
  <Box p={[0, 0.62, 0]} s={[1.5, 1.24, 1.05]} map={kayuTex(senja ? 'siluet-senja' : 'siluet', senja ? '#7c5648' : '#8a653f', '#4e3826', '#a87c50')} />
  <BingkaiTinta p={[0, 0.62, 0.55]} s={[1.5, 1.24]} />
  <Box p={[0.18, 1.62, 0.05]} s={[1.1, 0.78, 0.9]} r={[0, 0.18, 0]} map={kayuTex('siluet2', '#9a7448', '#64401f', '#b98a52')} />
  <BingkaiTinta p={[0.18, 1.62, 0.52]} s={[1.1, 0.78]} />
  <Cyl p={[1.25, 0.66, 0.3]} rt={0.46} rb={0.42} h={1.32} map={kayuTex('siluet-tong', '#7a5836', '#4e3520', '#9a7448')} />
  {[0.14, 0.66, 1.18].map((y, i) => <Cyl key={i} p={[1.25, y, 0.3]} rt={0.475} h={0.09} c="#241610" />)}
  <Cyl p={[-1.15, 0.5, 0.35]} rt={0.38} rb={0.35} h={1.0} map={kayuTex('siluet-tong2', '#86643f', '#5e4023', '#a87c4e')} />
  {[0.1, 0.9].map((y, i) => <Cyl key={i} p={[-1.15, y, 0.35]} rt={0.395} h={0.08} c="#241610" />)}
  <Cyl p={[-1.85, 1.7, -0.2]} rt={0.09} rb={0.13} h={3.4} c="#2c2c34" />
  <Box p={[-1.28, 3.15, -0.2]} s={[1.3, 0.28, 0.09]} r={[0, 0, -0.4]} c="#a63d2a" />
  <Box p={[-1.28, 3.15, -0.14]} s={[0.4, 0.29, 0.04]} r={[0, 0, -0.4]} c="#f4ead2" />
  <Sph p={[-1.85, 3.15, -0.08]} rad={0.16} c="#ffd98a" e={0.6} />
  <Box p={[0.55, 0.5, 0.62]} s={[2.3, 0.12, 0.1]} r={[0, 0, 0.62]} c="#3a2618" />
</group>);
// r26: massa bertekstur rapat terang lapis tengah — tumpukan peti/tong
// terang + rak slat berisi prop terang + panel berbingkai rapat; tepi naik
// lewat detail terang, bukan menggelapkan bidang
const MassaRapatTerang: React.FC<{p: V3; s?: number; balik?: boolean; senja?: boolean}> =
({p, s = 1, balik, senja}) => (<group position={p} scale={[balik ? -s : s, s, s]}>
  <Box p={[0, 0.55, 0]} s={[2.2, 1.1, 1.0]} map={kayuTex(senja ? 'rapat-senja' : 'rapat', senja ? '#b98a68' : '#c49a68', '#7c5836', '#e8c898')} />
  <BingkaiTinta p={[0, 0.55, 0.53]} s={[2.2, 1.1]} />
  <Box p={[-0.35, 1.52, 0.05]} s={[1.55, 0.84, 0.92]} r={[0, 0.14, 0]} map={kayuTex('rapat2', '#d0aa78', '#8a653f', '#f0d4a8')} />
  <BingkaiTinta p={[-0.35, 1.52, 0.54]} s={[1.55, 0.84]} />
  <Box p={[0.78, 1.42, 0.18]} s={[0.78, 0.64, 0.78]} r={[0, -0.2, 0]} map={kayuTex('rapat3', '#e0bc88', '#96683e', '#f6e2b8')} />
  <BingkaiTinta p={[0.78, 1.42, 0.6]} s={[0.78, 0.64]} />
  {[-1.45, 1.5].map((x, i) => <group key={'tong' + i}>
    <Cyl p={[x, 0.72, 0.3]} rt={0.5} rb={0.46} h={1.44} map={kayuTex('rapat-tong', '#c49a68', '#7c5836', '#e8c898')} />
    {[0.16, 0.72, 1.28].map((y, k) => <Cyl key={k} p={[x, y, 0.3]} rt={0.515} h={0.09} c="#3a2618" />)}
    <Cyl p={[x, 1.47, 0.3]} rt={0.44} h={0.07} c="#f0d4a8" e={0.25} /></group>)}
  {/* rak slat rapat + prop terang di muka massa */}
  {[-0.85, -0.42, 0, 0.42, 0.85].map((x, i) =>
    <Box key={'slat' + i} p={[x, 0.55, 0.58]} s={[0.09, 1.02, 0.05]} c="#5e4023" />)}
  {[-0.64, -0.21, 0.21, 0.64].map((x, i) =>
    <Cyl key={'prop' + i} p={[x, 0.82, 0.62]} rt={0.13} rb={0.15} h={0.44}
      c={['#3f8a7c', '#e8b84a', '#c85a3a', '#7ab5d8'][i]} e={0.42} />)}
  {[-0.64, -0.21, 0.21, 0.64].map((x, i) =>
    <Box key={'propb' + i} p={[x, 0.3, 0.62]} s={[0.3, 0.36, 0.12]}
      c={['#e8b84a', '#c85a3a', '#7ab5d8', '#3f8a7c'][i]} e={0.38} />)}
  <Box p={[0, 2.06, 0.3]} s={[2.5, 0.14, 0.7]} map={kayuTex('rapat-rak', '#a87c50', '#64401f', '#d8ae78')} />
  {[-0.95, -0.48, 0, 0.48, 0.95].map((x, i) =>
    <Cyl key={'atas' + i} p={[x, 2.36, 0.3]} rt={0.15} rb={0.17} h={0.46}
      c={['#c85a3a', '#7ab5d8', '#e8b84a', '#3f8a7c', '#e8d8a8'][i]} e={0.4} />)}
  <Box p={[0, 2.66, 0.3]} s={[2.5, 0.09, 0.6]} c="#3a2618" />
  {[-1.15, 1.15].map((x, i) => <Box key={'tiang' + i} p={[x, 1.35, 0.3]} s={[0.13, 2.7, 0.13]} c="#4a3220" />)}
</group>);
// r36: massa gantry sinyal/bagasi berbingkai tinta BESAR di dalam frame
// wide t03/t15 — dua tiang + balok atas + panel peti bergrid + tong,
// siluet terbaca melawan langit, bukan detail kecil/tekstur
const MassaBingkaiR36: React.FC<{p: V3; s?: number; balik?: boolean; senja?: boolean}> =
({p, s = 1, balik, senja}) => (<group position={p} scale={[balik ? -s : s, s, s]}>
  {[-1.05, 1.05].map((x, i) => <group key={'tiang' + i}>
    <Box p={[x, 1.55, 0]} s={[0.24, 3.1, 0.24]} map={kayuTex(senja ? 'gantry36-senja' : 'gantry36', senja ? '#7c5648' : '#6e4a2e', '#3a2618', '#a87c50')} />
    <Box p={[x + 0.14, 1.55, 0.13]} s={[0.05, 3.1, 0.05]} c="#ffe2b8" op={0.6} />
    <Box p={[x, 0.18, 0]} s={[0.62, 0.36, 0.62]} map={kayuTex('gantry36-kaki', '#8a653f', '#4e3826', '#b98a52')} />
    <BingkaiTinta p={[x, 0.18, 0.33]} s={[0.62, 0.36]} />
  </group>)}
  <Box p={[0, 3.18, 0]} s={[2.75, 0.3, 0.3]} map={kayuTex('gantry36-balok', '#7a5230', '#422a14', '#b98a52')} />
  <BingkaiTinta p={[0, 3.18, 0.17]} s={[2.75, 0.3]} />
  <Box p={[0, 2.62, 0]} s={[2.35, 0.16, 0.16]} c="#2c1c12" />
  {[-0.72, 0, 0.72].map((x, i) => <group key={'panel' + i}>
    <Box p={[x, 2.02, 0.02]} s={[0.66, 1.04, 0.14]}
      map={kayuTex('gantry36-panel' + i, ['#a87c50', '#35655e', '#c9a86a'][i], '#4e3826', ['#e8c898', '#7ab5a8', '#f4ead2'][i])} />
    <BingkaiTinta p={[x, 2.02, 0.11]} s={[0.66, 1.04]} />
    <Cyl p={[x, 2.78, 0.02]} rt={0.035} h={0.42} c="#241610" />
  </group>)}
  <Box p={[-0.55, 0.78, 0.18]} s={[1.15, 0.92, 0.85]} map={kayuTex('gantry36-peti', '#9a7448', '#5e4023', '#c49a68')} />
  <BingkaiTinta p={[-0.55, 0.78, 0.63]} s={[1.15, 0.92]} />
  <Box p={[0.62, 0.62, 0.22]} s={[0.92, 0.7, 0.78]} r={[0, -0.16, 0]} map={kayuTex('gantry36-peti2', '#b98a52', '#6e4a2c', '#e0bc88')} />
  <BingkaiTinta p={[0.62, 0.62, 0.63]} s={[0.92, 0.7]} />
  <Cyl p={[0.58, 1.32, 0.2]} rt={0.34} rb={0.31} h={0.68} map={kayuTex('gantry36-tong', '#7a5836', '#4e3520', '#a87c4e')} />
  {[1.08, 1.56].map((y, i) => <Cyl key={'pita' + i} p={[0.58, y, 0.2]} rt={0.355} h={0.08} c="#241610" />)}
  <Box p={[0, 1.42, 0.34]} s={[2.5, 0.1, 0.08]} r={[0, 0, 0.5]} c="#3a2618" />
  <Box p={[0, 1.42, 0.36]} s={[2.5, 0.07, 0.06]} r={[0, 0, -0.5]} c="#e8d9b0" e={0.14} />
</group>);
// r37: massa tinta MENYATU SET menggantikan kisi modern r36 — bangunan
// stasiun berfasad painterly + atap miring + kanopi peron + tumpukan
// bagasi di kaki bangunan. Siluet tinta dari massa set sungguhan
// (pilaster, lis atap, bingkai jendela), bukan grid melayang di langit.
const MassaSetR37: React.FC<{p: V3; lebar?: number; senja?: boolean; skala?: number}> =
({p, lebar = 9, senja, skala = 1}) => (<group position={p} scale={[skala, skala, skala]}>
  {/* fasad utama bertekstur sapuan painterly */}
  <Box p={[0, 1.3, 0]} s={[lebar, 2.6, 0.55]}
    map={bataPainterlyTex(senja ? 'stasiun39-senja' : 'stasiun39',
      senja ? ['#9a6258', '#7a4a52', '#b98a72', '#6e5a6e'] : ['#b98a62', '#8a6248', '#c9a86a', '#7a6a58'])} />
  {/* pilaster + lis tinta menyatu fasad */}
  {[-0.5, -0.375, -0.25, -0.125, 0, 0.125, 0.25, 0.375, 0.5].map((u, i) =>
    <Box key={'pil' + i} p={[u * lebar, 1.3, 0.3]} s={[0.3, 2.6, 0.08]} c={i % 2 ? '#6b4a34' : '#e8d9b0'} e={i % 2 ? 0 : 0.12} />)}
  <Box p={[0, 2.62, 0.3]} s={[lebar + 0.15, 0.14, 0.08]} c="#241610" />
  <Box p={[0, 0.06, 0.3]} s={[lebar + 0.15, 0.12, 0.08]} c="#241610" />
  <Box p={[0, 1.32, 0.3]} s={[lebar, 0.09, 0.06]} c="#e8d9b0" e={0.14} />
  {/* jendela lengkung berbingkai tinta, sebagian menyala hangat */}
  {[-0.375, -0.125, 0.125, 0.375].map((u, i) => <group key={'jend' + i} position={[u * lebar, 1.78, 0.3]}>
    <Box p={[0, 0, 0]} s={[0.92, 1.28, 0.06]} c={i % 2 ? '#ffe2a0' : '#7ab5d8'} e={0.42} />
    <BingkaiTinta p={[0, 0, 0.05]} s={[0.92, 1.28]} />
    <Box p={[0, 0.72, 0.02]} s={[1.06, 0.16, 0.07]} c="#3a2a1e" />
    <Box p={[0, 0, 0.05]} s={[0.09, 1.28, 0.04]} c="#241610" />
    {[-0.31, 0.31].map((mx, k) => <Box key={'mx' + k} p={[mx, 0, 0.05]} s={[0.06, 1.28, 0.04]} c="#241610" />)}
    {[-0.42, 0.1, 0.44].map((my, k) => <Box key={'my' + k} p={[0, my, 0.05]} s={[0.92, 0.08, 0.04]} c="#241610" />)}
  </group>)}
  {[-0.375, -0.125, 0.125, 0.375].map((u, i) => <group key={'pintu' + i} position={[u * lebar, 0.52, 0.3]}>
    <Box p={[0, 0, 0]} s={[0.8, 0.92, 0.06]}
      map={kayuTex('stasiun37-pintu' + i, i % 2 ? '#35655e' : '#6e4436', '#33241a', '#a87c50')} />
    <BingkaiTinta p={[0, 0, 0.05]} s={[0.8, 0.92]} />
    <Box p={[0, 0, 0.05]} s={[0.07, 0.92, 0.04]} c="#241610" />
    <Box p={[0, 0.16, 0.05]} s={[0.8, 0.07, 0.04]} c="#e8d9b0" e={0.14} />
  </group>)}
  {/* atap miring dua bidang + bubungan + cerobong + dormer */}
  <Box p={[-lebar * 0.255, 3.06, 0]} s={[lebar * 0.56, 0.14, 1.5]} r={[0, 0, 0.34]}
    map={skylineTex('stasiun37-atap', senja ? '#54384a' : '#5e4436', '#2c1e16', '#a87c5e', '#7a5a44')} />
  <Box p={[lebar * 0.255, 3.06, 0]} s={[lebar * 0.56, 0.14, 1.5]} r={[0, 0, -0.34]}
    map={skylineTex('stasiun37-atap2', senja ? '#64425a' : '#6e5040', '#33241a', '#b98a68', '#8a6a4e')} />
  {[-1, 1].map((sd, i) => <group key={'slatatap38' + i}>
    {[0.18, 0.38, 0.58, 0.78].map((u, k) =>
      <Box key={k} p={[sd * lebar * (0.5 - u * 0.46), 2.72 + u * 0.72, 0.62]} s={[lebar * 0.13, 0.07, 0.06]} r={[0, 0, sd * -0.34]} c={k % 2 ? '#e8d9b0' : '#54382a'} e={k % 2 ? 0.14 : 0} />)}
    {Array.from({length: 9}, (_, k) => 0.06 + k * 0.11).map((u, k) =>
      <Box key={'v' + k} p={[sd * lebar * (0.5 - u * 0.46), 2.72 + u * 0.72, 0.64]} s={[0.07, 0.34, 0.05]} r={[0, 0, sd * -0.34]} c="#241610" />)}
  </group>)}
  <Box p={[0, 3.52, 0]} s={[0.3, 0.16, 1.55]} c="#241610" />
  {[-0.32, 0.3].map((u, i) => <group key={'cer' + i} position={[u * lebar, 3.3, -0.15]}>
    <Box p={[0, 0.42, 0]} s={[0.52, 0.95, 0.52]} map={kayuTex('stasiun37-cer', '#8a6252', '#4e3826', '#c49a78')} />
    <Box p={[0, 0.94, 0]} s={[0.68, 0.14, 0.68]} c="#241610" /></group>)}
  {[-0.16, 0.14].map((u, i) => <group key={'dorm' + i} position={[u * lebar, 3.02, 0.42]}>
    <Box p={[0, 0, 0]} s={[0.72, 0.78, 0.5]} map={skylineTex('stasiun37-dorm', senja ? '#7a5a58' : '#8a6a4e', '#3e2c20', '#e0bc90', '#a87c50')} />
    <Box p={[0, 0.02, 0.27]} s={[0.44, 0.52, 0.05]} c="#ffe2a0" e={0.4} />
    <Box p={[0, 0.5, 0.05]} s={[0.92, 0.12, 0.72]} r={[0.3, 0, 0]} c="#3a2a1e" /></group>)}
  {/* kanopi peron miring + tiang + valance selang-seling nada */}
  <Box p={[0, 2.28, 1.05]} s={[lebar * 0.94, 0.1, 1.7]} r={[0.3, 0, 0]}
    map={skylineTex('stasiun37-kanopi', senja ? '#6e4a56' : '#7a5a40', '#33241a', '#d8ae78', '#96683e')} />
  {Array.from({length: 17}, (_, i) => -lebar * 0.44 + i * lebar * 0.055).map((x, i) =>
    <Box key={'val' + i} p={[x, 2.0, 1.82]} s={[lebar * 0.05, 0.46, 0.05]} c={i % 2 ? '#e8d9b0' : '#35655e'} e={0.12} />)}
  {[-0.42, -0.14, 0.14, 0.42].map((u, i) => <group key={'tiang' + i}>
    <Cyl p={[u * lebar, 1.0, 1.78]} rt={0.09} rb={0.12} h={2.0} c="#2c2c34" />
    <Box p={[u * lebar, 1.92, 1.55]} s={[0.09, 0.09, 0.62]} r={[0.5, 0, 0]} c="#241610" /></group>)}
  {/* tumpukan bagasi + tong + gerobak di kaki bangunan */}
  {[-0.44, 0.44].map((u, i) => <group key={'bagasi' + i} position={[u * lebar, 0, 1.15]}>
    <Box p={[0, 0.42, 0]} s={[1.25, 0.84, 0.85]} map={kayuTex('stasiun37-bagasi', '#9a7448', '#5e4023', '#c49a68')} />
    <BingkaiTinta p={[0, 0.42, 0.45]} s={[1.25, 0.84]} />
    <Box p={[0.12, 1.12, 0.05]} s={[0.95, 0.56, 0.72]} r={[0, i ? -0.18 : 0.18, 0]} map={kayuTex('stasiun37-bagasi2', '#7a4a3a', '#46281e', '#b98a68')} />
    <Cyl p={[i ? -0.95 : 0.95, 0.55, 0.25]} rt={0.42} rb={0.38} h={1.1} map={kayuTex('stasiun37-tong', '#7a5836', '#4e3520', '#a87c4e')} />
    {[0.14, 0.96].map((y, k) => <Cyl key={k} p={[i ? -0.95 : 0.95, y, 0.25]} rt={0.435} h={0.09} c="#241610" />)}
  </group>)}
</group>);
// r37: sapuan painterly massa subjek wide — bidang nada besar bertepi
// lembut pada lereng atap/muka gerbong, nada hangat-dingin bergantian
// cukup besar terbaca di 720, lis tinta hanya di kaki bidang.
const SapuanSubjekR37: React.FC<{senja?: boolean}> = ({senja}) => (<group>
  {Array.from({length: 8}, (_, i) => -6.3 + i * 1.8).map((x, i) =>
    <Box key={'lereng37' + i} p={[x, 3.235, 0.72]} s={[1.72, 0.05, 1.0]} r={[-0.34, 0, 0]}
      map={bataPainterlyTex('lereng39-' + (i % 3),
        [['#c9a86a', '#a87c50', '#e0bc90', '#8a6248'], ['#4a857c', '#35655e', '#7ab5a8', '#2e524c'],
         ['#b98a62', '#8a5a44', '#e0bc90', '#6e4636']][i % 3])} op={0.96} />)}
  {Array.from({length: 9}, (_, i) => -7.2 + i * 1.8).map((x, i) =>
    <Box key={'pisah37' + i} p={[x, 3.235, 1.06]} s={[0.07, 0.34, 0.05]} r={[-0.34, 0, 0]} c={i % 2 ? '#f4ead2' : '#241610'} e={i % 2 ? 0.14 : 0} />)}
  {Array.from({length: 9}, (_, i) => -7.2 + i * 1.8).map((x, i) =>
    <Box key={'pisahmuka37' + i} p={[x, 1.02, 1.03]} s={[0.07, 0.62, 0.04]} c={i % 2 ? '#241610' : '#f4ead2'} e={i % 2 ? 0 : 0.14} />)}
  <Box p={[0, 3.02, 1.18]} s={[13.2, 0.09, 0.06]} c="#241610" />
  <Box p={[0, 3.12, 1.18]} s={[13.2, 0.05, 0.05]} c="#ffe9c8" e={0.22} />
  {Array.from({length: 8}, (_, i) => -6.3 + i * 1.8).map((x, i) =>
    <Box key={'muka37' + i} p={[x, 0.98, 0.99]} s={[1.72, 0.78, 0.045]}
      map={bataPainterlyTex('muka39-' + (senja ? 'senja-' : '') + (i % 3),
        senja ? [['#9a6258', '#7a4a52', '#c98a72', '#5e3a44'], ['#5e6e86', '#46566e', '#8aa8c0', '#38465c'],
                 ['#b98a72', '#8a6248', '#e0bc90', '#6e4a36']][i % 3]
              : [['#b98a62', '#8a6248', '#e0bc90', '#6e4636'], ['#4a857c', '#35655e', '#9ac8bc', '#2e524c'],
                 ['#c9a86a', '#a87c50', '#f4ead2', '#8a6248']][i % 3])} op={0.96} />)}
</group>);
// r39: bidang bata painterly pada subjek yang benar-benar dalam frame
// wide t03/t15 — lereng atap depan dan muka bawah gerbong, bata besar
// bertepi tinta. Bukan massa latar lagi (terbukti jenuh r38).
const BahanSubjekR39: React.FC<{senja?: boolean}> = ({senja}) => (<group>
  {Array.from({length: 8}, (_, i) => -6.3 + i * 1.8).map((x, i) =>
    <Box key={'atap39' + i} p={[x, 3.13, 0.86]} s={[1.72, 0.66, 0.045]} r={[-0.52, 0, 0]}
      map={bataPainterlyTex('atap39-' + (senja ? 'senja-' : '') + (i % 3),
        senja ? [['#8a5a52', '#6e4250', '#b98a72', '#54384a'], ['#5e6e86', '#46566e', '#8aa8c0', '#38465c'],
                 ['#a87c62', '#7a5238', '#c9a86a', '#5e3e2c']][i % 3]
              : [['#e0bc90', '#c49a68', '#f4ead2', '#a87c50'], ['#8aa8c0', '#6a8aa8', '#c8dce8', '#54708c'],
                 ['#d8ae78', '#b98a62', '#f4ead2', '#96684a']][i % 3])} />)}
  {Array.from({length: 8}, (_, i) => -6.3 + i * 1.8).map((x, i) =>
    <Box key={'lereng39' + i} p={[x, 3.34, 0.42]} s={[1.72, 0.78, 0.045]} r={[-0.95, 0, 0]}
      map={bataPainterlyTex('lereng39b-' + (senja ? 'senja-' : '') + (i % 3),
        senja ? [['#8a5a52', '#6e4250', '#b98a72', '#54384a'], ['#5e6e86', '#46566e', '#8aa8c0', '#38465c'],
                 ['#a87c62', '#7a5238', '#c9a86a', '#5e3e2c']][i % 3]
              : [['#e0bc90', '#c49a68', '#f4ead2', '#a87c50'], ['#8aa8c0', '#6a8aa8', '#c8dce8', '#54708c'],
                 ['#d8ae78', '#b98a62', '#f4ead2', '#96684a']][i % 3])} />)}
  {Array.from({length: 8}, (_, i) => -6.3 + i * 1.8).map((x, i) =>
    <Box key={'bawah39' + i} p={[x, 0.42, 1.0]} s={[1.72, 0.64, 0.045]}
      map={bataPainterlyTex('bawah39-' + (senja ? 'senja-' : '') + (i % 3),
        senja ? [['#7a4a52', '#5e3844', '#a87c72', '#46303c'], ['#6e5a6e', '#52445c', '#9a8aa8', '#3e3448'],
                 ['#8a6248', '#64452e', '#b98a62', '#4e3424']][i % 3]
              : [['#c49a68', '#9a7448', '#e8c898', '#7a5638'], ['#7ab5a8', '#4a857c', '#a8d8cc', '#35655e'],
                 ['#d8ae78', '#a87c62', '#f4ead2', '#8a6248']][i % 3])} />)}
</group>);

// r42: massa sisi kiri benar-benar masuk frame t03/t15 (menara kiri
// digeser masuk + lebih ramping/rendah, menara kanan dikecilkan agar
// langit/terang t03 kembali ke sekitar acuan), tumpukan foreground
// kiri digeser keluar + diskala turun agar awal lari Sam t03 tidak
// tertutup, badan menara skylineTex sapuan painterly (bukan dinding
// slat jerami), jendela tidak lagi menyala keras.
const MassaPengisiR42: React.FC<{senja?: boolean; atap?: boolean}> = ({senja, atap}) => {
  const y0 = atap ? 2.35 : 0;
  const menara = (x: number, z: number, w: number, h: number, kunci: string) => (
    <group key={kunci} position={[x, 0, z]}>
      <Box p={[0, h / 2, 0]} s={[w, h, 1.35]}
        map={skylineTex(kunci, senja ? '#8a5a58' : '#a87c50', senja ? '#54384a' : '#64401f', senja ? '#c98a72' : '#e0bc90', senja ? '#6e4a5c' : '#8a6248')} />
      <BingkaiTinta terang p={[0, h / 2, 0.72]} s={[w, h]} />
      {/* jendela grid terang/gelap berbingkai: tepi massa terbaca */}
      {[0.16, 0.34, 0.52, 0.70, 0.88].map((u, r) => [-0.32, 0, 0.32].map((v, c) => (
        <group key={'j' + r + c} position={[v * w, u * h, 0.7]}>
          <Box p={[0, 0, 0]} s={[w * 0.24, h * 0.11, 0.06]}
            c={(r + c) % 2 ? '#f0d8a8' : '#5e8ab8'} e={0.28} />
          <BingkaiTinta terang p={[0, 0, 0.05]} s={[w * 0.24, h * 0.11]} />
        </group>)))}
      {/* atap miring + bubungan + cerobong */}
      <Box p={[-w * 0.27, h + 0.34, 0]} s={[w * 0.62, 0.16, 1.75]} r={[0, 0, 0.42]}
        map={skylineTex(kunci + '-atap', senja ? '#54384a' : '#5e4436', '#2c1e16', '#a87c5e', '#7a5a44')} />
      <Box p={[w * 0.27, h + 0.34, 0]} s={[w * 0.62, 0.16, 1.75]} r={[0, 0, -0.42]}
        map={skylineTex(kunci + '-atap2', senja ? '#64425a' : '#6e5040', '#33241a', '#b98a68', '#8a6a4e')} />
      <Box p={[0, h + 0.62, 0]} s={[0.34, 0.18, 1.8]} c="#241610" />
      <Box p={[w * 0.28, h + 0.85, -0.2]} s={[0.55, 1.15, 0.55]}
        map={bataPainterlyTex(kunci + '-cer', senja ? ['#9a6258', '#7a4a52', '#b98a72', '#6e5a6e'] : ['#b98a62', '#8a6248', '#c9a86a', '#7a6a58'])} />
      <Box p={[w * 0.28, h + 1.48, -0.2]} s={[0.72, 0.16, 0.72]} c="#241610" />
      {Array.from({length: 9}, (_, i) => -0.44 + i * 0.11).map((u, i) =>
        <Box key={'slat41' + i} p={[u * w, h / 2, 0.7]} s={[0.09, h, 0.05]} c={i % 2 ? '#5e4028' : '#f4ead2'} e={i % 2 ? 0 : 0.12} op={0.85} />)}
      {/* lis lantai mendatar berbingkai tinta */}
      {[0.34, 0.57, 0.79].map((u, i) =>
        <Box key={'lis' + i} p={[0, u * h, 0.72]} s={[w + 0.12, 0.13, 0.07]} c={i % 2 ? '#e8d9b0' : '#54382a'} e={i % 2 ? 0.14 : 0} />)}
    </group>);
  const tumpukan = (x: number, z: number, kunci: string, balik?: boolean, skala = 1) => (
    <group key={kunci} position={[x, y0, z]} scale={[(balik ? -1 : 1) * skala, skala, skala]}>
      <Box p={[0, 0.62, 0]} s={[1.9, 1.24, 1.25]}
        map={kayuTex(kunci + '-peti', senja ? '#a87c62' : '#c49a68', '#64401f', '#f0d4a8')} />
      <BingkaiTinta terang p={[0, 0.62, 0.66]} s={[1.9, 1.24]} />
      <Box p={[0.22, 1.62, 0.08]} s={[1.45, 0.78, 1.05]} r={[0, 0.16, 0]}
        map={kayuTex(kunci + '-peti2', senja ? '#b98a72' : '#d8ae78', '#7c5836', '#f6e2b8')} />
      <BingkaiTinta terang p={[0.22, 1.62, 0.64]} s={[1.45, 0.78]} />
      <Box p={[-0.1, 2.3, 0.12]} s={[1.05, 0.6, 0.85]} r={[0, -0.2, 0]}
        map={kayuTex(kunci + '-peti3', senja ? '#9a6258' : '#b98a62', '#7a5638', '#e8c898')} />
      <BingkaiTinta terang p={[-0.1, 2.3, 0.58]} s={[1.05, 0.6]} />
      {[-1.35, 1.4].map((dx, i) => <group key={'tong' + i}>
        <Cyl p={[dx, 0.78, 0.35]} rt={0.56} rb={0.51} h={1.56}
          map={kayuTex(kunci + '-tong', senja ? '#8a6252' : '#a87c4e', '#4e3520', '#d8ae78')} />
        {[0.2, 0.78, 1.36].map((y, k) =>
          <Cyl key={k} p={[dx, y, 0.35]} rt={0.575} h={0.1} c="#241610" />)}
        <Cyl p={[dx, 1.6, 0.35]} rt={0.5} h={0.08} c="#f0d4a8" e={0.25} />
      </group>)}
      {/* brace diagonal + slat muka: kontras siluet massa */}
      <Box p={[0, 0.62, 0.7]} s={[2.25, 0.13, 0.08]} r={[0, 0, 0.58]} c="#3a2618" />
      <Box p={[0, 0.62, 0.72]} s={[2.25, 0.08, 0.06]} r={[0, 0, -0.58]} c="#f4ead2" e={0.16} />
      {[-0.72, -0.36, 0, 0.36, 0.72].map((dx, i) =>
        <Box key={'slat' + i} p={[dx, 1.62, 0.68]} s={[0.09, 0.74, 0.05]} c="#5e4023" />)}
    </group>);
  return (<group>
    {menara(atap ? -2.85 : -3.6, atap ? -4.8 : -6.4, atap ? 2.6 : 2.7, atap ? 6.3 : 4.4, senja ? 'menara42-senja-kiri' : 'menara42-kiri')}
    {menara(atap ? 5.35 : 6.7, atap ? -5.1 : -6.7, atap ? 2.8 : 2.9, atap ? 6.7 : 4.7, senja ? 'menara42-senja-kanan' : 'menara42-kanan')}
    {tumpukan(atap ? -5.7 : -5.2, atap ? 1.4 : 3.2, senja ? 'tumpuk42-senja-kiri' : 'tumpuk42-kiri', false, atap ? 0.65 : 0.85)}
    {tumpukan(atap ? 4.2 : 5.3, atap ? 2.6 : 3.4, senja ? 'tumpuk42-senja-kanan' : 'tumpuk42-kanan', true, atap ? 0.88 : 0.9)}
  </group>);
};
// r43: detail berbingkai tinta pada massa yang SUDAH di dalam frame
// wide t03/t15 — bingkai+brace diagonal tiap panel muka/bawah gerbong,
// slat diagonal lereng atap, brace silang + pilaster sudut + pita cerobong
// pada kedua menara MassaPengisiR42. Semua menempel permukaan yang sudah
// ada (tidak menutup langit, tidak menambah massa), tepi naik dari
// kontras tinta-krem rapat seperti bingkai Ricks.
const DetailTintaR43: React.FC<{senja?: boolean; atap?: boolean}> = ({senja, atap}) => {
  const menaraDetail = (x: number, z: number, w: number, h: number, kunci: string) => (
    <group key={kunci} position={[x, 0, z]}>
      {/* pilaster sudut tebal + rim cahaya */}
      {[-1, 1].map((sd, i) => <group key={'pil' + i}>
        <Box p={[sd * (w / 2 - 0.02), h / 2, 0.74]} s={[0.17, h, 0.07]} c="#241610" />
        <Box p={[sd * (w / 2 - 0.16), h / 2, 0.75]} s={[0.06, h, 0.06]} c="#ffe9c8" e={0.2} />
      </group>)}
      {/* brace silang antar-baris jendela, gelap + krem bergantian */}
      {[0.25, 0.43, 0.61, 0.79].map((u, i) => <group key={'brace' + i}>
        <Box p={[0, u * h, 0.78]} s={[w * 1.06, 0.09, 0.05]} r={[0, 0, 0.42]} c={i % 2 ? '#f4ead2' : '#54382a'} e={i % 2 ? 0.16 : 0} op={0.92} />
        <Box p={[0, u * h, 0.79]} s={[w * 1.06, 0.09, 0.05]} r={[0, 0, -0.42]} c={i % 2 ? '#54382a' : '#f4ead2'} e={i % 2 ? 0 : 0.16} op={0.92} />
      </group>)}
      {/* slat diagonal lereng atap menara */}
      {[-1, 1].map((sd, i) => <group key={'lereng' + i}>
        {[0.16, 0.42, 0.68].map((u, k) =>
          <Box key={k} p={[sd * w * (0.5 - u * 0.42), h + 0.08 + u * 0.5, 0.92]} s={[w * 0.3, 0.07, 0.05]} r={[0, 0, sd * -0.42]} c={k % 2 ? '#e8d9b0' : '#54382a'} e={k % 2 ? 0.14 : 0} />)}
      </group>)}
      {/* pita cerobong */}
      {[0.62, 0.95, 1.28].map((dy, i) =>
        <Box key={'pita' + i} p={[w * 0.28, h + dy, -0.2]} s={[0.6, 0.09, 0.6]} c={i % 2 ? '#e8d9b0' : '#54382a'} e={i % 2 ? 0.14 : 0} />)}
    </group>);
  return (<group>
    {/* bingkai + brace diagonal tiap panel muka dan bawah gerbong */}
    {Array.from({length: 8}, (_, i) => -6.3 + i * 1.8).map((x, i) => <group key={'panel43' + i}>
      <BingkaiTinta terang p={[x, 0.98, 1.04]} s={[1.72, 0.78]} />
      <Box p={[x, 0.98, 1.09]} s={[1.86, 0.09, 0.05]} r={[0, 0, i % 2 ? 0.42 : -0.42]} c={i % 2 ? '#f4ead2' : '#54382a'} e={i % 2 ? 0.16 : 0} op={0.9} />
      <BingkaiTinta terang p={[x, 0.42, 1.05]} s={[1.72, 0.64]} />
      <Box p={[x, 0.42, 1.1]} s={[1.8, 0.08, 0.05]} r={[0, 0, i % 2 ? -0.35 : 0.35]} c={i % 2 ? '#54382a' : '#f4ead2'} e={i % 2 ? 0 : 0.16} op={0.9} />
    </group>)}
    {/* slat diagonal + lis tinta lereng atap depan gerbong */}
    {Array.from({length: 16}, (_, i) => -6.75 + i * 0.9).map((x, i) =>
      <Box key={'slatatap43' + i} p={[x, 3.16, 1.0]} s={[0.95, 0.08, 0.05]} r={[-0.52, 0, i % 2 ? 0.5 : -0.5]} c={i % 2 ? '#54382a' : '#ffe9c8'} e={i % 2 ? 0 : 0.18} op={0.92} />)}
    <Box p={[0, 2.86, 1.16]} s={[13.2, 0.1, 0.06]} c="#241610" />
    <Box p={[0, 2.76, 1.16]} s={[13.2, 0.05, 0.05]} c="#ffe9c8" e={0.2} />
    {menaraDetail(atap ? -2.85 : -3.6, atap ? -4.8 : -6.4, atap ? 2.6 : 2.7, atap ? 6.3 : 4.4, 'menara43-kiri')}
    {menaraDetail(atap ? 5.35 : 6.7, atap ? -5.1 : -6.7, atap ? 2.8 : 2.9, atap ? 6.7 : 4.7, 'menara43-kanan')}
  </group>);
};

// r44: bidang bahan painterly subjek SKALA TERBACA — panel lebar 3,44
// (dua panel lama menyatu) pada muka, bawah, dan lereng gerbong dalam
// frame, tekstur blok/sapuan besar nada tengah-terang. Bidang bawah
// menutup struktur bawah gerbong yang 48% piksel gelap di pita bawah
// t03 r43, tanpa massa/langit baru dan tanpa menutup aksi/roda.
const BahanPainterlyR44: React.FC<{senja?: boolean}> = ({senja}) => (<group>
  {[-3.45, 0, 3.45].map((x, i) => <group key={'besar44' + i}>
    <Box p={[x, 0.98, 1.13]} s={[3.44, 0.78, 0.04]}
      map={bataPainterlyTex('besar44-muka-' + (senja ? 'senja-' : '') + i,
        senja ? [['#c98a72', '#a87c62', '#e8c8a8', '#8a6248'], ['#8aa8c0', '#6e8aa8', '#c8dce8', '#54708c'], ['#d8ae78', '#b98a62', '#f4ead2', '#96684a']][i]
              : [['#e0bc90', '#c49a68', '#f4ead2', '#a87c50'], ['#7ab5a8', '#4a857c', '#c8e8dc', '#35655e'], ['#e8c898', '#c9a86a', '#f8f0d8', '#a87c50']][i])} />
    <Box p={[x, 0.22, 1.14]} s={[3.44, 0.72, 0.04]}
      map={bataPainterlyTex('besar44-bawah-' + (senja ? 'senja-' : '') + i,
        senja ? [['#b98a72', '#8a6248', '#e0bc90', '#6e4a36'], ['#7a8aa8', '#5e6e86', '#b8c8dc', '#46566e'], ['#c49a68', '#96684a', '#e8c898', '#7a5638']][i]
              : [['#d8ae78', '#a87c62', '#f4ead2', '#8a6248'], ['#9ac8bc', '#5e9a8c', '#dcf0e8', '#40786c'], ['#e0bc90', '#b98a62', '#f8f0d8', '#96684a']][i])} />
    <Box p={[x, 3.18, 0.98]} s={[3.44, 0.62, 0.04]} r={[-0.52, 0, 0]}
      map={bataPainterlyTex('besar44-lereng-' + (senja ? 'senja-' : '') + i,
        senja ? [['#c98a72', '#9a6258', '#e8c8a8', '#7a4a52'], ['#8aa8c0', '#6e8aa8', '#c8dce8', '#54708c'], ['#d8ae78', '#a87c62', '#f4ead2', '#8a6248']][i]
              : [['#f0d4a8', '#d8ae78', '#f8f0d8', '#b98a62'], ['#a8c8dc', '#7aa8c0', '#e0f0f8', '#5e8aa8'], ['#e8c898', '#c9a86a', '#f8f0d8', '#a87c50']][i])} />
  </group>)}
</group>);
// r45: massa subjek BERLAPIS dalam frame wide t03/t15 — tiga kedalaman
// (panel muka gerbong z1,22, tumpukan peti/tong lapis tengah z1,75,
// massa foreground sudut z2,35) nada tengah painterly berbingkai tinta.
// Menambah tepi wide dari massa subjek sendiri, menutup bidang pucat
// bawah/sudut (terang t03 turun) tanpa massa langit dan tanpa menutup
// Sam/roda rem t03 (x1,55-2,45 y3,18+) maupun George/Sam t15 (tengah).
const MassaSubjekR45: React.FC<{senja?: boolean}> = ({senja}) => {
  const palet = senja
    ? [['#a87c62', '#7a5638', '#c8a888', '#5e4030'], ['#7a8aa8', '#546a86', '#a8bcd2', '#3e526c'], ['#b98a62', '#8a6248', '#d8b898', '#6e4a36']]
    : [['#c49a68', '#8a6248', '#e0c098', '#6e4a30'], ['#5e9a8c', '#3e7668', '#9ac8bc', '#2c5a50'], ['#c9a86a', '#96703e', '#e8d0a0', '#75552c']];
  const tumpuk = (x: number, z: number, s: number, balik: boolean, kunci: string, y = 0) => (
    <group key={kunci} position={[x, y, z]} scale={[s * (balik ? -1 : 1), s, s]}>
      <Box p={[0, 0.52, 0]} s={[1.55, 1.04, 0.92]}
        map={bataPainterlyTex(kunci + '-peti', palet[0])} />
      <BingkaiTinta p={[0, 0.52, 0.49]} s={[1.55, 1.04]} />
      <Box p={[0, 0.52, 0.52]} s={[1.68, 0.1, 0.05]} r={[0, 0, 0.55]} c="#54382a" />
      <Box p={[0.18, 1.42, -0.05]} s={[1.28, 0.78, 0.82]}
        map={bataPainterlyTex(kunci + '-peti2', palet[2])} />
      <BingkaiTinta p={[0.18, 1.42, 0.39]} s={[1.28, 0.78]} />
      <Box p={[0.18, 1.42, 0.42]} s={[1.38, 0.09, 0.05]} r={[0, 0, -0.5]} c="#f4ead2" e={0.12} />
      <Cyl p={[-0.95, 0.62, 0.28]} rt={0.42} rb={0.38} h={1.24}
        map={kayuTex(kunci + '-tong', senja ? '#8a6248' : '#9a7448', '#5c3e24', '#c49a68')} />
      {[0.22, 0.62, 1.02].map((y, i) =>
        <Cyl key={'pita' + i} p={[-0.95, y, 0.28]} rt={0.44} h={0.09} c={i % 2 ? '#e8d9b0' : '#3a2618'} e={i % 2 ? 0.12 : 0} />)}
      <Cyl p={[0.72, 2.02, -0.1]} rt={0.34} rb={0.3} h={0.44}
        map={kayuTex(kunci + '-tong2', senja ? '#7a5638' : '#8a6844', '#52381e', '#b98a5c')} />
      {[1.88, 2.16].map((y, i) =>
        <Cyl key={'pita2' + i} p={[0.72, y, -0.1]} rt={0.36} h={0.07} c="#3a2618" />)}
    </group>);
  return (<group>
    {/* lapis 1: panel subjek muka gerbong, kedalaman bergeser antar-panel */}
    {[-4.35, -1.45, 1.45, 4.35].map((x, i) => <group key={'panel45' + i}>
      <Box p={[x, 0.62, 1.2 + (i % 2) * 0.07]} s={[2.82, 1.24, 0.05]}
        map={bataPainterlyTex('panel45-' + (senja ? 'senja-' : '') + i, palet[i % 3])} />
      <BingkaiTinta p={[x, 0.62, 1.29 + (i % 2) * 0.07]} s={[2.82, 1.24]} />
      <Box p={[x, 0.62, 1.32 + (i % 2) * 0.07]} s={[2.95, 0.09, 0.04]}
        r={[0, 0, i % 2 ? 0.4 : -0.4]} c={i % 2 ? '#f4ead2' : '#54382a'} e={i % 2 ? 0.12 : 0} op={0.92} />
      {[-1.05, -0.7, -0.35, 0, 0.35, 0.7, 1.05].map((dx, k) =>
        <Box key={'slat' + k} p={[x + dx, 0.62, 1.31 + (i % 2) * 0.07]} s={[0.07, 1.18, 0.04]}
          c={k % 2 ? '#54382a' : '#ffe9c8'} e={k % 2 ? 0 : 0.14} op={0.9} />)}
      {[0.31, 0.93].map((y, k) =>
        <Box key={'relpanel' + k} p={[x, y, 1.33 + (i % 2) * 0.07]} s={[2.82, 0.07, 0.04]}
          c={k % 2 ? '#ffe9c8' : '#54382a'} e={k % 2 ? 0.14 : 0} op={0.92} />)}
    </group>)}
    {/* lapis 2: tumpukan subjek lapis tengah kiri/kanan dalam frame */}
    {tumpuk(-3.55, 1.78, 1.06, false, 'tengah45-kiri' + (senja ? '-senja' : ''))}
    {tumpuk(4.35, 1.82, 1.1, true, 'tengah45-kanan' + (senja ? '-senja' : ''))}
    {/* peti/tong kecil tepi atap kiri-kanan, di luar jalur aksi tengah */}
    {[-3.7, -2.75, 4.15, 5.1].map((x, i) => <group key={'petiatap45' + i}>
      <Box p={[x, 3.42, 1.72]} s={[0.82, 0.62, 0.66]}
        map={bataPainterlyTex('petiatap45-' + (senja ? 'senja-' : '') + i, palet[i % 3])} />
      <BingkaiTinta p={[x, 3.42, 2.08]} s={[0.82, 0.62]} />
      <Cyl p={[x + (i % 2 ? 0.52 : -0.52), 3.38, 1.78]} rt={0.27} rb={0.24} h={0.62}
        map={kayuTex('tongatap45-' + i, senja ? '#8a6248' : '#9a7448', '#5c3e24', '#c49a68')} />
      {[3.2, 3.56].map((y, k) =>
        <Cyl key={'pita' + k} p={[x + (i % 2 ? 0.52 : -0.52), y, 1.78]} rt={0.29} h={0.06} c="#3a2618" />)}
    </group>)}
    {/* kisi subjek foreground kiri/kanan: tiang + brace silang kontras,
        lapis depan dalam frame tanpa menutup aksi/caption tengah */}
    {[-4.6, -3.7, -2.8, 3.1, 4.0, 4.9].map((x, i) => <group key={'kisi45' + i}>
      <Box p={[x, 1.62, 2.58]} s={[0.13, 1.72, 0.13]} c={i % 2 ? '#54382a' : '#8a6248'} />
      <Box p={[x + 0.42, 1.62, 2.6]} s={[1.18, 0.1, 0.06]} r={[0, 0, i % 2 ? 0.72 : -0.72]}
        c={i % 2 ? '#ffe9c8' : '#3a2618'} e={i % 2 ? 0.14 : 0} op={0.94} />
      <Box p={[x + 0.42, 1.62, 2.62]} s={[1.18, 0.1, 0.06]} r={[0, 0, i % 2 ? -0.72 : 0.72]}
        c={i % 2 ? '#3a2618' : '#ffe9c8'} e={i % 2 ? 0 : 0.14} op={0.94} />
    </group>)}
    {[-3.7, 4.0].map((x, i) =>
      <Box key={'relkisi45' + i} p={[x, 2.42, 2.6]} s={[2.9, 0.11, 0.07]} c="#54382a" />)}
    {/* rel mendatar kontras pada panel subjek: tepi dari massa sendiri */}
    {[0.24, 0.62, 1.0].map((y, i) =>
      <Box key={'rel45' + i} p={[0, y, 1.38]} s={[11.8, 0.07, 0.04]}
        c={i % 2 ? '#54382a' : '#ffe9c8'} e={i % 2 ? 0 : 0.14} op={0.92} />)}
    {/* lapis atas: tumpukan subjek tepi atap t03 / sisi tinggi t15,
        di luar jalur Sam dan roda rem, masuk bidang langit/atas frame */}
    {senja ? <>
      {tumpuk(-5.15, 1.9, 1.42, false, 'atas45-kiri-senja')}
      {tumpuk(5.75, 1.95, 1.46, true, 'atas45-kanan-senja')}
    </> : <>
      {tumpuk(-3.85, 1.55, 0.92, false, 'atap45-kiri', 3.08)}
      {tumpuk(4.75, 1.6, 0.96, true, 'atap45-kanan', 3.08)}
    </>}
    {/* lapis 3: massa foreground sudut bawah, di luar aksi tengah */}
    {tumpuk(-4.7, 2.42, 1.28, false, 'depan45-kiri' + (senja ? '-senja' : ''))}
    {tumpuk(5.35, 2.46, 1.32, true, 'depan45-kanan' + (senja ? '-senja' : ''))}
  </group>);
};

// r47: bahan painterly bidang TENGAH/BAWAH wide t03/t15 — dek papan
// foreground bertekstur + rel/baut, gulungan selang + tangga + papan
// gantung lapis tengah kiri/kanan, pipa berpita bidang bawah. Tepi wide
// dari massa subjek tengah/bawah, langit tidak ditutup lagi, aksi tengah
// (Sam/roda t03, George/Sam t15) tidak tertutup.
const BahanTengahBawahR47: React.FC<{senja?: boolean}> = ({senja}) => {
  const palet = senja
    ? [['#b98a72', '#8a6248', '#e0bc90', '#6e4a36'], ['#7a8aa8', '#546a86', '#a8bcd2', '#3e526c'], ['#c49a68', '#96684a', '#e8c898', '#75552c']]
    : [['#c49a68', '#8a6248', '#e0c098', '#6e4a30'], ['#5e9a8c', '#3e7668', '#9ac8bc', '#2c5a50'], ['#7aa8c0', '#4a7a9c', '#c8dce8', '#35607e']];
  const suf = senja ? '-senja' : '';
  return (<group>
    {/* dek papan foreground bidang bawah: strip bertekstur bergantian,
        celah tinta + baut, miring mengikuti bidang jalan atap/peron */}
    {[-4.8, -3.2, -1.6, 0, 1.6, 3.2, 4.8].map((x, i) => <group key={'dek47' + i}>
      <Box p={[x, 0.42, 3.05]} s={[1.52, 1.05, 0.07]} r={[-0.34, 0, 0]}
        map={bataPainterlyTex('dek47-' + i + suf, palet[i % 3])} />
      <BingkaiTinta p={[x, 0.42, 3.13]} s={[1.52, 1.05]} />
      {[-0.55, 0, 0.55].map((dx, k) =>
        <Box key={'slatdek' + k} p={[x + dx, 0.42, 3.15]} s={[0.07, 0.98, 0.04]}
          c={k % 2 ? '#ffe9c8' : '#54382a'} e={k % 2 ? 0.14 : 0} op={0.92} />)}
      {[-0.38, 0.38].map((dy, k) =>
        <Box key={'reldek' + k} p={[x, 0.42 + dy, 3.16]} s={[1.52, 0.07, 0.04]}
          c={k % 2 ? '#54382a' : '#ffe9c8'} e={k % 2 ? 0 : 0.14} op={0.92} />)}
    </group>)}
    {/* gulungan selang + tangga + papan gantung lapis tengah kiri/kanan */}
    {[-3.35, 3.75].map((x, i) => <group key={'tengah47' + i} position={[x, 0.15, 2.3]}>
      <Box p={[0, 1.55, 0]} s={[0.14, 2.3, 0.14]} c="#6e4a30" />
      <Box p={[i ? -0.85 : 0.85, 1.55, 0]} s={[0.14, 2.3, 0.14]} c="#8a6248" />
      {[0.75, 1.25, 1.75, 2.25].map((y, k) =>
        <Box key={'anak47' + k} p={[i ? -0.42 : 0.42, y, 0.02]} s={[0.85, 0.08, 0.06]}
          c={k % 2 ? '#f4ead2' : '#54382a'} e={k % 2 ? 0.12 : 0} />)}
      {[0.42, 0.3].map((rad, k) =>
        <mesh key={'selang47' + k} position={[i ? 0.55 : -0.55, 1.95, 0.22 + k * 0.1]} castShadow>
          <torusGeometry args={[rad, 0.085, 10, 32]} />
          <meshStandardMaterial color={k ? '#7a4a2e' : '#3e3a44'} roughness={0.6} />
        </mesh>)}
      <Box p={[i ? 0.5 : -0.5, 1.05, 0.18]} s={[1.05, 0.72, 0.06]}
        map={bataPainterlyTex('papan47-' + i + suf, palet[(i + 1) % 3])} />
      <BingkaiTinta p={[i ? 0.5 : -0.5, 1.05, 0.24]} s={[1.05, 0.72]} />
      <Box p={[i ? 0.5 : -0.5, 1.05, 0.26]} s={[1.12, 0.08, 0.04]} r={[0, 0, i ? -0.45 : 0.45]}
        c="#ffe9c8" e={0.12} op={0.92} />
    </group>)}
    {/* pipa berpita bidang bawah kiri/kanan, di bawah jalur aksi */}
    {[-3.4, 3.6].map((x, i) => <group key={'pipa47' + i}>
      <Cyl p={[x, 1.18, 2.7]} r={[0, 0, Math.PI / 2]} rt={0.21} h={3.1}
        map={bataPainterlyTex('pipa47-' + i + suf, palet[(i + 2) % 3])} e={0.08} />
      {[-1.25, -0.45, 0.35, 1.15].map((dx, k) =>
        <Cyl key={'pita47' + k} p={[x + dx, 1.18, 2.7]} r={[0, 0, Math.PI / 2]} rt={0.24} h={0.13}
          c={k % 2 ? '#e8d9b0' : '#54382a'} e={k % 2 ? 0.14 : 0} />)}
      {[-1.1, 0, 1.1].map((dx, k) =>
        <Box key={'sangga47' + k} p={[x + dx, 0.72, 2.65]} s={[0.12, 0.72, 0.12]}
          r={[0, 0, k % 2 ? 0.3 : -0.3]} c="#6e4a30" />)}
    </group>)}

    {/* r83: jeruji X kisi47 dicabut -> bay bidang rata bertepi tinta */}
    {(senja ? [-4.2, -3.0, 3.0, 4.2] : [-4.2, -3.0, -1.8, -0.6, 0.6, 1.8, 3.0, 4.2]).map((x, i) => <group key={'kisi47' + i} position={[0, senja ? -0.62 : 0, 0]}>
      <Box p={[x + 0.55, 0.95, 3.16]} s={[1.24, 1.18, 0.06]} c="#2c1c12" />
      <Box p={[x + 0.55, 0.95, 3.20]} s={[1.12, 1.06, 0.06]}
        map={senja ? dekRataSenjaR79Tex() : dekRataR78Tex()} e={0.06} />
      <Box p={[x, 0.95, 3.24]} s={[0.14, 1.22, 0.1]} c={i % 2 ? '#54382a' : '#8a6248'} />
    </group>)}
    {(senja ? [-0.15, 0.55] : [0.45, 1.45]).map((y, i) =>
      <Box key={'rel47' + i} p={[0, y, 3.25]} s={[10.6, 0.1, 0.06]}
        c={i % 2 ? '#ffe9c8' : '#54382a'} e={i % 2 ? 0.14 : 0} op={0.95} />)}
  </group>);
};
// r48: bahan painterly permukaan yang BENAR-BENAR terlihat kamera
// dekat t03 — panel tengah-kiri, silinder tengah, scaffold bawah.
// Ketiganya bidang besar foreground di bawah jalur Sam/roda rem,
// langit tidak ditutup. Detail rapat nada tengah (slat, rel, brace,
// pita, rivet) supaya tepi naik dari permukaan subjek sendiri;
// krem hanya garis tipis dan gelap hanya bingkai supaya terang/
// gelap terjaga.
const PermukaanDekatR48: React.FC = () => (<group>
  {/* panel tengah-kiri: bidang kayu/teal painterly + slat rapat */}
  <group position={[-1.45, 0.62, 1.42]}>
    <Box s={[2.72, 1.42, 0.09]}
      map={bataPainterlyTex('panel48', ['#5e9a8c', '#3e7668', '#9ac8bc', '#2c5a50'])} e={0.08} />
    <BingkaiTinta terang p={[0, 0, 0.07]} s={[2.72, 1.42]} />
    {/* r83: slat48 jeruji dicabut, panel rata terlihat */}
    {[-0.47, 0, 0.47].map((y, i) =>
      <Box key={'rel48' + i} p={[0, y, 0.1]} s={[2.72, 0.08, 0.045]}
        c={i % 2 ? '#e8d9b0' : '#54382a'} e={i % 2 ? 0.12 : 0.04} op={0.94} />)}
    {Array.from({length: 9}, (_, i) => -1.2 + i * 0.3).map((x, i) => <group key={'rivet48' + i}>
      <Box p={[x, 0.62, 0.12]} s={[0.09, 0.09, 0.05]} c={i % 2 ? '#e8d9b0' : '#8a5a3a'} e={0.12} />
      <Box p={[x, -0.62, 0.12]} s={[0.09, 0.09, 0.05]} c={i % 2 ? '#8a5a3a' : '#e8d9b0'} e={0.12} />
    </group>)}
  </group>
  {/* silinder tengah: tangki/vent foreground bertekstur + pita + slat muka */}
  <group position={[0.55, 3.6, 1.12]}>
    <Cyl rt={0.19} rb={0.21} h={0.92} seg={36}
      map={bataPainterlyTex('silinder48', ['#7aa8c0', '#4a7a9c', '#c8dce8', '#35607e'])} e={0.1} />
    {[-0.36, -0.12, 0.12, 0.36].map((y, i) =>
      <Cyl key={'pita48' + i} p={[0, y, 0]} rt={0.215} h={0.07} seg={36}
        c={i % 2 ? '#e8d9b0' : '#8a5a3a'} e={i % 2 ? 0.14 : 0.08} />)}
    {[-0.15, -0.1, -0.05, 0, 0.05, 0.1, 0.15].map((x, i) =>
      <Box key={'slatsil48' + i} p={[x, 0, Math.sqrt(Math.max(0.01, 0.04 - x * x)) + 0.02]}
        s={[0.035, 0.86, 0.03]} c={i % 2 ? '#54382a' : '#f4ead2'}
        e={i % 2 ? 0.04 : 0.12} op={0.94} />)}
    <Cyl p={[0, 0.52, 0]} rt={0.1} rb={0.23} h={0.16} seg={36}
      map={bataPainterlyTex('tutup48', ['#c49a68', '#8a6248', '#e0c098', '#6e4a30'])} e={0.1} />
    {[-0.12, 0, 0.12].map((x, i) =>
      <Box key={'rivetsil48' + i} p={[x, -0.24, 0.2]} s={[0.05, 0.05, 0.03]}
        c={i % 2 ? '#e8d9b0' : '#8a5a3a'} e={0.12} />)}
  </group>
  {/* scaffold bawah: balok + tiang + brace rapat + dek papan bertekstur */}
  <group position={[0, 0.25, 3.32]}>
    {[-2.7, -1.8, -0.9, 0, 0.9, 1.8].map((x, i) =>
      <Box key={'tiang48' + i} p={[x, 0.98, 0]} s={[0.13, 1.3, 0.11]}
        c={i % 2 ? '#8a6248' : '#54382a'} e={0.06} />)}
    {[0.42, 0.98, 1.54].map((y, i) =>
      <Box key={'balok48' + i} p={[-0.45, y, 0.03]} s={[5.0, 0.12, 0.08]}
        c={i % 2 ? '#c49a68' : '#6e4a30'} e={0.08} />)}
    {/* r83: brace X scaffold dicabut -> bidang rata besar di belakang tiang/balok */}
    <Box p={[-0.45, 0.98, -0.05]} s={[5.05, 1.34, 0.06]} c="#2c1c12" />
    <Box p={[-0.45, 0.98, -0.01]} s={[4.92, 1.22, 0.06]} map={dekRataR78Tex()} e={0.06} />
    {[-2.45, -1.65, -0.85, -0.05, 0.75, 1.55].map((x, i) => <group key={'dek48' + i}>
      <Box p={[x, 0.3, 0.05]} s={[0.74, 0.42, 0.06]} r={[-0.3, 0, 0]}
        map={bataPainterlyTex('dek48-' + i, i % 2
          ? ['#c49a68', '#8a6248', '#e0c098', '#6e4a30']
          : ['#7aa8c0', '#4a7a9c', '#c8dce8', '#35607e'])} e={0.08} />
      <BingkaiTinta terang p={[x, 0.3, 0.1]} s={[0.74, 0.42]} />
    </group>)}
  </group>
</group>);
// r49: permukaan terlihat kamera dekat t15 — tong kiri foreground,
// muka gerbong, scaffold bawah. Detail rapat nada tengah (stave, pita,
// slat, brace, rivet) pada permukaan subjek sendiri; krem hanya garis
// tipis, gelap hanya bingkai, supaya terang/gelap terjaga. Wajah dan
// aksi George/Sam (z 3,05/3,15, kepala di atas scaffold) tidak tertutup.
const PermukaanDekatR49: React.FC = () => (<group>
  {/* r74: tong kiri t15 digeser ke kiri + dikecilkan supaya George
      (x -1,05 z 3,05) tidak tertutup: PetiTong [-5,7,0,3,1] s0,82,
      tong dunia [-4,92,0,46,3,35] r 0,35 h 0,92; detail diskala 0,683 */}
  <group position={[-4.92, 0, 3.35]} scale={0.683}>
    {Array.from({length: 9}, (_, i) => -0.44 + i * 0.11).map((x, i) =>
      <Box key={'stave49' + i} p={[x, 0.67, Math.sqrt(Math.max(0.02, 0.27 - x * x)) + 0.015]}
        s={[0.075, 1.3, 0.04]} c={i % 2 ? '#3a2618' : '#f4ead2'}
        e={i % 2 ? 0.04 : 0.16} op={0.97} />)}
    {[0.14, 0.46, 0.78, 1.1].map((y, i) =>
      <Cyl key={'pitatong49' + i} p={[0, y, 0]} rt={0.535} h={0.065} seg={36}
        c={i % 2 ? '#e8d9b0' : '#8a5a3a'} e={i % 2 ? 0.12 : 0.08} />)}
    {Array.from({length: 7}, (_, i) => -0.36 + i * 0.12).map((x, i) => <group key={'rivettong49' + i}>
      <Box p={[x, 0.46, Math.sqrt(Math.max(0.02, 0.27 - x * x)) + 0.04]} s={[0.05, 0.05, 0.03]}
        c={i % 2 ? '#54382a' : '#f4ead2'} e={0.12} />
      <Box p={[x, 1.1, Math.sqrt(Math.max(0.02, 0.27 - x * x)) + 0.04]} s={[0.05, 0.05, 0.03]}
        c={i % 2 ? '#f4ead2' : '#54382a'} e={0.12} />
    </group>)}
    {[-0.36, -0.18, 0, 0.18, 0.36].map((z, i) =>
      <Box key={'tutup49' + i} p={[0, 1.36, z]} s={[0.92 - Math.abs(z) * 0.9, 0.035, 0.07]}
        c={i % 2 ? '#8a6248' : '#e8d9b0'} e={i % 2 ? 0.06 : 0.12} op={0.95} />)}
  </group>
  {/* muka gerbong [0,7] dan [-4,5]: slat pilar antar-jendela, frieze
      atas, brace + rivet panel bawah, di muka z 0,97-1,0 */}
  {[0.7, -4.5].map((gx, g) => <group key={'muka49-' + g} position={[gx, 0, 0]}>
    {/* r83: slat pilar/frieze/panel X/slat bawah muka gerbong dicabut;
        bidang rata + jendela berbingkai di belakangnya terlihat */}
    {[-1.65, -0.55, 0.55, 1.65].map((x, i) => <group key={'panelrata83-' + i}>
      <Box p={[x, 1.32, 0.975]} s={[1.04, 0.52, 0.04]} c="#2c1c12" />
      <Box p={[x, 1.32, 0.995]} s={[0.94, 0.42, 0.04]} map={dekRataSenjaR79Tex()} e={0.06} />
    </group>)}
    {Array.from({length: 25}, (_, i) => -2.16 + i * 0.18).map((x, i) => <group key={'rivetmuka49' + i}>
      <Box p={[x, 1.46, 0.99]} s={[0.05, 0.05, 0.035]} c={i % 2 ? '#f4ead2' : '#8a5a3a'} e={0.12} />
      <Box p={[x, 0.84, 0.99]} s={[0.05, 0.05, 0.035]} c={i % 2 ? '#8a5a3a' : '#f4ead2'} e={0.12} />
    </group>)}
  </group>)}
  {/* r73: scaffold jeruji r49 diganti DEK/REL BERBINGKAI t15 -- bay panel
      painterly senja berbingkai tinta + garis krem + brace tunggal, rel
      atas/bawah + tiang + papan dek miring; puncak diturunkan y0,85 -> 0,68
      dan digeser z3,38 -> 3,50 supaya badan/kaki George/Sam lebih terlihat,
      tidak lagi tertutup jeruji slat + brace X krem. */}
  <group position={[0, 0, 3.5]}>
    {[-0.52, 0.23, 0.98, 1.73, 2.48, 3.23].map((x, i) => {
      const pal: [string, string, string][] = [
        ['#8a6248', '#5e4023', '#c49a68'], ['#546a86', '#3e526c', '#a8bcd2'],
        ['#7a5a3a', '#52381e', '#b98a5c'], ['#3e7668', '#2c5a50', '#7ab0a2'],
        ['#8a6248', '#5e4023', '#c49a68'], ['#6e4a52', '#4e323a', '#a87c86']];
      return (<group key={'bay73-' + i}>
        <Box p={[x, 0.34, 0]} s={[0.72, 0.58, 0.07]} c="#2c1c12" />
        <Box p={[x, 0.34, 0.035]} s={[0.62, 0.48, 0.07]}
          map={bidangPainterlyR73Tex('dek73senja-' + i, pal[i][0], pal[i][1], pal[i][2])} e={0.06} />
        <Box p={[x, 0.545, 0.08]} s={[0.62, 0.045, 0.04]} c="#e8d9b0" e={0.16} />
        <Box p={[x, 0.135, 0.08]} s={[0.62, 0.045, 0.04]} c="#e8d9b0" e={0.16} />
        <Box p={[x - 0.285, 0.34, 0.08]} s={[0.045, 0.48, 0.04]} c="#e8d9b0" e={0.16} />
        <Box p={[x + 0.285, 0.34, 0.08]} s={[0.045, 0.48, 0.04]} c="#e8d9b0" e={0.16} />
        <Box p={[x, 0.34, 0.085]} s={[0.78, 0.075, 0.045]} r={[0, 0, i % 2 ? 0.62 : -0.62]} c="#4e3420" e={0.06} />
        {[-0.24, 0.24].map((dx, k) => (<group key={'riv73-' + k}>
          <Sph p={[x + dx, 0.52, 0.09]} rad={0.035} c="#e8d9b0" e={0.28} />
          <Sph p={[x + dx, 0.16, 0.09]} rad={0.035} c="#e8d9b0" e={0.28} />
        </group>))}
        <Box p={[x, 0.68, -0.1]} s={[0.72, 0.06, 0.42]} r={[-0.4, 0, 0]}
          map={bidangPainterlyR73Tex('papan73senja-' + i, pal[(i + 2) % 6][0], pal[(i + 2) % 6][1], pal[(i + 2) % 6][2])} e={0.06} />
      </group>); })}
    <Box p={[1.35, 0.65, 0.05]} s={[4.7, 0.11, 0.1]} c="#2c1c12" />
    <Box p={[1.35, 0.575, 0.07]} s={[4.7, 0.04, 0.05]} c="#e8d9b0" e={0.18} />
    <Box p={[1.35, 0.06, 0.05]} s={[4.7, 0.11, 0.1]} c="#2c1c12" />
    {[-0.9, -0.15, 0.6, 1.35, 2.1, 2.85, 3.6].map((x, i) =>
      <Box key={'tiang73-' + i} p={[x, 0.35, 0.06]} s={[0.11, 0.72, 0.1]}
        c={i % 2 ? '#5e4023' : '#2c1c12'} e={0.05} />)}
    {Array.from({length: 10}, (_, i) => -0.75 + i * 0.47).map((x, i) =>
      <Sph key={'rivrel73-' + i} p={[x, 0.65, 0.11]} rad={0.033} c="#e8d9b0" e={0.3} />)}
  </group>
</group>);

// r74: bahan painterly BIDANG SUBJEK wide t04/t13 -- panel bidang besar
// bidangPainterlyR73Tex menutup jeruji slat kabin bawah t04, panel bawah
// gerbong + muka peron t13; nada tengah-gelap sepalet (terang t04/t13
// sudah di atas acuan, gelap di bawah acuan). Aksi tuas t04 (z1,95) dan
// kerumunan/papan t13 (z3,95+) di depan bidang ini, tidak tertutup.
const BidangPainterlyR74: React.FC<{mode: string}> = ({mode}) => mode === 't04' ? (<group>
  {[-1.35, -0.45, 0.45].map((x, i) => {
    const pal: [string, string, string][] = [
      ['#7a4a34', '#4e2c1e', '#b98a68'], ['#546a72', '#364a52', '#9ab2ba'],
      ['#6e5638', '#463622', '#c0a078']];
    return (<group key={'bidang74t04-' + i}>
      <Box p={[x, 1.42, 1.005]} s={[0.88, 1.14, 0.05]} c="#2c1c12" />
      <Box p={[x, 1.42, 1.035]} s={[0.78, 1.04, 0.05]}
        map={bidangPainterlyR73Tex('bidang74t04-' + i, pal[i][0], pal[i][1], pal[i][2])} e={0.05} />
      <Box p={[x, 1.9, 1.07]} s={[0.78, 0.04, 0.04]} c="#e8d9b0" e={0.14} />
      <Box p={[x, 0.94, 1.07]} s={[0.78, 0.04, 0.04]} c="#e8d9b0" e={0.14} />
    </group>); })}
  {/* bidang painterly muka gerbong kiri bawah, di belakang tuas */}
  {[-5.9, -4.9, -3.9].map((x, i) => {
    const pal: [string, string, string][] = [
      ['#3e7668', '#2c5a50', '#7ab0a2'], ['#7a5a3a', '#52381e', '#b98a5c'],
      ['#546a86', '#3e526c', '#a8bcd2']];
    return (<group key={'bidang74t04g-' + i}>
      <Box p={[x, 1.3, 0.99]} s={[0.96, 0.62, 0.05]} c="#2c1c12" />
      <Box p={[x, 1.3, 1.02]} s={[0.86, 0.52, 0.05]}
        map={bidangPainterlyR73Tex('bidang74t04g-' + i, pal[i][0], pal[i][1], pal[i][2])} e={0.05} />
    </group>); })}
</group>) : mode === 't13kereta' ? (<group>
  {[1.1, -4.1].map((gx, g) => <group key={'bidang74t13-' + g} position={[gx, 0, 0]}>
    {[-1.65, -0.55, 0.55, 1.65].map((x, i) => {
      const pal: [string, string, string][] = [
        ['#8a6248', '#5e4023', '#c49a68'], ['#3e7668', '#2c5a50', '#7ab0a2'],
        ['#7a5a3a', '#52381e', '#b98a5c'], ['#6e4a52', '#4e323a', '#a87c86']];
      return (<group key={'bay74t13-' + i}>
        <Box p={[x, 1.32, 0.995]} s={[1.02, 0.44, 0.05]} c="#2c1c12" />
        <Box p={[x, 1.32, 1.025]} s={[0.92, 0.34, 0.05]}
          map={bidangPainterlyR73Tex('bidang74t13-' + g + '-' + i, pal[(i + g) % 4][0], pal[(i + g) % 4][1], pal[(i + g) % 4][2])} e={0.05} />
        <Box p={[x, 1.47, 1.06]} s={[0.92, 0.035, 0.04]} c="#e8d9b0" e={0.13} />
        {/* frieze atap muka: bidang painterly terlihat di atas jendela,
            menutup slat jeruji atap r51 (panel bawah tertutup kerumunan) */}
        <Box p={[x, 2.74, 1.0]} s={[1.02, 0.4, 0.05]} c="#2c1c12" />
        <Box p={[x, 2.74, 1.03]} s={[0.92, 0.3, 0.05]}
          map={bidangPainterlyR73Tex('bidang74t13atas-' + g + '-' + i, pal[(i + g + 1) % 4][0], pal[(i + g + 1) % 4][1], pal[(i + g + 1) % 4][2])} e={0.05} />
        <Box p={[x, 2.87, 1.07]} s={[0.92, 0.035, 0.04]} c="#e8d9b0" e={0.13} />
      </group>); })}
  </group>)}
</group>) : (<group>
  {/* muka peron t13: bidang painterly senja menutup brace X peron */}
  {[-4.5, -2.7, -0.9, 0.9, 2.7, 4.5].map((x, i) => {
    const pal: [string, string, string][] = [
      ['#8a6248', '#5e4023', '#c49a68'], ['#546a86', '#3e526c', '#a8bcd2'],
      ['#7a5a3a', '#52381e', '#b98a5c'], ['#3e7668', '#2c5a50', '#7ab0a2'],
      ['#8a6248', '#5e4023', '#c49a68'], ['#6e4a52', '#4e323a', '#a87c86']];
    return (<group key={'bidang74peron-' + i}>
      <Box p={[x, 0.28, 1.93]} s={[1.72, 0.52, 0.05]} c="#2c1c12" />
      <Box p={[x, 0.28, 1.96]} s={[1.6, 0.42, 0.05]}
        map={bidangPainterlyR73Tex('bidang74peron-' + i, pal[i][0], pal[i][1], pal[i][2])} e={0.05} />
      <Box p={[x, 0.47, 2.0]} s={[1.6, 0.035, 0.04]} c="#e8d9b0" e={0.13} />
    </group>); })}
</group>);
// r75: bahan painterly BIDANG SUBJEK wide t03 (tepi terendah 4,5 vs acuan
// 7,7) -- panel bidang besar bidangPainterlyR73Tex berbingkai tinta+krem
// pada frieze atap muka + panel bawah muka tiga gerbong (z1,0, di belakang
// dek foreground dan di bawah jalur Sam y3,18, aksi roda tidak tertutup),
// nada tengah-gelap sepalet siang (terang t03 17,1 sudah di acuan 17,5).
const BidangPainterlyR75: React.FC = () => (<group>
  {[-5.2, 0, 5.2].map((gx, g) => <group key={'bidang75-' + g} position={[gx, 0, 0]}>
    {[-1.65, -0.55, 0.55, 1.65].map((x, i) => {
      const pal: [string, string, string][] = [
        ['#546a86', '#364a63', '#a8bcd2'], ['#3e7668', '#2c5a50', '#7ab0a2'],
        ['#7a5a3a', '#52381e', '#b98a5c'], ['#6e4a52', '#4e323a', '#a87c86']];
      return (<group key={'bay75-' + i}>
        <Box p={[x, 2.74, 1.68]} s={[1.02, 0.42, 0.05]} c="#2c1c12" />
        <Box p={[x, 2.74, 1.71]} s={[0.92, 0.32, 0.05]}
          map={bidangPainterlyR73Tex('bidang75atas-' + ((i + g) % 4), pal[(i + g) % 4][0], pal[(i + g) % 4][1], pal[(i + g) % 4][2])} e={0.05} />
        <Box p={[x, 2.885, 1.75]} s={[0.92, 0.035, 0.04]} c="#e8d9b0" e={0.14} />
        <Box p={[x, 2.595, 1.75]} s={[0.92, 0.035, 0.04]} c="#e8d9b0" e={0.14} />
        <Box p={[x, 1.32, 1.30]} s={[1.02, 0.46, 0.05]} c="#2c1c12" />
        <Box p={[x, 1.32, 1.33]} s={[0.92, 0.36, 0.05]}
          map={bidangPainterlyR73Tex('bidang75bawah-' + ((i + g + 2) % 4), pal[(i + g + 2) % 4][0], pal[(i + g + 2) % 4][1], pal[(i + g + 2) % 4][2])} e={0.05} />
        <Box p={[x, 1.475, 1.36]} s={[0.92, 0.035, 0.04]} c="#e8d9b0" e={0.14} />
        <Box p={[x - 0.42, 2.74, 1.75]} s={[0.04, 0.32, 0.04]} c="#e8d9b0" e={0.12} />
        <Box p={[x + 0.42, 2.74, 1.75]} s={[0.04, 0.32, 0.04]} c="#e8d9b0" e={0.12} />
      </group>); })}
  </group>)}
</group>);

// r89: bahan painterly bidang subjek wide yang BENAR-BENAR terlihat
// t03/t15 -- tekstur berlapis skala terbaca (kolam nada besar + sapuan
// diagonal tebal kontras + kontur tinta) di muka gerbong/scaffold bawah
// dan lereng, tanpa massa foreground baru. Nada tengah, terang turun.
const bidangPainterlyR89Tex = (key: string, base: string, gelap: string, terang: string) => {
  const t = makeTex(key, 1024, 640, (g) => {
    const gr = g.createLinearGradient(0, 0, 1024, 640);
    gr.addColorStop(0, terang); gr.addColorStop(0.5, base); gr.addColorStop(1, gelap);
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 640);
    bidangLapis(g, 1024, 640, 8901, 'rgb(255,240,210)', 'rgb(36,22,12)', 'rgb(238,196,144)', 1.0);
    for (let i = 0; i < 110; i++) { g.save();
      g.translate(rnd(8911 + i * 37) * 1024, rnd(8921 + i * 41) * 640);
      g.rotate(-0.38 + (rnd(8931 + i * 43) - 0.5) * 0.3);
      g.fillStyle = i % 3 === 0 ? 'rgba(255,238,204,0.30)' : i % 3 === 1 ? 'rgba(32,20,10,0.30)' : 'rgba(255,206,150,0.24)';
      g.beginPath(); g.ellipse(0, 0, 170 + rnd(8941 + i * 47) * 260, 20 + rnd(8951 + i * 53) * 34, 0, 0, 7);
      g.fill(); g.restore(); }
    for (let i = 0; i < 36; i++) { g.save();
      g.translate(rnd(8961 + i * 31) * 1024, rnd(8971 + i * 29) * 640);
      g.strokeStyle = i % 2 ? 'rgba(30,18,10,0.38)' : 'rgba(255,242,214,0.34)';
      g.lineWidth = 7 + rnd(8981 + i * 23) * 9;
      g.beginPath(); g.arc(0, 0, 60 + rnd(8991 + i * 19) * 150, rnd(9001 + i * 17) * 3, rnd(9001 + i * 17) * 3 + 1.6);
      g.stroke(); g.restore(); }
    sapuanSubjek(g, 1024, 640, 9011, 'rgb(255,244,214)', 'rgb(52,34,20)', 'rgb(238,196,144)', false, 0.95);
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const BidangPainterlyR89: React.FC<{senja?: boolean}> = ({senja}) => {
  const pal: [string, string, string][] = senja
    ? [['#8a5a44', '#5e3a2c', '#c98a68'], ['#5e6e86', '#3e4c63', '#93a8c0'], ['#96684a', '#6b4630', '#d8ae7e']]
    : [['#4a857c', '#2f5a52', '#7ab5a8'], ['#8a6248', '#5e4028', '#c49a68'], ['#546a86', '#364a63', '#8aa8c0']];
  return (<group>
    {[-3.45, 0, 3.45].map((x, i) => <group key={'bidang89-' + i}>
      <Box p={[x, senja ? 2.66 : 1.78, senja ? 1.52 : 1.18]} s={[3.44, senja ? 0.52 : 1.05, 0.04]}
        map={bidangPainterlyR89Tex('bidang89-muka-' + (senja ? 'senja-' : '') + i, pal[i][0], pal[i][1], pal[i][2])} e={0.04} />
      <Box p={[x, senja ? 0.64 : 0.52, senja ? 1.72 : 1.19]} s={[3.44, senja ? 0.72 : 1.1, 0.04]}
        map={bidangPainterlyR89Tex('bidang89-bawah-' + (senja ? 'senja-' : '') + i, pal[(i + 1) % 3][0], pal[(i + 1) % 3][1], pal[(i + 1) % 3][2])} e={0.04} />
      <Box p={[x, 3.2, 1.02]} s={[3.44, 0.6, 0.04]} r={[-0.52, 0, 0]}
        map={bidangPainterlyR89Tex('bidang89-lereng-' + (senja ? 'senja-' : '') + i, pal[(i + 2) % 3][0], pal[(i + 2) % 3][1], pal[(i + 2) % 3][2])} e={0.04} />
    </group>)}
  </group>); };
// r94: SATU perubahan terbesar -- bidang subjek wide t03/t15 jadi
// sapuan painterly skala RAKSASA (kolam nada besar + sapuan lebar
// 300-560px + kontur tinta tebal) menutup pita jeruji tengah gerbong,
// tanpa massa baru. Puncak panel t03 y2,3 (di bawah badan Sam/roda),
// t15 di pita gerbong tengah (tokoh/semburan di depan/bawahnya).
const bidangPainterlyR94Tex = (key: string, base: string, gelap: string, terang: string) => {
  const t = makeTex(key, 1024, 640, (g) => {
    const gr = g.createLinearGradient(0, 0, 1024, 640);
    gr.addColorStop(0, terang); gr.addColorStop(0.45, base); gr.addColorStop(1, gelap);
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 640);
    bidangLapis(g, 1024, 640, 9401, 'rgb(255,240,210)', 'rgb(36,22,12)', 'rgb(238,196,144)', 1.15);
    for (let i = 0; i < 64; i++) { g.save();
      g.translate(rnd(9411 + i * 37) * 1024, rnd(9421 + i * 41) * 640);
      g.rotate(-0.34 + (rnd(9431 + i * 43) - 0.5) * 0.36);
      g.fillStyle = i % 3 === 0 ? 'rgba(255,238,204,0.34)' : i % 3 === 1 ? 'rgba(32,20,10,0.34)' : 'rgba(255,206,150,0.28)';
      g.beginPath(); g.ellipse(0, 0, 300 + rnd(9441 + i * 47) * 260, 34 + rnd(9451 + i * 53) * 52, 0, 0, 7);
      g.fill(); g.restore(); }
    for (let i = 0; i < 26; i++) { g.save();
      g.translate(rnd(9461 + i * 31) * 1024, rnd(9471 + i * 29) * 640);
      g.strokeStyle = i % 2 ? 'rgba(28,16,8,0.5)' : 'rgba(255,242,214,0.42)';
      g.lineWidth = 14 + rnd(9481 + i * 23) * 14;
      g.beginPath(); g.arc(0, 0, 110 + rnd(9491 + i * 19) * 220, rnd(9501 + i * 17) * 3, rnd(9501 + i * 17) * 3 + 1.7);
      g.stroke(); g.restore(); }
    sapuanSubjek(g, 1024, 640, 9511, 'rgb(255,244,214)', 'rgb(52,34,20)', 'rgb(238,196,144)', false, 1.0);
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const BidangPainterlyR94: React.FC<{senja?: boolean}> = ({senja}) => {
  const pal: [string, string, string][] = senja
    ? [['#a86a4c', '#6e4230', '#e8b088'], ['#7a86a0', '#4c5a74', '#b8c8dc'], ['#b07a52', '#7a4e34', '#eec494']]
    : [['#4a857c', '#2f5a52', '#7ab5a8'], ['#8a6248', '#5e4028', '#c49a68'], ['#546a86', '#364a63', '#8aa8c0']];
  const mukaY = senja ? 2.2 : 1.55, mukaH = senja ? 1.4 : 1.5, mukaZ = senja ? 1.55 : 1.28;
  const bawahY = senja ? 0.65 : 0.4, bawahH = senja ? 0.9 : 0.8, bawahZ = senja ? 1.75 : 1.3;
  return (<group>
    {[-3.45, 0, 3.45].map((x, i) => <group key={'bidang94-' + i}>
      <Box p={[x, mukaY, mukaZ]} s={[3.44, mukaH, 0.04]}
        map={bidangPainterlyR94Tex('bidang94-muka-' + (senja ? 'senja-' : '') + i, pal[i][0], pal[i][1], pal[i][2])} e={0.05} />
      <Box p={[x, bawahY, bawahZ]} s={[3.44, bawahH, 0.04]}
        map={bidangPainterlyR94Tex('bidang94-bawah-' + (senja ? 'senja-' : '') + i, pal[(i + 1) % 3][0], pal[(i + 1) % 3][1], pal[(i + 1) % 3][2])} e={0.05} />
      <Box p={[x, mukaY + mukaH / 2, mukaZ + 0.03]} s={[3.44, 0.09, 0.05]} c="#241610" />
      <Box p={[x, mukaY - mukaH / 2, mukaZ + 0.03]} s={[3.44, 0.09, 0.05]} c="#f2e2c2" e={0.12} />
    </group>)}
  </group>); };
// r96: SATU perubahan terbesar -- panel mulus r95 (tepi t03
// 5,2->4,6, terang 17,5->20,6, gelap 11,2->3,7) diganti struktur
// rangka gelap berbingkai tinta di tapak yang sama (z 2,2, puncak
// y 3,4, x -3,4..2,2): bidang dasar sangat gelap + tiang tinta +
// brace diagonal X kontras + rel tan + rivet. Geometri puncak sama
// dengan r95, jadi Sam/roda tetap tidak tertutup. Nada gelap menarik
// terang t03 kembali ~17,5 dan gelap naik ke acuan 9,7; brace/tiang
// kontras menaikkan tepi. Grade tidak diubah.
const StrukturBingkaiR96: React.FC = () => {
  const dasar = ['#5a4632', '#20160f', '#5a4632', '#20160f', '#5a4632']; // r122 gelap t03 turun ~9,7: panel selang-seling nada tengah, kosong dijaga bidang rata
  return (<group>
    {[-2.7, -1.3, 0.1, 1.5, 2.9].map((x, i) => <group key={'rangka96-' + i}>
      {/* r119: bidang rata besar bertepi tinta -- brace/muntin/rivet dicabut, dasar diperluas ke bawah (puncak tetap y3,4) menutup clutter pita bawah; kosong wide naik ke acuan 55,1 */}
      <Box p={[x, 2.45, 2.2]} s={[1.4, 1.9, 0.05]} c={dasar[i]} e={0.02} />
      {[-0.66, 0.66].map((dx, k) =>
        <Box key={'tiang96-' + k} p={[x + dx, 2.45, 2.28]} s={[0.11, 1.9, 0.04]} c="#120c07" />)}
      <Box p={[x, 3.38, 2.28]} s={[1.4, 0.08, 0.04]} c="#c8a878" e={0.06} />
      <Box p={[x, 1.52, 2.28]} s={[1.4, 0.08, 0.04]} c="#c8a878" e={0.06} />
    </group>)}
  </group>); };
// r97: SATU perubahan terbesar -- struktur rangka gelap berbingkai
// tinta foreground bawah t15 (pola r96 yang terbukti kosong t03
// 48,1->53,1 gelap 3,7->9,5): bidang dasar sangat gelap + brace X
// kontras + tiang tinta + rel tan + rivet krem, z 4,9 puncak y 0,6
// x -4,2..4,2. Sinar kamera ke kaki George/Sam (y0 z3,05) di z4,9
// berada di y~0,9 (still) / ~1,15 (strip a), di atas puncak panel,
// jadi tokoh/semburan tidak tertutup. Menutup rumput foreground
// terang-rama; kosong/gelap/tepi t15 diharapkan naik ke acuan
// 55,1/9,7/7,7. Grade t15 brightness 1,065->1,11 jaga terang ~17,5.
// r111: SATU perubahan terbesar -- gelap t15 12,0 turun menuju acuan
// 9,7 lewat nada bidang gelap BAWAH yang lebih terang (bukan panel
// menutup jendela): dasar panel r97 + tinta brace/tiang dan rim/hub/
// jari/kaki gulungan t15 dinaikkan ke nada tengah V>60 (ambang gelap
// ukur.py), kontras lawan rel tan/rivet krem/rim krem dijaga supaya
// tepi tidak jatuh. Terang t15 (V>200) tidak disentuh nada tengah;
// terang t03 dijaga, gulungan t03 tetap gelap.
// r112: SATU perubahan terbesar -- gelap t15 overshoot 3,9 naik separuh
// kembali ke acuan 9,7. Ukur piksel r110->r111: 8,1% frame kehilangan
// gelap (12,0->3,9), perlu pulih ~5,8 poin (~72% area yang diterangkan).
// Dasar+tinta panel r97 dan rim/hub gulungan t15 dikembalikan gelap
// asal; torus dalam/jari/kaki/alas gulungan tetap nada tengah r111
// supaya kontras tepi lawan rim gelap + rel tan/rivet krem terjaga.
// Terang t15/t03 tidak disentuh (nada gelap/tengah, bukan V>200).
const StrukturBingkaiR97: React.FC = () => {
  const dasar = ['#5c4650', '#241a20', '#5c4650', '#241a20', '#5c4650', '#241a20']; // r122 gelap t15 turun ~9,7: panel selang-seling nada tengah
  return (<group>
    {[-3.5, -2.1, -0.7, 0.7, 2.1, 3.5].map((x, i) => <group key={'rangka97-' + i}>
      {/* r119: bidang rata besar bertepi tinta t15 -- brace/muntin/rivet dicabut, dasar diperluas ke bawah (puncak tetap y0,6), kosong naik, gelap dijaga nada dasar gelap */}
      <Box p={[x, -0.6, 4.9]} s={[1.4, 2.8, 0.05]} c={dasar[i]} e={0.02} />
      {[-0.66, 0.66].map((dx, k) =>
        <Box key={'tiang97-' + k} p={[x + dx, -0.6, 4.98]} s={[0.11, 2.8, 0.04]} c="#120c07" />)}
      <Box p={[x, 0.76, 4.98]} s={[1.4, 0.09, 0.04]} c="#c8a878" e={0.06} />
      <Box p={[x, -1.96, 4.98]} s={[1.4, 0.09, 0.04]} c="#c8a878" e={0.06} />
    </group>)}
  </group>); };
// r50: permukaan terlihat kamera dekat t04 — boiler/kabin loko dan
// tong foreground. Loko dunia [1,2,0,0]: boiler pusat [2,1,1,85,0]
// r 0,92, kabin muka z 0,99. Tuas [-1,27,1,42,1,95] dan George
// [-1,7,0,95,1,95] jauh di depan permukaan ini, aksi tidak tertutup.
// Nada gelap-tengah (terang t04 40,8 sudah di atas acuan 36,3, gelap
// 5,5 di bawah 15,2): krem hanya garis tipis emissive rendah.
const PermukaanDekatR50: React.FC = () => (<group>
  {/* r67: kisi slat/pita/rivet boiler r50 dicabut -- diganti BoilerBajaR67 */}
  {/* kabin muka z 1,01: slat pilar bawah/atas jendela + muntin jendela */}
  {Array.from({length: 13}, (_, i) => -1.62 + i * 0.145).map((x, i) => <group key={'slatkabin50' + i}>
    <Box p={[x, 1.42, 1.01]} s={[0.07, 1.12, 0.04]}
      c={i % 2 ? '#a86a52' : '#4e2418'} e={i % 2 ? 0.05 : 0.02} op={0.97} />
    <Box p={[x, 3.16, 1.01]} s={[0.07, 0.34, 0.04]}
      c={i % 2 ? '#4e2418' : '#a86a52'} e={i % 2 ? 0.02 : 0.05} op={0.97} />
  </group>)}
  {[-1.18, -0.75, -0.32].map((x, i) =>
    <Box key={'muntin50' + i} p={[x, 2.5, 1.03]} s={[0.06, 0.98, 0.04]}
      c="#4e2418" e={0.02} op={0.97} />)}
  {[2.18, 2.5, 2.82].map((y, i) =>
    <Box key={'reljendela50' + i} p={[-0.75, y, 1.03]} s={[1.18, 0.055, 0.04]}
      c="#6e3a2a" e={0.03} op={0.97} />)}
  {Array.from({length: 13}, (_, i) => -1.62 + i * 0.145).map((x, i) =>
    <Box key={'rivetkabin50' + i} p={[x, 0.92, 1.03]} s={[0.055, 0.055, 0.04]}
      c={i % 2 ? '#d8c8a0' : '#54382a'} e={0.08} />)}
  {/* running-board bawah loko: slat rapat nada tengah */}
  {Array.from({length: 31}, (_, i) => -1.45 + i * 0.18).map((x, i) =>
    <Box key={'board50' + i} p={[x, 0.78, 1.0]} s={[0.085, 0.3, 0.04]}
      c={i % 2 ? '#96755c' : '#33262a'} e={i % 2 ? 0.05 : 0.02} op={0.97} />)}
  {/* tong foreground PetiTong [3,05,0,3,35] s1,18: tong dunia
      [2,05,0,52,3,76] r 0,42 dan [4,17,0,66,3,70] r 0,51 */}
  {[[2.05, 0.52, 3.76, 0.42, 1.06], [4.17, 0.66, 3.7, 0.51, 1.32]].map(([cx, cy, cz, r, h], g) =>
    <group key={'tong50-' + g} position={[cx, 0, cz]}>
      {Array.from({length: 9}, (_, i) => -0.8 + i * 0.2).map((f, i) =>
        <Box key={'stavetong50' + i}
          p={[f * r, cy, Math.sqrt(Math.max(0.02, r * r - (f * r) * (f * r))) + 0.015]}
          s={[0.07, h * 0.96, 0.04]} c={i % 2 ? '#3a2618' : '#e8d9b0'}
          e={i % 2 ? 0.03 : 0.1} op={0.97} />)}
      {[0.16, 0.42, 0.68, 0.92].map((f, i) =>
        <Cyl key={'pitatong50' + i} p={[0, f * h, 0]} rt={r + 0.015} h={0.06} seg={36}
          c={i % 2 ? '#8a5a3a' : '#54382a'} e={0.05} />)}
      {Array.from({length: 7}, (_, i) => -0.72 + i * 0.24).map((f, i) =>
        <Box key={'rivettong50' + i}
          p={[f * r, 0.68 * h, Math.sqrt(Math.max(0.02, r * r - (f * r) * (f * r))) + 0.04]}
          s={[0.05, 0.05, 0.03]} c={i % 2 ? '#f4ead2' : '#54382a'} e={0.1} />)}
    </group>)}
</group>);
// r51: permukaan terlihat kamera dekat t13 — muka gerbong stasiun
// (ikut grup kereta yang bergerak), peron, tong kerumunan. Kerumunan
// z 3,95-4,7 dan papan STASIUN di depan permukaan ini, aksi tidak
// tertutup. Nada gelap-tengah senja: terang t13 38,5 di atas acuan
// 36,3, gelap 12,1 di bawah 15,2; krem hanya garis tipis.
const PermukaanDekatR51: React.FC<{kereta?: boolean}> = ({kereta}) => kereta ? (<group>
  {[1.1, -4.1].map((gx, g) => <group key={'muka51-' + g} position={[gx, 0, 0]}>
    {[-2.05, -1.1, 0, 1.1, 2.05].map((x, i) => <group key={'pilar51' + i}>
      {[-0.11, 0, 0.11].map((dx, k) =>
        <Box key={'slatpilar51' + k} p={[x + dx, 2.08, 0.99]} s={[0.055, 1.14, 0.04]}
          c={k % 2 ? '#d8c8a0' : '#3a2618'} e={k % 2 ? 0.07 : 0.02} op={0.97} />)}
      <Box p={[x, 2.08, 1.01]} s={[0.34, 0.07, 0.04]} c="#8a5a3a" e={0.05} op={0.97} />
    </group>)}
    {Array.from({length: 25}, (_, i) => -2.16 + i * 0.18).map((x, i) =>
      <Box key={'frieze51' + i} p={[x, 2.6, 0.98]} s={[0.075, 0.3, 0.04]}
        c={i % 2 ? '#d8c8a0' : '#54382a'} e={i % 2 ? 0.07 : 0.03} op={0.97} />)}
    {Array.from({length: 25}, (_, i) => -2.16 + i * 0.18).map((x, i) =>
      <Box key={'atapmuka51' + i} p={[x, 2.94, 1.0]} s={[0.075, 0.26, 0.04]}
        c={i % 2 ? '#6e4a30' : '#c8a878'} e={i % 2 ? 0.03 : 0.06} op={0.97} />)}
    {[-1.65, -0.55, 0.55, 1.65].map((x, i) => <group key={'panel51' + i}>
      <Box p={[x, 1.34, 0.99]} s={[0.92, 0.06, 0.04]} r={[0, 0, i % 2 ? 0.3 : -0.3]}
        c="#3a2618" e={0.02} op={0.97} />
      <Box p={[x, 1.34, 1.0]} s={[0.92, 0.05, 0.04]} r={[0, 0, i % 2 ? -0.3 : 0.3]}
        c="#d8c8a0" e={0.07} op={0.97} />
    </group>)}
    {Array.from({length: 33}, (_, i) => -2.16 + i * 0.135).map((x, i) =>
      <Box key={'slatbawah51' + i} p={[x, 1.32, 0.975]} s={[0.06, 0.38, 0.035]}
        c={i % 2 ? '#e8d9b0' : '#3a2618'} e={i % 2 ? 0.08 : 0.02} op={0.97} />)}
    {Array.from({length: 29}, (_, i) => -2.1 + i * 0.15).map((x, i) => <group key={'rivet51' + i}>
      <Box p={[x, 1.5, 0.99]} s={[0.05, 0.05, 0.035]} c={i % 2 ? '#e8d9b0' : '#6e4a30'} e={0.07} />
      <Box p={[x, 0.82, 0.99]} s={[0.05, 0.05, 0.035]} c={i % 2 ? '#6e4a30' : '#e8d9b0'} e={0.07} />
    </group>)}
  </group>)}
</group>) : (<group>
  {/* peron: sambungan papan permukaan atas dekat tepi depan z 1,9-3,4,
      brace + rivet muka depan; kaki kerumunan y 0,56 z 3,95+ di belakang */}
  {[2.15, 2.5, 2.85, 3.2].map((z, r) =>
    Array.from({length: 41}, (_, i) => -6 + i * 0.3).map((x, i) =>
      <Box key={'peron51-' + r + '-' + i} p={[x, 0.585, z]} s={[0.14, 0.035, 0.3]}
        c={(i + r) % 2 ? '#54382a' : '#c8a878'} e={(i + r) % 2 ? 0.03 : 0.06} op={0.97} />))}
  {Array.from({length: 25}, (_, i) => -6 + i * 0.5).map((x, i) => <group key={'braceperon51' + i}>
    <Box p={[x, 0.28, 1.94]} s={[0.62, 0.07, 0.04]} r={[0, 0, i % 2 ? 0.62 : -0.62]}
      c="#3a2618" e={0.02} op={0.97} />
    <Box p={[x, 0.28, 1.96]} s={[0.62, 0.06, 0.04]} r={[0, 0, i % 2 ? -0.62 : 0.62]}
      c="#d8c8a0" e={0.07} op={0.97} />
    <Box p={[x, 0.5, 1.96]} s={[0.055, 0.055, 0.035]} c={i % 2 ? '#e8d9b0' : '#6e4a30'} e={0.07} />
  </group>)}
  {/* tong kerumunan PetiTong [-4,9,0,56,4,9] s1,05 dan [5,1,0,56,5,0]
      s1,18: tong dunia dihitung dari geometri PetiTong */}
  {[[-3.9, 1.15, 5.22, 0.45, 1.18], [-5.79, 1.02, 5.27, 0.38, 0.95],
    [6.22, 1.22, 5.35, 0.51, 1.32], [4.1, 1.08, 5.41, 0.42, 1.06]].map(([cx, cy, cz, r, h], g) =>
    <group key={'tong51-' + g} position={[cx, 0, cz]}>
      {Array.from({length: 9}, (_, i) => -0.8 + i * 0.2).map((f, i) =>
        <Box key={'stavetong51' + i}
          p={[f * r, cy, Math.sqrt(Math.max(0.02, r * r - (f * r) * (f * r))) + 0.015]}
          s={[0.07, h * 0.96, 0.04]} c={i % 2 ? '#3a2618' : '#e8d9b0'}
          e={i % 2 ? 0.02 : 0.08} op={0.97} />)}
      {[0.16, 0.42, 0.68, 0.92].map((f, i) =>
        <Cyl key={'pitatong51' + i} p={[0, 0.56 + f * h, 0]} rt={r + 0.015} h={0.06} seg={36}
          c={i % 2 ? '#8a5a3a' : '#54382a'} e={0.04} />)}
      {Array.from({length: 7}, (_, i) => -0.72 + i * 0.24).map((f, i) =>
        <Box key={'rivettong51' + i}
          p={[f * r, 0.56 + 0.68 * h, Math.sqrt(Math.max(0.02, r * r - (f * r) * (f * r))) + 0.04]}
          s={[0.05, 0.05, 0.03]} c={i % 2 ? '#f4ead2' : '#54382a'} e={0.08} />)}
    </group>)}
</group>);
// r52: permukaan terlihat kamera dekat t01 (muka dua gerbong ikut grup
// kereta bergerak + pagar + tanah foreground; Sam z 2,8 di depan pagar,
// selang di celah antar-gerbong tidak tertutup) dan t06 (muka gerbong
// terlepas ikut xG + pagar + tanah foreground + peti/tong kiri; tokoh
// z 2,5-3,45 di depan pagar, aksi kaget tidak tertutup). Nada tengah:
// t01 terang 44,2 di bawah acuan 50,5 dan gelap 3,3 di bawah 5,0;
// t06 terang 43,2 di bawah acuan senja 51,6 dan gelap 8,0 di bawah 25,5,
// jadi krem boleh terbaca tetapi tidak bidang terang besar.
// r71: struktur jendela berbingkai yang sama seperti muka gerbong ECU
// r70, diteruskan ke muka gerbong t01/t06/t08/t14 yang masih jeruji
// slat (MukaGerbong52/53). Bidang sisi opak kayu menutup jeruji lama,
// 4 jendela besar berbingkai tinta/krem, kaca bernada + kolam cahaya +
// tirai berlipat + muntin, rel pinggang, panel bawah berbingkai, tiang,
// fascia, rivet. Varian nada terukur: siang (t01 terang 45,4 di bawah
// acuan 50,5), senja hangat (t06 43,7 vs 51,6; t14 34,0 vs 36,2),
// redup (t08 terang 25,1 sudah di atas acuan 14,2, nada digelapkan).
// Di belakang tokoh/aksi selang putus, gerbong terlepas, bola tangki,
// dan present/cheer -- aksi tidak tertutup. t03/t15 tidak disentuh.
const MukaGerbongR71: React.FC<{p: V3; varian?: 'siang' | 'senja' | 'redup'}> =
({p, varian}) => {
  const senja = varian === 'senja', redup = varian === 'redup';
  const tinta = senja ? '#38221e' : '#2c1a10';
  const krem = redup ? '#cbb28a' : senja ? '#f0d8ae' : '#f2e2c2';
  const kayu = senja ? '#7a5138' : redup ? '#5e4230' : '#6e4a34';
  const kaca = senja ? '#4a3a44' : redup ? '#2e404c' : '#334c5c';
  const kolam = senja ? '#a87c5e' : redup ? '#546e7c' : '#6d8a96';
  const tirai = senja ? '#8a4438' : redup ? '#5e3232' : '#7c3a3a';
  const tiraiT = senja ? '#c07a62' : redup ? '#8a5a52' : '#b06a62';
  const eKrem = redup ? 0.08 : 0.16;
  const jendela = (x: number, k: string) => (<group key={k}>
    <Box p={[x, 2.12, 1.06]} s={[0.88, 1.06, 0.07]} c={tinta} />
    <Box p={[x, 2.12, 1.09]} s={[0.77, 0.95, 0.07]} c={krem} e={eKrem} />
    <Box p={[x, 2.12, 1.12]} s={[0.7, 0.88, 0.07]} c={kaca} e={0.1} />
    <Box p={[x, 1.98, 1.15]} s={[0.38, 0.55, 0.04]} c={kolam} e={0.14} />
    <Box p={[x - 0.09, 2.3, 1.16]} s={[0.12, 0.46, 0.04]} r={[0, 0, 0.32]}
      c="#d8e8ee" e={redup ? 0.15 : 0.3} op={0.85} />
    <Box p={[x, 1.8, 1.16]} s={[0.25, 0.19, 0.04]} c="#33242e" />
    {[-1, 1].map((d, i) => (<group key={'tirai71' + i}>
      <Box p={[x + d * 0.29, 2.12, 1.18]} s={[0.11, 0.88, 0.045]} c={tirai} e={0.07} />
      <Box p={[x + d * 0.265, 2.12, 1.2]} s={[0.045, 0.81, 0.04]} c={tiraiT} e={0.1} />
      <Box p={[x + d * 0.33, 2.12, 1.2]} s={[0.04, 0.81, 0.04]} c="#47202c" />
      <Box p={[x + d * 0.29, 1.98, 1.21]} s={[0.085, 0.04, 0.04]} r={[0, 0, d * 0.35]}
        c="#9a6a52" e={0.06} />
    </group>))}
    <Box p={[x, 2.51, 1.19]} s={[0.7, 0.11, 0.045]} c={tirai} e={0.07} />
    <Box p={[x, 2.12, 1.22]} s={[0.07, 0.88, 0.05]} c={tinta} />
    <Box p={[x, 2.26, 1.22]} s={[0.7, 0.07, 0.05]} c={tinta} />
  </group>);
  return <group position={p}>
    <Box p={[0, 1.92, 1.0]} s={[4.7, 2.36, 0.06]}
      map={kayuTex('muka-r71-' + (varian || 'siang'),
        senja ? '#96684a' : redup ? '#6e4c34' : '#8a5f3d',
        senja ? '#6b4230' : redup ? '#4c3222' : '#5e3c22',
        senja ? '#c79a6e' : redup ? '#947052' : '#b98a5c')} e={0.05} />
    <Box p={[0, 3.04, 1.06]} s={[4.7, 0.16, 0.09]} c={tinta} />
    <Box p={[0, 2.93, 1.08]} s={[4.7, 0.08, 0.09]} c={krem} e={eKrem + 0.04} />
    <Box p={[0, 1.52, 1.08]} s={[4.7, 0.1, 0.09]} c={krem} e={eKrem + 0.02} />
    <Box p={[0, 0.86, 1.06]} s={[4.7, 0.16, 0.09]} c={tinta} />
    {[-1.65, -0.55, 0.55, 1.65].map((dx, i) => (<group key={'bay71' + i}>
      {jendela(dx, 'jw71' + i)}
      <Box p={[dx, 1.2, 1.06]} s={[0.92, 0.5, 0.07]} c={tinta} />
      <Box p={[dx, 1.2, 1.1]} s={[0.8, 0.39, 0.07]} c={kayu} e={0.07} />
      <Box p={[dx, 1.2, 1.14]} s={[0.62, 0.24, 0.05]}
        c={senja ? '#a87c5a' : '#947052'} e={0.09} />
    </group>))}
    {[-2.2, -1.1, 0, 1.1, 2.2].map((dx, i) =>
      <Box key={'tiang71' + i} p={[dx, 1.92, 1.1]} s={[0.13, 2.2, 0.09]} c={tinta} />)}
    {Array.from({length: 15}, (_, i) =>
      <Sph key={'riv71' + i} p={[-2.1 + i * 0.3, 0.86, 1.14]} rad={0.045}
        c={krem} e={redup ? 0.14 : 0.28} />)}
  </group>;
};
// r72: struktur berbingkai interior t02/t07/t10 -- wainscot panel opak
// menutup slat dinding bawah, jendela berbingkai tinta/krem + tirai
// berlipat menutup bingkai jendela polos, di belakang tokoh/papan/aksi
// (papan REM UDARA/1872, tuas+manometer t10, rakitan t07 tetap terlihat).
const InteriorR72: React.FC<{mode: 'kabin02' | 'bengkel07' | 'kabin10'}> = ({mode}) => {
  const cfg = {
    kabin02: {z: -1.18, lebar: 6.4, panel: [-2.4, -1.2, 0, 1.2, 2.4],
      jendela: [[-1.72, 2.62, 1.05, 1.25], [1.52, 2.66, 1.12, 1.3]],
      lemari: [[-1.85, -0.5], [1.85, -0.5]]},
    bengkel07: {z: -1.66, lebar: 9.6, panel: [-3.6, -1.8, 0, 1.8, 3.6],
      jendela: [[-1.62, 2.92, 1.3, 1.45], [3.35, 2.95, 1.4, 1.6]],
      lemari: [[-2.7, -0.92], [2.7, -0.92]]},
    kabin10: {z: -1.28, lebar: 7.2, panel: [-2.7, -1.35, 0, 1.35, 2.7],
      jendela: [[-1.55, 3.18, 1.1, 1.25], [2.55, 3.1, 1.45, 1.5]],
      lemari: [[-2.05, -0.64], [2.05, -0.64]]},
  }[mode];
  const tinta = '#2e1c12', krem = '#e8d3ac', kayu = '#77543a';
  const jendela = ([x, y, w, h, zz]: number[], k: string) => { const z0 = zz ?? cfg.z; return (<group key={k}>
    <Box p={[x, y, z0]} s={[w, h, 0.07]} c={tinta} />
    <Box p={[x, y, z0 + 0.03]} s={[w - 0.13, h - 0.13, 0.07]} c={krem} e={0.14} />
    <Box p={[x, y, z0 + 0.06]} s={[w - 0.24, h - 0.24, 0.07]} c="#46586a" e={0.1} />
    <Box p={[x, y - h * 0.14, z0 + 0.09]} s={[w * 0.44, h * 0.5, 0.04]} c="#7d94a2" e={0.16} />
    <Box p={[x - w * 0.12, y + h * 0.16, z0 + 0.1]} s={[0.11, h * 0.42, 0.04]}
      r={[0, 0, 0.32]} c="#d8e8ee" e={0.3} op={0.85} />
    {[-1, 1].map((d, i) => (<group key={'tirai72' + i}>
      <Box p={[x + d * (w / 2 - 0.19), y, z0 + 0.11]} s={[0.13, h - 0.24, 0.045]} c="#7c3a3a" e={0.07} />
      <Box p={[x + d * (w / 2 - 0.22), y, z0 + 0.13]} s={[0.05, h - 0.32, 0.04]} c="#b06a62" e={0.1} />
      <Box p={[x + d * (w / 2 - 0.15), y, z0 + 0.13]} s={[0.045, h - 0.32, 0.04]} c="#47202c" />
    </group>))}
    <Box p={[x, y + h / 2 - 0.17, z0 + 0.12]} s={[w - 0.24, 0.12, 0.045]} c="#7c3a3a" e={0.07} />
    <Box p={[x, y, z0 + 0.14]} s={[0.07, h - 0.24, 0.05]} c={tinta} />
    <Box p={[x, y + h * 0.14, z0 + 0.14]} s={[w - 0.24, 0.07, 0.05]} c={tinta} />
    <Box p={[x, y - h / 2 - 0.05, z0 + 0.05]} s={[w + 0.14, 0.09, 0.12]} c={krem} e={0.16} />
  </group>); };
  return <group>
    <Box p={[0, 0.72, cfg.z]} s={[cfg.lebar, 1.44, 0.06]}
      map={kayuTex('wainscot-r72-' + mode, '#8a5f3d', '#5e3c22', '#b98a5c')} e={0.05} />
    <Box p={[0, 1.47, cfg.z + 0.03]} s={[cfg.lebar, 0.1, 0.09]} c={krem} e={0.18} />
    <Box p={[0, 0.06, cfg.z + 0.03]} s={[cfg.lebar, 0.12, 0.09]} c={tinta} />
    {cfg.panel.map((x, i) => (<group key={'panel72' + i}>
      <Box p={[x, 0.78, cfg.z + 0.04]} s={[1.02, 0.98, 0.07]} c={tinta} />
      <Box p={[x, 0.78, cfg.z + 0.07]} s={[0.9, 0.86, 0.07]} c={kayu} e={0.07} />
      <Box p={[x, 0.78, cfg.z + 0.1]} s={[0.68, 0.62, 0.05]} c="#947052" e={0.09} />
    </group>))}
    {cfg.jendela.map((j, i) => jendela(j, 'jw72' + i))}
    {cfg.lemari.map(([x, z], i) => jendela([x, 1.95, 0.98, 0.98, z], 'lemari72' + i))}
  </group>;
};
const MukaGerbong52: React.FC<{gx: number; senja?: boolean}> = ({gx, senja}) => {
  const gelap = senja ? '#40282a' : '#3a2618';
  const krem = senja ? '#e8c8a0' : '#e8d9b0';
  const tengah = senja ? '#8a5a4a' : '#8a5a3a';
  return <group position={[gx, 0, 0]}>
    {[-2.05, -1.1, 0, 1.1, 2.05].map((x, i) => <group key={'pilar52' + i}>
      {[-0.11, 0, 0.11].map((dx, k) =>
        <Box key={'slatpilar52' + k} p={[x + dx, 2.08, 0.99]} s={[0.055, 1.14, 0.04]}
          c={k % 2 ? krem : gelap} e={k % 2 ? 0.07 : 0.02} op={0.97} />)}
      <Box p={[x, 2.08, 1.01]} s={[0.34, 0.07, 0.04]} c={tengah} e={0.05} op={0.97} />
    </group>)}
    {[-1.65, -0.55, 0.55, 1.65].map((x, i) => <group key={'muntin52' + i}>
      {[-0.24, 0.24].map((dx, k) =>
        <Box key={'slatmuntin52' + k} p={[x + dx, 2.08, 0.99]} s={[0.05, 0.92, 0.035]}
          c={k % 2 ? gelap : krem} e={k % 2 ? 0.02 : 0.07} op={0.97} />)}
      <Box p={[x, 2.08, 1.0]} s={[0.72, 0.055, 0.035]} c={tengah} e={0.05} op={0.97} />
    </group>)}
    {Array.from({length: 25}, (_, i) => -2.16 + i * 0.18).map((x, i) =>
      <Box key={'frieze52' + i} p={[x, 2.6, 0.98]} s={[0.075, 0.3, 0.04]}
        c={i % 2 ? krem : '#54382a'} e={i % 2 ? 0.07 : 0.03} op={0.97} />)}
    {Array.from({length: 25}, (_, i) => -2.16 + i * 0.18).map((x, i) =>
      <Box key={'atapmuka52' + i} p={[x, 2.94, 1.0]} s={[0.075, 0.26, 0.04]}
        c={i % 2 ? '#6e4a30' : '#c8a878'} e={i % 2 ? 0.03 : 0.06} op={0.97} />)}
    {[-1.65, -0.55, 0.55, 1.65].map((x, i) => <group key={'panel52' + i}>
      <Box p={[x, 1.34, 0.99]} s={[0.92, 0.06, 0.04]} r={[0, 0, i % 2 ? 0.3 : -0.3]}
        c={gelap} e={0.02} op={0.97} />
      <Box p={[x, 1.34, 1.0]} s={[0.92, 0.05, 0.04]} r={[0, 0, i % 2 ? -0.3 : 0.3]}
        c={krem} e={0.07} op={0.97} />
    </group>)}
    {Array.from({length: 33}, (_, i) => -2.16 + i * 0.135).map((x, i) =>
      <Box key={'slatbawah52' + i} p={[x, 1.32, 0.975]} s={[0.06, 0.38, 0.035]}
        c={i % 2 ? krem : gelap} e={i % 2 ? 0.08 : 0.02} op={0.97} />)}
    {Array.from({length: 29}, (_, i) => -2.1 + i * 0.15).map((x, i) => <group key={'rivet52' + i}>
      <Box p={[x, 1.5, 0.99]} s={[0.05, 0.05, 0.035]} c={i % 2 ? krem : '#6e4a30'} e={0.07} />
      <Box p={[x, 0.82, 0.99]} s={[0.05, 0.05, 0.035]} c={i % 2 ? '#6e4a30' : krem} e={0.07} />
    </group>)}
    {/* tangki bawah muka z 0,55 r 0,34: pita tegak + slat memanjang */}
    {Array.from({length: 7}, (_, i) => -1.2 + i * 0.27).map((x, i) =>
      <Cyl key={'pitatangki52' + i} p={[x, 0.42, 0.55]} r={[0, 0, Math.PI / 2]}
        rt={0.355} h={0.06} seg={32} c={i % 2 ? tengah : gelap} e={0.04} />)}
    {[-0.2, 0, 0.2].map((dy, i) =>
      <Box key={'slattangki52' + i}
        p={[-0.4, 0.42 + dy, 0.55 + Math.sqrt(Math.max(0.02, 0.1156 - dy * dy)) + 0.015]}
        s={[1.86, 0.055, 0.035]} c={i % 2 ? gelap : krem} e={i % 2 ? 0.02 : 0.08} op={0.97} />)}
  </group>;
};
const TanahPagar52: React.FC<{zPagar: number; baris: number[]; senja?: boolean}> =
({zPagar, baris, senja}) => {
  const gelap = senja ? '#40282a' : '#3a2618';
  const krem = senja ? '#e8c8a0' : '#e8d9b0';
  const tengah = senja ? '#9a6a52' : '#a87c50';
  return <group>
    {/* slat tegak rapat pada pagar yang sudah ada, di belakang tokoh */}
    {Array.from({length: 41}, (_, i) => -7.6 + i * 0.38).map((x, i) =>
      <Box key={'slatpagar52' + i} p={[x, 0.65, zPagar + 0.06]} s={[0.065, 0.92, 0.04]}
        c={i % 2 ? tengah : gelap} e={0.03} op={0.97} />)}
    {Array.from({length: 41}, (_, i) => -7.6 + i * 0.38).map((x, i) =>
      <Box key={'rivetpagar52' + i} p={[x, 0.88, zPagar + 0.1]} s={[0.05, 0.05, 0.03]}
        c={i % 2 ? gelap : krem} e={0.07} />)}
    {/* sambungan tanah foreground: petak berselang nada tengah, rendah
        di depan kaki tokoh sehingga aksi tidak tertutup */}
    {baris.map((z, r) =>
      Array.from({length: 33}, (_, i) => -7.2 + i * 0.45).map((x, i) =>
        <Box key={'tanah52-' + r + '-' + i} p={[x, 0.01, z]} s={[0.44, 0.018, 0.48]}
          c={(i + r) % 2 ? (senja ? '#826650' : '#8f7554') : (senja ? '#876c56' : '#937a58')}
          e={0.02} op={0.98} />))}
  </group>;
};
const PermukaanDekatR52: React.FC<{mode: 'kereta01' | 'tanah01' | 'gerbong06' | 'tanah06'}> =
({mode}) => {
  if (mode === 'kereta01') return <group>
    <MukaGerbongR71 p={[0.9, 0, 0]} /><MukaGerbongR71 p={[-4.3, 0, 0]} />
  </group>;
  if (mode === 'gerbong06') return <MukaGerbongR71 p={[0, 0, 0]} varian="senja" />;
  if (mode === 'tanah01') return <TanahPagar52 zPagar={2.15} baris={[3.35, 3.85, 4.35, 4.85]} />;
  return <group>
    <TanahPagar52 zPagar={2.35} baris={[3.75, 4.25, 4.75, 5.25]} senja />
    {/* peti/tong kiri PetiTong [-5,1,0,3,25] s1,2: muka peti z 3,80,
        tong dunia [-3,96,3,61] r 0,52 dan [-6,12,3,67] r 0,43 */}
    {Array.from({length: 8}, (_, i) => -5.62 + i * 0.17).map((x, i) =>
      <Box key={'slatpeti52' + i} p={[x, 0.58, 3.82]} s={[0.07, 1.08, 0.04]}
        c={i % 2 ? '#e8c8a0' : '#40282a'} e={i % 2 ? 0.07 : 0.02} op={0.97} />)}
    <Box p={[-5.1, 0.58, 3.84]} s={[1.24, 0.07, 0.04]} r={[0, 0, 0.72]} c="#8a5a4a" e={0.05} op={0.97} />
    <Box p={[-5.1, 0.58, 3.85]} s={[1.24, 0.06, 0.04]} r={[0, 0, -0.72]} c="#e8c8a0" e={0.07} op={0.97} />
    {[[-3.96, 0.67, 3.61, 0.52, 1.34], [-6.12, 0.53, 3.67, 0.43, 1.08]].map(([cx, cy, cz, r, h], g) =>
      <group key={'tong52-' + g} position={[cx, 0, cz]}>
        {Array.from({length: 9}, (_, i) => -0.8 + i * 0.2).map((f, i) =>
          <Box key={'stavetong52' + i}
            p={[f * r, cy, Math.sqrt(Math.max(0.02, r * r - (f * r) * (f * r))) + 0.015]}
            s={[0.07, h * 0.96, 0.04]} c={i % 2 ? '#40282a' : '#e8c8a0'}
            e={i % 2 ? 0.02 : 0.08} op={0.97} />)}
        {[0.16, 0.42, 0.68, 0.92].map((f, i) =>
          <Cyl key={'pitatong52' + i} p={[0, f * h, 0]} rt={r + 0.015} h={0.06} seg={36}
            c={i % 2 ? '#8a5a4a' : '#54382a'} e={0.04} />)}
        {Array.from({length: 7}, (_, i) => -0.72 + i * 0.24).map((f, i) =>
          <Box key={'rivettong52' + i}
            p={[f * r, 0.68 * h, Math.sqrt(Math.max(0.02, r * r - (f * r) * (f * r))) + 0.04]}
            s={[0.05, 0.05, 0.03]} c={i % 2 ? '#f4e2c2' : '#54382a'} e={0.08} />)}
      </group>)}
  </group>;
};
// r53: permukaan terlihat kamera dekat t08 (muka tiga gerbong dolly
// tangki + sambungan tanah foreground; bola cahaya tangki y 0,82 z 0,35
// dan Sam tepi kanan tidak tertutup) dan t14 (muka gerbong belakang,
// sambungan papan peron, stave peti/tong/koper, muntin fasad; George/
// Sam z ~1 di depan, aksi present/cheer tidak tertutup). Nada dijaga:
// t08 terang 25,5 sudah di atas acuan 14,2 dan gelap 4,2 di bawah 17,0
// jadi nada tengah-gelap dominan; t14 terang 34,0 dekat acuan 36,2 dan
// gelap 10,4 di atas 2,6 jadi nada tengah-terang senja, gelap minim.
const MukaGerbong53: React.FC<{p: V3; senja?: boolean}> = ({p, senja}) => {
  const gelap = senja ? '#6e4a3a' : '#3a2618';
  const krem = senja ? '#e8c8a0' : '#c8a878';
  const tengah = senja ? '#a87c5a' : '#8a5a3a';
  return <group position={p}>
    {[-2.05, -1.1, 0, 1.1, 2.05].map((x, i) => <group key={'pilar53' + i}>
      {[-0.11, 0, 0.11].map((dx, k) =>
        <Box key={'slatpilar53' + k} p={[x + dx, 2.08, 0.99]} s={[0.055, 1.14, 0.04]}
          c={k % 2 ? krem : gelap} e={k % 2 ? 0.05 : 0.02} op={0.97} />)}
      <Box p={[x, 2.08, 1.01]} s={[0.34, 0.07, 0.04]} c={tengah} e={0.04} op={0.97} />
    </group>)}
    {[-1.65, -0.55, 0.55, 1.65].map((x, i) => <group key={'muntin53' + i}>
      {[-0.24, 0, 0.24].map((dx, k) =>
        <Box key={'slatmuntin53' + k} p={[x + dx, 2.08, 0.99]} s={[0.05, 0.92, 0.035]}
          c={k % 2 ? gelap : krem} e={k % 2 ? 0.02 : 0.05} op={0.97} />)}
      {[-0.23, 0.23].map((dy, k) =>
        <Box key={'relmuntin53' + k} p={[x, 2.08 + dy, 1.0]} s={[0.72, 0.05, 0.035]}
          c={tengah} e={0.04} op={0.97} />)}
    </group>)}
    {Array.from({length: 25}, (_, i) => -2.16 + i * 0.18).map((x, i) =>
      <Box key={'frieze53' + i} p={[x, 2.6, 0.98]} s={[0.075, 0.3, 0.04]}
        c={i % 2 ? krem : gelap} e={i % 2 ? 0.05 : 0.02} op={0.97} />)}
    {Array.from({length: 25}, (_, i) => -2.16 + i * 0.18).map((x, i) =>
      <Box key={'atapmuka53' + i} p={[x, 2.94, 1.0]} s={[0.075, 0.26, 0.04]}
        c={i % 2 ? tengah : krem} e={0.04} op={0.97} />)}
    {[-1.65, -0.55, 0.55, 1.65].map((x, i) => <group key={'panel53' + i}>
      <Box p={[x, 1.34, 0.99]} s={[0.92, 0.06, 0.04]} r={[0, 0, i % 2 ? 0.3 : -0.3]}
        c={gelap} e={0.02} op={0.97} />
      <Box p={[x, 1.34, 1.0]} s={[0.92, 0.05, 0.04]} r={[0, 0, i % 2 ? -0.3 : 0.3]}
        c={krem} e={0.05} op={0.97} />
    </group>)}
    {Array.from({length: 33}, (_, i) => -2.16 + i * 0.135).map((x, i) =>
      <Box key={'slatbawah53' + i} p={[x, 1.32, 0.975]} s={[0.06, 0.38, 0.035]}
        c={i % 2 ? krem : gelap} e={i % 2 ? 0.05 : 0.02} op={0.97} />)}
    {Array.from({length: 29}, (_, i) => -2.1 + i * 0.15).map((x, i) => <group key={'rivet53' + i}>
      <Box p={[x, 1.5, 0.99]} s={[0.05, 0.05, 0.035]} c={i % 2 ? krem : tengah} e={0.05} />
      <Box p={[x, 0.82, 0.99]} s={[0.05, 0.05, 0.035]} c={i % 2 ? tengah : krem} e={0.05} />
    </group>)}
    {Array.from({length: 7}, (_, i) => -1.2 + i * 0.27).map((x, i) =>
      <Cyl key={'pitatangki53' + i} p={[x, 0.42, 0.55]} r={[0, 0, Math.PI / 2]}
        rt={0.355} h={0.06} seg={32} c={i % 2 ? tengah : gelap} e={0.03} />)}
    {[-0.2, 0, 0.2].map((dy, i) =>
      <Box key={'slattangki53' + i}
        p={[-0.4, 0.42 + dy, 0.55 + Math.sqrt(Math.max(0.02, 0.1156 - dy * dy)) + 0.015]}
        s={[1.86, 0.055, 0.035]} c={i % 2 ? gelap : krem} e={i % 2 ? 0.02 : 0.05} op={0.97} />)}
  </group>;
};
const PermukaanDekatR53: React.FC<{mode: 'tangki08' | 'peron14'}> = ({mode}) => {
  if (mode === 'tangki08') return <group>
    <MukaGerbongR71 p={[-3.4, 0.35, -0.5]} varian="redup" />
    <MukaGerbongR71 p={[1.8, 0.35, -0.5]} varian="redup" />
    <MukaGerbongR71 p={[7.0, 0.35, -0.5]} varian="redup" />
    {/* sambungan tanah foreground rata di bawah bola tangki/aksi */}
    {[2.7, 3.25, 3.8, 4.35].map((z, r) =>
      Array.from({length: 33}, (_, i) => -7.2 + i * 0.45).map((x, i) =>
        <Box key={'tanah53-' + r + '-' + i} p={[x, 0.01, z]} s={[0.44, 0.018, 0.53]}
          c={(i + r) % 2 ? '#836a4e' : '#8a7050'} e={0.02} op={0.98} />))}
    {Array.from({length: 29}, (_, i) => -6.3 + i * 0.45).map((x, i) =>
      <Box key={'bantalan53' + i} p={[x, 0.035, 1.55]} s={[0.32, 0.05, 0.62]}
        c={i % 2 ? '#66503e' : '#6e5844'} e={0.02} op={0.98} />)}
  </group>;
  return <group>
    <MukaGerbongR71 p={[-2.4, 0, -2.6]} varian="senja" />
    {/* sambungan papan peron permukaan atas, rata di bawah kaki tokoh */}
    {[0.75, 1.3, 1.85, 2.4, 2.95, 3.5].map((z, r) =>
      Array.from({length: 37}, (_, i) => -6.3 + i * 0.35).map((x, i) =>
        <Box key={'peron53-' + r + '-' + i} p={[x, 0.30, z]} s={[0.34, 0.018, 0.53]}
          c={(i + r) % 2 ? '#9e7f60' : '#a88868'} e={0.03} op={0.98} />))}
    {/* stave peti kiri [-1,95,0,62,1,65], tong kanan [2,05,0,62,1,7],
        koper [1,55,0,48,2,15] miring -0,25 */}
    {Array.from({length: 6}, (_, i) => -2.32 + i * 0.15).map((x, i) =>
      <Box key={'slatpeti53' + i} p={[x, 0.62, 2.09]} s={[0.065, 0.92, 0.04]}
        c={i % 2 ? '#e8c8a0' : '#6e4a3a'} e={i % 2 ? 0.05 : 0.02} op={0.97} />)}
    <Box p={[-1.95, 0.62, 2.11]} s={[0.96, 0.06, 0.04]} r={[0, 0, 0.78]} c="#a87c5a" e={0.04} op={0.97} />
    <Box p={[-1.95, 0.62, 2.12]} s={[0.96, 0.055, 0.04]} r={[0, 0, -0.78]} c="#e8c8a0" e={0.05} op={0.97} />
    <group position={[2.05, 0, 1.7]}>
      {Array.from({length: 9}, (_, i) => -0.8 + i * 0.2).map((f, i) =>
        <Box key={'stavetong53' + i}
          p={[f * 0.4, 0.62, Math.sqrt(Math.max(0.02, 0.16 - (f * 0.4) * (f * 0.4))) + 0.015]}
          s={[0.065, 1.0, 0.04]} c={i % 2 ? '#6e4a3a' : '#e8c8a0'}
          e={i % 2 ? 0.02 : 0.05} op={0.97} />)}
      {[0.22, 0.52, 0.82, 1.08].map((y, i) =>
        <Cyl key={'pitatong53' + i} p={[0, y, 0]} rt={0.415} h={0.055} seg={36}
          c={i % 2 ? '#a87c5a' : '#8a6248'} e={0.03} />)}
    </group>
    <group position={[1.55, 0.48, 2.15]} rotation={[0, -0.25, 0]}>
      {[-0.24, 0, 0.24].map((x, i) =>
        <Box key={'talikoper53' + i} p={[x, 0, 0.37]} s={[0.07, 0.66, 0.04]}
          c={i % 2 ? '#e8c8a0' : '#6e4a3a'} e={0.05} op={0.97} />)}
      {[-0.18, 0.18].map((y, i) =>
        <Box key={'relkoper53' + i} p={[0, y, 0.38]} s={[0.72, 0.055, 0.04]}
          c={i % 2 ? '#6e4a3a' : '#e8c8a0'} e={0.05} op={0.97} />)}
    </group>
    {/* muntin jendela fasad jauh, nada tengah senja */}
    {[-4.3, -3.6, -2.9].map((x, i) => [4.6, 3.1].map((y, k) => <group key={'jenkiri53' + i + '-' + k}>
      <Box p={[x, y, -7.2]} s={[0.055, 0.78, 0.04]} c="#8a6248" e={0.03} op={0.97} />
      <Box p={[x, y, -7.2]} s={[0.48, 0.055, 0.04]} c="#d8b898" e={0.04} op={0.97} />
    </group>))}
    {[3.7, 4.5, 5.3].map((x, i) => [5.1, 3.6].map((y, k) => <group key={'jenkanan53' + i + '-' + k}>
      <Box p={[x, y, -7.7]} s={[0.055, 0.83, 0.04]} c="#8a6248" e={0.03} op={0.97} />
      <Box p={[x, y, -7.7]} s={[0.53, 0.055, 0.04]} c="#d8b898" e={0.04} op={0.97} />
    </group>))}
  </group>;
};
// r54: permukaan terlihat kamera dekat ECU t05/t09/t11/t12 — muka
// gerbong di belakang aksi + sambungan tanah foreground rata + pita/slat
// pada silinder/pipa/katup yang sudah ada. Aksi kampas/pipa/katup/piston
// dan tokoh z 1,6 tetap di depan permukaan ini. Nada tengah-terang:
// terang t05 36,7 / t11 47,2 / t12 41,9 di bawah acuan 50,5, t09 52,5
// sedikit di atasnya; gelap semua 2,8-5,1 dekat acuan 5,0.
// r70: petak tanah ECU dilembutkan -- petak nyaris rapat (celah 0,02),
// tipis rata tanah, nada bumi berdekatan (bukan checker oranye/krem
// mengambang r54-r69); bantalan nada tengah kayu, krem dicabut.
const TanahECU54: React.FC = () => (<group>
  {[2.7, 3.25, 3.8, 4.35].map((z, r) =>
    Array.from({length: 33}, (_, i) => -7.2 + i * 0.45).map((x, i) =>
      <Box key={'tanah70-' + r + '-' + i} p={[x, 0.01, z]} s={[0.43, 0.018, 0.53]}
        c={(i + r) % 2 ? '#8a6f4e' : '#9a7d58'} e={0.02} op={0.98} />))}
  {Array.from({length: 29}, (_, i) => -6.3 + i * 0.45).map((x, i) =>
    <Box key={'bantalan70' + i} p={[x, 0.035, 1.55]} s={[0.32, 0.05, 0.62]}
      c={i % 2 ? '#5e4a38' : '#6e5844'} e={0.02} op={0.98} />)}
</group>);
// r70: muka gerbong ECU jadi struktur jendela berbingkai nyata seperti
// t13/t15 (r65/r66), bukan jeruji slat MukaGerbong53. Bidang sisi gerbong
// opak kayu nada tengah menutup slat/muntin/frieze lama seluruhnya di
// zona y 0,74-3,10; di atasnya 4 jendela besar berbingkai tinta/krem,
// kaca nada dalam biru-abu + kolam cahaya + tirai berlipat + muntin,
// rel pinggang krem, panel bawah berbingkai, tiang antar-bay, fascia
// atap, rivet. Di belakang silinder/pipa/katup dan tokoh, aksi ECU
// kampas/pipa/katup/piston tidak tertutup. t03/t15 tidak disentuh,
// terang keduanya tetap 17,4 (acuan 17,5).
const MukaGerbongECUR70: React.FC<{p: V3}> = ({p}) => {
  const tinta = '#2c1a10', krem = '#f2e2c2', kayu = '#6e4a34';
  const jendela = (x: number, k: string) => (<group key={k}>
    <Box p={[x, 2.12, 1.06]} s={[0.88, 1.06, 0.07]} c={tinta} />
    <Box p={[x, 2.12, 1.09]} s={[0.77, 0.95, 0.07]} c={krem} e={0.16} />
    <Box p={[x, 2.12, 1.12]} s={[0.7, 0.88, 0.07]} c="#334c5c" e={0.1} />
    <Box p={[x, 1.98, 1.15]} s={[0.38, 0.55, 0.04]} c="#6d8a96" e={0.14} />
    <Box p={[x - 0.09, 2.3, 1.16]} s={[0.12, 0.46, 0.04]} r={[0, 0, 0.32]}
      c="#d8e8ee" e={0.3} op={0.85} />
    <Box p={[x, 1.8, 1.16]} s={[0.25, 0.19, 0.04]} c="#33242e" />
    {[-1, 1].map((d, i) => (<group key={'tirai70' + i}>
      <Box p={[x + d * 0.29, 2.12, 1.18]} s={[0.11, 0.88, 0.045]} c="#7c3a3a" e={0.07} />
      <Box p={[x + d * 0.265, 2.12, 1.2]} s={[0.045, 0.81, 0.04]} c="#b06a62" e={0.1} />
      <Box p={[x + d * 0.33, 2.12, 1.2]} s={[0.04, 0.81, 0.04]} c="#47202c" />
      <Box p={[x + d * 0.29, 1.98, 1.21]} s={[0.085, 0.04, 0.04]} r={[0, 0, d * 0.35]}
        c="#9a6a52" e={0.06} />
    </group>))}
    <Box p={[x, 2.51, 1.19]} s={[0.7, 0.11, 0.045]} c="#7c3a3a" e={0.07} />
    <Box p={[x, 2.12, 1.22]} s={[0.07, 0.88, 0.05]} c={tinta} />
    <Box p={[x, 2.26, 1.22]} s={[0.7, 0.07, 0.05]} c={tinta} />
  </group>);
  return <group position={p}>
    {/* bidang sisi gerbong opak menutup jeruji lama */}
    <Box p={[0, 1.92, 1.0]} s={[4.7, 2.36, 0.06]}
      map={kayuTex('muka-ecu-r70', '#8a5f3d', '#5e3c22', '#b98a5c')} e={0.05} />
    {/* fascia atap + rel pinggang + rel bawah */}
    <Box p={[0, 3.04, 1.06]} s={[4.7, 0.16, 0.09]} c={tinta} />
    <Box p={[0, 2.93, 1.08]} s={[4.7, 0.08, 0.09]} c={krem} e={0.2} />
    <Box p={[0, 1.52, 1.08]} s={[4.7, 0.1, 0.09]} c={krem} e={0.18} />
    <Box p={[0, 0.86, 1.06]} s={[4.7, 0.16, 0.09]} c={tinta} />
    {[-1.65, -0.55, 0.55, 1.65].map((dx, i) => (<group key={'bay70' + i}>
      {jendela(dx, 'jw70' + i)}
      <Box p={[dx, 1.2, 1.06]} s={[0.92, 0.5, 0.07]} c={tinta} />
      <Box p={[dx, 1.2, 1.1]} s={[0.8, 0.39, 0.07]} c={kayu} e={0.07} />
      <Box p={[dx, 1.2, 1.14]} s={[0.62, 0.24, 0.05]} c="#947052" e={0.09} />
    </group>))}
    {[-2.2, -1.1, 0, 1.1, 2.2].map((dx, i) =>
      <Box key={'tiang70' + i} p={[dx, 1.92, 1.1]} s={[0.13, 2.2, 0.09]} c={tinta} />)}
    {Array.from({length: 15}, (_, i) =>
      <Sph key={'riv70' + i} p={[-2.1 + i * 0.3, 0.86, 1.14]} rad={0.045} c={krem} e={0.28} />)}
  </group>;
};
// r69: baja berlapis yang sama seperti boiler t04 (bajaR67Tex: sapuan
// memanjang sumbu, kolam nada, sambungan pelat + rivet, wash karat) ke
// silinder/tangki/pipa ECU t05/t09/t11/t12 -- cangkang baja di atas
// silinder asli + pita keliling timbul gelap/kuningan + cincin ujung.
// Kisi slat memanjang + pita krem/cokelat r54 dicabut. Aksi kampas/pipa/
// katup/piston dan tokoh tetap di depan/di samping cangkang ini.
const BajaSilinderR69: React.FC<{cx: number; cy: number; cz: number; r: number;
  panjang: number; pita: number[]}> = ({cx, cy, cz, r, panjang, pita}) => (<group>
  <Cyl p={[cx, cy, cz]} r={[0, 0, Math.PI / 2]} rt={r + 0.014} h={panjang}
    seg={48} map={bajaR67Tex()} e={0.04} />
  {pita.map((x, i) => <group key={'pita69' + i}>
    <Cyl p={[x, cy, cz]} r={[0, 0, Math.PI / 2]} rt={r + 0.038} h={Math.min(0.09, r * 0.32)}
      seg={48} c="#232b36" e={0.04} />
    <Cyl p={[x + Math.min(0.065, r * 0.24), cy, cz]} r={[0, 0, Math.PI / 2]}
      rt={r + 0.03} h={Math.min(0.032, r * 0.13)} seg={48} c="#a8875a" e={0.12} />
  </group>)}
  {[cx - panjang / 2 + 0.035, cx + panjang / 2 - 0.035].map((x, i) =>
    <Cyl key={'ujung69' + i} p={[x, cy, cz]} r={[0, 0, Math.PI / 2]}
      rt={r + 0.026} h={0.07} seg={48} c="#39434f" e={0.06} />)}
  {/* rel tangan tipis di muka atas silinder besar, bukan kisi */}
  {r >= 0.28 && <group>
    <Cyl p={[cx, cy + r * 0.52, cz + r + 0.055]} r={[0, 0, Math.PI / 2]}
      rt={0.024} h={panjang * 0.86} seg={14} c="#c8d2dc" e={0.2} />
    {[-0.36, 0, 0.36].map((u, i) =>
      <Cyl key={'sangga69' + i} p={[cx + u * panjang, cy + r * 0.52, cz + r + 0.015]}
        r={[Math.PI / 2, 0, 0]} rt={0.02} h={0.09} seg={10} c="#2c3542" />)}
  </group>}
</group>);
const PermukaanDekatR54: React.FC<{mode: 'kampas05' | 'pipa09' | 'katup11' | 'silinder12'}> =
({mode}) => {
  if (mode === 'kampas05') return <group>
    <MukaGerbongECUR70 p={[-0.6, 0, -0.4]} /><TanahECU54 />
    <BajaSilinderR69 cx={1.35} cy={0.85} cz={0.75} r={0.3} panjang={1.27}
      pita={[0.9, 1.35, 1.8]} />
  </group>;
  if (mode === 'pipa09') return <group>
    <MukaGerbongECUR70 p={[-0.5, 0, -0.5]} /><TanahECU54 />
    <BajaSilinderR69 cx={0.9} cy={1.35} cz={0.55} r={0.12} panjang={3.62}
      pita={[-0.55, 0.35, 1.25, 2.15]} />
    {[-0.45, 0.75, 2.25].map((x, i) => <group key={'bracket54' + i}>
      <Box p={[x, 0.92, 0.42]} s={[0.09, 0.78, 0.05]} r={[0, 0, i % 2 ? 0.22 : -0.22]}
        c={i % 2 ? '#e8d9b0' : '#6e4a30'} e={0.05} op={0.97} />
      <Box p={[x, 1.22, 0.5]} s={[0.3, 0.06, 0.04]} c="#8a5a3a" e={0.04} op={0.97} />
    </group>)}
  </group>;
  if (mode === 'katup11') return <group>
    <MukaGerbongECUR70 p={[0.4, 0.55, -1.3]} /><TanahECU54 />
    <BajaSilinderR69 cx={-1.55} cy={1.1} cz={0.35} r={0.46} panjang={2.32}
      pita={[-2.35, -1.55, -0.75]} />
    <BajaSilinderR69 cx={1.45} cy={1.1} cz={0.35} r={0.38} panjang={1.72}
      pita={[0.9, 1.45, 2.0]} />
    <BajaSilinderR69 cx={0} cy={1.85} cz={0.35} r={0.11} panjang={5.42}
      pita={[-2.1, -0.7, 0.7, 2.1]} />
    {/* bingkai muka kotak katup, tengah dibiarkan untuk knob bergeser */}
    {[-0.34, 0.34].map((dx, i) =>
      <Box key={'kotak54v' + i} p={[0.15 + dx, 1.1, 0.8]} s={[0.07, 0.78, 0.04]}
        c={i % 2 ? '#e8d9b0' : '#6e4a30'} e={0.06} op={0.97} />)}
    {[-0.34, 0.34].map((dy, i) =>
      <Box key={'kotak54h' + i} p={[0.15, 1.1 + dy, 0.8]} s={[0.76, 0.07, 0.04]}
        c={i % 2 ? '#6e4a30' : '#e8d9b0'} e={0.06} op={0.97} />)}
  </group>;
  return <group>
    <MukaGerbongECUR70 p={[-0.5, 0, -0.5]} /><TanahECU54 />
    <BajaSilinderR69 cx={1.75} cy={0.95} cz={0.7} r={0.36} panjang={1.52}
      pita={[1.2, 1.75, 2.3]} />
  </group>;
};
// r46: massa subjek yang BENAR-BENAR terlihat di bidang atas t03 —
// menara air + menara jam stasiun di kiri-tengah latar (z -3,9/-4,7,
// y 4,6-7,5), nada tengah painterly biru-teal/krem/karat berdetail
// slat, pita, tangga, jendela, dan muka jam. Bukan frieze/pita gelap
// melintang: dua massa tegak terpisah dengan langit tetap di antaranya,
// tidak menutup Sam/roda rem di kanan depan. Nada dijaga tengah supaya
// terang turun dari langit pucat tanpa gelap naik berarti.
const MassaAtasR46: React.FC = () => (<group>
  {/* menara air kiri-atas */}
  <group position={[2.35, 0.15, -4.2]} scale={[0.72, 0.72, 0.72]}>
    {[-0.72, -0.24, 0.24, 0.72].map((x, i) =>
      <Box key={'kaki46' + i} p={[x, 4.35, 0]} s={[0.13, 2.5, 0.13]} r={[0, 0, x * -0.16]}
        c={i % 2 ? '#7a5638' : '#9a7448'} e={0.1} />)}
    {[3.65, 4.35, 5.05].map((y, i) => <group key={'brace46' + i}>
      <Box p={[0, y, 0.1]} s={[1.75, 0.1, 0.07]} r={[0, 0, i % 2 ? 0.48 : -0.48]} c="#e8d9b0" e={0.16} />
      <Box p={[0, y, 0.13]} s={[1.75, 0.1, 0.07]} r={[0, 0, i % 2 ? -0.48 : 0.48]} c="#6e4a30" e={0.08} />
    </group>)}
    <Cyl p={[0, 6.18, 0]} rt={0.98} rb={0.9} h={1.55} seg={36}
      map={bataPainterlyTex('tangki46', ['#5e8aa8', '#3e6e8c', '#a8c8dc', '#2c546e'])} e={0.12} />
    {[5.52, 6.18, 6.84].map((y, i) =>
      <Cyl key={'pita46' + i} p={[0, y, 0]} rt={1.01} h={0.11} seg={36}
        c={i % 2 ? '#e8d9b0' : '#8a5a3a'} e={i % 2 ? 0.18 : 0.1} />)}
    {[-0.78, -0.52, -0.26, 0, 0.26, 0.52, 0.78].map((x, i) =>
      <Box key={'slat46' + i} p={[x, 6.18, Math.sqrt(Math.max(0.05, 0.96 - x * x)) + 0.02]}
        s={[0.09, 1.48, 0.06]} c={i % 2 ? '#f4ead2' : '#7a4a2e'} e={i % 2 ? 0.18 : 0.08} />)}
    <Cyl p={[0, 7.22, 0]} rt={0.16} rb={1.12} h={0.62} seg={36}
      map={bataPainterlyTex('atap46', ['#b98a62', '#8a6248', '#e8c8a8', '#6e4a36'])} e={0.12} />
    <Cyl p={[0, 7.62, 0]} rt={0.09} h={0.34} c="#e8d9b0" e={0.18} />
    {/* tangga + pipa turun sisi kanan tangki */}
    {[-0.14, 0.14].map((x, i) =>
      <Box key={'rel46' + i} p={[0.92 + x, 5.55, 0.42]} s={[0.07, 3.1, 0.07]} c="#6e4a30" e={0.1} />)}
    {Array.from({length: 11}, (_, i) => 4.25 + i * 0.28).map((y, i) =>
      <Box key={'anak46' + i} p={[0.92, y, 0.44]} s={[0.36, 0.06, 0.06]} c={i % 2 ? '#f4ead2' : '#8a6248'} e={0.14} />)}
    <Cyl p={[-0.95, 5.35, 0.35]} rt={0.11} h={2.7} c="#7aa8c0" e={0.16} />
    {[4.35, 5.35, 6.35].map((y, i) =>
      <Cyl key={'samb46' + i} p={[-0.95, y, 0.35]} rt={0.16} h={0.14} c="#b98a62" e={0.12} />)}
  </group>
  {/* menara jam stasiun tengah-atas */}
  <group position={[0.75, 0.35, -4.9]} scale={[0.68, 0.68, 0.68]}>
    <Box p={[0, 5.85, 0]} s={[1.42, 2.75, 1.05]}
      map={bataPainterlyTex('menara46', ['#6e9ab2', '#4a7a9c', '#b8d2e2', '#35607e'])} e={0.1} />
    <BingkaiTinta terang p={[0, 5.85, 0.56]} s={[1.42, 2.75]} />
    {[-0.47, 0, 0.47].map((x, i) =>
      <Box key={'pil46' + i} p={[x, 5.85, 0.58]} s={[0.1, 2.7, 0.06]}
        c={i % 2 ? '#f4ead2' : '#7a5638'} e={0.14} />)}
    {[4.85, 5.5, 6.15, 6.8].map((y, i) =>
      <Box key={'lis46' + i} p={[0, y, 0.59]} s={[1.42, 0.09, 0.06]}
        c={i % 2 ? '#7a5638' : '#f4ead2'} e={0.14} />)}
    {/* jendela grid biru-krem dua baris */}
    {[-0.34, 0.34].map((x, i) => [5.08, 5.72].map((y, k) => <group key={'jen46' + i + '-' + k}>
      <Box p={[x, y, 0.6]} s={[0.46, 0.52, 0.05]}
        map={bataPainterlyTex('jen46-' + i + k, ['#7aa8c0', '#4a7a9c', '#c8dce8', '#35607e'])} e={0.2} />
      <Box p={[x, y, 0.66]} s={[0.06, 0.5, 0.04]} c="#f4ead2" e={0.18} />
      <Box p={[x, y, 0.66]} s={[0.44, 0.06, 0.04]} c="#f4ead2" e={0.18} />
    </group>))}
    {/* muka jam krem + jarum, massa subjek terbaca di bidang atas */}
    <Cyl p={[0, 6.72, 0.58]} r={[Math.PI / 2, 0, 0]} rt={0.42} h={0.09} seg={36} c="#f4ead2" e={0.22} />
    <Cyl p={[0, 6.72, 0.56]} r={[Math.PI / 2, 0, 0]} rt={0.48} h={0.06} seg={36} c="#7a4a2e" e={0.1} />
    <Box p={[0, 6.72, 0.66]} s={[0.07, 0.62, 0.04]} r={[0, 0, -0.7]} c="#54382a" e={0.08} />
    <Box p={[0, 6.72, 0.67]} s={[0.06, 0.44, 0.04]} r={[0, 0, 1.25]} c="#54382a" e={0.08} />
    {Array.from({length: 8}, (_, i) => i * Math.PI / 4).map((a, i) =>
      <Box key={'jam46' + i} p={[Math.sin(a) * 0.34, 6.72 + Math.cos(a) * 0.34, 0.65]}
        s={[0.05, 0.1, 0.04]} r={[0, 0, -a]} c="#7a5638" e={0.1} />)}
    {/* atap miring dua lereng + cerobong, bukan pita gelap */}
    <Box p={[-0.42, 7.48, 0]} s={[1.05, 0.12, 1.3]} r={[0, 0, 0.52]}
      map={bataPainterlyTex('lereng46-kiri', ['#a87c62', '#7a5638', '#d8b898', '#5e4030'])} e={0.12} />
    <Box p={[0.42, 7.48, 0]} s={[1.05, 0.12, 1.3]} r={[0, 0, -0.52]}
      map={bataPainterlyTex('lereng46-kanan', ['#b98a62', '#8a6248', '#e8c8a8', '#6e4a36'])} e={0.12} />
    <Box p={[0.48, 7.78, -0.18]} s={[0.34, 0.72, 0.34]}
      map={bataPainterlyTex('cer46', ['#c98a72', '#96684a', '#e8c8a8', '#7a4a36'])} e={0.12} />
    <Box p={[0.48, 8.18, -0.18]} s={[0.46, 0.1, 0.46]} c="#e8d9b0" e={0.16} />
  </group>
</group>);
// r23: siluet atap t03 — vent, cerobong, papan jalan berbingkai tinta di
// tepi atap depan, lapis depan melawan langit terang
const SiluetAtap: React.FC = () => (<group>
  {[-2.9, -0.95, 3.0].map((x, i) => <group key={i} position={[x, 3.18, 0.92]}>
    <Box p={[0, 0.36, 0]} s={[0.86, 0.72, 0.68]} map={kayuTex('vent-atap', '#7a5836', '#4e3520', '#9a7448')} />
    <BingkaiTinta p={[0, 0.36, 0.37]} s={[0.86, 0.72]} />
    <Cyl p={[0, 0.9, 0]} rt={0.17} rb={0.25} h={0.4} c="#3a3a44" />
    <Cyl p={[0, 1.13, 0]} rt={0.29} h={0.08} c="#241610" /></group>)}
  {[-1.65, 0.55, 1.95].map((x, i) => <group key={'c' + i} position={[x, 3.18, 1.12]}>
    <Cyl p={[0, 0.42, 0]} rt={0.15} rb={0.2} h={0.84} c="#5a5a66" />
    <Cyl p={[0, 0.88, 0]} rt={0.24} h={0.1} c="#3a2a1e" />
    <Box p={[0.17, 0.42, 0.08]} s={[0.06, 0.8, 0.06]} c="#ffe2b8" op={0.5} /></group>)}
  <Box p={[0, 3.24, 1.28]} s={[9.6, 0.1, 0.42]} map={kayuTex('jalan-atap', '#8a653f', '#5e4023', '#a87c4e')} />
  <Box p={[0, 3.31, 1.5]} s={[9.6, 0.06, 0.06]} c="#241610" />
  {[-4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2].map((x, i) =>
    <Box key={'p' + i} p={[x, 3.25, 1.3]} s={[0.09, 0.14, 0.46]} c="#2c1c12" />)}
</group>);
// r23: massa lapis tengah interior — balok atas + kait rantai gantung +
// lemari/mesin samping berbingkai tinta, mengisi bidang dinding polos
const MassaInterior: React.FC<{z?: number; lebar?: number; yBalok?: number}> =
({z = -1.1, lebar = 3.8, yBalok = 3.55}) => (<group position={[0, 0, z]}>
  {/* r24: panel dinding berbingkai tinta + rak prop lapis tengah —
      mengisi bidang dinding polos t02/t10 tanpa menutup papan/aksi
      (panel di belakang papan, rak di bawah garis pandang tokoh) */}
  {/* r26: panel/prop interior lebih besar + terang (kosong t02/t10 turun,
      gelap t02 turun) tanpa menutup papan/aksi */}
  {[-0.34, 0, 0.34].map((u, i) => <group key={'panel' + i} position={[u * lebar, 1.82, -0.34]}>
    <Box p={[0, 0, 0]} s={[lebar * 0.32, 1.66, 0.07]} map={kayuTex('panel-dalam' + i, i === 1 ? '#b98a5c' : '#c49a68', '#7c5836', '#e8c898')} />
    <BingkaiTinta p={[0, 0, 0.06]} s={[lebar * 0.32, 1.66]} />
    <Box p={[0, 0.42, 0.05]} s={[lebar * 0.22, 0.58, 0.04]} c={i === 1 ? '#5e7a72' : '#96705c'} e={0.18} />
    <Box p={[0, -0.42, 0.05]} s={[lebar * 0.22, 0.58, 0.04]} c={i === 1 ? '#a08c6e' : '#6a7a68'} e={0.18} />
  </group>)}
  <Box p={[0, 0.98, -0.1]} s={[lebar * 0.96, 0.13, 0.5]} map={kayuTex('rak-tengah', '#96683e', '#64401f', '#c08a52')} />
  <Box p={[0, 0.89, 0.16]} s={[lebar * 0.96, 0.06, 0.05]} c="#3a2618" />
  {[-0.42, -0.25, -0.08, 0.09, 0.26, 0.42].map((u, i) => <group key={'prop' + i} position={[u * lebar, 1.05, -0.1]}>
    {i % 2
      ? <Box p={[0, 0.3, 0]} s={[0.48, 0.6, 0.46]} map={kayuTex('prop-tengah', '#c49a68', '#7c5836', '#e8c898')} />
      : <Cyl p={[0, 0.34, 0]} rt={0.21} rb={0.23} h={0.68} c={['#6a7a68', '#a08c6e', '#96705c'][i % 3]} e={0.2} />}
  </group>)}
  <Box p={[0, 0.42, -0.08]} s={[lebar * 0.96, 0.11, 0.46]} map={kayuTex('rak-bawah', '#96683e', '#64401f', '#c08a52')} />
  {[-0.38, -0.19, 0, 0.19, 0.38].map((u, i) => <group key={'propb' + i} position={[u * lebar, 0.48, -0.08]}>
    {i % 2
      ? <Cyl p={[0, 0.26, 0]} rt={0.19} rb={0.21} h={0.52} c={['#a08c6e', '#6a7a68', '#96705c'][i % 3]} e={0.2} />
      : <Box p={[0, 0.24, 0]} s={[0.44, 0.48, 0.42]} map={kayuTex('prop-bawah', '#d0aa78', '#8a653f', '#f0d4a8')} />}
  </group>)}
  <Box p={[0, yBalok, 0.25]} s={[lebar + 1.6, 0.3, 0.34]} map={kayuTex('balok-dalam', '#6e4c2c', '#422a14', '#8a653f')} />
  <Box p={[0, yBalok - 0.19, 0.42]} s={[lebar + 1.6, 0.07, 0.06]} c="#241610" />
  <Box p={[0, yBalok + 0.19, 0.42]} s={[lebar + 1.6, 0.05, 0.05]} c="#ffe2b8" op={0.5} />
  {[-0.42, 0.42].map((u, i) => <group key={i} position={[u * lebar, yBalok - 0.15, 0.3]}>
    <Cyl p={[0, -0.25, 0]} rt={0.03} h={0.5} c="#2c2c34" />
    {[0.1, 0.26, 0.42].map((y, k) => <mesh key={k} position={[0, -y, 0]} rotation={[0, k * 1.2, 0]}>
      <torusGeometry args={[0.06, 0.024, 8, 18]} /><meshStandardMaterial color="#3a3a44" roughness={0.55} metalness={0.5} /></mesh>)}
    <mesh position={[0, -0.62, 0]} rotation={[0, 0, 2.5]}>
      <torusGeometry args={[0.12, 0.035, 8, 20, 4.2]} /><meshStandardMaterial color="#4a4a54" roughness={0.5} metalness={0.55} /></mesh>
  </group>)}
  {[-1, 1].map((sd, i) => <group key={i} position={[sd * lebar / 2, 0, 0.15]}>
    <Box p={[0, 1.28, 0]} s={[1.18, 2.56, 0.8]} map={kayuTex('lemari-dalam', '#a87c50', '#64401f', '#d8ae78')} />
    <BingkaiTinta p={[0, 1.28, 0.42]} s={[1.18, 2.56]} />
    <Box p={[0, 1.92, 0.44]} s={[0.9, 0.78, 0.05]} c="#5e7a72" e={0.18} />
    <Box p={[0, 0.82, 0.44]} s={[0.9, 0.78, 0.05]} c="#96705c" e={0.18} />
    <Cyl p={[sd * -0.62, 0.55, 0.3]} rt={0.34} rb={0.31} h={1.1} map={kayuTex('tong-dalam', '#86643f', '#5e4023', '#a87c4e')} />
    {[0.12, 0.98].map((y, k) => <Cyl key={k} p={[sd * -0.62, y, 0.3]} rt={0.355} h={0.08} c="#241610" />)}
  </group>)}
</group>);
// r20: deret semak gelap lapis tengah — siluet massa melawan bidang terang
const DeretSemak: React.FC<{z?: number; dari?: number; sampai?: number; c?: string}> =
({z = -2.85, dari = -8, sampai = 8, c = '#2f5228'}) => (<group>
  {Array.from({length: 9}, (_, i) => { const x = dari + (sampai - dari) * i / 8;
    return <group key={i} position={[x, 0, z + (i % 2) * 0.22]}>
      <Sph p={[0, 0.3, 0]} s={[1.45, 0.55, 0.8]} rad={0.62} c={i % 2 ? c : '#2c4a26'} />
      <Sph p={[0.42, 0.5, 0.18]} s={[1.1, 0.42, 0.7]} rad={0.5} c="#416b30" />
      <Sph p={[-0.45, 0.3, 0.22]} s={[1.05, 0.5, 0.65]} rad={0.46} c="#243f1e" />
    </group>; })}
</group>);
// r20: tiang sinyal rel — massa siluet vertikal lapis tengah/depan
const SinyalRel: React.FC<{p: V3; s?: number; balik?: boolean}> = ({p, s = 1, balik}) => (
  <group position={p} scale={[balik ? -s : s, s, s]}>
    <Box p={[0, 0.18, 0]} s={[0.72, 0.36, 0.72]} c="#4a3a30" />
    <Cyl p={[0, 2.25, 0]} rt={0.09} rb={0.13} h={4.5} c="#2c2c34" />
    <Box p={[0.62, 4.18, 0]} s={[1.45, 0.3, 0.09]} r={[0, 0, -0.42]} c="#a63d2a" />
    <Box p={[0.62, 4.18, 0.055]} s={[0.42, 0.31, 0.03]} r={[0, 0, -0.42]} c="#f4ead2" />
    <Sph p={[0, 4.18, 0.12]} rad={0.17} c="#ffd98a" e={0.65} />
    <Cyl p={[0, 4.18, 0.05]} r={[Math.PI / 2, 0, 0]} rt={0.24} h={0.16} c="#1c1c22" />
    {[-0.22, 0.22].map((x, i) => <Box key={i} p={[x, 1.65, 0.18]} s={[0.07, 3.0, 0.07]} c="#3a3a44" />)}
    {[0.55, 1.15, 1.75, 2.35, 2.95].map((y, i) =>
      <Box key={i} p={[0, y, 0.18]} s={[0.52, 0.07, 0.07]} c="#3a3a44" />)}
    <Box p={[0, 3.55, 0.1]} s={[0.85, 0.12, 0.5]} c="#4a3a30" />
  </group>);
// lapis tengah bertekstur (r19): tumpukan rel cadangan + bantalan + tong
// berderet — massa subjek lapis tengah, bukan bingkai hitam
const TumpukanRel: React.FC<{p: V3; s?: number; balik?: boolean}> = ({p, s = 1, balik}) => (
  <group position={p} scale={[balik ? -s : s, s, s]}>
    {[0, 1, 2].map(i => <Box key={'b' + i} p={[0, 0.14 + i * 0.24, 0]} s={[3.4 - i * 0.35, 0.2, 0.85]}
      map={kayuTex('bantalan-tumpuk', '#7a5a38', '#503a22', '#9a7448')} />)}
    {[0.42, 0.66].map((y, i) => <group key={'r' + i}>
      <Box p={[0, y + 0.32, -0.26]} s={[3.9, 0.11, 0.13]} c="#8a8a96" />
      <Box p={[0, y + 0.32, 0.26]} s={[3.9, 0.11, 0.13]} c="#76767f" /></group>)}
    <Cyl p={[2.05, 0.55, 0.55]} rt={0.44} rb={0.4} h={1.1} map={kayuTex('tong-tumpuk', '#86643f', '#5e4023', '#a87c4e')} />
    <Cyl p={[2.9, 0.48, 0.2]} rt={0.38} rb={0.35} h={0.96} map={kayuTex('tong-tumpuk2', '#7a5836', '#4e3520', '#9a7448')} />
    {[0.18, 0.92].map((y, i) => <Cyl key={'p' + i} p={[2.05, y, 0.55]} rt={0.455} h={0.08} c="#2c1c12" />)}
    <group position={[-2.15, 0.62, 0.45]} rotation={[0, 0, 0.5]}>
      <mesh castShadow><torusGeometry args={[0.5, 0.13, 10, 32]} /><meshStandardMaterial color="#33333d" roughness={0.65} /></mesh>
      <mesh position={[0, 0, 0.09]}><torusGeometry args={[0.36, 0.11, 10, 28]} /><meshStandardMaterial color="#45454f" roughness={0.65} /></mesh></group>
  </group>);
const PagarDepan: React.FC<{z?: number; xs?: number[]}> = ({z = 4.75, xs = [-3.9, 3.9]}) => (<group position={[0, 0, z]}>
  {xs.map((x, i) => <group key={i} position={[x, 0, 0]} rotation={[0, 0, i ? -0.035 : 0.045]}>
    <Box p={[0, 0.78, 0]} s={[0.34, 1.62, 0.3]} map={kayuTex('pagar-depan', '#5e4026', '#38240f', '#7c5836')} />
    <Box p={[0, 1.62, 0]} s={[0.42, 0.12, 0.36]} c="#2c1c12" />
    <Box p={[i ? -1.15 : 1.15, 1.28, 0]} s={[2.65, 0.2, 0.16]} r={[0, 0, i ? 0.05 : -0.05]} map={kayuTex('pagar-depan2', '#6e4c2c', '#422a14', '#8a653f')} />
    <Box p={[i ? -1.15 : 1.15, 0.68, 0]} s={[2.65, 0.17, 0.14]} r={[0, 0, i ? 0.04 : -0.04]} map={kayuTex('pagar-depan3', '#5a3e24', '#33200f', '#7a5836')} />
    <Box p={[i ? -1.15 : 1.15, 1.4, 0.09]} s={[2.65, 0.045, 0.04]} c="#ffe2b8" op={0.5} />
  </group>)}
</group>);
// kedalaman wide: tiang telegraf berderet, menara air, bangunan jauh, pohon
const TiangTelegraf: React.FC<{x: number; z: number; s?: number}> = ({x, z, s = 1}) => (
  <group position={[x, 0, z]} scale={s}>
    <Cyl p={[0, 2.9, 0]} rt={0.11} rb={0.15} h={5.8} c="#5e4630" />
    <Box p={[0, 5.35, 0]} s={[1.7, 0.13, 0.13]} c="#5e4630" />
    <Box p={[0, 4.85, 0]} s={[1.35, 0.12, 0.12]} c="#6a5138" />
    {[-0.68, -0.24, 0.24, 0.68].map((dx, i) => <Sph key={i} p={[dx, 5.52, 0]} rad={0.09} c="#d8e2e8" e={0.2} />)}
    {[-0.5, 0, 0.5].map((dx, i) => <Sph key={i} p={[dx, 5.0, 0]} rad={0.08} c="#c8d4dc" e={0.2} />)}
  </group>);
const MenaraAir: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
  <group position={p} scale={s}>
    {[-0.85, 0.85].map((x, i) => <Cyl key={i} p={[x, 2.2, 0]} r={[0, 0, x > 0 ? 0.1 : -0.1]} rt={0.13} h={4.6} c="#5e4630" />)}
    <Box p={[0, 1.6, 0]} s={[2.2, 0.16, 0.16]} r={[0, 0, 0.5]} c="#6a5138" />
    <Box p={[0, 1.6, 0]} s={[2.2, 0.16, 0.16]} r={[0, 0, -0.5]} c="#6a5138" />
    <Cyl p={[0, 5.6, 0]} rt={1.35} rb={1.5} h={2.1} map={kayuTex('tangki-air', '#8a653f', '#5e4023', '#a87c4e')} />
    {[4.72, 5.6, 6.48].map((y, i) => <Cyl key={i} p={[0, y, 0]} rt={1.44 - (y - 4.72) * 0.06} h={0.13} c="#2c1c12" />)}
    <Cyl p={[0, 7.15, 0]} rt={0.12} rb={1.65} h={1.05} c="#6e4436" />
    <Cyl p={[0.9, 3.6, 0.4]} r={[0, 0, 0.35]} rt={0.13} h={2.2} c="#4a4a54" />
  </group>);
const BangunanJauh: React.FC<{p: V3; w?: number; h?: number; c?: string; atap?: string}> =
({p, w = 4.2, h = 3.2, c = '#b98a68', atap = '#6e4436'}) => (
  <group position={p}>
    <Box p={[0, h / 2, 0]} s={[w, h, 1.6]} map={dindingTex('jauh' + c, c, '#6e4e3a', '#d8ae86')} />
    <Box p={[0, h - 0.05, 0.83]} s={[w + 0.06, 0.11, 0.05]} c="#2c1c12" />
    <Box p={[-w / 2, h / 2, 0.83]} s={[0.11, h, 0.05]} c="#2c1c12" />
    <Box p={[w / 2, h / 2, 0.83]} s={[0.11, h, 0.05]} c="#2c1c12" />
    <Box p={[0, h + 0.42, 0]} s={[w + 0.7, 0.95, 2.1]} r={[0, 0, 0]} c={atap} />
    <group position={[0, h + 0.88, 0]} scale={[1, 0.55, 1]}><Cyl r={[0, 0, Math.PI / 2]} rt={1.05} h={w + 0.7} c={atap} /></group>
    {[-w * 0.32, 0, w * 0.32].map((x, i) => <group key={i}>
      <Box p={[x, h * 0.62, 0.825]} s={[0.76, 1.09, 0.05]} c="#2c1c12" />
      <Box p={[x, h * 0.62, 0.83]} s={[0.62, 0.95, 0.07]} c="#ffe2a0" e={0.4} />
      <Box p={[x, h * 0.62, 0.87]} s={[0.07, 0.95, 0.04]} c="#5e4023" /></group>)}
    <Box p={[w * 0.28, h + 1.35, 0]} s={[0.5, 1.3, 0.5]} c="#8a5a4a" />
    {/* r28: detail rapat subjek bangunan nada tengah terang */}
    {Array.from({length: 13}, (_, i) => -w / 2 + 0.25 + i * (w - 0.5) / 12).map((x, i) =>
      <Box key={'bslat' + i} p={[x, h * 0.34, 0.845]} s={[0.09, h * 0.6, 0.04]} c={i % 2 ? '#8a6248' : '#d8b088'} />)}
    <Box p={[0, h * 0.34, 0.85]} s={[w - 0.2, 0.09, 0.04]} c="#6a4c38" />
    {[-w * 0.32, 0, w * 0.32].map((x, i) => <group key={'bmuntin' + i}>
      <Box p={[x, h * 0.62, 0.875]} s={[0.66, 0.07, 0.035]} c="#8a6248" />
      <Box p={[x - 0.16, h * 0.62, 0.87]} s={[0.05, 0.95, 0.035]} c="#a87c5c" />
      <Box p={[x + 0.16, h * 0.62, 0.87]} s={[0.05, 0.95, 0.035]} c="#a87c5c" /></group>)}
    {Array.from({length: 11}, (_, i) => -w / 2 + i * w / 10).map((x, i) =>
      <Box key={'batap' + i} p={[x, h + 0.5, 1.02]} s={[0.1, 0.72, 0.04]} c={i % 2 ? '#5a4636' : '#96755c'} />)}
  </group>);
const Pohon: React.FC<{x: number; z: number; s?: number}> = ({x, z, s = 1}) => (
  <group position={[x, 0, z]} scale={s}>
    <Cyl p={[0, 1.5, 0]} rt={0.17} rb={0.3} h={3.0} c="#5e4630" />
    <Sph p={[0, 3.9, 0]} rad={1.5} c="#4e7d3e" />
    <Sph p={[1.0, 3.2, 0.3]} rad={1.05} c="#5f9148" />
    <Sph p={[-1.0, 3.3, -0.2]} rad={0.95} c="#426e34" />
    <Sph p={[0.25, 4.8, 0.35]} s={[1.3, 0.6, 0.9]} rad={1.0} c="#7fae5c" />
    <Sph p={[-0.7, 4.45, 0.5]} s={[1.15, 0.55, 0.8]} rad={0.8} c="#557f42" />
  </group>);
const PetiTong: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
  <group position={p} scale={s}>
    <Box p={[0, 0.48, 0]} s={[1.0, 0.96, 0.92]} map={kayuTex('peti-wide', '#9a7448', '#64401f', '#b98a52')} />
    <Box p={[0, 0.94, 0.47]} s={[1.04, 0.09, 0.05]} c="#2c1c12" />
    <Box p={[0, 0.04, 0.47]} s={[1.04, 0.09, 0.05]} c="#2c1c12" />
    <Box p={[0, 0.48, 0.47]} s={[1.04, 0.08, 0.05]} r={[0, 0, 0.72]} c="#3a2618" />
    {[0.22, 0.9].map((y, i) => <Cyl key={i} p={[0.95, y, 0.3]} rt={0.445} h={0.09} c="#2c1c12" />)}
    <Box p={[0.14, 1.24, 0.05]} s={[0.74, 0.58, 0.7]} r={[0, 0.32, 0]} map={kayuTex('peti-wide2', '#8a653f', '#5e4023', '#a87c4e')} />
    <Cyl p={[0.95, 0.56, 0.3]} rt={0.43} rb={0.39} h={1.12} map={kayuTex('tong-wide', '#7a5836', '#4e3520', '#9a7448')} />
    <Cyl p={[-0.85, 0.44, 0.35]} rt={0.36} rb={0.33} h={0.9} map={kayuTex('tong-wide2', '#86643f', '#5e4023', '#a87c4e')} />
  </group>);
const Papan: React.FC<{p: V3; teks: string; sub?: string; s?: number; r?: V3}> = ({p, teks, sub, s = 1, r = [0, 0, 0]}) => (
  <group position={p} rotation={r} scale={s}>
    <Box p={[0, 0, -0.05]} s={[2.5, 1.0, 0.1]} c="#5a3a22" />
    <mesh position={[0, 0, 0.01]}><planeGeometry args={[2.4, 0.9]} /><meshStandardMaterial map={papanTex(teks, sub)} roughness={0.8} /></mesh>
  </group>);
// rak + perkakas + pipa dinding interior (lapis tengah, bukan ornamen kecil)
const RakPerkakas: React.FC<{p: V3; balik?: boolean}> = ({p, balik}) => (
  <group position={p} scale={[balik ? -1 : 1, 1, 1]}>
    {[0, 0.78, 1.56].map((y, i) => <Box key={i} p={[0, y, 0]} s={[2.1, 0.1, 0.52]} c="#5e4023" />)}
    {[-1.0, 1.0].map((x, i) => <Box key={i} p={[x, 0.78, 0]} s={[0.12, 1.75, 0.52]} c="#4e3520" />)}
    <Cyl p={[-0.68, 0.32, 0]} rt={0.2} h={0.55} c="#35655e" e={0.08} />
    <Cyl p={[-0.18, 0.26, 0.05]} rt={0.15} h={0.42} c="#b08a3e" e={0.12} />
    <Box p={[0.42, 0.3, 0]} s={[0.5, 0.52, 0.44]} c="#7a2e2e" />
    <Cyl p={[0.82, 0.3, 0]} r={[0, 0, Math.PI / 2]} rt={0.17} h={0.4} c="#6a6a74" />
    <Cyl p={[-0.62, 1.08, 0]} r={[0, 0, Math.PI / 2]} rt={0.14} h={0.72} c="#8a6a2e" e={0.1} />
    <Box p={[0.05, 1.06, 0]} s={[0.44, 0.44, 0.44]} c="#35655e" />
    <Cyl p={[0.62, 1.1, 0]} rt={0.17} h={0.56} c="#a63d2a" e={0.08} />
    <group position={[0.9, 1.12, 0.1]} rotation={[0, 0, 0.5]}>
      <Cyl p={[0, 0, 0]} rt={0.045} h={0.62} c="#8a653f" />
      <Box p={[0, 0.36, 0]} s={[0.3, 0.14, 0.14]} c="#4a4a54" /></group>
    <Cyl p={[-0.55, 1.86, 0]} rt={0.24} h={0.5} c="#7a5a2e" />
    <Box p={[0.18, 1.85, 0]} s={[0.58, 0.5, 0.46]} map={kayuTex('peti-rak', '#9a7448', '#64401f', '#b98a52')} />
    <Cyl p={[0.78, 1.84, 0]} r={[Math.PI / 2, 0, 0]} rt={0.26} h={0.14} c="#4a4a54" />
  </group>);
const PipaDinding: React.FC<{y?: number; z?: number; panjang?: number}> = ({y = 3.55, z = -1.28, panjang = 9}) => (<group>
  <Cyl p={[0, y, z]} r={[0, 0, Math.PI / 2]} rt={0.11} h={panjang} c="#8a6a2e" e={0.12} />
  <Cyl p={[0, y - 0.34, z]} r={[0, 0, Math.PI / 2]} rt={0.08} h={panjang} c="#35655e" e={0.1} />
  {[-3.2, -1.1, 1.1, 3.2].map((x, i) => <group key={i}>
    <Cyl p={[x, y, z]} r={[0, 0, Math.PI / 2]} rt={0.16} h={0.18} c="#6e5226" />
    <Cyl p={[x, y - 0.62, z]} rt={0.055} h={0.62} c="#8a6a2e" />
    <group position={[x, y - 0.95, z + 0.06]} rotation={[0, 0, i * 0.7]}>
      <mesh castShadow><torusGeometry args={[0.17, 0.04, 8, 24]} /><meshStandardMaterial color="#7a2e2e" roughness={0.5} metalness={0.4} /></mesh>
      <Box s={[0.32, 0.06, 0.05]} c="#7a2e2e" /></group></group>)}
</group>);
const Diagram: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
  <group position={p} scale={s}>
    <Box p={[0, 0, -0.04]} s={[1.5, 1.9, 0.08]} c="#5a3a22" />
    <Box p={[0, 0, 0.01]} s={[1.34, 1.74, 0.04]} c="#f2e6c8" e={0.18} />
    <Cyl p={[-0.32, 0.42, 0.07]} r={[0, 0, Math.PI / 2]} rt={0.2} h={0.62} c="#b08a3e" e={0.12} />
    <Box p={[0.28, 0.42, 0.07]} s={[0.34, 0.34, 0.1]} c="#8a6a2e" />
    <Cyl p={[0.28, -0.12, 0.07]} r={[0, 0, Math.PI / 2]} rt={0.15} h={0.55} c="#6a6a74" />
    <Box p={[-0.1, -0.52, 0.07]} s={[0.95, 0.09, 0.06]} c="#35655e" />
    {[0.68, 0.1, -0.68].map((y, i) => <Box key={i} p={[0, y, 0.05]} s={[1.1, 0.045, 0.03]} c="#7a6a52" />)}
  </group>);
const Kerumunan = (t: number, daftar: [Who, number, number, number][], kaget: number): PersonP[] =>
  daftar.map(([who, x, z, seed], i) => ({who, p: [x, 0.56, z] as V3, view: 'front' as const, seed,
    gaze: 'cam' as const, ...peran(t, [[0, kaget > 0.5 ? 'bounce' : 'idle', kaget > 0.5 ? 'surprised' : (i % 3 === 0 ? 'happy' : 'neutral')]])}));
type Shot = {cam: V3; look: V3; fov?: number; cahaya: 'siang' | 'senja' | 'fajar' | 'dalam'; people: PersonP[]; node: React.ReactNode};
const lacak = (f: number, ks: [number, V3, V3, number][]): Pick<Shot, 'cam' | 'look' | 'fov'> => {
  let i = 0; while (i + 1 < ks.length && ks[i + 1][0] <= f) i++;
  if (i >= ks.length - 1) { const k = ks[ks.length - 1]; return {cam: k[1], look: k[2], fov: k[3]}; }
  const [a, ca, la, fa] = ks[i], [b, cb, lb, fb] = ks[i + 1], u = sm((f - a) / Math.max(1e-6, b - a));
  return {cam: l3(ca, cb, u), look: l3(la, lb, u), fov: lerp(fa, fb, u)};
};
const george = (p: V3, extra: Partial<PersonP>): PersonP => ({who: 'george', p, view: 'front', seed: 21, ...extra});
const sam = (p: V3, extra: Partial<PersonP>): PersonP => ({who: 'sam', p, view: 'front', seed: 33, ...extra});


// r32: detail GEOMETRI subjek dalam frame wide t03/t15 + interior t02.
// Bukan sapuan tekstur: papan jalan atap bertekstur, pipa/katup, skyline
// jauh, rel foreground, bantalan, batu ballast kecil, pipa bawah gerbong,
// stud/rak/perkakas interior. Uji pertama geometri besar datar terbukti
// menaikkan kosong dan brace menutup papan, jadi geometri dibuat lebih
// kecil, bertekstur kayu, dan di belakang papan.
const SkylineR32: React.FC<{fajar?: boolean}> = ({fajar}) => (<group>
  {[-8.6, -6.4, -4.2, -2.0, 0.2, 2.4, 4.6, 6.8, 9.0].map((x, i) => {
    const h = 4.6 + ((i * 37) % 5) * 0.55, w = 1.85 + (i % 3) * 0.28;
    const dinding = fajar ? ['#8a5a52', '#6e4e5e', '#96685a', '#5e5a6e'][i % 4]
      : ['#a87c5e', '#7a8a96', '#b98a68', '#6e7a72'][i % 4];
    return <group key={i} position={[x, 0, -8.6 - (i % 2) * 1.1]}>
      <Box p={[0, h / 2, 0]} s={[w, h, 1.5]} map={dindingTex('skyline-r32' + i, dinding, '#4e3826', '#d8ae86')} />
      <Box p={[0, h + 0.34, 0]} s={[w + 0.42, 0.72, 1.85]} c={fajar ? '#4e3442' : '#5e4436'} />
      <Cyl p={[w * 0.3, h + 1.05, 0]} rt={0.17} rb={0.24} h={0.95} c="#4a3a34" />
      <Cyl p={[-w * 0.32, h + 0.82, 0.25]} rt={0.34} h={0.55} c={i % 2 ? '#35655e' : '#7a4636'} e={0.08} />
      {[-0.3, 0.05, 0.38].map((u, r) => [-0.26, 0.26].map((v, c) =>
        <Box key={r + '-' + c} p={[v * w, h * (0.42 + r * 0.24), 0.78]} s={[0.34, 0.52, 0.05]}
          c={(r + c + i) % 3 ? '#ffe2a0' : '#bcd8f2'} e={0.42} />))}
      {Array.from({length: 7}, (_, k) =>
        <Box key={'slat' + k} p={[-w / 2 + 0.16 + k * (w - 0.32) / 6, h / 2, 0.79]} s={[0.055, h - 0.25, 0.04]}
          c={k % 2 ? '#3a2a1e' : '#e8d9b0'} op={0.72} />)}
    </group>;
  })}
  {[-7.5, -3.1, 1.3, 5.7].map((x, i) => <group key={'pohon' + i} position={[x, 0, -7.4]}>
    <Cyl p={[0, 2.0, 0]} rt={0.13} rb={0.2} h={4.0} c="#4e3826" />
    <Sph p={[0, 4.55, 0]} s={[1.25, 0.82, 0.8]} rad={0.95} c={fajar ? '#3c4630' : '#3f6034'} />
    <Sph p={[0.62, 4.05, 0.18]} s={[1.05, 0.68, 0.7]} rad={0.72} c={fajar ? '#46543a' : '#4a6e3e'} />
    <Sph p={[-0.58, 4.18, 0.12]} s={[1.0, 0.62, 0.66]} rad={0.66} c={fajar ? '#2f3c2a' : '#334f2c'} />
  </group>)}
</group>);

// r33: skyline painterly/jauh sungguhan — dua baris kedalaman, warna
// atmosfer desaturasi, atap miring dua bidang + bubungan, jendela kecil
// redup, pita lantai mendatar (bukan slat vertikal jerami r32), pohon
// bergerombol banyak gumpal kecil nada muted + cabang, bukan lolipop.
const SkylineR33: React.FC<{fajar?: boolean}> = ({fajar}) => (<group>
  {[0, 1].map(baris => <group key={'baris' + baris}>
    {[-9.4, -7.1, -4.8, -2.5, -0.2, 2.1, 4.4, 6.7, 9.0].map((x0, i) => {
      const jauh = baris === 0;
      const x = x0 + (jauh ? 0 : 1.15);
      const h = (jauh ? 3.1 : 3.9) + ((i * 37 + baris * 13) % 5) * (jauh ? 0.34 : 0.42);
      const w = (jauh ? 1.55 : 1.85) + (i % 3) * 0.24;
      const dinding = fajar
        ? (jauh ? ['#8a7684', '#987e78', '#7e7a8c', '#9a8478'] : ['#7a5a58', '#68546c', '#86645c', '#5c5c70'])[i % 4]
        : (jauh ? ['#8fa0ae', '#a08b72', '#879a92', '#aa9478'] : ['#75828e', '#966f4e', '#687c72', '#8a6248'])[i % 4];
      const atap = fajar ? (jauh ? '#6e5c6e' : '#54384a') : (jauh ? '#7c7e8a' : '#5e4638');
      return <group key={i} position={[x, 0, jauh ? -13.2 : -10.6]}>
        <Box p={[0, h / 2, 0]} s={[w, h, 1.4]} map={skylineTex('skyline-r34' + baris + '-' + i + (fajar ? '-fajar' : '-siang'), dinding,
          fajar ? '#5c4658' : '#5e6a72', fajar ? '#e8c8b8' : '#e6d9bd', fajar ? '#c98a72' : '#c79a68')} />
        {/* atap miring dua bidang + bubungan */}
        <Box p={[-w * 0.26, h + 0.3, 0]} s={[w * 0.62, 0.09, 1.72]} r={[0, 0, 0.52]} c={atap} />
        <Box p={[w * 0.26, h + 0.3, 0]} s={[w * 0.62, 0.09, 1.72]} r={[0, 0, -0.52]} c={atap} />
        <Box p={[0, h + 0.58, 0]} s={[0.14, 0.1, 1.76]} c={fajar ? '#3e2c3a' : '#43302a'} />
        <Cyl p={[w * 0.28, h + 0.72, -0.2]} rt={0.11} rb={0.15} h={0.62} c="#5a4a42" />
        {/* pita lantai mendatar + pilaster tepi, bukan slat jerami */}
        {[0.3, 0.55, 0.8].map((u, r) =>
          <Box key={'pita' + r} p={[0, h * u, 0.72]} s={[w - 0.08, 0.07, 0.04]} c={r % 2 ? '#e8dcc2' : '#4e4034'} op={0.55} />)}
        {[-1, 1].map(v =>
          <Box key={'pil' + v} p={[v * (w / 2 - 0.09), h / 2, 0.72]} s={[0.13, h - 0.15, 0.05]} c="#46382c" op={0.6} />)}
        {/* jendela kecil redup berjarak, sebagian gelap */}
        {[0.38, 0.66].map((u, r) => [-0.27, 0.27].map((v, c) =>
          <Box key={r + '-' + c} p={[v * w, h * u, 0.73]} s={[0.26, 0.4, 0.04]}
            c={(r + c + i + baris) % 3 ? '#f2dcb2' : '#54687e'} e={0.22} />))}
      </group>;
    })}
  </group>)}
  {[-8.2, -3.9, 0.6, 5.0, 8.6].map((x, i) => <group key={'pohon' + i} position={[x, 0, i % 2 ? -9.6 : -11.4]}>
    <Cyl p={[0, 1.35, 0]} rt={0.07} rb={0.13} h={2.7} c="#4e4034" />
    <Cyl p={[-0.34, 2.5, 0]} r={[0, 0, 0.62]} rt={0.045} rb={0.07} h={1.15} c="#4e4034" />
    <Cyl p={[0.36, 2.62, 0.08]} r={[0, 0, -0.58]} rt={0.045} rb={0.07} h={1.2} c="#4e4034" />
    {[[0, 3.35, 0, 0.78], [-0.62, 2.95, 0.12, 0.58], [0.64, 3.05, 0.1, 0.6], [-0.3, 3.62, -0.1, 0.55],
      [0.36, 3.66, 0.05, 0.52], [0.05, 2.78, 0.3, 0.5], [-0.78, 3.3, -0.08, 0.44]].map(([dx, y, dz, rad], k) =>
      <Sph key={k} p={[dx, y, dz]} s={[1.18, 0.72, 0.82]} rad={rad}
        c={(fajar ? ['#4c5644', '#5a624e', '#3e4c3e', '#66685a'] : ['#4a6a44', '#5c7c4e', '#3d5c3a', '#6c8a58'])[(k + i) % 4]} />)}
  </group>)}
</group>);
// r33: detail muka gerbong kontras di dalam frame t03/t15 — muntin
// jendela rapat, slat panel bawah selang-seling nada, rivet sill/bubungan,
// brace diagonal panel, strip cahaya tepi atap. Tepi naik dari subjek.
const DetailMukaR33: React.FC<{p: V3}> = ({p}) => (<group position={p}>
  {[-1.65, -0.55, 0.55, 1.65].map((x, i) => <group key={'jendela' + i}>
    {[-0.22, 0.22].map((dx, k) =>
      <Box key={'mv' + k} p={[x + dx, 2.08, 0.985]} s={[0.045, 0.86, 0.035]} c={k ? '#2c1c12' : '#f4ead2'} e={0.1} />)}
    {[-0.24, 0.24].map((dy, k) =>
      <Box key={'mh' + k} p={[x, 2.08 + dy, 0.985]} s={[0.66, 0.045, 0.035]} c={k ? '#f4ead2' : '#2c1c12'} e={0.1} />)}
    <Box p={[x, 1.28, 0.96]} s={[0.92, 0.07, 0.04]} c="#2c1c12" />
    <Box p={[x, 1.2, 0.96]} s={[0.92, 0.05, 0.04]} c="#f4ead2" e={0.16} />
  </group>)}
  {Array.from({length: 25}, (_, i) => -2.16 + i * 0.18).map((x, i) =>
    <Box key={'slatbawah' + i} p={[x, 0.94, 0.955]} s={[0.085, 0.34, 0.035]}
      c={i % 2 ? '#3a2416' : '#e8d9b0'} e={i % 2 ? 0 : 0.14} />)}
  {[-1.65, -0.55, 0.55, 1.65].map((x, i) => <group key={'brace' + i}>
    <Box p={[x, 0.94, 0.975]} s={[0.95, 0.06, 0.03]} r={[0, 0, i % 2 ? 0.36 : -0.36]} c="#241610" />
    <Box p={[x, 0.94, 0.978]} s={[0.95, 0.045, 0.03]} r={[0, 0, i % 2 ? -0.36 : 0.36]} c="#c9a86a" e={0.14} />
  </group>)}
  {Array.from({length: 31}, (_, i) => -2.25 + i * 0.15).map((x, i) => <group key={'rivet' + i}>
    <Cyl p={[x, 2.78, 0.96]} r={[Math.PI / 2, 0, 0]} rt={0.032} h={0.04} c={i % 2 ? '#f4ead2' : '#241610'} e={0.12} />
    <Cyl p={[x, 0.76, 0.96]} r={[Math.PI / 2, 0, 0]} rt={0.032} h={0.04} c={i % 2 ? '#241610' : '#c9a86a'} e={0.12} />
  </group>)}
  <Box p={[0, 2.94, 0.98]} s={[4.66, 0.055, 0.04]} c="#ffe9c8" e={0.3} />
  <Box p={[0, 2.68, 0.96]} s={[4.56, 0.06, 0.04]} c="#1c1410" />
</group>);


// r33b: detail bidang atap dalam frame t03 (kamera tinggi: muka gerbong
// di bawah frame) — jahitan longitudinal + batten melintang selang-seling
// nada mengikuti lengkung atap, strip cahaya tepi jalan atap.
const DetailAtapR33: React.FC = () => (<group>
  {[-0.78, -0.52, -0.26, 0.26, 0.52, 0.78].map((z, i) =>
    <Box key={'jahit' + i} p={[0, 3.3 - Math.abs(z) * 0.16, z]} s={[13.4, 0.045, 0.07]}
      r={[z > 0 ? -0.3 : 0.3, 0, 0]} c={i % 2 ? '#2c1c12' : '#f4ead2'} e={i % 2 ? 0 : 0.16} />)}
  {Array.from({length: 31}, (_, i) => -6.6 + i * 0.44).map((x, i) => <group key={'batten' + i}>
    <Box p={[x, 3.24, -0.55]} s={[0.09, 0.05, 1.05]} r={[0.3, 0, 0]} c={i % 2 ? '#e8d9b0' : '#3a2416'} e={i % 2 ? 0.14 : 0} />
    <Box p={[x, 3.24, 0.55]} s={[0.09, 0.05, 1.05]} r={[-0.3, 0, 0]} c={i % 2 ? '#3a2416' : '#e8d9b0'} e={i % 2 ? 0 : 0.14} />
    <Cyl p={[x, 3.4, 0]} rt={0.04} h={0.05} c={i % 2 ? '#241610' : '#c9a86a'} e={0.12} />
  </group>)}
  <Box p={[0, 3.38, 0.42]} s={[13.4, 0.05, 0.06]} c="#ffe9c8" e={0.3} />
  <Box p={[0, 3.34, -0.42]} s={[13.4, 0.05, 0.06]} c="#1c1410" />
  {Array.from({length: 25}, (_, i) => -6.4 + i * 0.533).map((x, i) =>
    <Box key={'brace-pagar' + i} p={[x + 0.26, 3.38, 1.12]} s={[0.55, 0.05, 0.05]}
      r={[0, 0, i % 2 ? 0.65 : -0.65]} c={i % 2 ? '#c9a86a' : '#23443f'} e={0.1} />)}
</group>);

// r34: kontras massa subjek t03 — bidang besar selang-seling nada pada
// fascia/atap depan, bayangan kontak memanjang di jalan atap, dan rangka
// A + cincin terang mengelilingi roda rem di belakang Sam. Bukan detail
// kecil: tiap massa cukup besar terbaca sebagai siluet pada 720.
const KontrasSubjekR34: React.FC = () => (<group>
  {/* fascia gerbong depan: panel massa lebar nada bergantian */}
  {Array.from({length: 30}, (_, i) => -6.67 + i * 0.46).map((x, i) =>
    <Box key={'fascia' + i} p={[x, 2.86, 1.13]} s={[0.4, 0.34, 0.07]}
      map={skylineTex('fascia-r34' + (i % 4), ['#23443f', '#c9a86a', '#6e4436', '#e4d3a8'][i % 4], '#241610', ['#4a7a72', '#e8d9b0', '#a87c5e', '#f4ead2'][i % 4], '#a87c50')} />)}
  {Array.from({length: 30}, (_, i) => -6.67 + i * 0.46).map((x, i) =>
    <Box key={'fascia-brace' + i} p={[x, 2.86, 1.19]} s={[0.58, 0.055, 0.04]} r={[0, 0, i % 2 ? 0.62 : -0.62]}
      c={i % 2 ? '#17100a' : '#f4ead2'} e={i % 2 ? 0 : 0.14} />)}
  {Array.from({length: 31}, (_, i) => -6.9 + i * 0.46).map((x, i) =>
    <Box key={'fascia-sep' + i} p={[x, 2.86, 1.18]} s={[0.055, 0.38, 0.04]} c={i % 2 ? '#f4ead2' : '#17100a'} e={i % 2 ? 0.14 : 0} />)}
  <Box p={[0, 3.06, 1.17]} s={[13.6, 0.07, 0.06]} c="#17100a" />
  <Box p={[0, 2.66, 1.17]} s={[13.6, 0.06, 0.06]} c="#ffe9c8" e={0.24} />
  {/* bidang bayangan/cahaya besar mengikuti lereng atap depan */}
  {Array.from({length: 15}, (_, i) => -6.3 + i * 0.9).map((x, i) =>
    <Box key={'lereng' + i} p={[x, 3.22, 0.78]} s={[0.78, 0.055, 0.92]} r={[-0.34, 0, 0]}
      map={skylineTex('lereng-r34' + (i % 2), i % 2 ? '#c9a86a' : '#23443f', '#241610', '#f4ead2', '#a87c50')} op={0.82} />)}
  {/* bayangan kontak + pita cahaya jalan atap, massa memanjang */}
  <Box p={[0, 3.365, 0.34]} s={[13.2, 0.035, 0.34]} c="#1c2426" op={0.62} />
  <Box p={[0, 3.375, -0.08]} s={[13.2, 0.035, 0.2]} c="#ffe9c8" op={0.58} e={0.18} />
  {/* rangka A roda rem: kaki gelap bertepi krem menuju hub x=1,9 */}
  <Box p={[1.48, 3.62, -0.2]} s={[0.13, 1.05, 0.11]} r={[0, 0, -0.48]} c="#17262a" />
  <Box p={[2.32, 3.62, -0.2]} s={[0.13, 1.05, 0.11]} r={[0, 0, 0.48]} c="#17262a" />
  <Box p={[1.4, 3.62, -0.13]} s={[0.045, 1.0, 0.05]} r={[0, 0, -0.48]} c="#f4ead2" e={0.16} />
  <Box p={[2.4, 3.62, -0.13]} s={[0.045, 1.0, 0.05]} r={[0, 0, 0.48]} c="#f4ead2" e={0.16} />
  <mesh position={[1.9, 3.55, -0.22]} castShadow>
    <torusGeometry args={[0.58, 0.055, 10, 40]} />
    <meshStandardMaterial color="#e8d9b0" roughness={0.55} emissive="#6a5836" emissiveIntensity={0.18} />
  </mesh>
  <mesh position={[1.9, 3.55, -0.27]} castShadow>
    <torusGeometry args={[0.68, 0.045, 10, 40]} />
    <meshStandardMaterial color="#17262a" roughness={0.6} />
  </mesh>
  {/* massa latar kontras di belakang Sam saat memutar roda */}
  <Box p={[1.9, 3.48, -0.42]} s={[1.55, 1.28, 0.08]} map={skylineTex('sandaran-r34', '#23443f', '#101c1c', '#c9a86a', '#6e4436')} op={0.96} />
  <Box p={[1.9, 3.48, -0.36]} s={[1.7, 0.09, 0.04]} r={[0, 0, 0.68]} c="#f4ead2" e={0.14} />
  <Box p={[1.9, 3.48, -0.36]} s={[1.7, 0.09, 0.04]} r={[0, 0, -0.68]} c="#17100a" />
  <Box p={[1.9, 4.15, -0.36]} s={[1.62, 0.09, 0.06]} c="#f4ead2" e={0.18} />
  <Box p={[1.9, 2.82, -0.36]} s={[1.62, 0.09, 0.06]} c="#17100a" />
</group>);

const DetailGeometriAtapR32: React.FC = () => (<group>
  <SkylineR33 />
  {/* papan jalan atap sempit bertekstur, mengikuti lengkung atap */}
  {Array.from({length: 51}, (_, i) => -6.5 + i * 0.26).map((x, i) => <group key={'papan' + i}>
    <Box p={[x, 3.325, 0]} s={[0.2, 0.06, 0.78]}
      map={kayuTex('jalan-r32' + (i % 4), ['#96683e', '#7a5230', '#a87c50', '#5e6a5a'][i % 4], '#4e3520', '#c49a68')} />
    <Box p={[x, 3.26, -0.72]} s={[0.2, 0.055, 0.72]} r={[0.34, 0, 0]}
      map={kayuTex('jalan-r32b' + (i % 4), ['#7a5230', '#96683e', '#5e6a5a', '#a87c50'][i % 4], '#422a14', '#b98a52')} />
    <Box p={[x, 3.26, 0.72]} s={[0.2, 0.055, 0.72]} r={[-0.34, 0, 0]}
      map={kayuTex('jalan-r32c' + (i % 4), ['#a87c50', '#5e6a5a', '#96683e', '#7a5230'][i % 4], '#4e3520', '#d8ae78')} />
    {i % 2 === 0 && <Cyl p={[x, 3.375, -0.28]} rt={0.035} h={0.045} c="#2c2c34" />}
    {i % 2 === 1 && <Cyl p={[x, 3.375, 0.28]} rt={0.035} h={0.045} c="#e8d9b0" e={0.18} />}
  </group>)}
  {[-0.92, 0.92].map((z, i) => <Box key={'batten' + i} p={[0, 3.21, z]} s={[13.6, 0.08, 0.13]} c={i ? '#5e3428' : '#23443f'} />)}
  <Cyl p={[0, 3.46, -0.78]} r={[0, 0, Math.PI / 2]} rt={0.08} h={13.2} c="#35655e" e={0.08} />
  {[-4.6, -2.3, 0, 2.3, 4.6].map((x, i) => <group key={'katup' + i} position={[x, 3.46, -0.62]}>
    <Cyl p={[0, 0, -0.08]} r={[Math.PI / 2, 0, 0]} rt={0.05} h={0.32} c="#8a6a2e" />
    <mesh castShadow><torusGeometry args={[0.17, 0.04, 8, 24]} />
      <meshStandardMaterial color={i % 2 ? '#8a3a2e' : '#b08a3e'} roughness={0.5} metalness={0.35} /></mesh>
    <Box s={[0.32, 0.05, 0.05]} c={i % 2 ? '#8a3a2e' : '#b08a3e'} />
    <Box s={[0.05, 0.32, 0.05]} c={i % 2 ? '#8a3a2e' : '#b08a3e'} />
  </group>)}
  {/* pagar atap rendah tipis, tidak menutup Sam */}
  {Array.from({length: 25}, (_, i) => -6.4 + i * 0.533).map((x, i) =>
    <Box key={'tiangpagar' + i} p={[x, 3.38, 1.12]} s={[0.06, 0.42, 0.06]} c={i % 2 ? '#23443f' : '#5e3428'} />)}
  <Cyl p={[0, 3.6, 1.12]} r={[0, 0, Math.PI / 2]} rt={0.035} h={13.2} c="#2c2c34" />
  {Array.from({length: 41}, (_, i) => -6.4 + i * 0.32).map((x, i) =>
    <mesh key={'rantai' + i} position={[x, 3.04, 1.04]} rotation={[0, i % 2 ? 1.2 : 0.2, 0]}>
      <torusGeometry args={[0.065, 0.026, 8, 18]} />
      <meshStandardMaterial color={i % 2 ? '#4a4a54' : '#8a6a2e'} roughness={0.5} metalness={0.45} /></mesh>)}
  {Array.from({length: 33}, (_, i) => -6.4 + i * 0.4).map((x, i) =>
    <Box key={'bracket' + i} p={[x, 2.82, 1.0]} s={[0.07, 0.3, 0.06]} r={[0, 0, i % 2 ? 0.42 : -0.42]}
      c={i % 2 ? '#35655e' : '#6e4436'} e={0.06} />)}
</group>);
const DetailGeometriFajarR32: React.FC = () => (<group>
  <SkylineR33 fajar />
  {Array.from({length: 31}, (_, i) => -6.75 + i * 0.45).map((x, i) =>
    <Box key={'bantalan' + i} p={[x, 0.07, 2.02]} s={[0.3, 0.12, 1.72]} r={[0, (rnd(i * 7) - 0.5) * 0.08, 0]}
      map={kayuTex('bantalan-r32' + (i % 3), ['#6e4e30', '#7a5a38', '#54402c'][i % 3], '#3e2a18', '#9a7448')} />)}
  <Box p={[0, 0.19, 1.42]} s={[13.8, 0.11, 0.11]} c="#a8acb4" e={0.12} />
  <Box p={[0, 0.19, 2.62]} s={[13.8, 0.11, 0.11]} c="#565a62" />
  {Array.from({length: 150}, (_, i) => {
    const x = -6.6 + rnd(i * 13 + 2) * 13.2, z = 1.12 + rnd(i * 17 + 5) * 1.9;
    const sc = 0.08 + rnd(i * 19) * 0.13;
    return <Box key={'batu' + i} p={[x, 0.045, z]} s={[sc * 1.6, sc * 0.6, sc]}
      r={[(rnd(i * 23) - 0.5) * 0.7, rnd(i * 29) * 3.1, (rnd(i * 31) - 0.5) * 0.7]}
      c={['#8a7a68', '#6e6258', '#a88a6c', '#5e6a66', '#96755c'][i % 5]} />;
  })}
  {[-6.25, -3.75, -1.25, 1.25, 3.75, 6.25].map((x, i) =>
    <Box key={'brace-pagar' + i} p={[x, 0.62, 2.34]} s={[2.45, 0.09, 0.07]} r={[0, 0, i % 2 ? 0.3 : -0.3]}
      c={i % 2 ? '#35655e' : '#6e4a34'} />)}
  {[0.7, -4.5].map((gx, gi) => <group key={'bawah' + gi} position={[gx, 0, 0]}>
    <Cyl p={[0, 0.34, 1.02]} r={[0, 0, Math.PI / 2]} rt={0.075} h={4.5} c="#35655e" e={0.1} />
    <Cyl p={[0, 0.5, 1.04]} r={[0, 0, Math.PI / 2]} rt={0.05} h={4.5} c="#b08a3e" e={0.14} />
    {[-1.8, -0.9, 0, 0.9, 1.8].map((x, i) => <group key={i} position={[x, 0.34, 1.12]}>
      <mesh castShadow><torusGeometry args={[0.15, 0.038, 8, 22]} />
        <meshStandardMaterial color={i % 2 ? '#8a3a2e' : '#d8c8a0'} roughness={0.5} /></mesh>
      <Box s={[0.28, 0.045, 0.045]} c={i % 2 ? '#8a3a2e' : '#d8c8a0'} />
      <Box s={[0.045, 0.28, 0.045]} c={i % 2 ? '#8a3a2e' : '#d8c8a0'} />
    </group>)}
    {[-1.55, 1.55].map((x, i) => <group key={'tangga' + i} position={[x + 0.62, 0, 1.02]}>
      <Box p={[-0.17, 0.62, 0]} s={[0.06, 1.24, 0.06]} c="#2c2c34" />
      <Box p={[0.17, 0.62, 0]} s={[0.06, 1.24, 0.06]} c="#2c2c34" />
      {[0.22, 0.52, 0.82, 1.12].map((y, k) =>
        <Box key={k} p={[0, y, 0]} s={[0.42, 0.06, 0.06]} c={k % 2 ? '#b08a3e' : '#7a7a86'} e={0.1} />)}
    </group>)}
    {[-1.65, -0.55, 0.55, 1.65].map((x, i) =>
      <Box key={'muntin' + i} p={[x, 2.08, 1.005]} s={[0.045, 0.92, 0.04]} r={[0, 0, i % 2 ? 0.58 : -0.58]} c="#e8d9b0" e={0.18} />)}
    {Array.from({length: 17}, (_, i) => -2.16 + i * 0.27).map((x, i) =>
      <Box key={'talang' + i} p={[x, 2.82, 1.02]} s={[0.06, 0.3, 0.06]} r={[0, 0, i % 2 ? 0.42 : -0.42]}
        c={i % 2 ? '#6e4436' : '#35655e'} e={0.06} />)}
  </group>)}
  {[[-4.5, 0.95, 5.2, 1.15], [0.7, 0.95, 5.2, 1.15], [-1.05, 3.1, 1.15, 0.5], [0.35, 3.2, 1.15, 0.5]].map(([x, z, sx, sz], i) =>
    <mesh key={'kontak' + i} position={[x, 0.025 + i * 0.002, z]} rotation={[-Math.PI / 2, 0, 0.16]} scale={[sx, sz, 1]}>
      <circleGeometry args={[1, 30]} />
      <meshBasicMaterial color="#241a26" transparent opacity={0.3} depthWrite={false} /></mesh>)}
</group>);
const DetailInteriorR32: React.FC = () => (<group>
  {[-1.9, -1.15, -0.4, 0.35, 1.1, 1.85].map((x, i) =>
    <Box key={'balok' + i} p={[x, 3.48, -0.55]} s={[0.15, 0.2, 2.5]}
      map={kayuTex('balok-r32', i % 2 ? '#6e4c2c' : '#7a5836', '#422a14', '#9a7448')} />)}
  <Box p={[0, 3.62, -1.18]} s={[4.6, 0.19, 0.22]} c="#4a3220" />
  {/* stud di belakang papan (z -1.36), brace menjauhi tengah */}
  {[-2.05, -1.3, 1.3, 2.05].map((x, i) => <group key={'stud' + i}>
    <Box p={[x, 1.72, -1.36]} s={[0.14, 3.35, 0.09]} c={i % 2 ? '#35655e' : '#7a3a2e'} e={0.08} />
    <Box p={[x + (i < 2 ? -0.3 : 0.3), 1.72, -1.35]} s={[0.09, 2.3, 0.07]}
      r={[0, 0, i < 2 ? 0.4 : -0.4]} c="#b08a3e" e={0.14} />
    {[0.45, 1.25, 2.05, 2.85].map((y, k) =>
      <Cyl key={k} p={[x, y, -1.3]} r={[Math.PI / 2, 0, 0]} rt={0.05} h={0.055} c="#f4ead2" e={0.18} />)}
  </group>)}
  {[-1.95, 1.95].map((x, side) => <group key={'rak' + side} position={[x, 0, -1.05]}>
    {[1.18, 1.86, 2.54].map((y, r) => <group key={r}>
      <Box p={[0, y, 0]} s={[0.88, 0.08, 0.32]} map={kayuTex('rak-r32', '#7a5836', '#4e3520', '#9a7448')} />
      {[-0.33, -0.2, -0.07, 0.07, 0.2, 0.33].map((dx, i) => i % 2
        ? <Cyl key={i} p={[dx, y + 0.21, 0]} rt={0.062} rb={0.075} h={0.36}
            c={['#b97a5e', '#4a8a7c', '#d8b878', '#7a9ab0'][(i + r) % 4]} e={0.28} />
        : <Box key={i} p={[dx, y + 0.2, 0]} s={[0.12, 0.34, 0.2]}
            c={['#d8b878', '#7a9ab0', '#b97a5e', '#4a8a7c'][(i + r) % 4]} e={0.26} />)}
    </group>)}
    <Box p={[side ? -0.5 : 0.5, 1.86, 0]} s={[0.09, 1.65, 0.28]} c="#4a3220" />
    {[0, 1, 2].map(i => <group key={'alat' + i} position={[side ? -0.6 : 0.6, 2.72 - i * 0.58, 0.06]}>
      <Box p={[0, -0.16, 0]} s={[0.06, 0.44, 0.055]} r={[0, 0, i % 2 ? 0.22 : -0.22]} c="#8a6a42" />
      <mesh position={[i % 2 ? 0.06 : -0.06, 0.08, 0]} castShadow>
        <torusGeometry args={[0.1, 0.036, 8, 20]} />
        <meshStandardMaterial color={['#8a3a2e', '#b08a3e', '#35655e'][i]} roughness={0.5} /></mesh>
    </group>)}
  </group>)}
  {/* papan lantai sempit bertekstur + rel silang tipis */}
  {Array.from({length: 25}, (_, i) => -2.28 + i * 0.19).map((x, i) =>
    <Box key={'lantai' + i} p={[x, 0.08, 0.72]} s={[0.145, 0.04, 3.9]}
      map={kayuTex('lantai-r32' + (i % 4), ['#8a653f', '#5e6a5a', '#96683e', '#6e4e30'][i % 4], '#422a14', '#b98a52')} />)}
  {[-0.85, -0.05, 0.75, 1.55, 2.35].map((z, i) =>
    <Box key={'lantai-rel' + i} p={[0, 0.11, z]} s={[4.7, 0.035, 0.13]} c={i % 2 ? '#4a3220' : '#b08a3e'} e={0.1} />)}
  {[-2.08, 2.08].map((x, side) => <group key={'sudut' + side} position={[x, 0, 0.98]}>
    <Box p={[0, 0.46, 0]} s={[0.88, 0.92, 0.84]} map={kayuTex('sudut-r32', '#a87c50', '#6e4a2c', '#c49a68')} />
    {[-0.33, -0.22, -0.11, 0, 0.11, 0.22, 0.33].map((dx, i) =>
      <Box key={i} p={[dx, 0.46, 0.45]} s={[0.055, 0.88, 0.045]} c={i % 2 ? '#35655e' : '#5e3428'} e={0.08} />)}
    {[0.14, 0.46, 0.78].map((y, i) =>
      <Box key={'pita' + i} p={[0, y, 0.46]} s={[0.92, 0.08, 0.045]} c="#2c1c12" />)}
    <Cyl p={[side ? -0.6 : 0.6, 0.4, 0.16]} rt={0.32} rb={0.29} h={0.8}
      map={kayuTex('tong-r32', '#86643f', '#5e4023', '#a87c4e')} />
    {[0.12, 0.68].map((y, i) =>
      <Cyl key={'tp' + i} p={[side ? -0.6 : 0.6, y, 0.16]} rt={0.335} h={0.075} c="#241610" />)}
  </group>)}
</group>);

function sceneAt(t: number, take: number): Shot {
  const a = TAKES[take], b = TAKES[take + 1], f = cl((t - a) / Math.max(0.01, b - a));
  switch (take) {
    case 0: { // hook: ECU selang putus -> tracking mundur kereta berhenti
      const putus = seg(f, [[0.06, 0], [0.16, 1], [1, 1]]);
      const tekan = seg(f, [[0.2, 0], [0.55, 1], [1, 1]]);
      const jalan = seg(f, [[0, 0], [0.62, 1]]); const putar = jalan * 9;
      const geser = jalan * 1.6;
      return {...lacak(f, [[0, [-0.9, 1.45, 3.3], [-1.7, 1.12, 0], 55], [0.45, [-1.9, 1.9, 6.6], [-0.4, 1.5, 0], 55],
          [1, [-3.0, 2.7, 10.8], [0.8, 1.7, 0], 55]]), cahaya: 'siang',
        people: [sam([0.15, 0, 2.8], {gaze: [0, 1.2, 0], ...peran(f, [[0, 'idle', 'neutral'], [0.16, 'bounce', 'surprised'], [0.6, 'present', 'happy']])})],
        node: <group><Langit jenis="siang" /><Tanah rumput /><JalurLatar z={-3.6} /><Rel /><Hamparan z={2.5} d={3.2} /><BidangTanah /><MassaTengah /><BayanganBentuk daftar={[[-2.5, 2.2, 4.2, 1.1], [3.5, 1.6, 3.4, 0.9]]} /><PagarRel z={2.15} /><Semak daftar={[[-3.4, 3.9, 1.35], [2.8, 4.2, 1.55], [5.2, 3.7, 1.15], [-6.2, 4.1, 1.2]]} /><TumpukanRel p={[8.1, 0, 2.85]} s={1.15} balik /><TumpukanRel p={[-8.4, 0, -2.8]} s={0.9} />
          <group position={[geser, 0, 0]}>
            <Loko p={[6.4, 0, 0]} putar={putar} tekan={tekan} t={t} />
            <Gerbong p={[0.9, 0, 0]} putar={putar} tekan={tekan} />
            <Gerbong p={[-4.3, 0, 0]} putar={putar} tekan={tekan} warna="#35655e" />
            <PermukaanDekatR52 mode="kereta01" />
            <Selang p={[-1.7, 1.15, 0.72]} putus={putus} t={t} />
            <Percikan p={[2.45, 0.45, 0.85]} kuat={tekan * (1 - jalan * 0.4)} t={t} />
          </group><PermukaanDekatR52 mode="tanah01" /></group>};
    }
    case 1: { // CU George kabin: kok bisa, terbalik
      return {...lacak(f, [[0, [0.8, 1.75, 3.4], [0, 1.4, 0], 52], [1, [0.35, 1.6, 2.5], [0, 1.32, 0], 52]]), cahaya: 'dalam',
        people: [george([0, 0, 0.4], {gaze: 'cam', ...peran(f, [[0, 'bounce', 'surprised'], [0.45, 'think', 'smirk'], [0.75, 'present', 'proud']])})],
        node: <group>
          <Box p={[0, 2.2, -1.5]} s={[9, 5.2, 0.3]} map={dindingTex('kabin-dalam', '#96683e', '#5e3a22', '#c08a52')} />
          <Box p={[-1.55, 2.65, -1.32]} s={[1.34, 1.54, 0.08]} c="#f8d98a" e={0.6} />
          <Box p={[1.65, 2.65, -1.32]} s={[1.34, 1.54, 0.08]} c="#bcd8f2" e={0.45} />
          <Box p={[0, -0.05, 1.5]} s={[10, 0.12, 7]} map={papanLantaiR73Tex('papan-kabin73')} />
          <Cyl p={[1.85, 0.85, -0.7]} rt={0.62} h={1.7} c="#33333d" />
          <Box p={[1.85, 0.62, -0.05]} s={[0.72, 0.72, 0.1]} c="#ff8a3a" e={0.9} />
          <Cyl p={[-1.8, 1.15, -0.5]} r={[0, 0, 0.5]} rt={0.07} h={1.5} c="#8a6a2e" />
          <Sph p={[-2.16, 1.82, -0.5]} rad={0.17} c="#a63d2a" e={0.15} />
          <Papan p={[-0.3, 2.72, -1.3]} teks="REM UDARA" s={0.43} />
          <MassaInterior z={-1.08} lebar={3.7} yBalok={3.62} /><RakPerkakas p={[-1.72, 0.42, -1.02]} /><Diagram p={[1.14, 1.95, -1.28]} s={0.66} /><PipaDinding y={3.62} z={-1.28} panjang={8} />
          {[-0.82, 0.92].map((x, i) => <group key={i}>
            <Cyl p={[x, 3.3, -0.4]} rt={0.035} h={0.75} c="#3a2c20" />
            <Sph p={[x, 2.86, -0.4]} rad={0.22} c="#ffd98a" e={0.85} />
            <Cyl p={[x, 3.1, -0.4]} rt={0.28} rb={0.39} h={0.24} c="#7a2e2e" /></group>)}
          <Box p={[-1.55, 2.65, -1.3]} s={[1.5, 1.7, 0.07]} c="#5e4023" />
          <Box p={[1.65, 2.65, -1.3]} s={[1.5, 1.7, 0.07]} c="#5e4023" />
          {[-1.55, 1.65].map((x, i) => <group key={i}>
            <Box p={[x, 2.65, -1.25]} s={[0.09, 1.54, 0.05]} c="#5e4023" />
            <Box p={[x, 2.65, -1.25]} s={[1.34, 0.09, 0.05]} c="#5e4023" /></group>)}
          <Box p={[0, 1.02, -1.32]} s={[9, 0.16, 0.08]} c="#5e4023" />
          {[-1.7, -0.85, 0.85, 1.7].map((x, i) =>
            <Box key={i} p={[x, 0.52, -1.32]} s={[0.72, 0.86, 0.07]} c="#7a5230" />)}
          <Box p={[1.55, 1.55, -1.15]} s={[1.5, 0.1, 0.5]} c="#5e4023" />
          <Cyl p={[1.2, 1.82, -1.15]} rt={0.16} h={0.45} c="#b08a3e" e={0.1} />
          <Box p={[1.75, 1.8, -1.15]} s={[0.42, 0.42, 0.42]} c="#35655e" />
          <Cyl p={[-1.65, 1.62, -1.1]} r={[0, 0, 0.4]} rt={0.06} h={0.85} c="#8a6a2e" />
          <Sph p={[-1.82, 2.0, -1.1]} rad={0.13} c="#a63d2a" />
          <Box p={[-1.42, 0.42, 0.55]} s={[0.95, 0.85, 0.85]} map={kayuTex('peti-fg', '#9a7448', '#64401f', '#b98a52')} />
          <Box p={[-1.32, 1.12, 0.5]} s={[0.7, 0.55, 0.65]} r={[0, 0.3, 0]} map={kayuTex('peti-fg2', '#8a653f', '#5e4023', '#a87c4e')} />
          <Cyl p={[1.52, 0.52, 0.6]} rt={0.42} rb={0.38} h={1.05} map={kayuTex('tong', '#7a5836', '#4e3520', '#9a7448')} />
          <group position={[1.68, 2.05, -1.25]}><mesh castShadow><torusGeometry args={[0.42, 0.11, 10, 32]} /><meshStandardMaterial color="#2c2c30" roughness={0.7} /></mesh>
            <mesh position={[0, 0, 0.08]}><torusGeometry args={[0.3, 0.09, 10, 28]} /><meshStandardMaterial color="#3a3a42" roughness={0.7} /></mesh></group>
          <group position={[-1.78, 3.3, -1.28]}><Cyl r={[Math.PI/2,0,0]} rt={0.34} h={0.09} c="#8a6a2e" />
            <mesh position={[0,0,0.06]}><circleGeometry args={[0.3, 32]} /><meshStandardMaterial map={dialTex()} roughness={0.6} /></mesh></group>
          {/* r27: sisa kosong/gelap interior t02 — karpet lantai berpola
              nada tengah terang + slat dinding + panel bawah terang */}
          <Box p={[0.15, 0.025, 1.35]} s={[3.1, 0.05, 3.6]} c="#6a7a68" e={0.1} />
          {[-1.52, -1.14, -0.76, -0.38, 0, 0.38, 0.76, 1.14, 1.52].map((x, i) =>
            <Box key={'karpet-slat' + i} p={[0.15 + x, 0.055, 1.35]} s={[0.27, 0.03, 3.6]} c={i % 2 ? '#8f7f66' : '#96876e'} e={0.1} />)}
          {/* r73: rel karpet melintang dicabut, tinggal papan memanjang */}
          {Array.from({length: 13}, (_, i) => -2.4 + i * 0.4).map((x, i) =>
            <Box key={'dinding-slat' + i} p={[x, 1.55, -1.34]} s={[0.13, 3.1, 0.05]} c={i % 2 ? '#7c5836' : '#d8ae78'} e={0.18} />)}
          {[-1.7, 0, 1.7].map((x, i) =>
            <Box key={'panel-bawah' + i} p={[x, 0.52, -1.24]} s={[1.35, 0.8, 0.06]} c={['#7a8474', '#a08c6e', '#96705c'][i]} e={0.14} />)}
          {/* r28: kosong t02 turun sisa — rak atas berisi toples, pipa
              vertikal + roda katup, rantai kait, peti bertumpuk kanan */}
          <Box p={[1.55, 3.28, -1.18]} s={[2.0, 0.1, 0.46]} c="#6a4c30" />
          {[-0.8, -0.45, -0.1, 0.28, 0.65].map((dx, i) =>
            <Cyl key={'toples' + i} p={[1.55 + dx, 3.55, -1.18]} rt={0.13} h={0.44} c={['#6aa894', '#d8b878', '#b97a5e', '#8aa8c0', '#c0a868'][i]} e={0.22} />)}
          <Box p={[-1.85, 3.32, -1.18]} s={[1.5, 0.1, 0.44]} c="#6a4c30" />
          {[-0.55, -0.2, 0.18, 0.52].map((dx, i) =>
            <Box key={'kotakatas' + i} p={[-1.85 + dx, 3.58, -1.18]} s={[0.3, 0.42, 0.38]} c={['#a87c5c', '#5c8a7e', '#c0a868', '#96755c'][i]} e={0.18} />)}
          {[-2.45, 2.5].map((x, i) => <group key={'pipa-vert' + i}>
            <Cyl p={[x, 1.9, -1.15]} rt={0.11} h={3.8} c="#8a6a42" e={0.14} />
            {[0.7, 1.7, 2.7, 3.5].map((y, k) =>
              <Cyl key={k} p={[x, y, -1.15]} rt={0.16} h={0.16} c="#6a4c30" />)}
            <group position={[x + (i ? -0.42 : 0.42), 2.15, -1.05]} rotation={[0, 0, i * 0.8]}>
              <mesh castShadow><torusGeometry args={[0.24, 0.055, 8, 24]} /><meshStandardMaterial color="#8a4a42" roughness={0.55} /></mesh>
              <Box s={[0.46, 0.07, 0.05]} c="#8a4a42" /><Box s={[0.07, 0.46, 0.05]} c="#8a4a42" /></group></group>)}
          {[-1.15, 1.25].map((x, i) => <group key={'rantai' + i}>
            {Array.from({length: 7}, (_, k) =>
              <Cyl key={k} p={[x, 3.55 - k * 0.21, -0.95]} r={[Math.PI / 2, 0, k % 2 ? 0.5 : -0.5]} rt={0.075} h={0.05} c="#7a7a86" />)}
            <Cyl p={[x, 1.95, -0.95]} r={[0, 0, 0.5]} rt={0.05} h={0.42} c="#5a5a66" /></group>)}
          <Box p={[2.05, 0.45, 0.35]} s={[0.85, 0.9, 0.8]} map={kayuTex('peti-t02a', '#a87c50', '#6e4a2c', '#c49a68')} />
          <Box p={[1.95, 1.22, 0.3]} s={[0.68, 0.62, 0.66]} r={[0, -0.25, 0]} map={kayuTex('peti-t02b', '#96704a', '#64401f', '#b98a5c')} />
          <Cyl p={[-2.2, 0.5, 0.45]} rt={0.4} rb={0.36} h={1.0} map={kayuTex('tong-t02', '#8a6844', '#5c3e24', '#a87c52')} />
          <Cyl p={[-2.2, 1.28, 0.45]} rt={0.3} rb={0.27} h={0.55} map={kayuTex('tong-t02b', '#7c5c3c', '#52381e', '#9a7448')} />
          <DetailInteriorR32 /><InteriorR72 mode="kabin02" />
        </group>};
    }
    case 2: { // atap gerbong: Sam berlari memutar roda rem
      const lari = seg(f, [[0.05, 0], [0.5, 1]]); const xSam = lerp(-2.35, 1.55, lari);
      const putarRoda = seg(f, [[0.55, 0], [1, 7.5]]);
      const tekan = seg(f, [[0.6, 0], [1, 0.85]]);
      return {...lacak(f, [[0, [-3.24, 4.3, 4.7], [-1.85, 4.04, 0], 53.5], [0.55, [-0.06, 4.1, 4.18], [1.0, 4.07, 0], 53.5],
          [1, [0.93, 3.95, 3.58], [1.78, 4.07, 0], 53.5]]), cahaya: 'siang',
        people: [sam([xSam, 3.18, 0.3], {view: 'side', dir: 1, pace: 2.6,
            gripPts: f > 0.52 ? {l: [1.9, 3.95, 0.25], r: [2.25, 3.6, 0.25]} : undefined,
            ...peran(f, [[0, 'walk', 'angry'], [0.52, 'pull', 'angry'], [0.85, 'pull', 'tired']])})],
        node: <group><Langit jenis="siang" /><Tanah rumput /><JalurLatar z={-3.8} /><Rel /><Hamparan z={2.7} d={3.0} /><BidangTanah /><MassaTengah />
          <Kabel dari={[-4.4, 5.5, -6]} ke={[5.2, 5.3, -6.4]} /><Kabel dari={[5.2, 5.3, -6.4]} ke={[10.5, 4.7, -8]} />
          <Kabel dari={[-4.4, 5.0, -6]} ke={[5.2, 4.85, -6.4]} />
          <Pohon x={-9.5} z={-5.2} s={1.1} /><Pohon x={9.8} z={-4.8} s={0.95} /><Semak daftar={[[-5.8, -2.6, 1.2], [6.2, -2.7, 1.1]]} />
          <MenaraAir p={[-6.2, 0, -9]} s={1.15} /><BangunanJauh p={[6.8, 0, -10]} w={5.2} h={3.6} />
          <BangunanJauh p={[-1.8, 0, -12]} w={4.6} h={3.1} c="#a87c5e" />
          <TiangTelegraf x={-4.4} z={-6} s={0.95} /><TiangTelegraf x={5.2} z={-6.4} s={0.9} /><TiangTelegraf x={10.5} z={-8} s={0.8} />
          <Gerbong p={[0, 0, 0]} putar={f * 6} tekan={tekan} atapRoda={putarRoda} detail />
          <Gerbong p={[-5.2, 0, 0]} putar={f * 6} tekan={tekan * 0.4} warna="#35655e" atapRoda={putarRoda * 0.3} detail />
          <Gerbong p={[5.2, 0, 0]} putar={f * 6} warna="#7a5a2e" detail />
          <SiluetAtap /><DetailGeometriAtapR32 /><DetailAtapR33 /><KontrasSubjekR34 /><DetailMukaR33 p={[0, 0, 0]} /><DetailMukaR33 p={[-5.2, 0, 0]} /><DetailMukaR33 p={[5.2, 0, 0]} /><SiluetMassa p={[-3.05, 0, -3.0]} s={1.5} /><SiluetMassa p={[3.55, 0, -3.0]} s={1.54} balik /><MassaRapatTerang p={[-3.85, 2.92, -0.9]} s={1.12} /><MassaRapatTerang p={[4.1, 2.92, -0.9]} s={1.12} balik /><mesh position={[0, 4.4, -8]}><planeGeometry args={[30, 16.9]} /><meshBasicMaterial color="#203c66" transparent opacity={0.34} /></mesh><MassaSetR37 p={[0.2, 1.02, -5.6]} lebar={10.6} skala={1.22} /><SapuanSubjekR37 /><BahanSubjekR39 /><MassaPengisiR42 atap /><DetailTintaR43 atap /><BahanPainterlyR44 /><BidangPainterlyR89 /><BidangPainterlyR94 /><StrukturBingkaiR96 />{/* r121 DetailTepiR120 dicabut: bidang rata kosong */}<MassaAtasR46 /><SiluetSubjekR60 /><SiluetZonaR61 /><SiluetHorizonR62 /><BidangTerlihatR76 /><SubjekBesarR87 mode="t03" /><SubjekBesarR103 mode="t03" /><DetailTengahR110 mode="t03" /><SubjekAtasR104 /><DetailTangkiR114 /><DetailLerengR115 /><SubjekBesarR130 mode="t03" /><BidangBawahR138 mode="t03" /><BidangDatarR153 mode="t03" /><BidangDatarR160 /><BidangDatarR161 /><ambientLight intensity={0.30} /><directionalLight position={[-4, 7, 9]} intensity={0.55} color="#ffe8c8" /><Percikan p={[2.45, 0.45, 0.85]} kuat={tekan * 0.8} t={t} />
        </group>};
    }
    case 3: { // 1869: George tarik tuas, semua gerbong mengerem
      const tuas = seg(f, [[0.42, 0], [0.58, 1]]);
      const tekan = seg(f, [[0.58, 0], [0.8, 1]]);
      return {...lacak(f, [[0, [-2.9, 2.5, 5.4], [-1.2, 1.95, 0], 55], [0.55, [-2.5, 2.8, 7.6], [-0.25, 1.85, 0], 55],
          [1, [-1.8, 3.1, 9.5], [0.25, 1.85, 0], 55]]), cahaya: 'siang',
        people: [george([-1.7, 0.95, 1.95], {gaze: [2, 1.5, 0],
            gripPts: {r: [-1.27, 2.05 - tuas * 0.45, 1.95]},
            ...peran(f, [[0, 'present', 'proud'], [0.42, 'pull', 'angry'], [0.75, 'present', 'grin']])})],
        node: <group><Langit jenis="siang" /><Tanah rumput /><JalurLatar z={-3.7} /><Rel /><Hamparan z={2.6} d={3.6} /><BidangTanah /><MassaTengah /><PetiTong p={[3.05, 0, 3.35]} s={1.18} /><SinyalRel p={[-4.85, 0, 2.15]} s={0.88} /><PagarDepan z={4.7} xs={[-4.4, 4.4]} />
          <BayanganBentuk daftar={[[-3.5, 2.4, 4.6, 1.2], [3.2, 1.9, 3.8, 1.0], [0.2, 4.6, 5.2, 1.3], [1.2, 1.05, 5.6, 0.95], [-4.6, 1.05, 4.4, 0.9], [-1.7, 2.25, 1.15, 0.42]]} op={0.27} />
          <BayangPanjang daftar={[[-2.6, 3.55, 6.4, 0.62, 0.42], [3.1, 3.15, 5.6, 0.55, 0.42], [0.1, 5.05, 7.4, 0.7, 0.38]]} />
          <DeretSemak z={-2.95} dari={-9} sampai={9} />
          <SinyalRel p={[7.1, 0, -2.55]} s={0.92} balik />
          <Kabel dari={[-6.4, 5.6, -4.6]} ke={[7.8, 5.4, -5.0]} /><Kabel dari={[-6.4, 5.1, -4.6]} ke={[7.8, 4.9, -5.0]} />
          <Pohon x={-9.8} z={-3.4} s={1.05} /><Pohon x={10.6} z={-3.2} s={0.9} />
          <Semak daftar={[[-6.8, -2.5, 1.25], [6.9, -2.6, 1.15], [-1.5, -2.8, 0.95]]} />
          <PagarRel z={2.45} /><Semak daftar={[[-3.2, 4.2, 1.5], [3.6, 4.4, 1.35], [6.4, 4.0, 1.15]]} />
          <BangunanJauh p={[-8.8, 0, -9]} w={5.6} h={4.0} /><MenaraAir p={[10.5, 0, -9.5]} s={1.3} />
          <BangunanJauh p={[3.4, 0, -11.5]} w={4.6} h={3.2} c="#a87c5e" />
          <TiangTelegraf x={-6.4} z={-4.6} /><TiangTelegraf x={7.8} z={-5.0} s={0.94} />
          <Pohon x={-12} z={-6} s={1.35} /><Pohon x={13} z={-6.5} s={1.2} />
          <PetiTong p={[-3.9, 0, 3.7]} s={1.05} /><PetiTong p={[4.25, 0, 4.1]} s={1.3} /><SiluetMassa p={[-4.15, 0, 2.9]} s={1.14} /><SiluetMassa p={[4.45, 0, 3.1]} s={1.22} balik /><SiluetMassa p={[4.9, 0, -2.7]} s={1.25} balik /><MassaRapatTerang p={[-3.55, 0, -2.65]} s={1.15} /><MassaRapatTerang p={[4.0, 0, -2.65]} s={1.15} balik /><MassaRapatTerang p={[-3.45, 0, 3.45]} s={0.92} /><MassaRapatTerang p={[3.75, 0, 3.55]} s={0.92} balik />
          <TumpukanRel p={[-6.9, 0, 2.75]} s={1.1} /><TumpukanRel p={[7.6, 0, 2.95]} s={1.2} balik />
          <TumpukanRel p={[0.4, 0, -2.85]} s={0.9} />
          <Semak daftar={[[-3.9, -2.75, 1.05], [4.6, -2.8, 1.0], [8.9, 3.4, 1.25], [-9.2, 3.3, 1.2]]} />
          <Loko p={[1.2, 0, 0]} putar={seg(f, [[0, 0], [0.85, 5]])} tekan={tekan} t={t} />
          <Gerbong p={[-4.6, 0, 0]} putar={seg(f, [[0, 0], [0.85, 5]])} tekan={tekan} />
          <Gerbong p={[-9.8, 0, 0]} putar={seg(f, [[0, 0], [0.85, 5]])} tekan={tekan} warna="#35655e" />
          <PermukaanDekatR50 /><SiluetBidangR57 /><StrukturR66 mode="t04" /><BoilerBajaR67 /><BidangPainterlyR74 mode="t04" /><BidangTerlihatR77 mode="t04" /><SubjekBesarR131 mode="t04" />
          <Selang p={[-2.0, 1.15, 0.72]} putus={0} t={t} />
          <group name="tuas" position={[-1.27, 1.42, 1.95]} rotation={[0, 0, lerp(0.45, -0.5, tuas)]}>
            <Cyl p={[0, 0.55, 0]} rt={0.06} h={1.25} c="#8a6a2e" />
            <Sph p={[0, 1.22, 0]} rad={0.16} c="#a63d2a" e={0.15} /></group>
          <Papan p={[-1.15, 4.45, -2.4]} teks="1869" s={1.05} />
          <Percikan p={[-3.05, 0.45, 0.85]} kuat={tekan} t={t} />
        </group>};
    }
    case 4: { // ECU kampas: udara mendorong kampas ke roda (cacat)
      const tekan = seg(f, [[0.25, 0], [0.55, 1], [0.85, 1], [1, 0.4]]);
      return {...lacak(f, [[0, [1.9, 1.35, 5.6], [-0.2, 0.9, 0], 52], [1, [1.3, 1.15, 4.6], [-0.1, 0.85, 0], 52]]), cahaya: 'siang',
        people: [george([-0.34, 0, 1.6], {gaze: [0.6, 0.6, 0], ...peran(f, [[0, 'point', 'worried'], [0.6, 'point', 'angry']])})],
        node: <group><Langit jenis="siang" /><Tanah /><Rel /><BidangTanah /><MassaTengah z={-2.65} /><PetiTong p={[3.95, 0, 3.15]} s={0.95} /><SinyalRel p={[-4.05, 0, 2.6]} s={0.8} />
          <Gerbong p={[-0.6, 0, -0.4]} putar={seg(f, [[0, 0], [0.8, 4]])} tekan={tekan} />
          <Cyl p={[1.35, 0.85, 0.75]} r={[0, 0, Math.PI / 2]} rt={0.3} h={1.25} c="#6a6a74" />
          <Cyl p={[0.62, 0.85, 0.75]} r={[0, 0, Math.PI / 2]} rt={0.09} h={0.7} c="#c9c9d2" />
          <Sembur p={[2.05, 0.85, 0.75]} arah={-1} kuat={denyut(f, 0.2, 0.6, 0.08)} t={t} />
          <Percikan p={[0.95, 0.42, 0.85]} kuat={tekan} t={t} n={22} /><PermukaanDekatR54 mode="kampas05" />
        </group>};
    }
    case 5: { // gerbong terlepas: rem ikut hilang, meluncur
      const lepas = seg(f, [[0.3, 0], [1, 1]]);
      const xG = lerp(-4.3, -8.6, lepas * lepas);
      return {...lacak(f, [[0, [-0.35, 2.0, 6.7], [-1.05, 1.65, 0], 55], [1, [-2.35, 3.65, 8.9], [-2.15, 1.65, 0], 55]]), cahaya: 'senja',
        people: [sam([-1.9, 0, 3.45], {gaze: [-5, 1.5, 0], sweat: true, ...peran(f, [[0, 'idle', 'neutral'], [0.3, 'bounce', 'surprised'], [0.7, 'slump', 'worried']])}),
          george([-0.92, 0, 3.4], {gaze: [-5, 1.5, 0], ...peran(f, [[0, 'idle', 'neutral'], [0.35, 'point', 'angry']])}),
          {who: 'youngman', p: [-0.38, 0, 2.5] as V3, view: 'front' as const, seed: 47, gaze: [-5, 1.5, 0] as V3,
            ...peran(f, [[0, 'idle', 'neutral'], [0.35, 'bounce', 'surprised'], [0.75, 'point', 'worried']])}],
        node: <group><Langit jenis="senja" /><Tanah rumput /><JalurLatar z={-3.7} /><Rel /><Hamparan z={2.6} d={3.4} /><BidangTanah senja /><MassaTengah senja /><BangunanJauh p={[5.7, 0, -8.8]} w={5.0} h={3.5} c="#a8707e" atap="#5e3a44" /><MenaraAir p={[-7.3, 0, -9.2]} s={1.1} /><PetiTong p={[-5.1, 0, 3.25]} s={1.2} /><PagarDepan z={4.9} xs={[-4.9, 4.9]} /><BayanganBentuk daftar={[[-2.8, 2.3, 4.4, 1.1], [3.0, 1.8, 3.6, 0.95], [-4.9, 1.05, 4.5, 0.9], [-1.05, 3.85, 2.5, 0.62]]} op={0.3} />
          <BayangPanjang daftar={[[-2.2, 4.35, 6.8, 0.5, 0.46], [2.8, 3.5, 5.4, 0.44, 0.46], [-4.4, 2.9, 5.8, 0.46, 0.42]]} op={0.24} />
          <DeretSemak z={-2.9} dari={-8.5} sampai={8.5} c="#354a2a" />
          <SinyalRel p={[0.38, 0, 2.6]} s={0.96} /><TiangTelegraf x={-7.6} z={-4.8} /><TiangTelegraf x={8.6} z={-5.2} s={0.94} /><Kabel dari={[-7.6, 5.6, -4.8]} ke={[8.6, 5.4, -5.2]} /><Pohon x={-10.5} z={-4.2} s={1.15} /><Semak daftar={[[-4.2, 3.6, 1.3], [3.4, 3.9, 1.2]]} />
          <PagarRel z={2.35} /><TumpukanRel p={[-7.4, 0, 2.8]} s={1.15} /><PetiTong p={[6.3, 0, 3.7]} s={1.25} />
          <BangunanJauh p={[9.8, 0, -9.5]} w={5.0} h={3.6} c="#a8707e" atap="#5e3a44" /><MenaraAir p={[-11.5, 0, -10]} s={1.2} />
          <Semak daftar={[[-5.6, -2.7, 1.1], [5.4, -2.75, 1.05], [0.6, 4.5, 1.15]]} />
          <Loko p={[5.2, 0, 0]} putar={f * 3} tekan={seg(f, [[0.35, 0], [0.7, 1]])} t={t} />
          <Gerbong p={[xG, 0, 0]} putar={f * 14} tekan={0} warna="#35655e" />
          <group position={[xG, 0, 0]}><PermukaanDekatR52 mode="gerbong06" /></group>
          <PermukaanDekatR52 mode="tanah06" />
          <Selang p={[-1.9 - lepas * 1.4, 1.15, 0.72]} putus={seg(f, [[0.28, 0], [0.42, 1]])} t={t} />
        </group>};
    }
    case 6: { // bengkel 1872: George membalik logika
      const balik = seg(f, [[0.35, 0], [0.65, 1]]);
      return {...lacak(f, [[0, [-1.6, 2.3, 6.4], [0.15, 1.8, 0], 55], [1, [1.4, 2.1, 6.1], [0.25, 1.75, 0], 55]]), cahaya: 'dalam',
        people: [george([-0.8, 0, 1.45], {gaze: [1.2, 1.6, 0],
            gripPts: {r: [0.15, 1.75, 0.75]},
            ...peran(f, [[0, 'think', 'smirk'], [0.35, 'pull', 'angry'], [0.7, 'eureka', 'grin']])}),
          sam([1.5, 0, 1.35], {gaze: [0.4, 1.6, 0], ...peran(f, [[0, 'idle', 'worried'], [0.7, 'bounce', 'surprised']])})],
        node: <group>
          <Box p={[0, 2.6, -1.9]} s={[13, 6.4, 0.3]} map={dindingTex('bengkel', '#a06c3e', '#64401f', '#c89458')} />
          <Box p={[0, -0.05, 2]} s={[14, 0.12, 9]} map={papanLantaiR73Tex('papan-bengkel73')} />
          <Box p={[-3.6, 3.3, -1.72]} s={[2.0, 2.2, 0.08]} c="#f8d98a" e={0.55} />
          <Papan p={[1.15, 4.05, -1.7]} teks="1872" sub="REM OTOMATIS" s={1.15} />
          <MassaInterior z={-1.5} lebar={5.4} yBalok={4.62} /><RakPerkakas p={[2.75, 0.42, -1.45]} balik /><Diagram p={[-2.85, 2.45, -1.68]} s={0.9} />
          <Box p={[0.45, 0.55, 0.4]} s={[3.4, 0.22, 1.5]} map={kayuTex('meja', '#8a653f', '#5e4023', '#a87c4e')} />
          {[-1.05, 1.95].map((x, i) => <Box key={i} p={[x, 0.27, 0.4]} s={[0.22, 0.55, 1.3]} c="#5e4023" />)}
          <group name="rakitan" position={[0.45, 1.55, 0.4]} rotation={[0, 0, lerp(0, Math.PI, balik)]}>
            <Cyl p={[-0.75, 0, 0]} r={[0, 0, Math.PI / 2]} rt={0.34} h={1.5} c="#b08a3e" e={0.1} />
            <Box p={[0.35, 0, 0]} s={[0.55, 0.55, 0.55]} c="#8a6a2e" e={0.08} />
            <Cyl p={[1.05, 0, 0]} r={[0, 0, Math.PI / 2]} rt={0.27} h={0.95} c="#6a6a74" />
            <Cyl p={[0, 0.48, 0]} r={[0, 0, Math.PI / 2]} rt={0.08} h={2.9} c="#4a4a54" />
          </group>
          <Box p={[0, 1.02, -1.72]} s={[13, 0.16, 0.08]} c="#5e4023" />
          {[-2.6, -1.3, 0, 1.3, 2.6].map((x, i) =>
            <Box key={i} p={[x, 0.52, -1.72]} s={[1.05, 0.86, 0.07]} c="#7a5230" />)}
          {[-1.5, 0.2, 1.9].map((x, i) => <group key={i}>
            <Cyl p={[x, 4.3, -0.5]} rt={0.035} h={0.8} c="#3a2c20" />
            <Sph p={[x, 3.85, -0.5]} rad={0.23} c="#ffd98a" e={0.85} />
            <Cyl p={[x, 4.1, -0.5]} rt={0.29} rb={0.4} h={0.25} c="#7a2e2e" /></group>)}
          <Box p={[-2.9, 2.6, -1.7]} s={[1.7, 1.9, 0.08]} c="#f8d98a" e={0.5} />
          <Box p={[-2.9, 2.6, -1.64]} s={[0.09, 1.9, 0.05]} c="#5e4023" />
          <Box p={[-2.9, 2.6, -1.64]} s={[1.7, 0.09, 0.05]} c="#5e4023" />
          <Cyl p={[-3.4, 0.9, 0.2]} rt={0.5} h={1.8} c="#7a2e2e" />
          <Cyl p={[3.7, 0.75, 0.1]} r={[0, 0, Math.PI / 2]} rt={0.42} h={1.7} c="#35655e" /><InteriorR72 mode="bengkel07" />
        </group>};
    }
    case 7: { // bawah gerbong: tangki tiap gerbong, dolly rendah
      return {...lacak(f, [[0, [-5.2, 0.95, 4.8], [-2.4, 0.85, 0], 55], [1, [3.4, 1.05, 4.4], [4.8, 0.9, 0], 55]]), cahaya: 'siang',
        people: [sam([5.7, 0, 1.7], {gaze: [0, 0.6, 0], ...peran(f, [[0, 'point', 'proud']])})],
        node: <group><Langit jenis="siang" /><Tanah /><Rel /><BidangTanah /><MassaTengah z={-2.7} /><PetiTong p={[-6.4, 0, 2.7]} s={1.1} /><SinyalRel p={[7.6, 0, 2.4]} s={0.85} balik />
          <Gerbong p={[-3.4, 0.35, -0.5]} tekan={0} />
          <Gerbong p={[1.8, 0.35, -0.5]} tekan={0} warna="#35655e" />
          <Gerbong p={[7.0, 0.35, -0.5]} tekan={0} warna="#7a5a2e" />
          {[-3.8, 1.4, 6.6].map((x, i) => <Sph key={i} p={[x, 0.82, 0.35]} rad={0.13} c="#ffd98a" e={0.5 + 0.3 * Math.sin(t * 4 + i * 2)} op={0.85} />)}
          <PermukaanDekatR53 mode="tangki08" />
        </group>};
    }
    case 8: { // pipa penuh tekanan menahan kampas lepas, roda berputar bebas
      return {...lacak(f, [[0, [2.0, 1.45, 5.8], [-0.3, 0.95, 0], 52], [1, [1.2, 1.25, 4.8], [-0.15, 0.9, 0], 52]]), cahaya: 'siang',
        people: [george([-0.36, 0, 1.6], {gaze: [0.7, 0.7, 0], ...peran(f, [[0, 'present', 'proud']])})],
        node: <group><Langit jenis="siang" /><Tanah /><Rel /><Hamparan z={2.4} d={4.2} /><BidangTanah /><MassaTengah z={-2.65} /><PetiTong p={[4.0, 0, 3.2]} s={0.95} /><SinyalRel p={[-4.1, 0, 2.65]} s={0.8} /><PagarDepan z={4.9} xs={[-4.4, 4.4]} /><BayanganBentuk daftar={[[-0.6, 2.0, 4.0, 1.0]]} op={0.18} /><Semak daftar={[[3.4, 3.2, 0.95], [-3.8, 3.3, 0.9]]} />
          <Gerbong p={[-0.5, 0, -0.5]} putar={t * 5.5} tekan={0} />
          <Cyl p={[0.9, 1.35, 0.55]} r={[0, 0, Math.PI / 2]} rt={0.12} h={3.6} c="#3a5a72" e={0.22} />
          {[0, 1, 2, 3].map(i => { const x = -0.7 + ((t * 0.9 + i * 0.25) % 1) * 3.2;
            return <Sph key={i} p={[x, 1.35, 0.55]} rad={0.13} c="#bfe0ff" e={0.7} op={0.9} />; })}
          <Box p={[1.65, 0.57, 0.35]} s={[0.24, 0.85, 0.36]} r={[0, 0, -0.18]} c="#5a4632" /><PermukaanDekatR54 mode="pipa09" />
        </group>};
    }
    case 9: { // kabin: masinis membuang udara, manometer turun
      const buang = seg(f, [[0.45, 0], [0.7, 1]]);
      const jarum = lerp(-0.9, 0.75, buang);
      return {...lacak(f, [[0, [1.2, 1.95, 4.5], [0.05, 1.55, 0], 52], [1, [0.55, 1.75, 3.5], [0.05, 1.5, 0], 52]]), cahaya: 'dalam',
        people: [george([-0.38, 0, 0.85], {gaze: [1.0, 1.9, 0],
            gripPts: {r: [0.52, 1.72 - buang * 0.4, 0.75]},
            ...peran(f, [[0, 'idle', 'neutral'], [0.45, 'pull', 'angry'], [0.8, 'present', 'smirk']])})],
        node: <group>
          <Box p={[0, 2.3, -1.6]} s={[10, 5.6, 0.3]} map={dindingTex('kabin2', '#96683e', '#5e3a22', '#c08a52')} />
          <Box p={[2.9, 3.0, -1.42]} s={[2.1, 1.9, 0.08]} c="#bcd8f2" e={0.5} />
          <Box p={[0, -0.05, 1.8]} s={[11, 0.12, 8]} map={papanLantaiR73Tex('papan-kabin2-73')} />
          <group position={[0.98, 2.35, -0.6]}>
            <Cyl r={[Math.PI / 2, 0, 0]} rt={0.58} h={0.16} c="#8a6a2e" e={0.1} />
            <mesh position={[0, 0, 0.09]}><circleGeometry args={[0.52, 40]} /><meshStandardMaterial map={dialTex()} roughness={0.6} /></mesh>
            <group position={[0, 0, 0.14]} rotation={[0, 0, jarum]}>
              <Box p={[0, 0.2, 0]} s={[0.07, 0.46, 0.03]} c="#a63d2a" e={0.2} /></group>
            <Sph p={[0, 0, 0.16]} rad={0.09} c="#3a2c20" />
          </group>
          <group name="tuas" position={[0.52, 1.05, 0.75]} rotation={[0, 0, lerp(0.42, -0.45, buang)]}>
            <Cyl p={[0, 0.6, 0]} rt={0.07} h={1.35} c="#8a6a2e" />
            <Sph p={[0, 1.32, 0]} rad={0.18} c="#a63d2a" e={0.15} /></group>
          <Box p={[0.52, 0.45, 0.75]} s={[0.7, 0.9, 0.7]} c="#4a4a54" />
          <Sembur p={[0.92, 0.75, 0.75]} arah={1} kuat={denyut(f, 0.45, 0.95, 0.06)} t={t} />
          <MassaInterior z={-1.22} lebar={4.1} yBalok={3.98} /><RakPerkakas p={[-2.15, 0.42, -1.15]} /><Diagram p={[1.62, 2.3, -1.38]} s={0.85} /><PipaDinding y={4.3} z={-1.38} panjang={9} />
          <Box p={[-0.55, 3.05, -1.34]} s={[1.9, 0.1, 0.42]} c="#6e4e2e" />
          <Cyl p={[-1.15, 3.32, -1.34]} rt={0.17} h={0.45} c="#35655e" e={0.1} />
          <Cyl p={[-0.62, 3.28, -1.34]} rt={0.14} h={0.38} c="#b08a3e" e={0.12} />
          <Box p={[-0.08, 3.3, -1.34]} s={[0.42, 0.42, 0.38]} c="#7a2e2e" />
          <group position={[-0.75, 2.15, -1.3]}><mesh castShadow><torusGeometry args={[0.4, 0.11, 10, 32]} /><meshStandardMaterial color="#3a3a42" roughness={0.7} /></mesh>
            <mesh position={[0, 0, 0.08]}><torusGeometry args={[0.28, 0.09, 10, 28]} /><meshStandardMaterial color="#4a4a54" roughness={0.7} /></mesh></group>
          <Box p={[0, 1.02, -1.42]} s={[10, 0.16, 0.08]} c="#5e4023" />
          {[-1.9, -0.95, 0, 0.95, 1.9].map((x, i) =>
            <Box key={i} p={[x, 0.52, -1.42]} s={[0.8, 0.86, 0.07]} c="#7a5230" />)}
          {[-0.9, 0.9].map((x, i) => <group key={i}>
            <Cyl p={[x, 3.9, -0.5]} rt={0.035} h={0.75} c="#3a2c20" />
            <Sph p={[x, 3.48, -0.5]} rad={0.22} c="#ffd98a" e={0.85} />
            <Cyl p={[x, 3.72, -0.5]} rt={0.28} rb={0.39} h={0.24} c="#7a2e2e" /></group>)}
          <Cyl p={[-2.6, 0.95, -0.6]} rt={0.68} h={1.9} c="#33333d" />
          <Box p={[-2.6, 0.7, 0.1]} s={[0.8, 0.8, 0.1]} c="#ff8a3a" e={0.9} />
          <Box p={[1.62, 0.45, 0.75]} s={[1.0, 0.9, 0.9]} map={kayuTex('peti-fg3', '#9a7448', '#64401f', '#b98a52')} />
          <Cyl p={[-1.58, 0.5, 0.85]} rt={0.4} rb={0.36} h={1.0} map={kayuTex('tong2', '#7a5836', '#4e3520', '#9a7448')} />
          <group position={[-1.95, 2.65, -1.32]}><mesh castShadow><torusGeometry args={[0.45, 0.12, 10, 32]} /><meshStandardMaterial color="#2c2c30" roughness={0.7} /></mesh>
            <mesh position={[0, 0, 0.08]}><torusGeometry args={[0.32, 0.1, 10, 28]} /><meshStandardMaterial color="#3a3a42" roughness={0.7} /></mesh></group>
          <Box p={[1.95, 2.5, -1.35]} s={[1.15, 1.7, 0.08]} c="#6e4e2e" />
          {[-0.3, 0, 0.3].map((dx, i) => <group key={i} position={[1.95 + dx, 2.65, -1.26]} rotation={[0, 0, (i - 1) * 0.18]}>
            <Cyl p={[0, -0.25, 0]} rt={0.04} h={0.85} c="#8a653f" />
            <Box p={[0, 0.28, 0]} s={[0.26, 0.16, 0.1]} c="#4a4a54" /></group>)}
          {/* r27: sisa kosong/gelap interior t10 — karpet berpola +
              slat dinding terang + panel bawah nada tengah */}
          <Box p={[0.1, 0.025, 1.5]} s={[3.4, 0.05, 3.8]} c="#7a5a52" e={0.12} />
          {[-1.35, -0.68, 0, 0.68, 1.35].map((x, i) =>
            <Box key={'karpet10-slat' + i} p={[0.1 + x, 0.055, 1.5]} s={[0.24, 0.03, 3.8]} c={i % 2 ? '#97836a' : '#8f7f68'} e={0.1} />)}
          {/* r73: rel karpet melintang dicabut, tinggal papan memanjang */}
          {Array.from({length: 15}, (_, i) => -2.8 + i * 0.4).map((x, i) =>
            <Box key={'dinding10-slat' + i} p={[x, 1.7, -1.37]} s={[0.13, 3.4, 0.05]} c={i % 2 ? '#7c5836' : '#d8ae78'} e={0.18} />)}
          {[-1.9, 0, 1.9].map((x, i) =>
            <Box key={'panel10-bawah' + i} p={[x, 0.52, -1.34]} s={[1.5, 0.8, 0.06]} c={['#96705c', '#7a8474', '#a08c6e'][i]} e={0.14} />)}
          <Box p={[0.52, 0.45, 1.12]} s={[0.78, 0.92, 0.06]} c="#b98a5c" e={0.3} />
          {[-0.24, 0, 0.24].map((dx, i) =>
            <Box key={'alas-slat' + i} p={[0.52 + dx, 0.45, 1.16]} s={[0.09, 0.86, 0.04]} c="#3a2618" />)}
          <InteriorR72 mode="kabin10" />
        </group>};
    }
    case 10: { // makro katup triple bergeser
      const geser = seg(f, [[0.3, 0], [0.62, 1]]);
      return {...lacak(f, [[0, [-1.7, 1.75, 5.9], [-0.1, 1.25, 0], 52], [1, [-0.9, 1.55, 4.9], [0.1, 1.2, 0], 52]]), cahaya: 'siang',
        people: [george([-0.78, 0, 1.6], {gaze: [0.4, 1.1, 0], ...peran(f, [[0, 'point', 'neutral'], [0.62, 'bounce', 'surprised']])})],
        node: <group><Langit jenis="siang" /><Tanah /><Rel /><BidangTanah /><MassaTengah z={-2.9} /><PetiTong p={[4.1, 0, 3.15]} s={0.95} /><SinyalRel p={[-4.2, 0, 2.6]} s={0.8} />
          <Gerbong p={[0.4, 0.55, -1.3]} tekan={geser} />
          <Cyl p={[-1.55, 1.1, 0.35]} r={[0, 0, Math.PI / 2]} rt={0.46} h={2.3} c="#b08a3e" e={0.1} />
          <Box p={[0.15, 1.1, 0.35]} s={[0.85, 0.85, 0.85]} c="#8a6a2e" e={0.08} />
          <Cyl p={[0.15 + geser * 0.34, 1.1, 0.82]} r={[Math.PI / 2, 0, 0]} rt={0.2} h={0.3} c="#d8b060" e={0.25} />
          <Cyl p={[1.45, 1.1, 0.35]} r={[0, 0, Math.PI / 2]} rt={0.38} h={1.7} c="#6a6a74" />
          <Cyl p={[0, 1.85, 0.35]} r={[0, 0, Math.PI / 2]} rt={0.11} h={5.4} c="#4a7ab5" e={0.3} />
          {[0, 1, 2].map(i => { const x = -1.4 + ((t * 1.1 + i * 0.33) % 1) * 2.9;
            return <Sph key={i} p={[x, 1.1, 0.35]} rad={0.16} c="#ffe9a8" e={0.8} op={0.95} />; })}
          <Sembur p={[2.45, 1.85, 0.35]} arah={1} kuat={denyut(f, 0.28, 0.75, 0.06) * 0.7} t={t} /><PermukaanDekatR54 mode="katup11" />
        </group>};
    }
    case 11: { // ECU silinder: piston mendorong kampas menekan roda
      const tekan = seg(f, [[0.35, 0], [0.68, 1]]);
      return {...lacak(f, [[0, [2.1, 1.45, 6.0], [-0.25, 0.95, 0], 52], [1, [1.4, 1.2, 4.9], [-0.05, 0.9, 0], 52]]), cahaya: 'siang',
        people: [sam([-0.38, 0, 1.6], {gaze: [0.8, 0.7, 0], ...peran(f, [[0, 'point', 'worried'], [0.68, 'cheer', 'happy']])})],
        node: <group><Langit jenis="siang" /><Tanah /><Rel /><BidangTanah /><MassaTengah z={-2.65} /><PetiTong p={[4.0, 0, 3.2]} s={0.95} /><SinyalRel p={[-4.1, 0, 2.65]} s={0.8} />
          <Gerbong p={[-0.5, 0, -0.5]} putar={seg(f, [[0, 0], [0.85, 4.5]])} tekan={tekan} />
          <Cyl p={[1.75, 0.95, 0.7]} r={[0, 0, Math.PI / 2]} rt={0.36} h={1.5} c="#6a6a74" />
          <Cyl p={[0.95 - tekan * 0.28, 0.95, 0.7]} r={[0, 0, Math.PI / 2]} rt={0.1} h={0.85} c="#d8d8e2" e={0.15} />
          <Percikan p={[0.95, 0.42, 0.85]} kuat={tekan} t={t} n={26} />
          {[0, 1, 2].map(i => { const x = 2.3 - ((t * 1.3 + i * 0.33) % 1) * 1.5;
            return <Sph key={i} p={[x, 0.95, 0.7]} rad={0.15} c="#ffe9a8" e={0.8} op={0.95} />; })}<PermukaanDekatR54 mode="silinder12" />
        </group>};
    }
    case 12: { // wide senja stasiun: selang putus, semua mengerem, penumpang bereaksi
      const putus = seg(f, [[0.22, 0], [0.34, 1]]);
      const tekan = seg(f, [[0.36, 0], [0.68, 1]]);
      const jalan = seg(f, [[0, 0], [0.72, 1]]);
      const kaget = denyut(f, 0.3, 0.75, 0.05);
      // r145: langit t13 bidang biru sisa lewat kamera look naik
      // +0,55 (~6% frame; simulasi geser piksel r144: langit
      // 16,4->~20, sat->36,8, terang/gelap tetap; grade terbukti
      // tidak bisa menaikkan langit, maks 16,5). Grade tidak disentuh.
      // r148: langit t13 sisa lewat kamera look +0,40 lagi (simulasi
      // geser piksel still r147: +5% langit 19,7->22,7 kosong
      // 47,4->49,2 gelap 15,0->15,5; kontras tahap dua t03/t15
      // terbukti gelap meledak 9,5->13,1). Kosong diimbangi
      // BidangDatarR148 detail nada tengah peron/papan (pola r146
      // kosong -1,3). Grade tidak disentuh.
      return {...lacak(f, [[0, [-1.2, 2.0, 7.0], [0.3, 2.75, 0], 55], [1, [-2.0, 3.1, 9.4], [0.6, 2.8, 0], 55]]), cahaya: 'siang', // r135: fog/bg siang biru, langit t13 sisa
        people: [george([1.5, 0.56, 3.95], {gaze: [-1, 1.4, 0], ...peran(f, [[0, 'idle', 'neutral'], [0.34, 'present', 'proud']])}),
          ...Kerumunan(t, [['banker', -2.15, 4.2, 5], ['mary', -1.15, 4.55, 6], ['youngman', 0.95, 4.4, 7],
            ['woman', 2.85, 4.05, 8], ['shopper', -3.05, 3.95, 10], ['preacher', -0.1, 4.7, 9]], kaget)],
        // r134: langit t13 bidang biru besar (Langit siang, cahaya
        // senja dipertahankan) -- langit r133 11,5 vs acuan
        // gajah-kerumunan 26,3; bidang tengah-bawah/aksi tidak disentuh.
        node: <group><Langit jenis="siang" /><Tanah /><JalurLatar z={-3.8} /><Rel /><Hamparan z={1.9} d={2.2} /><BidangTanah senja /><MassaTengah z={-3.15} senja />
          <Box p={[0, 0.28, 3.6]} s={[22, 0.56, 3.4]} map={kayuTex('peron', '#86603e', '#5e4026', '#a67c50')} />
          {[-6, -2, 2, 6].map((x, i) => <Cyl key={i} p={[x, 2.9, 5.2]} rt={0.13} h={5.2} c="#4a3a30" />)}
          <Box p={[0, 5.65, 4.6]} s={[16, 0.24, 3.6]} r={[0.16, 0, 0]} map={kayuTex('kanopi-stasiun', '#7c4a3a', '#54302a', '#9a6250')} />
          {/* r142: langit t13 bidang biru sisa -- papan turun, jam/tangki kecil, slat kanopi naik */}
          <Papan p={[0, 3.18, 4.15]} teks="STASIUN" s={0.65} />
          {/* r27: detail rapat subjek stasiun dalam frame t13 */}
          {Array.from({length: 25}, (_, i) => -7.2 + i * 0.6).map((x, i) =>
            <Box key={'kanopi-slat' + i} p={[x, 5.78, 5.62]} s={[0.14, 0.5, 0.08]} r={[0.16, 0, 0]} c={i % 2 ? '#3a2618' : '#8a5a44'} />)}
          <Box p={[0, 3.54, 4.24]} s={[1.72, 0.09, 0.06]} c="#2c1c12" />
          <Box p={[0, 2.82, 4.24]} s={[1.72, 0.09, 0.06]} c="#2c1c12" />
          {Array.from({length: 9}, (_, i) => -0.72 + i * 0.18).map((x, i) =>
            <Cyl key={'papan-riv' + i} p={[x, 3.54, 4.26]} r={[Math.PI / 2, 0, 0]} rt={0.035} h={0.05} c="#17100a" />)}
          {Array.from({length: 37}, (_, i) => -9 + i * 0.5).map((x, i) =>
            <Box key={'peron-slat' + i} p={[x, 0.34, 1.95]} s={[0.16, 0.5, 0.07]} c={i % 2 ? '#4e3826' : '#a87c50'} />)}
          {Array.from({length: 37}, (_, i) => -9 + i * 0.5).map((x, i) =>
            <Box key={'peron-atas' + i} p={[x, 0.575, 3.55]} s={[0.17, 0.035, 3.2]} c={i % 2 ? '#5e4630' : '#c49a68'} />)}
          {/* r154: langit t13 bidang biru sisa -- lampu gantung foreground
              dikecilkan ~setengah (simulasi piksel r153: hapus kotak lampu
              langit 22,8->25,4 kosong +0,6 terang +1,9; semua objek langit
              dihapus langit 29,8 kosong 50,3 terang 41,4 lepas, jadi hanya
              lampu terbesar ini). Grade/kamera tidak disentuh. */}
          {[-4.5, -1.5, 1.5, 4.5].map((x, i) => <group key={i}>
            <Cyl p={[x, 4.9, 4.35]} rt={0.02} h={0.7} c="#3a2c20" />
            <Sph p={[x, 4.55, 4.35]} rad={0.11} c="#ffe2a0" e={0.68} />
            <Cyl p={[x, 4.68, 4.35]} rt={0.14} rb={0.2} h={0.13} c="#7a2e2e" /></group>)}
          <Box p={[0, 0.58, 3.6]} s={[22, 0.05, 3.4]} c="#ffe2b8" e={0.12} op={0.08} />
          <Box p={[0, 0.52, 1.92]} s={[22, 0.14, 0.08]} c="#241610" />
          {[-1.45, 1.45].map((x, i) => <Box key={i} p={[x, 2.6, 4.15]} s={[0.16, 2.4, 0.16]} c="#3a2618" />)}
          <BangunanJauh p={[-9.6, 0, -8.5]} w={5.8} h={4.6} c="#b07a72" atap="#5e3a44" />
          <BangunanJauh p={[10.2, 0, -9]} w={5.2} h={4.0} c="#a8707e" atap="#5e3a44" />
          <MenaraAir p={[5.8, 0, -11]} s={1.2} /><TiangTelegraf x={-6.8} z={-5.4} s={0.95} />
          {[-6, -2, 2, 6].map((x, i) => <Box key={i} p={[x, 5.15, 4.9]} s={[0.14, 1.15, 0.14]} r={[0.55, 0, 0]} c="#4a3a30" />)}
          <PetiTong p={[-4.9, 0.56, 4.9]} s={1.05} /><PetiTong p={[5.1, 0.56, 5.0]} s={1.18} />
          <PermukaanDekatR51 /><BidangPainterlyR74 mode="t13peron" /><SiluetBidangR57 senja /><BidangTerlihatR77 mode="t13" /><SubjekBesarR131 mode="t13" /><BidangPeronR139 /><BidangDatarR146 /><BidangDatarR148 /><BidangDatarR152 /><BidangDatarR156 /><BidangDatarR157 /><BidangDatarR159 /><BidangDatarR164 /><BidangDatarR170 /><BidangDatarR173 /><BidangDatarR178 /><BidangDatarR184 />
          <SiluetMassa p={[-2.35, 0.56, 3.15]} s={0.94} senja /><SiluetMassa p={[2.55, 0.56, 3.25]} s={1.0} balik senja /><MassaRapatTerang p={[-3.15, 0.56, 3.0]} s={0.85} senja /><MassaRapatTerang p={[3.4, 0.56, 3.0]} s={0.85} balik senja />
          <Box p={[3.6, 0.95, 5.15]} s={[0.95, 0.75, 0.7]} r={[0, -0.3, 0]} map={kayuTex('koper-stasiun', '#7a2e2e', '#4e1c1c', '#9a4038')} />
          <Box p={[-3.7, 0.88, 5.2]} s={[0.85, 0.62, 0.66]} r={[0, 0.28, 0]} map={kayuTex('koper-stasiun2', '#35655e', '#23443f', '#4a857c')} />
          <group position={[jalan * 1.8, 0, 0]}>
            <Loko p={[6.6, 0, 0]} putar={jalan * 8} tekan={tekan} t={t} detail />
            <Gerbong p={[1.1, 0, 0]} putar={jalan * 8} tekan={tekan} detail />
            <Gerbong p={[-4.1, 0, 0]} putar={jalan * 8} tekan={tekan} warna="#35655e" detail />
            <PermukaanDekatR51 kereta /><StrukturR66 mode="t13" /><BidangPainterlyR74 mode="t13kereta" />
            <Selang p={[-1.5, 1.15, 0.72]} putus={putus} t={t} />
            <Percikan p={[2.65, 0.45, 0.85]} kuat={tekan * 0.9} t={t} />
          </group></group>};
    }
    case 13: { // CU George+Sam peron, kereta berhenti di belakang
      return {...lacak(f, [[0, [1.1, 1.85, 4.7], [0, 1.4, 0], 52], [1, [0.5, 1.7, 3.6], [0, 1.35, 0], 52]]), cahaya: 'senja',
        people: [george([-0.38, 0, 0.95], {gaze: 'cam', ...peran(f, [[0, 'present', 'proud'], [0.6, 'idle', 'smirk']])}),
          sam([0.6, 0, 1.05], {gaze: 'cam', ...peran(f, [[0, 'cheer', 'happy'], [0.6, 'idle', 'happy']])})],
        node: <group><Langit jenis="senja" /><Tanah />
          <Box p={[0, 0.14, 2.2]} s={[18, 0.3, 5]} map={lantaiTex('peron2')} />
          <Rel z={-2.6} />
          <Loko p={[3.4, 0, -2.6]} tekan={1} t={t} uapKuat={0.55} />
          <Gerbong p={[-2.4, 0, -2.6]} tekan={1} />
          <Selang p={[0.4, 1.15, -1.88]} putus={1} t={t} />
          <Box p={[-3.6, 3.4, -7.5]} s={[3.6, 6.8, 0.4]} map={dindingTex('fasad-kiri', '#a86a72', '#7c4a56', '#c89096')} />
          <Box p={[4.4, 3.7, -8.0]} s={[4.0, 7.4, 0.4]} map={dindingTex('fasad-kanan', '#9a6278', '#6e445e', '#bc8698')} />
          {[-4.3, -3.6, -2.9].map((x, i) => <group key={i}>
            <Box p={[x, 4.6, -7.25]} s={[0.5, 0.8, 0.06]} c="#ffe6b0" e={0.65} />
            <Box p={[x, 3.1, -7.25]} s={[0.5, 0.8, 0.06]} c={i % 2 ? '#ffd98a' : '#bcd8f2'} e={0.55} /></group>)}
          {[3.7, 4.5, 5.3].map((x, i) => <group key={i}>
            <Box p={[x, 5.1, -7.75]} s={[0.55, 0.85, 0.06]} c="#ffe6b0" e={0.65} />
            <Box p={[x, 3.6, -7.75]} s={[0.55, 0.85, 0.06]} c={i % 2 ? '#bcd8f2' : '#ffd98a'} e={0.55} /></group>)}
          <Diagram p={[-3.55, 1.75, -7.2]} s={0.85} /><Papan p={[4.45, 2.0, -7.7]} teks="REM UDARA" s={0.62} />
          {[-2.6, 2.6].map((x, i) => <Cyl key={i} p={[x, 2.6, 1.9]} rt={0.11} h={5.2} c="#4a3a30" />)}
          <Box p={[0, 4.55, 1.35]} s={[9, 0.22, 3.2]} r={[0.18, 0, 0]} map={kayuTex('kanopi', '#96604c', '#6e4436', '#b87e62')} />
          <Papan p={[0, 3.18, 1.55]} teks="STASIUN" s={0.5} />
          {[-1.7, 0, 1.7].map((x, i) => <group key={i}>
            <Cyl p={[x, 3.62, 1.45]} rt={0.03} h={0.65} c="#3a2c20" />
            <Sph p={[x, 3.28, 1.45]} rad={0.19} c="#ffd98a" e={0.9} />
            <Cyl p={[x, 3.5, 1.45]} rt={0.24} rb={0.34} h={0.22} c="#7a2e2e" /></group>)}
          <Box p={[-1.95, 0.62, 1.65]} s={[0.9, 0.95, 0.85]} map={kayuTex('peti-peron', '#9a7448', '#64401f', '#b98a52')} />
          <Cyl p={[2.05, 0.62, 1.7]} rt={0.4} rb={0.36} h={1.05} map={kayuTex('tong-peron', '#7a5836', '#4e3520', '#9a7448')} />
          <Box p={[1.55, 0.48, 2.15]} s={[0.75, 0.68, 0.7]} r={[0, -0.25, 0]} map={kayuTex('koper', '#7a2e2e', '#4e1c1c', '#9a4038')} />
          <PermukaanDekatR53 mode="peron14" />
        </group>};
    }
    default: { // fajar: selang putus foreground, kampas terkunci, dolly-out
      const tekan = seg(f, [[0.15, 0.4], [0.45, 1]]);
      return {...lacak(f, [[0, [-1.6, 2.6, 7.2], [0.2, 2.2, 0], 52], [1, [-2.8, 4.2, 13.5], [0.75, 2.65, 0], 52]]), cahaya: 'fajar', // r100 pitch r99 diturunkan separuh (look y 2,5->2,2 / 3,1->2,65) caption lepas kepala, kaki masuk frame
        // r102: George/Sam dimundurkan z 3,05/3,15 -> 1,95/2,05 (x melebar
        // -1,25/0,55) supaya wajah naik lepas caption + kaki t15a masuk frame;
        // kamera/grade tidak diubah, langit/terang/kosong terjaga.
        people: [george([-1.25, 0, 1.95], {gaze: [0.5, 0.8, 0], ...peran(f, [[0, 'point', 'proud'], [0.55, 'present', 'grin']])}),
          sam([0.55, 0, 2.05], {gaze: 'cam', ...peran(f, [[0, 'idle', 'happy'], [0.55, 'cheer', 'happy']])})],
        node: <group><Langit jenis="fajar" /><Tanah rumput /><JalurLatar z={-3.7} /><Rel /><Hamparan z={2.6} d={3.4} /><BidangTanah senja /><MassaTengah senja /><BayanganBentuk daftar={[[-3.0, 2.3, 4.4, 1.1], [3.4, 1.8, 3.6, 0.95]]} op={0.2} /><Kabel dari={[-6.8, 5.6, -5.2]} ke={[8.4, 5.4, -5.6]} /><Pohon x={-10.8} z={-3.6} s={1.05} /><PagarRel z={2.3} /><Semak daftar={[[-3.8, 4.1, 1.45], [4.4, 4.2, 1.4], [0.8, 4.7, 1.05], [-6.6, 4.0, 1.2]]} /><TumpukanRel p={[-7.9, 0, 2.8]} s={1.15} /><TumpukanRel p={[8.6, 0, -2.85]} s={0.9} balik />
          <BangunanJauh p={[-9.4, 0, -9]} w={5.4} h={3.8} c="#a87c6e" /><MenaraAir p={[11, 0, -10]} s={1.25} />
          <TiangTelegraf x={-6.8} z={-5.2} /><TiangTelegraf x={8.4} z={-5.6} s={0.94} />
          <SiluetMassa p={[-4.0, 0, -2.8]} s={1.52} senja /><MassaRapatTerang p={[-4.1, 0, -2.65]} s={1.34} senja /><MassaRapatTerang p={[4.4, 0, -2.65]} s={1.34} balik senja />
          <DetailGeometriFajarR32 /><DetailMukaR33 p={[0.7, 0, 0]} /><DetailMukaR33 p={[-4.5, 0, 0]} /><Loko p={[6.2, 0, 0]} tekan={tekan} t={t} uapKuat={0.7} detail />
          <Gerbong p={[0.7, 0, 0]} tekan={tekan} detail />
          <Gerbong p={[-4.5, 0, 0]} tekan={tekan} warna="#35655e" detail />
          <Selang p={[-0.85, 1.1, 1.75]} putus={1} t={t} />
          <MassaSetR37 p={[0.4, -0.92, -4.9]} lebar={11.2} senja skala={1.18} /><SapuanSubjekR37 senja /><BahanSubjekR39 senja /><MassaPengisiR42 senja /><DetailTintaR43 senja /><BahanPainterlyR44 senja /><StrukturGerbongR65 senja /><SubjekBesarR90 /><BidangPainterlyR94 senja /><BidangTerlihatR77 mode="t15" /><SubjekBesarR87 mode="t15" /><StrukturBingkaiR97 />{/* r121 DetailTepiR120 dicabut */}<SubjekBesarR103 mode="t15" /><DetailTengahR110 mode="t15" /><SubjekBesarR130 mode="t15" /><BidangBawahR138 mode="t15" /><BidangDatarR153 mode="t15" /><ambientLight intensity={0.16} /><Percikan p={[2.25, 0.45, 0.85]} kuat={denyut(f, 0.3, 0.8, 0.08)} t={t} />
        </group>};
    }
  }
}

// r56: bahan painterly BIDANG KONTRAS subjek wide t03/t15 TANPA jeruji/petak —
// panel bidang besar muka gerbong + dek bawah dengan tekstur sapuan lebar
// (kolam nada radial lembut, goresan diagonal badan tebal, pita nada
// vertikal lunak, highlight atas/bayangan bawah, hanya 2 sambungan lebar).
// Menutup jeruji slat/petak dek ronde sebelumnya di bidang subjek utama
// supaya terbaca bidang warna besar seperti Ricks, bukan kisi. Aksi Sam
// di atap t03 (y3,18+) dan George/Sam foreground t15 (z3,05+) tidak
// tertutup; langit tidak disentuh.
const bidangKontrasR56Tex = (key: string, palet: string[], seed: number) =>
  makeTex(key + '-r56', 1024, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 220, 512);
    gr.addColorStop(0, palet[2]); gr.addColorStop(0.42, palet[0]);
    gr.addColorStop(0.82, palet[1]); gr.addColorStop(1, palet[3]);
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
    // r56: bidang organik bertepi tinta — gumpalan tak beraturan tumpang
    // tindih nada terang/gelap bergantian, kontur tinta cokelat. Bukan
    // jeruji, bukan petak: bentuknya daun/batu/awan bidang painterly.
    const isi = [palet[2], palet[3], '#f2e2c2', palet[1], palet[0], palet[3]];
    for (let i = 0; i < 74; i++) {
      const cx = rnd(seed + i * 131) * 1024, cy = rnd(seed + i * 137) * 512;
      const rx = 70 + rnd(seed + i * 139) * 150, ry = 34 + rnd(seed + i * 149) * 66;
      const rot = (rnd(seed + i * 151) - 0.5) * 0.9;
      g.save(); g.translate(cx, cy); g.rotate(rot);
      g.beginPath();
      for (let k = 0; k <= 9; k++) {
        const a = k / 9 * Math.PI * 2;
        const rr = 0.72 + rnd(seed + i * 157 + k * 17) * 0.5;
        const x = Math.cos(a) * rx * rr, y = Math.sin(a) * ry * rr;
        if (k === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.closePath();
      g.globalAlpha = 0.55 + rnd(seed + i * 163) * 0.3;
      g.fillStyle = isi[i % isi.length]; g.fill();
      g.globalAlpha = 0.78; g.strokeStyle = 'rgba(44,26,16,1)';
      g.lineWidth = 9 + rnd(seed + i * 167) * 6; g.stroke();
      g.restore();
    }
    g.globalAlpha = 1;
    // sapuan kuas diagonal kontras, badan lebih tipis dari r55
    for (let i = 0; i < 190; i++) {
      g.save();
      g.translate(rnd(seed + 700 + i * 173) * 1024, rnd(seed + 700 + i * 179) * 512);
      g.rotate(-0.16 + (rnd(seed + 700 + i * 181) - 0.5) * 0.3);
      g.fillStyle = [palet[2], palet[3], '#f6e8c8', palet[1]][i % 4];
      g.globalAlpha = 0.34 + rnd(seed + 700 + i * 191) * 0.26;
      g.beginPath();
      g.ellipse(0, 0, 90 + rnd(seed + 700 + i * 193) * 170, 6 + rnd(seed + 700 + i * 197) * 11, 0, 0, 7);
      g.fill(); g.restore();
    }
    // lengkung pusaran bidang (grain kayu/awan), garis lengkung bukan grid
    for (let i = 0; i < 64; i++) {
      const cx = rnd(seed + 1400 + i * 199) * 1024, cy = rnd(seed + 1400 + i * 211) * 512;
      const r = 26 + rnd(seed + 1400 + i * 223) * 74;
      const a0 = rnd(seed + 1400 + i * 227) * 6.28;
      g.beginPath(); g.arc(cx, cy, r, a0, a0 + 1.6 + rnd(seed + 1400 + i * 229) * 2.2);
      g.strokeStyle = i % 2 ? 'rgba(246,232,200,1)' : 'rgba(44,26,16,1)';
      g.globalAlpha = 0.34 + rnd(seed + 1400 + i * 233) * 0.22;
      g.lineWidth = 6 + rnd(seed + 1400 + i * 239) * 7; g.stroke();
    }
    g.globalAlpha = 1;
    bidangLapis(g, 1024, 512, seed + 900, 'rgb(255,242,214)', 'rgb(96,68,48)', 'rgb(238,204,160)', 0.42);
    const hg = g.createLinearGradient(0, 0, 0, 110);
    hg.addColorStop(0, 'rgba(255,246,220,0.36)'); hg.addColorStop(1, 'rgba(255,246,220,0)');
    g.fillStyle = hg; g.fillRect(0, 0, 1024, 110);
    const bg = g.createLinearGradient(0, 512, 0, 382);
    bg.addColorStop(0, 'rgba(58,38,28,0.36)'); bg.addColorStop(1, 'rgba(58,38,28,0)');
    g.fillStyle = bg; g.fillRect(0, 382, 1024, 130);
  });

// r59: bidang organik BERTEKSTUR padat permukaan subjek t03/t15 — gumpalan
// organik lebih kecil+rapat bertepi tinta dengan kontur dalam + arsir
// lengkung, bukan blob polos besar r56 dan bukan jeruji/petak. Palet siang
// digeser biru/teal/slate supaya bidang subjek menyatu langit (langit t03
// pulih tanpa membuka massa baru); senja tetap hangat + slate fajar.
const bidangOrganikR59Tex = (key: string, palet: string[], seed: number) =>
  makeTex(key + '-r59', 1024, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 220, 512);
    gr.addColorStop(0, palet[2]); gr.addColorStop(0.42, palet[0]);
    gr.addColorStop(0.82, palet[1]); gr.addColorStop(1, palet[3]);
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
    const isi = ['#f6e8c8', palet[3], palet[2], '#2c1c12', palet[0], '#f2e2c2'];
    for (let i = 0; i < 62; i++) {
      const cx = rnd(seed + i * 131) * 1024, cy = rnd(seed + i * 137) * 512;
      const rx = 74 + rnd(seed + i * 139) * 150, ry = 36 + rnd(seed + i * 149) * 66;
      const rot = (rnd(seed + i * 151) - 0.5) * 1.1;
      g.save(); g.translate(cx, cy); g.rotate(rot);
      const bentuk = (sk: number) => {
        g.beginPath();
        for (let k = 0; k <= 9; k++) {
          const a = k / 9 * Math.PI * 2;
          const rr = (0.72 + rnd(seed + i * 157 + k * 17) * 0.5) * sk;
          const x = Math.cos(a) * rx * rr, y = Math.sin(a) * ry * rr;
          if (k === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.closePath();
      };
      bentuk(1);
      g.globalAlpha = 0.55 + rnd(seed + i * 163) * 0.3;
      g.fillStyle = isi[i % isi.length]; g.fill();
      g.globalAlpha = 0.95; g.strokeStyle = 'rgba(44,26,16,1)';
      g.lineWidth = 12 + rnd(seed + i * 167) * 7; g.stroke();
      // kontur dalam + inti nada lawan: tekstur di dalam blob, bukan polos
      bentuk(0.55);
      g.globalAlpha = 0.5; g.fillStyle = isi[(i + 3) % isi.length]; g.fill();
      g.globalAlpha = 0.65; g.lineWidth = 5; g.stroke();
      g.restore();
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 120; i++) {
      g.save();
      g.translate(rnd(seed + 700 + i * 173) * 1024, rnd(seed + 700 + i * 179) * 512);
      g.rotate(-0.16 + (rnd(seed + 700 + i * 181) - 0.5) * 0.35);
      g.fillStyle = [palet[2], palet[3], '#f6e8c8', palet[1]][i % 4];
      g.globalAlpha = 0.34 + rnd(seed + 700 + i * 191) * 0.26;
      g.beginPath();
      g.ellipse(0, 0, 55 + rnd(seed + 700 + i * 193) * 110, 4 + rnd(seed + 700 + i * 197) * 8, 0, 0, 7);
      g.fill(); g.restore();
    }
    for (let i = 0; i < 52; i++) {
      const cx = rnd(seed + 1400 + i * 199) * 1024, cy = rnd(seed + 1400 + i * 211) * 512;
      const r = 16 + rnd(seed + 1400 + i * 223) * 48;
      const a0 = rnd(seed + 1400 + i * 227) * 6.28;
      g.beginPath(); g.arc(cx, cy, r, a0, a0 + 1.6 + rnd(seed + 1400 + i * 229) * 2.2);
      g.strokeStyle = i % 2 ? 'rgba(246,232,200,1)' : 'rgba(44,26,16,1)';
      g.globalAlpha = 0.36 + rnd(seed + 1400 + i * 233) * 0.24;
      g.lineWidth = 5 + rnd(seed + 1400 + i * 239) * 6; g.stroke();
    }
    g.globalAlpha = 1;
    bidangLapis(g, 1024, 512, seed + 900, 'rgb(255,242,214)', 'rgb(96,68,48)', 'rgb(238,204,160)', 0.42);
    const hg = g.createLinearGradient(0, 0, 0, 110);
    hg.addColorStop(0, 'rgba(255,246,220,0.36)'); hg.addColorStop(1, 'rgba(255,246,220,0)');
    g.fillStyle = hg; g.fillRect(0, 0, 1024, 110);
    const bg = g.createLinearGradient(0, 512, 0, 382);
    bg.addColorStop(0, 'rgba(58,38,28,0.36)'); bg.addColorStop(1, 'rgba(58,38,28,0)');
    g.fillStyle = bg; g.fillRect(0, 382, 1024, 130);
  });

// r63: bahan painterly BERLAPIS subjek besar yang sudah terlihat (bidang
// gerbong/dek/lereng t03-t15, kanopi+tangki+panel biru t03, tangki fajar
// t15) -- bidang nada diagonal + sapuan kuas pendek tebal terang/gelap +
// arsir kontur tinta, tanpa massa baru sehingga langit t03 tidak tertutup.
// Bukan jeruji/petak dan bukan blob polos r59.
const bahanSubjekR63Tex = (key: string, palet: string[], seed: number) =>
  makeTex(key + '-r64', 1024, 512, (g) => {
    // r64: arsir r63 dilembutkan -- HANYA nada sepalet subjek, tanpa krem/
    // tinta coretan; bidang nada besar + sapuan kuas lebar searah + kontur
    // lembut warna tergelap/terterang palet sendiri, tepi dijaga kontras bidang.
    const gr = g.createLinearGradient(0, 0, 260, 512);
    gr.addColorStop(0, palet[2]); gr.addColorStop(0.4, palet[0]);
    gr.addColorStop(0.8, palet[1]); gr.addColorStop(1, palet[3]);
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 30; i++) {
      const x = rnd(seed+i*131)*1024, y = rnd(seed+i*137)*512;
      const w = 220+rnd(seed+i*139)*340, h = 60+rnd(seed+i*149)*130;
      g.save(); g.translate(x,y); g.rotate(-0.18+(rnd(seed+i*151)-0.5)*0.36);
      g.globalAlpha = 0.62+rnd(seed+i*157)*0.3;
      g.fillStyle = [palet[2],palet[3],palet[0],palet[1]][i%4];
      g.beginPath(); g.moveTo(-w/2,0); g.lineTo(-w*0.28,-h/2); g.lineTo(w/2,-h*0.28);
      g.lineTo(w*0.34,h/2); g.lineTo(-w*0.4,h*0.36); g.closePath(); g.fill();
      g.globalAlpha = 0.5; g.strokeStyle = palet[3]; g.lineWidth = 7; g.stroke();
      g.restore();
    }
    for (let i = 0; i < 180; i++) {
      g.save();
      g.translate(rnd(seed+700+i*173)*1024, rnd(seed+700+i*179)*512);
      g.rotate(-0.14+(rnd(seed+700+i*181)-0.5)*0.34);
      g.fillStyle = [palet[2],palet[3],palet[0],palet[1]][i%4];
      g.globalAlpha = 0.42+rnd(seed+700+i*191)*0.34;
      g.beginPath();
      g.ellipse(0,0, 55+rnd(seed+700+i*193)*110, 7+rnd(seed+700+i*197)*14, 0, 0, 7);
      g.fill(); g.restore();
    }
    for (let i = 0; i < 40; i++) {
      const cx=rnd(seed+1400+i*199)*1024, cy=rnd(seed+1400+i*211)*512;
      const r=35+rnd(seed+1400+i*223)*90, a0=rnd(seed+1400+i*227)*6.28;
      g.beginPath(); g.arc(cx,cy,r,a0,a0+1.2+rnd(seed+1400+i*229)*1.6);
      g.strokeStyle = i%2 ? palet[2] : palet[3];
      g.globalAlpha = 0.34+rnd(seed+1400+i*233)*0.22;
      g.lineWidth = 8+rnd(seed+1400+i*239)*9; g.stroke();
    }
    g.globalAlpha = 1;
    const hg=g.createLinearGradient(0,0,0,110);
    hg.addColorStop(0,'rgba(255,246,220,0.20)'); hg.addColorStop(1,'rgba(255,246,220,0)');
    g.fillStyle=hg; g.fillRect(0,0,1024,110);
    const bg=g.createLinearGradient(0,512,0,382);
    bg.addColorStop(0,'rgba(50,34,24,0.26)'); bg.addColorStop(1,'rgba(50,34,24,0)');
    g.fillStyle=bg; g.fillRect(0,382,1024,130);
  });
// r63: awan sapuan fajar -- goresan horizontal transparan berlapis
// (krem/peach/mauve), mengganti bola pancake datar t15 r56/r62.
const awanSapuanR63Tex = (key: string, seed: number) =>
  makeTex(key + '-r63', 1024, 256, (g) => {
    g.clearRect(0,0,1024,256);
    for (let i = 0; i < 150; i++) {
      const t = rnd(seed+i*127), x = 70+t*884;
      const y = 128 + (rnd(seed+i*131)-0.5)*120*(1-Math.abs(t-0.5)*1.2);
      g.save(); g.translate(x,y); g.rotate((rnd(seed+i*137)-0.5)*0.10);
      g.fillStyle = ['#fbe3c2','#f6cfae','#e8a888','#c98a7e','#fff0d4','#d9a0a0'][i%6];
      g.globalAlpha = 0.35+rnd(seed+i*139)*0.5;
      g.beginPath();
      g.ellipse(0,0, 55+rnd(seed+i*149)*150, 4+rnd(seed+i*151)*11, 0, 0, 7);
      g.fill(); g.restore();
    }
    g.globalAlpha = 1;
  });
const AwanSapuanR63: React.FC<{p: V3; w: number; h?: number; seed: number}> = ({p, w, h=0.95, seed}) => (
  <mesh position={p}><planeGeometry args={[w,h]} />
    <meshBasicMaterial map={awanSapuanR63Tex('awan63-'+seed, seed)} transparent depthWrite={false} /></mesh>);
const BahanBidangR56: React.FC<{senja?: boolean}> = ({senja}) => {
  const palet = senja
    ? [['#b98a72', '#8a6248', '#e0bc90', '#6e4a36'], ['#7a8aa8', '#546a86', '#a8bcd2', '#3e526c'], ['#8a7a9a', '#5e5478', '#c0b4d4', '#453c5e']]
    : [['#4a8a9a', '#356a7e', '#8abcc8', '#264e62'], ['#6a8aa8', '#46607e', '#a8c4dc', '#2e445e'], ['#7aa8c0', '#4a7a9c', '#c8dce8', '#35607e']];
  const suf = senja ? '-senja' : '';
  return (<group>
    {[-3.45, 0, 3.45].map((x, i) => <group key={'bidang56' + i}>
      {/* bidang muka gerbong bawah+tengah: satu bidang painterly besar */}
      <Box p={[x, 1.28, 1.52]} s={[3.46, 2.06, 0.05]}
        map={bahanSubjekR63Tex('muka56-' + i + suf, palet[i], 5500 + i * 37)} e={0.07} />
      {/* bidang dek bawah foreground menutup petak dek, di bawah aksi */}
      <Box p={[x, 0.02, 3.34]} s={[3.46, 0.74, 0.06]} r={[-0.3, 0, 0]}
        map={bahanSubjekR63Tex('dek56-' + i + suf, senja ? palet[(i + 1) % 3] : ['#8a6a4c','#6e5238','#b8946c','#543e2a'], 5700 + i * 41)} e={0.07} />
    </group>)}
    {/* bidang muka atas khusus t03: kamera atap hanya melihat y>2,3,
        panel muka bawah terbukti identik r54 di uji; bidang ini menutup
        jeruji jendela di bawah kaki Sam (y3,18) tanpa menutup aksi roda */}
    {!senja && [-3.45, 0, 3.45].map((x, i) =>
      <Box key={'atas56' + i} p={[x, 2.62, 1.52]} s={[3.46, 0.74, 0.05]}
        map={bahanSubjekR63Tex('atas56-' + i, palet[(i + 1) % 3], 6100 + i * 47)} e={0.07} />)}
    {/* pita bidang lereng atap di belakang jalur Sam t03 / atas gerbong t15 */}
    {[-3.45, 0, 3.45].map((x, i) =>
      <Box key={'lereng56' + i} p={[x, 2.86, 0.92]} s={[3.46, 0.52, 0.05]} r={[-0.52, 0, 0]}
        map={bahanSubjekR63Tex('lereng56-' + i + suf, palet[(i + 2) % 3], 5900 + i * 43)} e={0.07} />)}
  </group>);
};

// r56: siluet bidang organik t03/t15 — lentera+panji gantung lapis tengah
// (z jauh dari kamera: uji pertama z2,55 terbukti raksasa di t03), awan
// gumpalan berlapis di langit, kanopi sudut, karung/batu tak beraturan
// foreground bawah. Siluet lengkung/organik, tanpa jeruji/petak baru.
// Aksi Sam t03 dan George/Sam t15 tidak tertutup (tepi/atas/bawah frame).
const SiluetBidangR56: React.FC<{senja?: boolean}> = ({senja}) => {
  const tinta = senja ? '#3a2618' : '#2c1c12';
  const daun = senja ? ['#6e5a44', '#8a6a4a', '#54604e'] : ['#3e6e4e', '#5e8a56', '#2e5a44'];
  const lentera = senja ? ['#f2c078', '#e88a5a', '#f6dc9a'] : ['#f6dc9a', '#e8a05a', '#c85a44'];
  const panji = ['#c84a3a', '#e8b84a', '#3e7a8c', '#e8e0c8', '#7a9a4a'];
  const batu = senja ? ['#9a7a5e', '#b08a68', '#7a5f4c', '#c4a078'] : ['#a89880', '#c0b098', '#8a7a64', '#d0c0a4'];
  const zL = senja ? 0.8 : -2.2, yL = senja ? 3.55 : 5.35;
  const zK = senja ? -2.0 : -3.0, yK = senja ? 3.3 : 4.8;
  return (<group>
    {/* awan gumpalan berlapis: badan krem + perut bayangan bergeser */}
    {[[-5.5, 0.5], [-1.8, 1.0], [2.2, 0.65], [5.8, 1.1], [-3.6, 1.45], [4.0, 1.6], [-7.4, 1.15], [7.6, 0.45], [0.2, 1.85]].map(([x, dy], i) => (
      <group key={'awan56' + i}>
        {senja ? <AwanSapuanR63 p={[x, 4.9 + dy, -8.4]} w={3.4} h={1.0} seed={6300+i*37} /> : <group>
        <Sph p={[x, (senja ? 4.9 : 6.1) + dy, -8.5]} rad={senja ? 0.72 : 0.43} s={[2.1, 0.55, 0.5]}
          c={senja ? '#f2c8a8' : '#dcecfa'} e={0.32} />
        <Sph p={[x + 0.55, (senja ? 4.9 : 6.1) + dy - 0.3, -8.35]} rad={0.7} s={[2.0, 0.5, 0.45]}
          c={senja ? '#d8a488' : '#8fb8e8'} e={0.22} />
        <Sph p={[x - 0.9, (senja ? 4.9 : 6.1) + dy + 0.22, -8.4]} rad={0.55} s={[1.7, 0.55, 0.45]}
          c={senja ? '#f8dcbc' : '#eaf4fd'} e={0.36} /></group>}
      </group>))}
    {/* r84: tali lentera+panji t03/t15 DICABUT — langit/kosong terbuka */}
    {/* kanopi gumpalan sudut kiri/kanan */}
    {[[-4.9, 0.2], [-4.1, 0.75], [4.9, 0.35], [4.15, 0.9]].map(([x, dy], i) => (
      <group key={'kanopi56' + i}>
        <Sph p={[x, yK + dy, zK]} rad={0.68} s={[1.3, 0.85, 0.7]} c={daun[i % 3]} e={0.05} />
        <Sph p={[x + 0.45, yK + dy - 0.28, zK + 0.15]} rad={0.47} s={[1.2, 0.8, 0.65]} c={daun[(i + 1) % 3]} e={0.05} />
        <Sph p={[x - 0.42, yK + dy - 0.2, zK + 0.1]} rad={0.42} s={[1.15, 0.78, 0.6]} c={daun[(i + 2) % 3]} e={0.02} />
      </group>))}
    {/* karung/batu tak beraturan: t15 foreground bawah tanah,
        t03 deret karung tepi jalan atap di bawah kaki Sam */}
    {Array.from({length: 26}, (_, i) => {
      const x = -4.9 + (i % 13) * 0.82 + (rnd(5600 + i * 31) - 0.5) * 0.3;
      const baris = Math.floor(i / 13);
      const y = senja ? -0.62 + baris * 0.34 : 2.28 + baris * 0.3;
      const z = senja ? 3.62 - baris * 0.22 : 1.78 - baris * 0.18;
      return (<group key={'batu56' + i}>
        <Sph p={[x, y + (rnd(5600 + i * 37) - 0.5) * 0.1, z]} rad={0.3 + rnd(5600 + i * 41) * 0.14}
          s={[1.35, 0.62, 0.8]} c={batu[i % 4]} e={0.06} />
        <Sph p={[x - 0.1, y + 0.1, z + 0.14]} rad={0.18}
          s={[1.3, 0.5, 0.7]} c={batu[(i + 2) % 4]} e={0.09} />
      </group>);
    })}
  </group>);
};

// r57: siluet/bidang organik wide kaya t04 (siang) / t13 (senja stasiun),
// pola sama r56 tanpa jeruji/petak: awan gumpalan, tali lentera+panji,
// kanopi daun sudut, karung/batu foreground bawah, bidang organik tanah
// foreground t04 / permukaan peron t13 menutup petak papan. Aksi tuas
// George t04 (z1,95) dan kerumunan/papan STASIUN t13 tidak tertutup:
// lentera di belakang/di atas papan, batu di bawah kaki kerumunan.
const SiluetBidangR57: React.FC<{senja?: boolean}> = ({senja}) => {
  const tinta = senja ? '#3a2618' : '#2c1c12';
  const daun = senja ? ['#6e5a44', '#8a6a4a', '#54604e'] : ['#3e6e4e', '#5e8a56', '#2e5a44'];
  const lentera = senja ? ['#f2c078', '#e88a5a', '#f6dc9a'] : ['#f6dc9a', '#e8a05a', '#c85a44'];
  const panji = ['#c84a3a', '#e8b84a', '#3e7a8c', '#e8e0c8', '#7a9a4a'];
  const batu = senja ? ['#9a7a5e', '#b08a68', '#7a5f4c', '#c4a078'] : ['#a89880', '#c0b098', '#8a7a64', '#d0c0a4'];
  const palet = senja ? ['#b98a72', '#8a6248', '#e0bc90', '#6e4a36'] : ['#7a9a5e', '#5e7a4a', '#b8c898', '#46603c'];
  const zL = senja ? 2.7 : -2.7, yL = senja ? 4.62 : 5.05;
  return (<group>
    {/* r151: langit t13 bidang biru sisa -- awan senja pink menutup
        8,6% frame (ukur piksel r150 y<900) padahal cahaya t13 sudah
        siang sejak r135; awan senja dikecilkan ~0,62 + diputihkan
        seperti acuan kerumunan, bidang biru bebas. Kamera/grade diam. */}
    {[[-6.2, 0.4], [-2.4, 0.95], [1.6, 0.55], [5.4, 1.05], [-4.2, 1.5], [3.6, 1.65], [7.8, 0.35]].map(([x, dy], i) => (
      <group key={'awan57' + i}>
        <Sph p={[x, (senja ? 5.55 : 6.0) + dy, -8.5]} rad={senja ? 0.45 : 0.72} s={[2.1, 0.55, 0.5]}
          c={senja ? '#f4f8fc' : '#f4f8fc'} e={0.32} />
        <Sph p={[x + 0.55, (senja ? 5.55 : 6.0) + dy - 0.3, -8.35]} rad={senja ? 0.44 : 0.7} s={[2.0, 0.5, 0.45]}
          c={senja ? '#bcd2e8' : '#bcd2e8'} e={0.22} />
        <Sph p={[x - 0.9, (senja ? 5.55 : 6.0) + dy + 0.22, -8.4]} rad={senja ? 0.35 : 0.55} s={[1.7, 0.55, 0.45]}
          c={senja ? '#ffffff' : '#ffffff'} e={0.36} />
      </group>))}
    {/* r155: langit t13 sisa 1,5 poin -- lentera+panji senja (t13 saja,
        t04 non-senja tidak disentuh) dikecilkan sebagian. Simulasi
        piksel r154 cat kotak jadi biru: jam saja langit 24,8->25,9
        terang 36,0->35,3 kosong 46,7->47,7; lentera saja 25,1/34,3/
        46,7; panji saja 25,3/35,1/46,9; semua dihapus 26,8 tetapi
        terang 32,6 kosong 47,8 lepas. Jadi sebagian saja: lentera
        rad 0,14->0,095, panji 0,2x0,3->0,13x0,2, jam R131 t13 skala
        0,44->0,33. Grade/kamera tidak disentuh. */}
    {Array.from({length: 11}, (_, i) => {
      const x = -5.0 + i * 1.0, y = yL - Math.sin(i / 10 * Math.PI) * 0.34;
      const k = senja ? 0.68 : 1;
      return (<group key={'lentera57' + i}>
        <Cyl p={[x, y + 0.24 * k, zL]} rt={0.018} h={0.36 * k} c={tinta} />
        <Sph p={[x, y, zL]} rad={0.14 * k} s={[1, 1.18, 1]} c={lentera[i % 3]} e={0.6} />
        <Cyl p={[x, y + 0.22 * k, zL]} rt={0.1 * k} rb={0.14 * k} h={0.08 * k} c={tinta} />
        <Cyl p={[x, y - 0.25 * k, zL]} rt={0.05 * k} rb={0.02} h={0.13 * k} c={tinta} />
        {i < 10 && <Box p={[x + 0.5, y - 0.08, zL]} s={[0.2 * k, 0.3 * k, 0.03]}
          r={[0, 0, 0.5]} c={panji[i % 5]} e={0.18} />}
      </group>);
    })}
    {[[-5.4, 0.2], [-4.5, 0.8], [5.4, 0.35], [4.55, 0.95]].map(([x, dy], i) => (
      <group key={'kanopi57' + i}>
        <Sph p={[x, (senja ? 3.9 : 4.7) + dy, senja ? 1.6 : -3.0]} rad={0.68} s={[1.3, 0.85, 0.7]} c={daun[i % 3]} e={0.05} />
        <Sph p={[x + 0.45, (senja ? 3.9 : 4.7) + dy - 0.28, (senja ? 1.6 : -3.0) + 0.15]} rad={0.47} s={[1.2, 0.8, 0.65]} c={daun[(i + 1) % 3]} e={0.05} />
        <Sph p={[x - 0.42, (senja ? 3.9 : 4.7) + dy - 0.2, (senja ? 1.6 : -3.0) + 0.1]} rad={0.42} s={[1.15, 0.78, 0.6]} c={daun[(i + 2) % 3]} e={0.02} />
      </group>))}
    {/* bidang organik permukaan bawah: tanah foreground t04 / peron t13 */}
    <Box p={[0, senja ? 0.585 : 0.035, senja ? 3.85 : 4.15]} s={[13.5, 0.05, 3.1]}
      map={bidangKontrasR56Tex(senja ? 'peron57' : 'tanah57', palet, senja ? 7100 : 7300)} e={0.07} />
    {Array.from({length: 30}, (_, i) => {
      const x = -5.6 + (i % 15) * 0.8 + (rnd(5700 + i * 31) - 0.5) * 0.3;
      const baris = Math.floor(i / 15);
      const y = senja ? 0.42 + baris * 0.24 : -0.28 + baris * 0.24;
      const z = senja ? 5.05 - baris * 0.25 : 4.45 - baris * 0.25;
      // r58: t13 batu pancake diganti karung organik TEGAK bertumpuk
      // (badan lonjong vertikal + simpul atas), bukan lempeng datar.
      if (senja) return (<group key={'karung58' + i}>
        <Sph p={[x, 0.72 + baris * 0.08, z - 0.55]} rad={0.19 + rnd(5700 + i * 41) * 0.04}
          s={[0.88, 1.32, 0.82]} c={batu[i % 4]} e={0.07} />
        <Sph p={[x + 0.04, 1.02 + baris * 0.08, z - 0.5]} rad={0.15}
          s={[0.85, 1.25, 0.8]} c={batu[(i + 2) % 4]} e={0.09} />
        <Sph p={[x + 0.04, 1.22 + baris * 0.08, z - 0.5]} rad={0.07}
          s={[1, 0.8, 1]} c={tinta} e={0.04} />
      </group>);
      return (<group key={'batu57' + i}>
        <Sph p={[x, y + (rnd(5700 + i * 37) - 0.5) * 0.1, z]} rad={0.22 + rnd(5700 + i * 41) * 0.1}
          s={[1.35, 0.62, 0.8]} c={batu[i % 4]} e={0.06} />
        <Sph p={[x - 0.1, y + 0.1, z + 0.14]} rad={0.18}
          s={[1.3, 0.5, 0.7]} c={batu[(i + 2) % 4]} e={0.09} />
      </group>);
    })}
  </group>);
};
// r58: siluet/bidang organik LAPIS TENGAH t03 (siang atap) / t15 (fajar),
// benar-benar terlihat di belakang subjek, TANPA pancake foreground:
// deret pohon tegak berkanopi lonjong bertingkat (z -3,4, kanopi di atas
// atap gerbong), baris lentera+panji kedua lebih rendah/dekat, dan
// tumpukan karung tegak di sisi frame. Nada tengah supaya gelap tidak
// naik; aksi Sam t03 / George+Sam t15 dan caption tidak tertutup.
const SiluetBidangR58: React.FC<{senja?: boolean}> = ({senja}) => {
  const tinta = senja ? '#3a2618' : '#2c1c12';
  const daun = senja ? ['#7a6a4a', '#8a7a52', '#5e6a52', '#9a8458'] : ['#4a7a52', '#5e8a56', '#3e6e4e', '#6e9a5e'];
  const lentera = senja ? ['#f2c078', '#e88a5a', '#f6dc9a'] : ['#f6dc9a', '#e8a05a', '#c85a44'];
  const panji = ['#c84a3a', '#e8b84a', '#3e7a8c', '#e8e0c8', '#7a9a4a'];
  const karung = senja ? ['#b08a68', '#c4a078', '#9a7a5e'] : ['#c0b098', '#d0c0a4', '#a89880'];
  const zP = senja ? -4.1 : -6.8, yDasar = senja ? 3.15 : 3.3;
  const zL = senja ? -0.6 : -2.3, yL = senja ? 4.35 : 5.0;
  return (<group>
    {/* pohon tegak lapis tengah: batang + kanopi lonjong 3 tingkat */}
    {[-6.4, -4.9, -3.4, -1.9, -0.4, 1.1, 2.6, 4.1, 5.6, 7.0].map((x, i) => {
      const h = 0.85 + rnd(5800 + i * 43) * 0.45;
      return (<group key={'pohon58' + i}>
        <Cyl p={[x, yDasar + 0.55 * h, zP - (i % 2) * 0.5]} rt={0.09} rb={0.14} h={1.5 * h} c={tinta} />
        {[0, 1, 2].map(k => (
          <Sph key={k} p={[x + (k - 1) * 0.22, yDasar + (1.25 + k * 0.62) * h, zP - (i % 2) * 0.5 + k * 0.08]}
            rad={0.36 - k * 0.06} s={[0.6, 1.5, 0.6]} c={daun[(i + k) % 4]} e={0.06} />))}
        <Sph p={[x - 0.28, yDasar + 1.7 * h, zP - (i % 2) * 0.5 + 0.28]} rad={0.3}
          s={[0.62, 1.3, 0.6]} c={daun[(i + 2) % 4]} e={0.1} />
        {Array.from({length: 9}, (_, k) => (
          <Sph key={'daun58' + k}
            p={[x + Math.sin(k * 2.4 + i) * 0.42, yDasar + (1.05 + (k % 5) * 0.42) * h, zP - (i % 2) * 0.5 + 0.34]}
            rad={0.13 + rnd(5850 + i * 61 + k * 17) * 0.07} s={[1, 1.25, 0.7]}
            c={k % 3 === 0 ? tinta : daun[(i + k + 1) % 4]} e={k % 3 === 0 ? 0.02 : 0.12} />))}
      </group>);
    })}
    {/* r84: baris lentera+panji kedua t03/t15 DICABUT */}
    {/* tumpukan karung tegak sisi kiri/kanan frame (bukan pancake) */}
    {[[-3.55, 1], [3.7, 1], [-4.35, 0.8], [4.5, 0.8]].map(([x, sk], i) => {
      const y0 = senja ? 0.55 : 2.45, z = senja ? 2.15 : 1.05;
      return (<group key={'karung58' + i}>
        {[0, 1, 2].map(k => (
          <Sph key={k} p={[x + (k % 2 ? 0.14 : -0.06), y0 + k * 0.44 * sk, z]}
            rad={(0.3 - k * 0.045) * sk} s={[0.9, 1.3, 0.82]} c={karung[(i + k) % 3]} e={0.07} />))}
        <Sph p={[x + 0.08, y0 + 1.28 * sk, z]} rad={0.1 * sk} s={[1, 0.8, 1]} c={tinta} e={0.04} />
      </group>);
    })}
  </group>);
};
// r60: siluet SUBJEK BESAR bertepi tinta di bidang tengah t03/t15 yang
// benar-benar terlihat kamera (tangki udara kapsul, roda rem cadangan,
// deret drum + gulungan selang, semaphore / jembatan lengkung), bukan
// tekstur panel lagi (r59 terbukti tepi t03 turun). Tiap siluet punya
// salinan tinta sedikit lebih besar di belakangnya sebagai outline,
// nada badan tengah (teal/slate/karat/krem) supaya gelap tidak naik.
// Aksi Sam t03 (atap y3,18 z0,3) dan George/Sam t15 (foreground tengah
// z3,05+) tidak tertutup: siluet di kiri/kanan/bawah frame atau z jauh.
const SiluetSubjekR60: React.FC<{senja?: boolean}> = ({senja}) => {
  const tinta = senja ? '#3a2618' : '#2c1c12';
  const badan = senja ? ['#8a6248', '#546a86', '#b98a72', '#6e7a5e'] : ['#4a7a8c', '#7a8aa8', '#a86a4a', '#5e8a7a'];
  const krem = senja ? '#e8c898' : '#f2e2c2';
  const tangki = (x: number, y: number, z: number, rt: number, h: number, c: string, key: string) => (
    <group key={key}>
      <Cyl p={[x, y, z - 0.08]} r={[0, 0, Math.PI / 2]} rt={rt * 1.09} h={h * 1.04} c={tinta} />
      <Cyl p={[x, y, z]} r={[0, 0, Math.PI / 2]} rt={rt} h={h} c={c} e={0.1} />
      {[-0.36, 0, 0.36].map((t, i) => (
        <Cyl key={'pita' + i} p={[x + t * h, y, z]} r={[0, 0, Math.PI / 2]} rt={rt * 1.04} h={0.1}
          c={i === 1 ? krem : tinta} e={i === 1 ? 0.22 : 0.02} />))}
      <Sph p={[x - h / 2, y, z]} rad={rt} s={[0.55, 1, 1]} c={c} e={0.12} />
      <Sph p={[x + h / 2, y, z]} rad={rt} s={[0.55, 1, 1]} c={c} e={0.12} />
      {[-0.34, 0.34].map((t, i) => (
        <Box key={'kaki' + i} p={[x + t * h, y - rt - 0.42, z]} s={[0.16, 0.95, 0.16]} c={tinta} />))}
      <mesh position={[x, y + rt + 0.22, z]} castShadow>
        <torusGeometry args={[0.24, 0.055, 10, 28]} />
        <meshStandardMaterial color="#a63d2a" roughness={0.5} emissive="#a63d2a" emissiveIntensity={0.18} /></mesh>
      <Cyl p={[x, y + rt + 0.02, z]} rt={0.07} h={0.3} c={tinta} />
    </group>);
  const roda = (x: number, y: number, z: number, rad: number, key: string) => (
    <group key={key}>
      <mesh position={[x, y, z - 0.07]} castShadow>
        <torusGeometry args={[rad, rad * 0.17, 12, 40]} />
        <meshStandardMaterial color={tinta} roughness={0.6} /></mesh>
      <mesh position={[x, y, z]} castShadow>
        <torusGeometry args={[rad * 0.88, rad * 0.1, 12, 40]} />
        <meshStandardMaterial color={krem} roughness={0.55} emissive={krem} emissiveIntensity={0.14} /></mesh>
      {[0, 1, 2, 3].map(i => (
        <Box key={'jari' + i} p={[x, y, z]} s={[rad * 1.72, rad * 0.13, 0.09]}
          r={[0, 0, i * Math.PI / 4 + 0.3]} c={badan[i % 4]} e={0.08} />))}
      <Cyl p={[x, y, z + 0.04]} r={[Math.PI / 2, 0, 0]} rt={rad * 0.24} h={0.2} c="#a63d2a" e={0.16} />
    </group>);
  const drum = (x: number, y: number, z: number, i: number) => (
    <group key={'drum60' + i}>
      <Cyl p={[x, y, z - 0.06]} rt={0.4} h={0.84} c={tinta} />
      <Cyl p={[x, y, z]} rt={0.36} h={0.8} c={badan[i % 4]} e={0.1} />
      {[-0.24, 0.02, 0.28].map((dy, k) => (
        <Cyl key={'pita' + k} p={[x, y + dy, z]} rt={0.385} h={0.09} c={k === 1 ? krem : tinta} e={k === 1 ? 0.2 : 0.02} />))}
      <mesh position={[x, y + 0.62, z + 0.1]} castShadow>
        <torusGeometry args={[0.27, 0.07, 10, 30]} />
        <meshStandardMaterial color={badan[(i + 2) % 4]} roughness={0.6}
          emissive={badan[(i + 2) % 4]} emissiveIntensity={0.1} /></mesh>
    </group>);
  if (!senja) return (<group>
    {tangki(-2.6, 4.7, -1.2, 0.58, 1.8, badan[0], 'tangki60a')}
    {/* semaphore besar bidang tengah belakang jalur Sam */}
    <Cyl p={[0.15, 4.35, -3.3]} rt={0.09} h={2.3} c={tinta} />
    <Box p={[0.62, 5.32, -3.3]} s={[1.15, 0.2, 0.08]} r={[0, 0, -0.42]} c="#c84a3a" e={0.2} />
    <Box p={[0.62, 5.32, -3.24]} s={[0.34, 0.21, 0.08]} r={[0, 0, -0.42]} c={krem} e={0.24} />
    <Cyl p={[0.15, 5.5, -3.24]} r={[Math.PI / 2, 0, 0]} rt={0.21} h={0.09} c={krem} e={0.3} />
    <Cyl p={[0.15, 5.5, -3.18]} r={[Math.PI / 2, 0, 0]} rt={0.11} h={0.09} c="#a63d2a" e={0.25} />
    {roda(-2.7, 2.3, 2.6, 0.72, 'roda60a')}
    {roda(3.7, 2.6, 1.7, 0.62, 'roda60b')}
    {[-1.85, -0.95, -0.05, 0.85, 1.75].map((x, i) => drum(x, 0.85, 3.2, i))}
  </group>);
  return (<group>
    {tangki(2.9, 4.55, -2.6, 0.66, 1.95, badan[2], 'tangki60b')}
    {tangki(-3.2, 4.35, -2.8, 0.58, 1.7, badan[1], 'tangki60c')}
    {/* jembatan lengkung siluet belakang kereta, segmen bertepi tinta */}
    {Array.from({length: 13}, (_, i) => {
      const a = Math.PI * (0.08 + i * 0.07);
      const x = Math.cos(a) * 2.7, y = 3.55 + Math.sin(a) * 1.3;
      return (<group key={'lengkung60' + i}>
        <Box p={[x, y, -3.75]} s={[0.62, 0.3, 0.1]} r={[0, 0, a - Math.PI / 2]} c={tinta} />
        <Box p={[x, y, -3.68]} s={[0.54, 0.22, 0.1]} r={[0, 0, a - Math.PI / 2]}
          c={i % 2 ? krem : badan[3]} e={0.14} />
      </group>);
    })}
    {roda(3.9, 1.3, 4.4, 0.62, 'roda60c')}
    {[-3.9, -3.05, 3.05, 3.9].map((x, i) => drum(x, 0.65, 4.6, i + 1))}
  </group>);
};

// r61: siluet di ZONA TERBUKTI TERLIHAT kamera — semaphore t03 (arm kedua,
// tangga, baris cakram sinyal, rumah lampu, kabinet dasar melawan bidang
// langit) dan tangki atas atap t15 (baris tangki atas, pipa penghubung,
// roda katup, cerobong, brace trestle). Langit t03: BIDANG LANGIT BIRU
// NADA TENGAH bertekstur sapuan di z-7,9 (di depan awan gumpalan r56 +
// overlay, di belakang MassaSet/semaphore; uji z-13 terbukti langit
// turun 24,6 -> 23,4 + bidang terang meledak 29,6 karena biru terang
// tersaturasi clip, jadi nada digelapkan V<175) menggantikan awan putih/overlay gelap di bidang
// atas — BUKAN overlay ditipiskan (r60 terbukti terang meledak 32,1).
// Nada biru V<200 supaya bidang terang tidak naik; tepi bawah memudar.
const bidangLangitR61Tex = () => makeTex('bidang-langit-r61', 1024, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, 'rgba(34,72,134,1)');
  gr.addColorStop(0.55, 'rgba(46,92,154,1)');
  gr.addColorStop(0.82, 'rgba(60,110,170,0.94)');
  gr.addColorStop(1, 'rgba(72,122,180,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 90; i++) {
    g.save();
    g.translate(rnd(3101 + i * 17) * 1024, rnd(3111 + i * 19) * 430);
    g.rotate(-0.03 + (rnd(3121 + i * 23) - 0.5) * 0.08);
    g.fillStyle = ['rgba(112,152,206,0.20)', 'rgba(26,60,120,0.20)', 'rgba(88,132,192,0.18)'][i % 3];
    g.beginPath();
    g.ellipse(0, 0, 120 + rnd(3131 + i * 29) * 220, 12 + rnd(3141 + i * 31) * 20, 0, 0, 7);
    g.fill(); g.restore();
  }
  // pita awan tipis tetap biru dominan, bukan putih
  for (let i = 0; i < 14; i++) {
    g.save();
    g.translate(rnd(3201 + i * 37) * 1024, 30 + rnd(3211 + i * 41) * 330);
    g.fillStyle = 'rgba(128,166,214,0.30)';
    g.beginPath();
    g.ellipse(0, 0, 150 + rnd(3221 + i * 43) * 200, 16 + rnd(3231 + i * 47) * 18, -0.02, 0, 7);
    g.fill(); g.restore();
  }
});
const SiluetZonaR61: React.FC<{senja?: boolean}> = ({senja}) => {
  const tinta = senja ? '#3a2618' : '#2c1c12';
  const krem = senja ? '#e8c898' : '#f2e2c2';
  const badan = senja ? ['#8a6248', '#546a86', '#b98a72', '#6e7a5e'] : ['#4a7a8c', '#7a8aa8', '#a86a4a', '#5e8a7a'];
  const tangkiAtas = (x: number, y: number, z: number, rt: number, h: number, c: string, key: string) => (
    <group key={key}>
      <Cyl p={[x, y, z - 0.07]} r={[0, 0, Math.PI / 2]} rt={rt * 1.1} h={h * 1.04} c={tinta} />
      <Cyl p={[x, y, z]} r={[0, 0, Math.PI / 2]} rt={rt} h={h} c={c} e={0.12} />
      {[-0.34, 0, 0.34].map((t, i) => (
        <Cyl key={'pita' + i} p={[x + t * h, y, z]} r={[0, 0, Math.PI / 2]} rt={rt * 1.05} h={0.09}
          c={i === 1 ? krem : tinta} e={i === 1 ? 0.22 : 0.02} />))}
      <Sph p={[x - h / 2, y, z]} rad={rt} s={[0.55, 1, 1]} c={c} e={0.12} />
      <Sph p={[x + h / 2, y, z]} rad={rt} s={[0.55, 1, 1]} c={c} e={0.12} />
      <mesh position={[x, y + rt + 0.2, z]} castShadow>
        <torusGeometry args={[0.2, 0.05, 10, 26]} />
        <meshStandardMaterial color="#a63d2a" roughness={0.5} emissive="#a63d2a" emissiveIntensity={0.18} /></mesh>
      <Cyl p={[x, y + rt + 0.02, z]} rt={0.06} h={0.26} c={tinta} />
    </group>);
  if (!senja) return (<group>
    {/* bidang langit biru nada tengah bidang atas t03 */}
    <mesh position={[0.4, 6.5, -7.9]}>
      <planeGeometry args={[30, 10.5]} />
      <meshBasicMaterial map={bidangLangitR61Tex()} transparent /></mesh>
    {/* kabin sinyal biru nada tengah di zona semaphore: bidang biru
        subjek bidang tengah (uji bidang langit saja langit tetap 23,6
        karena bangunan menutup bidang bawahnya) */}
    <Box p={[-0.7, 3.55, -3.62]} s={[2.86, 2.46, 0.12]} c={tinta} />
    <Box p={[-0.7, 3.55, -3.55]} s={[2.7, 2.3, 0.18]} map={bidangLangitR61Tex()} />
    <Box p={[-0.7, 4.86, -3.5]} s={[3.05, 0.24, 0.55]} r={[0, 0, 0.05]} c={tinta} />
    <Box p={[-0.7, 4.72, -3.42]} s={[2.9, 0.1, 0.1]} c={krem} e={0.18} />
    {[-1.75, -1.15, -0.55, 0.05].map((x, i) => (
      <Box key={'batten61' + i} p={[x, 3.55, -3.44]} s={[0.09, 2.3, 0.06]} c={tinta} />))}
    <Box p={[-1.45, 3.95, -3.43]} s={[0.72, 0.85, 0.06]} c={krem} e={0.2} />
    <Box p={[-1.45, 3.95, -3.4]} s={[0.56, 0.69, 0.06]} c="#2e4a66" e={0.1} />
    <Box p={[-1.45, 3.95, -3.37]} s={[0.07, 0.69, 0.04]} c={krem} e={0.2} />
    <Box p={[0.32, 3.3, -3.43]} s={[0.66, 1.7, 0.06]} c={krem} e={0.16} />
    <Box p={[0.32, 3.3, -3.4]} s={[0.52, 1.56, 0.06]} c={badan[2]} e={0.12} />
    {/* semaphore diperkaya di zona terbukti terlihat (x0,15 z-3,3) */}
    <Box p={[0.5, 6.02, -3.42]} s={[2.1, 0.13, 0.09]} c={tinta} />
    {[-0.35, 0.5, 1.35].map((x, i) => (
      <group key={'cakram61' + i}>
        <Cyl p={[x, 6.02, -3.4]} r={[Math.PI / 2, 0, 0]} rt={0.25} h={0.08} c={tinta} />
        <Cyl p={[x, 6.02, -3.34]} r={[Math.PI / 2, 0, 0]} rt={0.19} h={0.08}
          c={['#c84a3a', krem, '#3f8a7a'][i]} e={0.24} />
        <Cyl p={[x, 6.02, -3.3]} r={[Math.PI / 2, 0, 0]} rt={0.1} h={0.08} c={tinta} />
      </group>))}
    <Sph p={[0.15, 5.78, -3.3]} rad={0.14} c="#a63d2a" e={0.2} />
    {/* arm kedua lebih rendah, arah lawan */}
    <Box p={[-0.32, 4.72, -3.36]} s={[1.05, 0.18, 0.08]} r={[0, 0, 0.38]} c={tinta} />
    <Box p={[-0.32, 4.72, -3.3]} s={[0.95, 0.13, 0.08]} r={[0, 0, 0.38]} c="#c84a3a" e={0.2} />
    <Box p={[-0.62, 4.61, -3.26]} s={[0.3, 0.14, 0.08]} r={[0, 0, 0.38]} c={krem} e={0.24} />
    <Cyl p={[0.15, 4.9, -3.24]} r={[Math.PI / 2, 0, 0]} rt={0.16} h={0.09} c={krem} e={0.28} />
    <Cyl p={[0.15, 4.9, -3.18]} r={[Math.PI / 2, 0, 0]} rt={0.08} h={0.09} c="#2e7a5e" e={0.25} />
    {/* brace diagonal + pemberat */}
    <Box p={[0.55, 4.95, -3.38]} s={[1.15, 0.09, 0.07]} r={[0, 0, -0.72]} c={tinta} />
    <Cyl p={[0.92, 4.55, -3.34]} r={[Math.PI / 2, 0, 0]} rt={0.2} h={0.1} c={tinta} />
    <Cyl p={[0.92, 4.55, -3.28]} r={[Math.PI / 2, 0, 0]} rt={0.14} h={0.1} c={badan[2]} e={0.12} />
    {/* tangga semaphore: rel + anak tangga nada tengah */}
    {[0.24, 0.82].map((x, i) => (
      <Box key={'rel61' + i} p={[x, 4.15, -3.18]} s={[0.07, 2.5, 0.07]} c={tinta} />))}
    {Array.from({length: 8}, (_, i) => (
      <Box key={'anak61' + i} p={[0.53, 3.08 + i * 0.3, -3.18]} s={[0.58, 0.07, 0.07]}
        c={i % 2 ? krem : badan[0]} e={0.16} />))}
    {/* rumah lampu + kabinet dasar ber-outline */}
    <Box p={[-0.42, 5.28, -3.3]} s={[0.42, 0.56, 0.3]} c={tinta} />
    <Box p={[-0.42, 5.28, -3.13]} s={[0.32, 0.44, 0.06]} c={badan[0]} e={0.14} />
    <Cyl p={[-0.42, 5.34, -3.08]} r={[Math.PI / 2, 0, 0]} rt={0.11} h={0.06} c="#ffd98a" e={0.5} />
    <Box p={[0.15, 2.78, -3.3]} s={[0.85, 0.95, 0.42]} c={tinta} />
    <Box p={[0.15, 2.78, -3.07]} s={[0.7, 0.8, 0.06]} c={badan[3]} e={0.12} />
    <Box p={[0.15, 2.78, -3.03]} s={[0.06, 0.8, 0.04]} c={krem} e={0.18} />
  </group>);
  return (<group>
    {/* baris tangki atas di zona tangki atas atap terbukti terlihat t15 */}
    {tangkiAtas(1.15, 5.42, -3.15, 0.46, 1.55, badan[1], 'tangki61a')}
    {tangkiAtas(-1.7, 5.28, -3.25, 0.42, 1.4, badan[0], 'tangki61b')}
    {tangkiAtas(4.35, 5.5, -3.3, 0.4, 1.25, badan[3], 'tangki61c')}
    {/* pipa penghubung mendatar + tegak antar tangki */}
    <Cyl p={[0.1, 5.02, -3.2]} r={[0, 0, Math.PI / 2]} rt={0.09} h={6.4} c={tinta} />
    <Cyl p={[0.1, 5.02, -3.14]} r={[0, 0, Math.PI / 2]} rt={0.06} h={6.4} c={krem} e={0.16} />
    {[2.9, -3.2, 1.15, -1.7].map((x, i) => (
      <Cyl key={'pipa61' + i} p={[x, 4.95, -3.05]} rt={0.07} h={0.85} c={tinta} />))}
    {/* cerobong ber-outline tinta kanan atas */}
    <Cyl p={[5.35, 4.9, -3.4]} rt={0.3} rb={0.38} h={2.1} c={tinta} />
    <Cyl p={[5.35, 4.9, -3.34]} rt={0.24} rb={0.31} h={2.1} c={badan[2]} e={0.1} />
    <Cyl p={[5.35, 5.98, -3.34]} rt={0.38} h={0.18} c={tinta} />
    <Cyl p={[5.35, 5.45, -3.3]} rt={0.3} h={0.12} c={krem} e={0.16} />
    {/* brace trestle diagonal bawah tangki utama */}
    {[2.35, 3.45, -3.75, -2.65].map((x, i) => (
      <Box key={'brace61' + i} p={[x, 3.55, -2.75]} s={[0.12, 1.5, 0.12]}
        r={[0, 0, i % 2 ? -0.5 : 0.5]} c={tinta} />))}
    <Box p={[2.9, 3.62, -2.72]} s={[1.9, 0.14, 0.12]} c={krem} e={0.14} />
    <Box p={[-3.2, 3.5, -2.9]} s={[1.7, 0.14, 0.12]} c={krem} e={0.14} />
  </group>);
};

const SiluetHorizonR62: React.FC<{senja?: boolean}> = ({senja}) => {
  const tinta = senja ? '#3a2618' : '#2c1c12';
  const krem = senja ? '#f0d0a0' : '#f2e2c2';
  if (!senja) return (<group>
    {/* kanopi stasiun biru subjek bidang atas kiri/kanan t03: bidang biru
        yang benar-benar terlihat di depan langit, bukan bidang langit lagi */}
    {[-3.1, 3.55].map((x, i) => (<group key={'kanopi62' + i}>
      <Box p={[x, 5.62, -3.95]} s={[3.5, 0.16, 1.7]} r={[0.42, 0, i ? -0.06 : 0.06]} c={tinta} />
      <Box p={[x, 5.7, -3.9]} s={[3.34, 0.14, 1.56]} r={[0.42, 0, i ? -0.06 : 0.06]}
        map={bahanSubjekR63Tex('kanopi62-'+i, ['#35749e','#2e6aa8','#8abcc8','#1e4468'], 6400+i*41)} e={0.05} />
      {[-1.35, -0.68, 0, 0.68, 1.35].map((dx, k) => (
        <Box key={'rusuk62' + k} p={[x + dx, 5.78, -3.86]} s={[0.09, 0.1, 1.6]}
          r={[0.42, 0, i ? -0.06 : 0.06]} c={k % 2 ? krem : tinta} e={k % 2 ? 0.2 : 0.02} />))}
      <Box p={[x, 5.28, -3.28]} s={[3.44, 0.2, 0.12]} c={krem} e={0.2} />
      {Array.from({length: 9}, (_, k) => (
        <Box key={'valance62' + k} p={[x - 1.52 + k * 0.38, 5.08, -3.26]} s={[0.2, 0.24, 0.08]}
          c={k % 2 ? '#c84a3a' : '#3f8a7a'} e={0.18} />))}
    </group>))}
    {/* tangki air biru besar kanan atas, outline tinta + pita krem */}
    <Cyl p={[4.15, 6.55, -4.38]} r={[0, 0, Math.PI / 2]} rt={0.73} h={2.5} c={tinta} />
    <Cyl p={[4.15, 6.55, -4.3]} r={[0, 0, Math.PI / 2]} rt={0.7} h={2.42} map={bahanSubjekR63Tex('tangki62', ['#35749e','#2e6aa8','#9ac4d8','#1e4468'], 6500)} e={0.05} />
    {[-0.8, 0, 0.8].map((dx, i) => (
      <Cyl key={'pita62' + i} p={[4.15 + dx, 6.55, -4.22]} r={[0, 0, Math.PI / 2]}
        rt={0.72} h={0.13} c={i === 1 ? krem : tinta} e={i === 1 ? 0.22 : 0.02} />))}
    <Sph p={[2.94, 6.55, -4.22]} rad={0.7} s={[0.55, 1, 1]} c="#35749e" e={0.14} />
    <Sph p={[5.36, 6.55, -4.22]} rad={0.7} s={[0.55, 1, 1]} c="#35749e" e={0.14} />
    {/* panel biru nada tengah muka scaffold bawah-kiri/kanan terlihat kamera */}
    {[-2.85, 3.35].map((x, i) => (<group key={'panel62' + i}>
      <Box p={[x, 2.05, 1.85]} s={[1.85, 1.5, 0.1]} c={tinta} />
      <Box p={[x, 2.05, 1.91]} s={[1.7, 1.36, 0.1]} map={bahanSubjekR63Tex('panel62-'+i, ['#35749e','#2e6aa8','#8abcc8','#1e4468'], 6600+i*43)} e={0.05} />
      {[-0.55, 0, 0.55].map((dx, k) => (
        <Box key={'batten62' + k} p={[x + dx, 2.05, 1.98]} s={[0.09, 1.36, 0.05]}
          c={k === 1 ? krem : tinta} e={k === 1 ? 0.2 : 0.02} />))}
      <Box p={[x, 2.61, 1.98]} s={[1.7, 0.1, 0.05]} c={krem} e={0.2} />
    </group>))}
  </group>);
  return (<group>
    {/* t15: siluet terang fajar bidang atas - pita awan pucat, lentera krem,
        pita terang tangki; menaikkan tepi tanpa menambah bidang gelap */}
    {[[-2.6, 6.35, 3.6], [1.2, 6.75, 4.4], [4.6, 6.2, 3.2]].map(([x, y, w], i) => (
      <AwanSapuanR63 key={'awan62' + i} p={[x, y, -4.6]} w={w} h={1.05} seed={6700+i*47} />))}
    {/* r84: lentera krem t15 DICABUT */}
    <Cyl p={[0.1, 5.02, -3.02]} r={[0, 0, Math.PI / 2]} rt={0.045} h={6.6} c={krem} e={0.3} />
    {[1.15, -1.7, 4.35].map((x, i) => (
      <Cyl key={'pitaterang62' + i} p={[x, [5.42, 5.28, 5.5][i], -3.02]} r={[0, 0, Math.PI / 2]}
        rt={[0.5, 0.46, 0.44][i]} h={0.16} c={krem} e={0.34} />))}
  </group>);
};
// r65: tepi dari struktur subjek nyata berbingkai di atas bidang sepalet r64.
// Panel abu t15 dipecah jadi muka gerbong terbaca (jendela berbingkai+kaca+
// muntin, rel pinggang krem, panel bawah berbingkai, tiang, rivet); t03
// deret jendela clerestory di bawah atap + rel atap. Tanpa tekstur coretan.
const StrukturGerbongR65: React.FC<{senja?: boolean}> = ({senja}) => {
  const tinta = senja ? '#33200f' : '#2c1c12';
  const krem = senja ? '#f2d6a4' : '#f2e2c2';
  const kaca = senja ? '#e8a868' : '#66706e';
  const kayu = senja ? '#7a4a30' : '#6e5238';
  const jendela = (x:number,y:number,z:number,w:number,h:number,k:string) => (<group key={k}>
    <Box p={[x,y,z]} s={[w+0.16,h+0.16,0.07]} c={tinta} />
    <Box p={[x,y,z+0.03]} s={[w+0.06,h+0.06,0.07]} c={krem} e={0.18} />
    <Box p={[x,y,z+0.06]} s={[w,h,0.07]} c={kaca} e={senja?0.35:0.1} />
    {senja && <group>
      <Box p={[x,y+h*0.3,z+0.09]} s={[w,h*0.42,0.04]} c="#4a2c34" e={0.08} />
      <Box p={[x,y-h*0.18,z+0.09]} s={[w*0.52,h*0.58,0.04]} c="#c97e42" e={0.22} />
      <Sph p={[x,y-h*0.08,z+0.12]} rad={w*0.13} c="#ffe0a0" e={0.55} />
      <Box p={[x,y-h*0.34,z+0.11]} s={[w*0.34,h*0.24,0.04]} c="#3a2430" />
      {[-1,1].map((d,i)=>(<group key={'tirai65'+i}>
        <Box p={[x+d*w*0.42,y,z+0.12]} s={[w*0.16,h,0.045]} c="#6e2f38" e={0.08} />
        <Box p={[x+d*w*0.38,y,z+0.14]} s={[0.045,h*0.92,0.04]} c="#a85a58" e={0.12} />
        <Box p={[x+d*w*0.47,y,z+0.14]} s={[0.04,h*0.92,0.04]} c="#47202c" />
        <Box p={[x+d*w*0.42,y-h*0.18,z+0.15]} s={[w*0.12,0.04,0.04]} r={[0,0,d*0.35]} c="#9a6a52" e={0.06} />
      </group>))}
      <Box p={[x,y+h*0.44,z+0.13]} s={[w,h*0.13,0.045]} c="#7c3740" e={0.08} />
    </group>}
    <Box p={[x,y,z+0.1]} s={[0.07,h,0.05]} c={tinta} />
    <Box p={[x,y+ h*0.18,z+0.1]} s={[w,0.07,0.05]} c={tinta} />
    <Box p={[x-w*0.22,y+h*0.22,z+0.1]} s={[0.13,h*0.5,0.04]} r={[0,0,0.35]} c={krem} e={0.35} />
  </group>);
  if (!senja) return (<group>
    {[-3.45,0,3.45].map((x,i)=>(<group key={'st65'+i}>
      <Box p={[x,2.98,1.6]} s={[3.46,0.13,0.09]} c={tinta} />
      <Box p={[x,2.88,1.62]} s={[3.46,0.07,0.09]} c={krem} e={0.2} />
      <Box p={[x,2.26,1.6]} s={[3.46,0.11,0.09]} c={kayu} />
      {[-1.25,-0.42,0.42,1.25].map((dx,k)=>jendela(x+dx,2.6,1.6,0.52,0.42,'jw65'+i+'-'+k))}
      {[-1.68,-0.84,0,0.84,1.68].map((dx,k)=><Box key={'tiang65'+k} p={[x+dx,2.6,1.62]} s={[0.11,0.78,0.09]} c={tinta} />)}
    </group>))}
  </group>);
  return (<group>
    {[-3.45,0,3.45].map((x,i)=>(<group key={'st65s'+i}>
      <Box p={[x,2.34,1.6]} s={[3.46,0.15,0.09]} c={tinta} />
      <Box p={[x,2.22,1.62]} s={[3.46,0.08,0.09]} c={krem} e={0.22} />
      <Box p={[x,1.08,1.62]} s={[3.46,0.1,0.09]} c={krem} e={0.2} />
      <Box p={[x,0.24,1.6]} s={[3.46,0.16,0.09]} c={tinta} />
      {[-1.15,0,1.15].map((dx,k)=>(<group key={'bay65'+k}>
        {jendela(x+dx,1.68,1.6,0.68,0.78,'jws65'+i+'-'+k)}
        <Box p={[x+dx,0.66,1.6]} s={[0.92,0.68,0.07]} c={tinta} />
        <Box p={[x+dx,0.66,1.64]} s={[0.8,0.56,0.07]} c={kayu} e={0.08} />
        <Box p={[x+dx,0.66,1.68]} s={[0.62,0.4,0.05]} c="#8a6248" e={0.1} />
      </group>))}
      {[-1.7,-0.58,0.58,1.7].map((dx,k)=><Box key={'tiangs65'+k} p={[x+dx,1.28,1.64]} s={[0.13,2.06,0.09]} c={tinta} />)}
      {Array.from({length:11},(_,k)=><Sph key={'riv65'+k} p={[x-1.55+k*0.31,0.24,1.68]} rad={0.045} c={krem} e={0.3} />)}
    </group>))}
  </group>);
};

// r66: struktur berbingkai nyata yang sama dengan r65 ke subjek terlihat
// t04 (kabin loko + gerbong kiri) dan t13 (dua gerbong ikut grup kereta
// bergerak). Jendela besar berbingkai tinta/krem, kaca bernada dalam +
// tirai berlipat (bukan bidang datar), rel pinggang, panel bawah
// berbingkai, tiang dan rivet di z 1,06, di depan slat lama tetapi di
// belakang tokoh/kerumunan/papan, jadi aksi tuas dan kaget tidak tertutup.
const StrukturR66: React.FC<{mode: string}> = ({mode}) => {
  const senja = mode === 't13';
  const tinta = '#2c1a10', krem = senja ? '#efd2a0' : '#f2e2c2';
  const kayu = senja ? '#74452e' : '#6e4a34';
  const tirai = senja ? '#6e2f38' : '#7c3a3a';
  const jendela = (x:number,y:number,z:number,w:number,h:number,k:string) => (<group key={k}>
    <Box p={[x,y,z]} s={[w+0.18,h+0.18,0.07]} c={tinta} />
    <Box p={[x,y,z+0.03]} s={[w+0.07,h+0.07,0.07]} c={krem} e={0.16} />
    <Box p={[x,y,z+0.06]} s={[w,h,0.07]} c={senja ? '#4a2c34' : '#334c5c'} e={0.1} />
    <Box p={[x,y-h*0.16,z+0.09]} s={[w*0.54,h*0.62,0.04]} c={senja ? '#c97e42' : '#6d8a96'} e={senja ? 0.22 : 0.14} />
    <Box p={[x-w*0.13,y+h*0.2,z+0.1]} s={[0.12,h*0.52,0.04]} r={[0,0,0.32]} c={senja ? '#ffe0a0' : '#d8e8ee'} e={0.3} op={0.85} />
    <Box p={[x,y-h*0.36,z+0.1]} s={[w*0.36,h*0.22,0.04]} c="#33242e" />
    {[-1,1].map((d,i)=>(<group key={'tirai66'+i}>
      <Box p={[x+d*w*0.42,y,z+0.12]} s={[w*0.16,h,0.045]} c={tirai} e={0.07} />
      <Box p={[x+d*w*0.38,y,z+0.14]} s={[0.045,h*0.92,0.04]} c="#b06a62" e={0.1} />
      <Box p={[x+d*w*0.47,y,z+0.14]} s={[0.04,h*0.92,0.04]} c="#47202c" />
      <Box p={[x+d*w*0.42,y-h*0.16,z+0.15]} s={[w*0.12,0.04,0.04]} r={[0,0,d*0.35]} c="#9a6a52" e={0.06} />
    </group>))}
    <Box p={[x,y+h*0.44,z+0.13]} s={[w,h*0.13,0.045]} c={tirai} e={0.07} />
    <Box p={[x,y,z+0.16]} s={[0.07,h,0.05]} c={tinta} />
    <Box p={[x,y+h*0.16,z+0.16]} s={[w,0.07,0.05]} c={tinta} />
  </group>);
  const muka = (cx:number,k:string) => (<group key={k}>
    <Box p={[cx,2.78,1.06]} s={[4.56,0.15,0.09]} c={tinta} />
    <Box p={[cx,2.67,1.08]} s={[4.56,0.08,0.09]} c={krem} e={0.2} />
    <Box p={[cx,1.52,1.08]} s={[4.56,0.1,0.09]} c={krem} e={0.18} />
    <Box p={[cx,0.86,1.06]} s={[4.56,0.16,0.09]} c={tinta} />
    {[-1.65,-0.55,0.55,1.65].map((dx,i)=>(<group key={'bay66'+i}>
      {jendela(cx+dx,2.12,1.06,0.7,0.88,'jw66'+k+i)}
      <Box p={[cx+dx,1.2,1.06]} s={[0.92,0.5,0.07]} c={tinta} />
      <Box p={[cx+dx,1.2,1.1]} s={[0.8,0.39,0.07]} c={kayu} e={0.07} />
      <Box p={[cx+dx,1.2,1.14]} s={[0.62,0.24,0.05]} c={senja ? '#8a6248' : '#947052'} e={0.09} />
    </group>))}
    {[-2.2,-1.1,0,1.1,2.2].map((dx,i)=><Box key={'tiang66'+i} p={[cx+dx,1.82,1.1]} s={[0.13,1.98,0.09]} c={tinta} />)}
    {Array.from({length:15},(_,i)=><Sph key={'riv66'+i} p={[cx-2.1+i*0.3,0.86,1.14]} rad={0.045} c={krem} e={0.28} />)}
  </group>);
  if (mode === 't13') return <group>{muka(1.1,'a13')}{muka(-4.1,'b13')}</group>;
  return (<group>
    {muka(-4.6,'a04')}
    {/* kabin loko dunia x -0,75: jendela besar berbingkai + panel bawah */}
    <Box p={[-0.75,3.34,1.06]} s={[1.98,0.15,0.09]} c={tinta} />
    <Box p={[-0.75,3.23,1.08]} s={[1.98,0.08,0.09]} c={krem} e={0.2} />
    {jendela(-0.75,2.52,1.06,1.02,1.02,'kabin66')}
    <Box p={[-0.75,1.9,1.08]} s={[1.98,0.1,0.09]} c={krem} e={0.18} />
    {[-0.5,0.5].map((dx,i)=>(<group key={'panelkabin66'+i}>
      <Box p={[-0.75+dx,1.42,1.06]} s={[0.84,0.72,0.07]} c={tinta} />
      <Box p={[-0.75+dx,1.42,1.1]} s={[0.72,0.6,0.07]} c={kayu} e={0.07} />
      <Box p={[-0.75+dx,1.42,1.14]} s={[0.54,0.42,0.05]} c="#947052" e={0.09} />
    </group>))}
    {[-1.7,0.2].map((x,i)=><Box key={'tiangkabin66'+i} p={[x,2.05,1.1]} s={[0.13,2.5,0.09]} c={tinta} />)}
    {Array.from({length:7},(_,i)=><Sph key={'rivkabin66'+i} p={[-1.62+i*0.29,0.98,1.14]} rad={0.045} c={krem} e={0.28} />)}
  </group>);
};

// r67: boiler t04 jadi silinder baja berlapis nyata, kisi slat r50 dicabut.
// Tekstur kanvas: UV silinder (u=keliling, v=panjang sumbu) -- sapuan baja
// memanjang sumbu (vertikal kanvas), kolam nada besar, 5 sambungan pelat
// keliling + rivet di sambungan, wash karat hangat tipis; bukan jeruji.
// Geometri: cangkang r0,94 di atas boiler asli r0,92, pita keliling timbul,
// smokebox gelap + pintu, rel tangan + penyangga, pipa bawah. Tuas/George
// z1,95 di depan, aksi tidak tertutup.
const bajaR67Tex = () => makeTex('boiler-baja-r67', 1024, 1024, (g) => {
  const gr = g.createLinearGradient(0, 0, 1024, 0);
  gr.addColorStop(0, '#39434f'); gr.addColorStop(0.3, '#5d6b78');
  gr.addColorStop(0.55, '#46525e'); gr.addColorStop(0.82, '#2e3742'); gr.addColorStop(1, '#39434f');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 46; i++) { const x = rnd(6700+i*131)*1024, y = rnd(6700+i*137)*1024, r = 90+rnd(6700+i*139)*240;
    const rg = g.createRadialGradient(x, y, 4, x, y, r);
    const col = ['150,168,184','34,42,54','110,128,146','146,112,82'][i%4];
    rg.addColorStop(0, `rgba(${col},${i%4===3?0.16:0.24})`); rg.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  for (let i = 0; i < 340; i++) { g.save();
    g.translate(rnd(6900+i*173)*1024, rnd(6900+i*179)*1024);
    g.rotate(Math.PI/2 + (rnd(6900+i*181)-0.5)*0.08);
    g.fillStyle = ['rgba(196,212,228,0.16)','rgba(26,32,42,0.20)','rgba(132,150,168,0.15)','rgba(168,132,96,0.10)'][i%4];
    g.beginPath(); g.ellipse(0, 0, 70+rnd(6900+i*193)*190, 3+rnd(6900+i*197)*8, 0, 0, 7); g.fill(); g.restore(); }
  [0.14, 0.34, 0.54, 0.74, 0.92].forEach((f, k) => { const y = f*1024;
    g.fillStyle = 'rgba(16,20,28,0.72)'; g.fillRect(0, y-4, 1024, 8);
    g.fillStyle = 'rgba(214,228,240,0.38)'; g.fillRect(0, y+4, 1024, 4);
    for (let i = 0; i < 36; i++) { const x = 14+i*28.4;
      g.fillStyle = 'rgba(20,26,36,0.85)'; g.beginPath(); g.arc(x, y+22, 6.5, 0, 7); g.fill();
      g.fillStyle = 'rgba(226,238,248,0.65)'; g.beginPath(); g.arc(x-2, y+20, 2.4, 0, 7); g.fill(); } });
  for (let i = 0; i < 60; i++) { g.save();
    g.translate(rnd(7100+i*199)*1024, rnd(7100+i*211)*1024);
    g.fillStyle = i%2 ? 'rgba(150,104,70,0.13)' : 'rgba(20,26,36,0.16)';
    g.beginPath(); g.ellipse(0, 0, 8+rnd(7100+i*223)*26, 30+rnd(7100+i*227)*110, 0, 0, 7); g.fill(); g.restore(); }
});
const BoilerBajaR67: React.FC = () => (<group>
  <Cyl p={[2.1, 1.85, 0]} r={[0, 0, Math.PI/2]} rt={0.94} h={3.38} seg={48} map={bajaR67Tex()} e={0.04} />
  {[0.72, 1.52, 2.32, 3.08].map((x, i) => <group key={'pita67'+i}>
    <Cyl p={[x, 1.85, 0]} r={[0, 0, Math.PI/2]} rt={0.978} h={0.1} seg={48} c="#232b36" e={0.04} />
    <Cyl p={[x+0.075, 1.85, 0]} r={[0, 0, Math.PI/2]} rt={0.968} h={0.035} seg={48} c="#a8875a" e={0.12} />
  </group>)}
  {/* smokebox + pintu bundar di ujung depan */}
  <Cyl p={[3.66, 1.85, 0]} r={[0, 0, Math.PI/2]} rt={0.97} h={0.52} seg={48} c="#262d38" e={0.05} />
  <Cyl p={[3.94, 1.85, 0]} r={[0, 0, Math.PI/2]} rt={0.8} h={0.08} seg={48} c="#39434f" e={0.07} />
  <Sph p={[4.0, 1.85, 0]} rad={0.17} c="#a8875a" e={0.18} />
  {/* rel tangan memanjang + penyangga, pipa uap bawah */}
  <Cyl p={[2.05, 2.28, 0.99]} r={[0, 0, Math.PI/2]} rt={0.032} h={3.1} seg={16} c="#c8d2dc" e={0.22} />
  {[0.7, 1.4, 2.1, 2.8, 3.4].map((x, i) =>
    <Cyl key={'sangga67'+i} p={[x, 2.28, 0.9]} r={[Math.PI/2, 0, 0]} rt={0.026} h={0.2} seg={12} c="#2c3542" />)}
  <Cyl p={[2.0, 1.18, 0.72]} r={[0, 0, Math.PI/2]} rt={0.075} h={3.0} seg={20} c="#8a6f4c" e={0.12} />
  {[0.85, 1.9, 2.95].map((x, i) =>
    <Cyl key={'klem67'+i} p={[x, 1.18, 0.72]} r={[0, 0, Math.PI/2]} rt={0.095} h={0.07} seg={20} c="#2c3542" />)}
</group>);

// r68: foreground dek/rel t03 berbingkai nyata di atas scaffold bawah
// yang benar-benar terlihat kamera: uji z 3,38/y 1,02 terbukti identik
// r67 (di bawah frame kamera y~4,1); z 0,80/y 2,60 tertutup foreground
// lama; z 1,90/y 3,05 terbukti raksasa menutup kaki/roda, diskala 0,45
// ke z ~1,42/y pusat ~3,01 (pita bawah frame, rivet tidak raksasa).
// Bay panel nada tengah kayu/teal/slate berbingkai tinta + garis krem
// tipis, brace diagonal bergantian, rel atas/bawah + tiang, papan dek
// miring di puncak, rivet sudut. Krem hanya garis tipis dan panel nada
// tengah supaya terang t03 tetap ~17,5; Sam/roda di atas bidang ini,
// aksi tidak tertutup.

// r76: tepi wide t03 lewat bidang subjek yang benar-benar terlihat kamera:
// langit sapuan awan di zona langit atas, lereng atap sirap di belakang Sam,
// papan dek foreground pita bawah. Tanpa menutup Sam/roda/caption.
const BidangTerlihatR76: React.FC = () => (<group>
  <mesh position={[0.3, 7.35, -7.55]}>
    <planeGeometry args={[17, 5.7]} />
    <meshBasicMaterial map={langitRataR78Tex()} transparent /></mesh>
  {[-3.5, 3.7].map((x, i) => (<group key={'lereng76' + i}>
    <Box p={[x, 4.78, -1.75]} s={[3.9, 0.14, 1.65]} r={[0.52, 0, i ? -0.04 : 0.04]} c="#2c1c12" />
    <Box p={[x, 4.86, -1.7]} s={[3.76, 0.12, 1.54]} r={[0.52, 0, i ? -0.04 : 0.04]}
      map={atapRataR78Tex()} e={0.05} />
    <Box p={[x, 4.38, -1.12]} s={[3.9, 0.16, 0.12]} c="#e8d9b0" e={0.2} />
  </group>))}
</group>);

// r77: bidang subjek terlihat kamera t04/t15 -- langit sapuan awan zona
// atas, lereng atap sirap belakang subjek, papan dek foreground pita
// bawah. Tuas/George t04 (z1,95) dan George/Sam t15 (z3,05, kepala di
// atas dek) tidak tertutup; caption overlay di atas semua.
const BidangTerlihatR77: React.FC<{mode: string}> = ({mode}) => mode === 't13' ? (<group>
  <mesh position={[0.3, 7.4, -8.2]}>
    <planeGeometry args={[20, 7.2]} />
    <meshBasicMaterial map={langitRataR78Tex()} transparent /></mesh>
  {[-5.2, 5.6].map((x, i) => (<group key={'lereng81t13-' + i}>
    <Box p={[x, 4.35, -2.4]} s={[4.6, 0.14, 1.7]} r={[0.52, 0, i ? -0.04 : 0.04]} c="#2c1c12" />
    <Box p={[x, 4.43, -2.35]} s={[4.46, 0.12, 1.58]} r={[0.52, 0, i ? -0.04 : 0.04]}
      map={atapRataSenjaR79Tex()} e={0.05} />
    <Box p={[x, 3.95, -1.77]} s={[4.6, 0.16, 0.12]} c="#e8c9a0" e={0.2} />
  </group>))}
  <Box p={[0, -0.55, 6.1]} s={[10.5, 1.5, 0.09]} r={[-0.38, 0, 0]} c="#2c1c12" />
  <Box p={[0, -0.51, 6.16]} s={[10.34, 1.38, 0.09]} r={[-0.38, 0, 0]}
    map={dekRataSenjaR79Tex()} e={0.06} />
</group>) : mode === 't04' ? (<group>
  <mesh position={[0.3, 7.1, -7.55]}>
    <planeGeometry args={[18, 6.4]} />
    <meshBasicMaterial map={langitRataR78Tex()} transparent /></mesh>
  {[-4.6, 4.9].map((x, i) => (<group key={'lereng77t04-' + i}>
    <Box p={[x, 3.62, -1.85]} s={[4.4, 0.14, 1.7]} r={[0.52, 0, i ? -0.04 : 0.04]} c="#2c1c12" />
    <Box p={[x, 3.70, -1.8]} s={[4.26, 0.12, 1.58]} r={[0.52, 0, i ? -0.04 : 0.04]}
      map={atapRataR78Tex()} e={0.05} />
    <Box p={[x, 3.22, -1.22]} s={[4.4, 0.16, 0.12]} c="#e8d9b0" e={0.2} />
  </group>))}
  <Box p={[0, 0.02, 4.55]} s={[9.2, 1.5, 0.09]} r={[-0.38, 0, 0]} c="#2c1c12" />
  <Box p={[0, 0.06, 4.61]} s={[9.04, 1.38, 0.09]} r={[-0.38, 0, 0]}
    map={dekRataR78Tex()} e={0.06} />
</group>) : (<group>
  {/* r100: bidang langit t15 diperbesar 20x7,2 y7,4 -> 30x13 y9,6
      menutup pita oranye tepi atas yang terungkap pitch-up r99 */}
  <mesh position={[0.3, 9.6, -8.2]}>
    <planeGeometry args={[30, 13]} />
    <meshBasicMaterial map={langitRataR78Tex()} transparent /></mesh>
  {[-4.2, 4.6].map((x, i) => (<group key={'lereng77t15-' + i}>
    <Box p={[x, 4.55, -1.85]} s={[4.2, 0.14, 1.65]} r={[0.52, 0, i ? -0.04 : 0.04]} c="#2c1c12" />
    <Box p={[x, 4.63, -1.8]} s={[4.06, 0.12, 1.54]} r={[0.52, 0, i ? -0.04 : 0.04]}
      map={atapRataSenjaR79Tex()} e={0.05} />
    <Box p={[x, 4.15, -1.22]} s={[4.2, 0.16, 0.12]} c="#e8c9a0" e={0.2} />
  </group>))}
</group>);

// r85: SATU perubahan terbesar -- foreground dek/rel/scaffold t03/t15
// DICABUT, diganti bidang tanah/peron LAPANG besar nada rata seperti
// paving acuan gajah: satu bidang horizontal luas mengisi bawah frame,
// lempeng besar 2x2 per tekstur, garis tinta tebal antarlempeng.
// Sam di atap t03 dan kepala/bahu George/Sam t15 di atas bidang ini.
const lapangR85Tex = (senja: boolean) => { const t = makeTex(senja ? 'lapang-senja-r85' : 'lapang-r85', 1024, 1024, (g) => {
  const tones = senja ? ['#6e5a63', '#7d6870', '#63525e', '#75616a'] : ['#5d6d80', '#68798c', '#546476', '#617387'];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
    g.fillStyle = tones[r * 2 + c]; g.fillRect(c * 512, r * 512, 512, 512);
    g.fillStyle = senja ? 'rgba(255,214,170,0.20)' : 'rgba(220,234,248,0.22)';
    g.fillRect(c * 512, r * 512, 512, 16);
    g.fillStyle = 'rgba(18,16,24,0.85)';
    g.fillRect(c * 512, r * 512 + 496, 512, 16); g.fillRect(c * 512 + 496, r * 512, 16, 512);
  }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1.4); return t; };
const LapangR85: React.FC<{senja?: boolean}> = ({senja}) => senja ? (<group>
  <Box p={[0, 0.55, 5.6]} s={[19, 0.18, 4.8]} c="#241a20" />
  <Box p={[0, 0.66, 5.6]} s={[18.8, 0.1, 4.65]} map={lapangR85Tex(true)} e={0.05} />
</group>) : (<group>
  <Box p={[0, 2.42, 4.7]} s={[17, 0.2, 3.6]} c="#1c222c" />
  <Box p={[0, 2.54, 4.7]} s={[16.8, 0.1, 3.45]} map={lapangR85Tex(false)} e={0.05} />
</group>);
const DekRelR68: React.FC = () => {
  const tinta = '#2c1c12', krem = '#e8d9b0';
  const panel: [string,string,string][] = [
    ['#8a6248','#5e4023','#b98a5c'], ['#3e7668','#2c5a50','#5e9a8c'],
    ['#7a5a3a','#52381e','#a87c50'], ['#4a6a7e','#334e5e','#6e8ea2'],
    ['#8a6248','#5e4023','#b98a5c'], ['#3e7668','#2c5a50','#5e9a8c']];
  return (<group position={[0,2.55,-0.1]} scale={0.45}>
    {[-2.75,-1.65,-0.55,0.55,1.65,2.75].map((x,i)=>(<group key={'bay68'+i}>
      <Box p={[x,1.02,3.38]} s={[1.04,1.08,0.07]} c={tinta} />
      <Box p={[x,1.02,3.42]} s={[0.92,0.96,0.07]}
        map={bidangPainterlyR73Tex('dek73-'+i, panel[i][0], panel[i][1], panel[i][2])} e={0.05} />
      <Box p={[x,1.44,3.46]} s={[0.92,0.055,0.04]} c={krem} e={0.16} />
      <Box p={[x,0.60,3.46]} s={[0.92,0.055,0.04]} c={krem} e={0.16} />
      <Box p={[x-0.42,1.02,3.46]} s={[0.055,0.96,0.04]} c={krem} e={0.16} />
      <Box p={[x+0.42,1.02,3.46]} s={[0.055,0.96,0.04]} c={krem} e={0.16} />
      {/* r83: brace diagonal dek dicabut */}
      <Box p={[x,1.02,3.48]} s={[0.92,0.07,0.04]} c={tinta} />
      {[-0.38,0.38].map((dx,k)=>(<group key={'riv68'+k}>
        <Sph p={[x+dx,1.40,3.48]} rad={0.045} c={krem} e={0.28} />
        <Sph p={[x+dx,0.64,3.48]} rad={0.045} c={krem} e={0.28} />
      </group>))}
      {/* papan dek miring di puncak bay */}
      <Box p={[x,1.66,3.24]} s={[1.0,0.07,0.52]} r={[-0.42,0,0]}
        map={bidangPainterlyR73Tex('papan73-'+i, panel[(i+2)%6][0], panel[(i+2)%6][1], panel[(i+2)%6][2])} e={0.05} />
    </group>))}
    {/* rel atas/bawah + tiang pembatas bay */}
    <Box p={[0,1.60,3.44]} s={[6.7,0.15,0.11]} c={tinta} />
    <Box p={[0,1.50,3.46]} s={[6.7,0.05,0.05]} c={krem} e={0.18} />
    <Box p={[0,0.44,3.44]} s={[6.7,0.15,0.11]} c={tinta} />
    <Box p={[0,0.54,3.46]} s={[6.7,0.05,0.05]} c={krem} e={0.18} />
    {[-3.3,-2.2,-1.1,0,1.1,2.2,3.3].map((x,i)=>
      <Box key={'tiang68'+i} p={[x,1.02,3.46]} s={[0.13,1.3,0.1]} c={i%2?'#5e4023':tinta} e={0.05} />)}
    {Array.from({length:13},(_,i)=>-3.0+i*0.5).map((x,i)=>
      <Sph key={'rivrel68'+i} p={[x,1.60,3.51]} rad={0.042} c={krem} e={0.3} />)}
  </group>);
};
const CamRig: React.FC<{s: Shot}> = ({s}) => {
  const {camera} = useThree();
  const c = camera as THREE.PerspectiveCamera;
  c.position.set(...s.cam); c.fov = s.fov ?? 52; c.lookAt(...s.look); c.updateProjectionMatrix();
  return null;
};
const CAHAYA = {
  siang: {sun: [8, 11, 6] as V3, i: 1.55, hemi: ['#fff4d6', '#6f7fc4', 1.1] as any, isi: 0.35, bg: '#5d97e4', warna: '#fff0cf', fog: ['#bcd6f2', 16, 44] as any},
  senja: {sun: [2, 5, -4] as V3, i: 1.35, hemi: ['#ffd9c0', '#6f6fb4', 1.05] as any, isi: 0.45, bg: '#f07a4a', warna: '#ffb878', fog: ['#f2b490', 16, 44] as any},
  fajar: {sun: [6, 6, 4] as V3, i: 1.45, hemi: ['#fff0d8', '#6f7fc4', 1.1] as any, isi: 0.35, bg: '#e8a878', warna: '#ffd9a8', fog: ['#d8dcf2', 18, 48] as any},
  dalam: {sun: [-6, 9, 7] as V3, i: 1.4, hemi: ['#fff4d6', '#7a6f9a', 1.1] as any, isi: 0.45, bg: '#6e4e30', warna: '#ffd9a0', fog: ['#8a6a4c', 14, 40] as any},
};

// r87: subjek BESAR bertepi tinta di bidang lapang bawah t03/t15 —
// tumpukan peti + tong foreground sudut frame (terpotong tepi seperti
// massa depan Ricks), panel berbingkai tinta tebal, brace diagonal,
// pita + rivet. Langit tidak disentuh, aksi/tokoh tengah tidak tertutup.
const PetiTintaR87: React.FC<{p: V3; w: number; h: number; c: string; c2: string; ry?: number}> = ({p, w, h, c, c2, ry = 0}) => (
  <group position={p} rotation={[0, ry, 0]}>
    <Box s={[w, h, w * 0.72]} c={c} />
    {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy], i) => (
      <group key={i}>
        <Box p={[sx * (w / 2 - 0.055), 0, w * 0.36 + 0.012]} s={[0.11, h, 0.05]} c="#241610" />
        <Box p={[0, sy * (h / 2 - 0.055), w * 0.36 + 0.012]} s={[w, 0.11, 0.05]} c="#241610" />
        <Sph p={[sx * (w / 2 - 0.16), sy * (h / 2 - 0.16), w * 0.36 + 0.05]} rad={0.045} c="#f2e2c2" e={0.25} />
      </group>))}
    <Box p={[0, 0, w * 0.36 + 0.008]} s={[w * 1.18, 0.13, 0.04]} r={[0, 0, Math.atan2(h, w)]} c={c2} />
    <Box p={[0, 0, w * 0.36 + 0.008]} s={[w * 1.18, 0.13, 0.04]} r={[0, 0, -Math.atan2(h, w)]} c={c2} />
    {[-0.25, 0, 0.25].map((fx, i) => (
      <Box key={'v' + i} p={[fx * w, 0, w * 0.36 + 0.006]} s={[0.045, h * 0.86, 0.03]} c="#3a2618" />))}
  </group>);
const TongTintaR87: React.FC<{p: V3; rad: number; h: number; c: string}> = ({p, rad, h, c}) => (
  <group position={p}>
    <Cyl rt={rad * 0.92} rb={rad} h={h} c={c} />
    {[-0.36, 0, 0.36].map((fy, i) => (
      <Cyl key={i} p={[0, fy * h, 0]} rt={rad * 1.04} h={0.09} c="#241610" />))}
    {[-0.6, -0.3, 0, 0.3, 0.6].map((fx, i) => (
      <Box key={'s' + i} p={[fx * rad * 1.55, 0, rad * Math.sqrt(Math.max(0.05, 1 - fx * fx * 2.4))]} s={[0.05, h * 0.92, 0.04]} c="#3a2618" />))}
    <Cyl p={[0, h / 2 + 0.02, 0]} rt={rad * 0.94} h={0.05} c="#c49a68" />
  </group>);
// r88: peti/tong hanya sudut bawah jauh di bawah jalur Sam (kaki y3,18,
// lari x-2,35..1,55) supaya aksi awal t03 tidak tertutup di titik strip mana pun.
const SubjekBesarR87: React.FC<{mode: 't03' | 't15'}> = ({mode}) => mode === 't03' ? (
  <group>
    <PetiTintaR87 p={[-4.35, 1.05, 2.3]} w={1.45} h={1.1} c="#b07a48" c2="#7a4a2e" ry={0.32} />
    <TongTintaR87 p={[-3.35, 0.95, 2.45]} rad={0.42} h={1.2} c="#9a5a38" />
    <TongTintaR87 p={[3.45, 0.95, 2.4]} rad={0.44} h={1.25} c="#7a4a5e" />
    <PetiTintaR87 p={[4.45, 1.0, 2.3]} w={1.4} h={1.05} c="#c49a68" c2="#8a653f" ry={-0.3} />
  </group>) : (
  <group>
    <PetiTintaR87 p={[-4.15, 0.62, 4.35]} w={1.6} h={1.25} c="#a86a48" c2="#6e4436" ry={0.3} />
    <TongTintaR87 p={[-2.9, 0.55, 4.55]} rad={0.42} h={1.1} c="#35655e" />
    <PetiTintaR87 p={[4.2, 0.58, 4.35]} w={1.55} h={1.15} c="#8a5a6e" c2="#5e3a44" ry={-0.3} />
    <TongTintaR87 p={[3.0, 0.5, 4.55]} rad={0.4} h={1.05} c="#b07a48" />
  </group>);

// r92: subjek besar t15 masuk PENUH dari tepi frame (sinyal x-1,15->-0,35 y0,35->-0,85 skala 1,18->0,95; tangki x2,75->1,85 y4,15->3,55 skala 1,12->0,95) + langit/kosong pulih. r91: menara sinyal digeser ke langit tengah terbuka + tangki diperbesar (r90 tertutup gerbong). r90: subjek BESAR bertepi tinta di bidang lapang t15 -- menara sinyal
// semaphore di langit kiri belakang gerbong (tiang, lengan silang, 3 cakram
// ber-outline tinta, tangga, brace) + tangki udara kapsul besar ber-outline
// di atap kanan. Panel BidangPainterlyR89 senja dicabut (terbukti tepi
// 5,3->4,5 terang 19,3->13,5). Tokoh/caption bawah tidak tertutup.
const SubjekBesarR90: React.FC = () => (<group>
  <group position={[-0.35, -0.85, -2.3]} scale={[0.95, 0.95, 0.95]}>
    <Box p={[0, 2.9, 0]} s={[0.24, 5.8, 0.24]} c="#2c1c12" />
    <Box p={[0, 2.9, 0.14]} s={[0.1, 5.8, 0.05]} c="#e8d9b0" e={0.1} />
    <Box p={[0.55, 5.55, 0]} s={[2.5, 0.2, 0.16]} c="#241610" />
    <Box p={[0.55, 5.55, 0.1]} s={[2.5, 0.09, 0.05]} c="#f2e2c2" e={0.12} />
    <Box p={[0.35, 4.72, 0]} s={[1.9, 0.16, 0.14]} c="#241610" />
    {[[-0.55, '#c23b2a'], [0.55, '#e8b93a'], [1.65, '#2e8a5a']].map(([x, c], i) => (<group key={'cakram90-' + i}>
      <Cyl p={[x as number, 5.55, 0.1]} r={[Math.PI / 2, 0, 0]} rt={0.42} h={0.1} seg={36} c="#181008" />
      <Cyl p={[x as number, 5.55, 0.17]} r={[Math.PI / 2, 0, 0]} rt={0.33} h={0.08} seg={36} c={c as string} e={0.35} />
      <Sph p={[x as number, 5.55, 0.24]} rad={0.09} c="#f8f2e2" e={0.4} />
    </group>))}
    {[3.9, 4.35, 4.8].map((y, i) => (<group key={'lampu90-' + i}>
      <Cyl p={[0.35, y, 0.1]} r={[Math.PI / 2, 0, 0]} rt={0.27} h={0.09} seg={32} c="#181008" />
      <Cyl p={[0.35, y, 0.16]} r={[Math.PI / 2, 0, 0]} rt={0.2} h={0.07} seg={32}
        c={['#c23b2a', '#e8b93a', '#2e8a5a'][i]} e={0.3} />
    </group>))}
    {Array.from({length: 9}, (_, i) => 0.55 + i * 0.55).map((y, i) => (
      <Box key={'tangga90-' + i} p={[0.42, y, 0.05]} s={[0.62, 0.07, 0.06]} c="#241610" />))}
    <Box p={[0.72, 2.7, 0.05]} s={[0.08, 5.0, 0.06]} c="#241610" />
    <Box p={[-0.62, 1.7, 0]} s={[0.12, 3.6, 0.12]} r={[0, 0, 0.34]} c="#2c1c12" />
    <Box p={[0.62, 1.7, 0]} s={[0.12, 3.6, 0.12]} r={[0, 0, -0.34]} c="#2c1c12" />
    <Box p={[0, 6.05, 0]} s={[0.7, 0.34, 0.3]} c="#7a2e2e" />
    <Box p={[0, 6.05, 0.17]} s={[0.7, 0.1, 0.04]} c="#f2e2c2" e={0.15} />
  </group>
  <group position={[1.85, 3.55, -1.9]} scale={[0.95, 0.95, 0.95]}>
    <Cyl p={[0, 0, -0.06]} r={[0, 0, Math.PI / 2]} rt={0.78} h={2.5} seg={36} c="#181008" />
    <Cyl r={[0, 0, Math.PI / 2]} rt={0.7} h={2.42} seg={36} c="#3e7ea6" e={0.06} />
    {[-0.85, -0.28, 0.28, 0.85].map((x, i) => (
      <Cyl key={'pita90-' + i} p={[x, 0, 0]} r={[0, 0, Math.PI / 2]} rt={0.74} h={0.13} seg={36}
        c={i % 2 ? '#e8b93a' : '#241610'} e={i % 2 ? 0.18 : 0.02} />))}
    <Sph p={[-1.28, 0, 0]} rad={0.68} c="#356e94" />
    <Sph p={[1.28, 0, 0]} rad={0.68} c="#356e94" />
    <Cyl p={[0, 0.82, 0]} rt={0.16} h={0.34} seg={24} c="#241610" />
    <Cyl p={[0, 1.05, 0.1]} r={[Math.PI / 2, 0, 0]} rt={0.3} h={0.09} seg={32} c="#181008" />
    <Cyl p={[0, 1.05, 0.16]} r={[Math.PI / 2, 0, 0]} rt={0.22} h={0.07} seg={32} c="#e8d9b0" e={0.25} />
    {[-0.8, 0.8].map((x, i) => (
      <Box key={'kaki90-' + i} p={[x, -0.85, 0]} s={[0.16, 0.55, 0.16]} c="#241610" />))}
  </group>
</group>);

// r103: SATU perubahan terbesar -- subjek BESAR bertepi tinta yang
// benar-benar terlihat di foreground bawah wide t03/t15: gulungan
// selang/roda rem raksasa (rim tinta + rim krem + 8 jari-jari + hub +
// lilitan selang + kaki penyangga). t03 kiri bawah puncak y2,87 di
// bawah kaki Sam y3,18 (strip a/still/c aksi tidak tertutup); t15 dua
// sudut bawah di luar George/Sam tengah dan di bawah garis caption.
// Warna nada tengah-gelap supaya terang t03/t15 tetap ~17,5.
// Uji pertama z2,35/z4,55 terbukti identik r102 (tertutup R96/R97 +
// di luar frame), dipindah ke depan scaffold z2,65 / lapis tengah
// z3,2 sebelum bukti penuh; proyeksi kamera membuktikan posisi itu
// pun di luar frame sempit t03, posisi akhir t03 [0,1 2,85 1,4]
// R0,65 dan t15 x-2,6/2,2 y0,35 z3,2 (NDC dalam frame).
// r113: SATU perubahan terbesar -- detail tinta RAPAT pada permukaan
// yang benar-benar terlihat t03 (tepi720 4,6 vs acuan 7,7 paling jauh):
// busur gulungan selang/roda rem bawah yang besar mulus diberi 28 takik
// radial tinta/krem + cincin rivet + torus dalam, dan truss tengah
// r110 dirapatkan (tiang tiap 0,21). Langit/aksi Sam tidak disentuh,
// t15 tidak disentuh (gelap t15 dijaga ~9,7), grade tidak diubah
// (simulasi piksel: kontras grade naik memburukkan gelap 9,0->15+).
const GulunganR103: React.FC<{p: V3; R: number; c: string; terang?: boolean; rapat?: boolean}> = ({p, R, c, terang, rapat}) => (
  <group position={p}>
    <mesh castShadow><torusGeometry args={[R, R * 0.13, 12, 48]} />
      <meshStandardMaterial color="#181008" roughness={0.65} /></mesh>
    <mesh position={[0, 0, R * 0.1]} castShadow><torusGeometry args={[R * 0.88, R * 0.07, 10, 44]} />
      <meshStandardMaterial color="#e8d9b0" roughness={0.6} emissive="#e8d9b0" emissiveIntensity={0.12} /></mesh>
    <mesh position={[0, 0, -R * 0.12]} castShadow><torusGeometry args={[R * 0.62, R * 0.16, 10, 40]} />
      <meshStandardMaterial color={c} roughness={0.75} /></mesh>
    <mesh position={[0, 0, R * 0.02]} castShadow><torusGeometry args={[R * 0.45, R * 0.13, 10, 36]} />
      <meshStandardMaterial color={terang ? "#6e5a44" : "#2c2c30"} roughness={0.7} /></mesh>
    {[0, 1, 2, 3].map((i) => (
      <Box key={'jari103-' + i} p={[0, 0, R * 0.14]} s={[R * 1.72, R * 0.11, R * 0.07]}
        r={[0, 0, i * Math.PI / 4]} c={i % 2 ? '#c8a878' : (terang ? '#6e5236' : '#241610')} e={i % 2 ? 0.08 : 0.02} />))}
    <Cyl p={[0, 0, R * 0.16]} r={[Math.PI / 2, 0, 0]} rt={R * 0.2} h={R * 0.22} seg={32} c="#181008" />
    <Cyl p={[0, 0, R * 0.28]} r={[Math.PI / 2, 0, 0]} rt={R * 0.11} h={R * 0.1} seg={28} c="#e8b93a" e={0.25} />
    {[-0.55, 0.55].map((fx, i) => (
      <Box key={'kaki103-' + i} p={[fx * R, -R * 0.95, -R * 0.05]} s={[R * 0.13, R * 0.85, R * 0.13]}
        r={[0, 0, fx > 0 ? -0.28 : 0.28]} c={terang ? "#6e5236" : "#241610"} />))}
    <Box p={[0, -R * 1.32, -R * 0.05]} s={[R * 1.5, R * 0.12, R * 0.16]} c={terang ? "#7a5a3a" : "#3a2618"} />
    {rapat && <group>
      {Array.from({length: 28}, (_, i) => i * Math.PI / 14).map((a, i) => (
        <Box key={'takik113-' + i} p={[Math.cos(a) * R * 0.97, Math.sin(a) * R * 0.97, R * 0.16]}
          s={[R * 0.3, R * 0.09, R * 0.08]} r={[0, 0, a]} c={i % 2 ? '#c8a878' : '#241610'} e={i % 2 ? 0.1 : 0.02} />))}
      {Array.from({length: 20}, (_, i) => i * Math.PI / 10).map((a, i) => (
        <Cyl key={'rivet113-' + i} p={[Math.cos(a) * R * 0.74, Math.sin(a) * R * 0.74, R * 0.2]}
          r={[Math.PI / 2, 0, 0]} rt={R * 0.055} h={R * 0.08} seg={12} c={i % 2 ? '#e8d9b0' : '#43301d'} e={i % 2 ? 0.18 : 0.02} />))}
      <mesh position={[0, 0, R * 0.18]} castShadow><torusGeometry args={[R * 0.32, R * 0.05, 8, 36]} />
        <meshStandardMaterial color="#c8a878" roughness={0.6} /></mesh>
      {Array.from({length: 12}, (_, i) => i * Math.PI / 6).map((a, i) => (
        <Box key={'jari113-' + i} p={[Math.cos(a) * R * 0.55, Math.sin(a) * R * 0.55, R * 0.17]}
          s={[R * 0.42, R * 0.06, R * 0.06]} r={[0, 0, a]} c={i % 2 ? '#8a5f36' : '#e8d9b0'} e={0.08} />))}
    </group>}
  </group>);
// r109: SATU perubahan terbesar -- subjek BESAR bertepi tinta bidang
// BAWAH wide diperbesar + ditambah, langit tidak disentuh: gulungan
// selang/roda rem r103 t03 R0,65->0,85 + gulungan kedua kanan-bawah
// R0,8; t15 sudut R0,85/0,95->1,1/1,2 + gulungan tengah R1,05 di
// bawah caption. Rim tinta/krem + jari-jari + lilitan menaikkan tepi
// wide (t03 4,7 t15 5,9 lawan acuan 7,7) tanpa menutup langit/aksi:
// puncak subjek di pita bawah frame, Sam/George/Sam di atasnya.
// Grade t15 brightness 1,06->1,055 (separuh langkah turun, terang
// 19,7 menuju acuan 17,5); terang t03 dijaga ~17,5, grade t03 tetap.
const SubjekBesarR103: React.FC<{mode: 't03' | 't15'}> = ({mode}) => mode === 't03' ? (
  <group>
    <GulunganR103 p={[0.1, 2.7, 1.4]} R={0.85} c="#7a3a2e" rapat />
    <GulunganR103 p={[2.1, 2.55, 1.5]} R={0.8} c="#35655e" rapat />
  </group>) : (
  <group>
    <GulunganR103 p={[-2.6, 0.2, 3.2]} R={1.1} c="#35655e" terang />
    <GulunganR103 p={[-0.2, 0.05, 3.5]} R={1.05} c="#8a5a2e" terang />
    <GulunganR103 p={[2.2, 0.2, 3.2]} R={1.2} c="#7a3a2e" terang />
  </group>);

// r104: SATU perubahan terbesar -- subjek BESAR bertepi tinta di bidang
// ATAS/TENGAH t03 yang benar-benar terlihat: menara sinyal kayu periode
// (tiang + lengan + 3 cakram sinyal rim tinta nada tengah + brace +
// tangga beranak tangga tinta) di x0,7 z-1,6, puncak y6,35, di belakang
// Sam (z0,3) sehingga aksi lari/roda tidak tertutup di strip a/still/c.
// Proyeksi kamera: still x~23% dari kiri bidang atas; strip a tepi
// kanan, strip c tepi kiri. Warna nada tengah (V120-190) supaya terang/
// gelap t03 tidak menjauh. Grade t03 brightness 0,98->1,0 saturate
// 1,78->1,60 (simulasi piksel still r103: terang 19,1->17,5 sama
// acuan, gelap 9,4->9,7 sama acuan, tepi720 4,6->4,7 sebelum subjek).
// r105: SATU perubahan terbesar -- menara sinyal r104 dikecilkan skala
// 0,62 dan digeser kiri-belakang (pusat x0,7->-0,62, cakram y5,78->5,13,
// puncak y6,5->5,58, z-1,6->-1,89) supaya langit/kosong t03 pulih dari
// 21,7/50,3 menuju acuan 30,4/55,1 sambil jaga tepi/terang; cakram tidak
// lagi target raksasa. Grade t03 brightness 1,0->0,99 (simulasi piksel:
// terang r104 18,3 turun tipis, langit biru yang kembali menaikkan lagi,
// target ~17,5). Sam/roda tetap tidak tertutup (menara di belakang, z-1,89).
const SubjekAtasR104: React.FC = () => (
  <group position={[-1.05, 1.55, -0.9]} scale={0.62}>
    <Box p={[0.7, 4.82, -1.6]} s={[0.24, 3.1, 0.24]} c="#6e4a2c" />
    <Box p={[0.7, 6.18, -1.6]} s={[1.75, 0.2, 0.2]} c="#5e3f24" />
    <Box p={[0.7, 5.32, -1.6]} s={[1.45, 0.14, 0.14]} c="#6e4a2c" />
    <Box p={[0.38, 5.78, -1.62]} s={[1.15, 0.13, 0.13]} r={[0, 0, 0.62]} c="#241610" />
    <Box p={[1.02, 5.78, -1.62]} s={[1.15, 0.13, 0.13]} r={[0, 0, -0.62]} c="#241610" />
    <Box p={[0.7, 6.42, -1.6]} s={[0.5, 0.16, 0.3]} c="#8a5f36" />
    {([[0.12, '#a63d2a'], [0.7, '#c89838'], [1.28, '#3e7a5e']] as [number, string][]).map(([x, c], i) => (
      <group key={'cakram104-' + i} position={[x, 5.78, -1.48]}>
        <mesh castShadow><torusGeometry args={[0.33, 0.075, 10, 40]} />
          <meshStandardMaterial color="#181008" roughness={0.65} /></mesh>
        <Cyl r={[Math.PI / 2, 0, 0]} rt={0.29} h={0.09} seg={36} c={c} e={0.18} />
        <mesh position={[0, 0, 0.06]}><torusGeometry args={[0.19, 0.04, 8, 32]} />
          <meshStandardMaterial color="#c8a878" roughness={0.6} /></mesh>
        <Cyl p={[0, 0, 0.08]} r={[Math.PI / 2, 0, 0]} rt={0.08} h={0.08} seg={24} c="#241610" />
      </group>))}
    {[0.42, 0.98].map((x, i) => (
      <Box key={'rel104-' + i} p={[x, 4.35, -1.42]} s={[0.09, 1.9, 0.09]} c="#241610" />))}
    {[3.62, 3.94, 4.26, 4.58, 4.9, 5.22].map((y, i) => (
      <Box key={'anak104-' + i} p={[0.7, y, -1.42]} s={[0.62, 0.09, 0.09]}
        c={i % 2 ? '#b98a52' : '#8a5f36'} e={0.08} />))}
    <Box p={[0.7, 3.38, -1.55]} s={[1.15, 0.18, 0.42]} c="#5e3f24" />
    {[-0.42, 0, 0.42].map((dx, i) => (
      <Cyl key={'rivet104-' + i} p={[0.7 + dx, 3.38, -1.32]} r={[Math.PI / 2, 0, 0]}
        rt={0.055} h={0.06} seg={16} c="#c8a878" e={0.15} />))}
  </group>);

// r110: SATU perubahan terbesar -- detail tinta RAPAT di bidang TENGAH
// yang terlihat wide t03/t15 (bukan busur mulus gulungan r109 yang
// tepi t03 malah turun): rangka truss underframe gerbong nada tengah
// (panel dasar #7c5f3d + tiang rapat tiap 0,42 + brace diagonal X tiap
// sel + 3 rel mendatar + rivet krem rapat) membentang muka gerbong
// y1,3-2,7 z1,05. Sam t03 di atap y3,18 di atasnya, George/Sam t15
// z1,95/2,05 di depannya: aksi tidak tertutup, langit tidak disentuh.
// Nada tengah (bukan hitam pekat) menutup bidang gelap tengah t15
// supaya gelap 12,0 turun menuju acuan 9,7; terang t03/t15 dijaga
// ~17,5 (panel V~124, tinta #43301d V~67 di atas ambang gelap 60).
const DetailTengahR110: React.FC<{mode: 't03' | 't15'}> = ({mode}) => {
  const x0 = mode === 't03' ? -3.36 : -4.62, n = mode === 't03' ? 33 : 23; // r113: tiang t03 tiap 0,21
  // Uji pertama z1,05 terbukti tertutup scaffold/dek t03 (angka identik
  // r109) dan muka gerbong t15 (tepi hanya 5,9->6,0): dipindah ke bidang
  // tengah yang benar-benar terlihat, t03 z1,9 y1,75-2,85 di depan dek
  // di bawah kaki Sam, t15 z1,5 y1,3-2,5 di depan muka gerbong di
  // belakang George/Sam.
  const yB = mode === 't03' ? 2.05 : 1.3, yT = mode === 't03' ? 3.0 : 2.5, z = mode === 't03' ? 2.45 : 1.5; // konfigurasi akhir = gabungan uji terbaik terukur: t03 z2,45 y2,05-3,0 (tepi 4,6 terang 17,2 gelap 9,0), t15 z1,5 panel tertutup muka gerbong tinggal baris rivet (tepi 6,0 terang 18,3); panel dinaikkan/dibuka terbukti memburuk (t03 tepi 4,1 terang 14,7; t15 tepi 5,2 gelap 12,6) // uji ketiga: panel dasar t15 menutup jendela bertepi (tepi 5,9->4,7, terang 18,1->15,9) jadi panel dasar t15 dicabut tinggal brace/rivet di atas jendela; t03 panel dinaikkan ke bidang tengah kiri // uji kedua: t03 z1,9 masih tertutup scaffold z2,2 (angka identik r109), t15 z1,5 hanya rivet terlihat di atas jendela (tepi 6,0); posisi akhir di depan scaffold/muka gerbong, tetap di bawah kaki Sam dan di belakang George/Sam
  const xs = Array.from({length: n}, (_, i) => x0 + i * (mode === 't03' ? 0.21 : 0.42));
  return <group>
    <Box p={[(x0 + xs[n - 1]) / 2, (yB + yT) / 2, z - 0.05]}
      s={[xs[n - 1] - x0 + 0.5, yT - yB + 0.16, 0.08]} c="#8f6f47" e={0.06} />
    {[yB, (yB + yT) / 2, yT].map((y, i) => (
      <Box key={'rel110-' + i} p={[(x0 + xs[n - 1]) / 2, y, z]}
        s={[xs[n - 1] - x0 + 0.56, 0.13, 0.1]} c="#43301d" />))}
    {xs.map((x, i) => (
      <Box key={'tiang110-' + i} p={[x, (yB + yT) / 2, z]}
        s={[0.11, yT - yB, 0.1]} c={i % 2 ? '#5e4630' : '#43301d'} />))}
    {xs.slice(0, -1).map((x, i) => (
      <group key={'sel110-' + i}>
        <Box p={[x + (mode === 't03' ? 0.105 : 0.21), (yB + yT) / 2, z + 0.01]} s={[0.09, 1.52, 0.08]}
          r={[0, 0, i % 2 ? 0.29 : -0.29]} c={i % 2 ? '#a87c50' : '#4e3822'} e={i % 2 ? 0.08 : 0.02} />
        <Box p={[x + (mode === 't03' ? 0.105 : 0.21), (yB + yT) / 2, z + 0.02]} s={[0.07, 1.52, 0.07]}
          r={[0, 0, i % 2 ? -0.29 : 0.29]} c="#6e5236" e={0.04} />
      </group>))}
    {xs.map((x, i) => [yB, yT].map((y, k) => (
      <Cyl key={'rivet110-' + i + '-' + k} p={[x, y, z + 0.07]} r={[Math.PI / 2, 0, 0]}
        rt={0.055} h={0.06} seg={14} c="#e8d9b0" e={0.2} />)))}
    {xs.filter((_, i) => i % 2 === 0).map((x, i) => (
      <Cyl key={'gantung110-' + i} p={[x, yB - 0.22, z]} rt={0.045} h={0.34} seg={12} c="#43301d" />))}
  </group>;
};

// r114: SATU perubahan terbesar -- detail tinta RAPAT pada permukaan
// terlihat sisa t03: tangki air biru besar kanan atas (SiluetHorizonR62,
// pusat [4,15 6,55 -4,3] sumbu X, tutup ujung ellipsoid x2,94) yang
// bidang mulusnya paling luas di frame. Tutup ujung diberi 12 jari
// radial + 2 cincin rivet + hub; badan diberi garis stave memanjang
// rapat di muka depan + pita tambahan. Nada tinta/krem tengah supaya
// terang t03 dijaga ~17,5; langit/aksi Sam/t15 tidak disentuh.
const DetailTangkiR114: React.FC = () => (<group>
  {Array.from({length: 12}, (_, i) => i * Math.PI / 6).map((a, i) => (
    <Box key={'jari114-' + i} p={[2.68, 6.55, -4.22]} s={[0.07, 1.24, 0.09]}
      r={[a, 0, 0]} c={i % 2 ? '#c8a878' : '#1e2c3c'} e={0.05} />))}
  {[0.34, 0.56].map((rr, k) => Array.from({length: 16}, (_, i) => i * Math.PI / 8).map((a, i) => (
    <Cyl key={'rivet114-' + k + '-' + i}
      p={[2.94 - 0.385 * Math.sqrt(Math.max(0, 1 - (rr / 0.7) ** 2)) - 0.02,
        6.55 + Math.cos(a) * rr, -4.22 + Math.sin(a) * rr]}
      r={[0, 0, Math.PI / 2]} rt={0.045} h={0.07} seg={12}
      c={(i + k) % 2 ? '#e8d9b0' : '#1e2c3c'} e={0.08} />)))}
  <Cyl p={[2.52, 6.55, -4.22]} r={[0, 0, Math.PI / 2]} rt={0.16} h={0.12} seg={24} c="#1e2c3c" />
  <Cyl p={[2.47, 6.55, -4.22]} r={[0, 0, Math.PI / 2]} rt={0.08} h={0.08} seg={20} c="#c89838" e={0.15} />
  {Array.from({length: 13}, (_, i) => -1.15 + i * 0.19).map((a, i) => (
    <Box key={'stave114-' + i}
      p={[4.15, 6.55 + Math.sin(a) * 0.71, -4.3 + Math.cos(a) * 0.71]}
      s={[2.36, 0.055, 0.055]} r={[a, 0, 0]}
      c={i % 2 ? '#9ac4d8' : '#1e4468'} e={0.05} />))}
  {[3.55, 3.95, 4.55, 4.95].map((x, i) => (
    <mesh key={'pita114-' + i} position={[x, 6.55, -4.3]} rotation={[0, Math.PI / 2, 0]} castShadow>
      <torusGeometry args={[0.715, 0.035, 8, 44]} />
      <meshStandardMaterial color={i % 2 ? '#c8a878' : '#1e2c3c'} roughness={0.6} /></mesh>))}
</group>);

// r115: SATU perubahan terbesar -- detail tinta RAPAT pada permukaan
// terlihat sisa t03: lereng atap tan (panel BidangPainterlyR89
// x-3,45/0/3,45 y3,2 z1,02 r-0,52, 3,44x0,6) diberi baris sirap
// mendatar + sambungan tegak rapat + rivet, dan panel abu tengah
// (BidangPainterlyR94 muka x0 y1,55 z1,28) diberi seam tegak +
// rel mendatar + rivet di celah yang terlihat. Nada tinta/krem
// tengah supaya terang t03 dijaga ~17,5; langit/aksi Sam/t15/grade
// tidak disentuh (gelap t15 dijaga ~9,7).
const DetailLerengR115: React.FC = () => (<group>
  {[-3.45, 0, 3.45].map((x, i) => <group key={'lereng115-' + i}>
    {[-0.24, -0.12, 0, 0.12, 0.24].map((dy, k) => (
      <Box key={'sirap115-' + k}
        p={[x, 3.225 + dy * 0.868, 1.063 - dy * 0.497]}
        s={[3.44, 0.055, 0.04]} r={[-0.52, 0, 0]}
        c={k % 2 ? '#e8d9b0' : '#3a2618'} e={k % 2 ? 0.1 : 0.02} />))}
    {Array.from({length: 9}, (_, k) => -1.72 + k * 0.43).map((dx, k) => (
      <Box key={'sambung115-' + k} p={[x + dx, 3.225, 1.063]}
        s={[0.05, 0.6, 0.04]} r={[-0.52, 0, 0]}
        c={k % 2 ? '#5e4028' : '#241610'} e={0.03} />))}
    {Array.from({length: 9}, (_, k) => -1.72 + k * 0.43).map((dx, k) =>
      [-0.18, 0.06].map((dy, m) => (
        <Box key={'rivet115-' + k + '-' + m}
          p={[x + dx + 0.21, 3.225 + dy * 0.868, 1.075 - dy * 0.497]}
          s={[0.055, 0.055, 0.035]} r={[-0.52, 0, 0]}
          c={(k + m) % 2 ? '#f0e2c0' : '#43301d'} e={0.1} />)))}
  </group>)}
  {Array.from({length: 9}, (_, k) => -1.72 + k * 0.43).map((dx, k) => (
    <Box key={'seamabu115-' + k} p={[dx, 1.55, 1.315]}
      s={[0.055, 1.5, 0.04]} c={k % 2 ? '#c8a878' : '#1e2c3c'} e={0.05} />))}
  {[1.05, 1.55, 2.05].map((y, k) => (
    <Box key={'relabu115-' + k} p={[0, y, 1.32]} s={[3.44, 0.06, 0.04]}
      c={k % 2 ? '#e8d9b0' : '#2c3e52'} e={k % 2 ? 0.1 : 0.03} />))}
  {Array.from({length: 9}, (_, k) => -1.72 + k * 0.43).map((dx, k) =>
    [1.05, 2.05].map((y, m) => (
      <Box key={'rivetabu115-' + k + '-' + m} p={[dx + 0.21, y, 1.345]}
        s={[0.055, 0.055, 0.035]} c={(k + m) % 2 ? '#f0e2c0' : '#1e2c3c'} e={0.1} />)))}
</group>);

// r120: SATU perubahan terbesar -- tepi wide pada permukaan yang
// benar-benar terlihat penuh: bidang rata pita bawah r119 t03/t15
// diberi detail tinta rapat (muntin tegak rapat + rel mendatar +
// brace diagonal + rivet krem) di muka panel, tanpa menutup
// langit/aksi. Nada tinta gelap menaikkan tepi + gelap t03 (5,9
// menjauh dari acuan 9,7); terang dijaga nada gelap/tengah.
const DetailTepiR120: React.FC<{mode: string}> = ({mode}) => {
  const t03 = mode === 't03';
  const xs = t03 ? [-2.7, -1.3, 0.1, 1.5] : [-3.5, -2.1, -0.7, 0.7, 2.1, 3.5];
  const cy = t03 ? 2.45 : -0.7, hh = t03 ? 1.9 : 2.6, zz = t03 ? 2.31 : 5.01;
  return (<group>{xs.map((x, i) => <group key={'tepi120-' + i}>
    {Array.from({length: 5}, (_, k) => -0.56 + k * 0.28).map((dx, k) => (
      <Box key={'muntin120-' + k} p={[x + dx, cy, zz]} s={[0.06, hh, 0.04]}
        c={k % 2 ? '#c8a878' : '#120c07'} e={k % 2 ? 0.06 : 0.01} />))}
    {[-0.66, -0.22, 0.22, 0.66].map((f, k) => (
      <Box key={'rel120-' + k} p={[x, cy + f * hh / 1.9, zz]} s={[1.4, 0.06, 0.04]}
        c={k % 2 ? '#120c07' : '#c8a878'} e={k % 2 ? 0.01 : 0.06} />))}
    <Box p={[x, cy, zz]} s={[0.07, hh * 1.08, 0.04]} r={[0, 0, 0.62]} c="#120c07" />
    <Box p={[x, cy, zz]} s={[0.07, hh * 1.08, 0.04]} r={[0, 0, -0.62]} c="#8a6a44" e={0.04} />
    {Array.from({length: 5}, (_, k) => -0.56 + k * 0.28).map((dx, k) =>
      [-0.44, 0, 0.44].map((f, m) => (
        <Box key={'rivet120-' + k + '-' + m} p={[x + dx + 0.14, cy + f * hh / 1.9, zz + 0.02]}
          s={[0.055, 0.055, 0.035]} c={(k + m) % 2 ? '#f0e2c0' : '#120c07'} e={0.08} />)))}
  </group>)}</group>); };


// r130: SATU perubahan terbesar -- subjek BESAR bertepi tinta bidang
// tengah t03/t15 permukaan terlihat penuh. t03: roda rem cadangan
// raksasa (cakram konsentris + jari + hub, outline hull Cyl) bidang
// langit-tengah kiri z-2,0 (uji pertama z1,55 terbukti di luar frame
// kiri, angka identik r129; dipindah dari proyeksi kamera still).
// Aksi roda Sam kanan tidak tertutup. t15: tangki udara besar berbanding di atas atap
// gerbong kanan bidang langit-tengah (siluet melawan langit, kaki
// trestle ke atap), George/Sam tengah tidak tertutup. Nada tengah
// (V<200) menutup langit terang t15: terang 18,2 diharapkan turun
// ke ~17,5 tanpa gelap lepas; grade tidak disentuh (simulasi piksel
// r129: brightness -0,5% saja terang jatuh 18,2->15,4, ambang curam).
const SubjekBesarR130: React.FC<{mode: 't03' | 't15'}> = ({mode}) => mode === 't03' ? (
  <group position={[0.45, 6.05, -2.0]} scale={0.78}>
    <Cyl r={[Math.PI / 2, 0, 0]} rt={0.62} h={0.16} seg={40} c="#a63d2a" e={0.06} />
    <Cyl p={[0, 0, 0.05]} r={[Math.PI / 2, 0, 0]} rt={0.47} h={0.16} seg={40} c="#c98a2e" e={0.06} />
    <Cyl p={[0, 0, 0.1]} r={[Math.PI / 2, 0, 0]} rt={0.32} h={0.16} seg={36} c="#2e6f6a" e={0.06} />
    {[0, 1, 2, 3].map(i => (
      <Box key={'jari130-' + i} p={[0, 0, 0.2]} s={[1.16, 0.09, 0.07]}
        r={[0, 0, i * Math.PI / 4]} c={i % 2 ? '#43301d' : '#e0c898'} e={0.05} />))}
    <Cyl p={[0, 0, 0.24]} r={[Math.PI / 2, 0, 0]} rt={0.15} h={0.14} seg={28} c="#5e3f24" e={0.05} />
    <Cyl p={[0, 0, 0.32]} r={[Math.PI / 2, 0, 0]} rt={0.07} h={0.1} seg={20} c="#c89838" e={0.12} />
    {Array.from({length: 12}, (_, i) => i * Math.PI / 6).map((a, i) => (
      <Cyl key={'rivet130-' + i} p={[Math.cos(a) * 0.54, Math.sin(a) * 0.54, 0.14]}
        r={[Math.PI / 2, 0, 0]} rt={0.04} h={0.07} seg={12}
        c={i % 2 ? '#e0c898' : '#43301d'} e={0.08} />))}
    <Box p={[-0.34, -1.35, -0.05]} s={[0.13, 1.9, 0.13]} r={[0, 0, 0.18]} c="#5e3f24" />
    <Box p={[0.34, -1.35, -0.05]} s={[0.13, 1.9, 0.13]} r={[0, 0, -0.18]} c="#5e3f24" />
    <Box p={[0, -1.15, -0.02]} s={[0.95, 0.11, 0.1]} c="#43301d" />
    <Box p={[0, -1.85, -0.02]} s={[1.25, 0.11, 0.1]} c="#43301d" />
  </group>) : (
  <group position={[2.05, 4.85, -1.6]} scale={0.80}>
    <Cyl r={[0, 0, Math.PI / 2]} rt={0.95} h={2.7} seg={40} c="#2e6f6a" e={0.05} />
    {[-1.05, -0.55, 0, 0.55, 1.05].map((x, i) => (
      <Cyl key={'band130-' + i} p={[x, 0, 0]} r={[0, 0, Math.PI / 2]} rt={0.99}
        h={0.2} seg={40} c={i % 2 ? '#a63d2a' : '#c98a2e'} e={0.06} />))}
    <Sph p={[-1.42, 0, 0]} s={[0.42, 1, 1]} rad={0.95} c="#35655e" e={0.05} />
    <Sph p={[1.42, 0, 0]} s={[0.42, 1, 1]} rad={0.95} c="#35655e" e={0.05} />
    {Array.from({length: 10}, (_, i) => -0.9 + i * 0.2).map((x, i) => (
      <Cyl key={'rivet130t-' + i} p={[x, 0.62, 0.74]} r={[Math.PI / 2, 0, 0]}
        rt={0.05} h={0.07} seg={12} c={i % 2 ? '#e0c898' : '#43301d'} e={0.08} />))}
    {[-0.72, -0.48, -0.24, 0, 0.24, 0.48, 0.72].map((y, i) => (
      <Box key={'stave130-' + i} p={[0, y, Math.sqrt(Math.max(0.05, 0.95 * 0.95 - y * y)) + 0.02]}
        s={[2.62, 0.055, 0.05]} c={i % 2 ? '#d8c090' : '#1e3a36'} e={0.06} />))}
    {[-0.84, -0.28, 0.28, 0.84].map((x, i) => (
      <Box key={'seam130-' + i} p={[x, 0, 0.97]} s={[0.06, 1.5, 0.05]}
        c={i % 2 ? '#43301d' : '#d8c090'} e={0.06} />))}
    <Cyl p={[0, 1.08, 0]} rt={0.14} h={0.34} seg={20} c="#a63d2a" e={0.06} />
    <Box p={[-0.85, -1.35, 0]} s={[0.16, 1.15, 0.16]} r={[0, 0, 0.22]} c="#5e3f24" />
    <Box p={[0.85, -1.35, 0]} s={[0.16, 1.15, 0.16]} r={[0, 0, -0.22]} c="#5e3f24" />
    <Box p={[0, -1.55, 0]} s={[2.1, 0.14, 0.3]} c="#43301d" />
  </group>);


// r132: subjek langit R130/R131 dikecilkan (t03 1,05->0,78, t15
// 0,88->0,80, t04 0,82->0,66, t13 jam 0,70->0,58 tangki 0,64->0,52)
// supaya langit/kosong t03 + terang t04/t13 pulih tanpa tepi jatuh;
// interpolasi terukur r129->r130 t15 terang 18,2->16,6 langit
// 31,9->29,9, skala turun sebagian diharapkan terang ~17,5.
// r131: SATU perubahan terbesar -- subjek BESAR bertepi tinta bidang
// langit-tengah t04/t13 permukaan terlihat penuh (pola r130 yang
// menaikkan tepi t15). t04: tangki air menara vertikal berbanding +
// atap kerucut + tangga + rivet di langit kanan atas, aksi tuas
// George kiri-tengah dan papan 1869 tidak tertutup. t13: jam stasiun
// cakram besar kiri atas + tangki udara berbanding kanan atas,
// papan STASIUN tengah dan kerumunan bawah tidak tertutup. Nada
// tengah-terang (terang t04/t13 di bawah acuan 36,3; gelap t13 sudah
// lewat acuan, jadi bidang gelap besar dihindari). Grade tidak
// disentuh; terang t15 dijaga apa adanya (ambang curam r129/r130).
const SubjekBesarR131: React.FC<{mode: 't04' | 't13'}> = ({mode}) => mode === 't04' ? (
  <group position={[2.18, 4.55, -2.4]} scale={0.66}>
    <Cyl rt={0.92} h={1.85} seg={36} c="#b5763a" e={0.07} />
    {[-0.72, -0.24, 0.24, 0.72].map((y, i) => (
      <Cyl key={'band131-' + i} p={[0, y, 0]} rt={0.96} h={0.17} seg={36}
        c={i % 2 ? '#2e6f6a' : '#c98a2e'} e={0.07} />))}
    <Cyl p={[0, 1.28, 0]} rt={0.18} rb={1.08} h={0.72} seg={36} c="#a63d2a" e={0.06} />
    <Cyl p={[0, 1.78, 0]} rt={0.09} h={0.34} seg={16} c="#43301d" e={0.05} />
    <Sph p={[0, 2.02, 0]} rad={0.16} c="#c89838" e={0.12} />
    {[-0.55, -0.18, 0.18, 0.55].map((x, i) => (
      <Box key={'stave131-' + i} p={[x, 0, Math.sqrt(Math.max(0.05, 0.92 * 0.92 - x * x)) + 0.02]}
        s={[0.06, 1.78, 0.05]} c={i % 2 ? '#e0c898' : '#5e3f24'} e={0.06} />))}
    {Array.from({length: 8}, (_, i) => -0.77 + i * 0.22).map((y, i) => (
      <Box key={'tangga131-' + i} p={[0.62, y, 0.72]} s={[0.42, 0.055, 0.05]}
        c={i % 2 ? '#e0c898' : '#43301d'} e={0.06} />))}
    <Box p={[0.43, 0, 0.72]} s={[0.06, 1.85, 0.05]} c="#43301d" />
    <Box p={[0.81, 0, 0.72]} s={[0.06, 1.85, 0.05]} c="#43301d" />
    {Array.from({length: 10}, (_, i) => i * Math.PI / 5).map((a, i) => (
      <Cyl key={'rivet131-' + i} p={[Math.cos(a) * 0.8, 0.48, Math.sin(a) * 0.8 + 0.28]}
        r={[Math.PI / 2, 0, 0]} rt={0.045} h={0.07} seg={12}
        c={i % 2 ? '#e0c898' : '#43301d'} e={0.08} />))}
    <Box p={[-0.58, -1.75, 0]} s={[0.15, 1.75, 0.15]} r={[0, 0, 0.16]} c="#5e3f24" />
    <Box p={[0.58, -1.75, 0]} s={[0.15, 1.75, 0.15]} r={[0, 0, -0.16]} c="#5e3f24" />
    <Box p={[0, -1.55, 0.05]} s={[1.5, 0.12, 0.1]} r={[0, 0, 0.5]} c="#43301d" />
    <Box p={[0, -1.55, 0.05]} s={[1.5, 0.12, 0.1]} r={[0, 0, -0.5]} c="#8a6a44" e={0.04} />
  </group>) : (<>
  {/* r155: jam t13 skala 0,44->0,33 (simulasi r154 di SiluetBidangR57) */}
  <group position={[-1.7, 5.18, 0.9]} scale={0.33}>
    <Cyl r={[Math.PI / 2, 0, 0]} rt={0.78} h={0.18} seg={40} c="#43301d" e={0.05} />
    <Cyl p={[0, 0, 0.07]} r={[Math.PI / 2, 0, 0]} rt={0.66} h={0.18} seg={40} c="#f0e2c0" e={0.1} />
    <Cyl p={[0, 0, 0.13]} r={[Math.PI / 2, 0, 0]} rt={0.52} h={0.16} seg={36} c="#c98a2e" e={0.07} />
    {Array.from({length: 12}, (_, i) => i * Math.PI / 6).map((a, i) => (
      <Box key={'jam131-' + i} p={[Math.cos(a) * 0.58, Math.sin(a) * 0.58, 0.24]}
        s={[0.07, 0.16, 0.05]} r={[0, 0, a + Math.PI / 2]}
        c={i % 3 ? '#43301d' : '#a63d2a'} e={0.07} />))}
    <Box p={[0.16, 0.1, 0.27]} s={[0.09, 0.52, 0.05]} r={[0, 0, -0.65]} c="#221b33" />
    <Box p={[-0.12, 0.16, 0.27]} s={[0.07, 0.4, 0.05]} r={[0, 0, 0.75]} c="#a63d2a" e={0.06} />
    <Cyl p={[0, 0, 0.3]} r={[Math.PI / 2, 0, 0]} rt={0.11} h={0.1} seg={20} c="#43301d" e={0.06} />
    <Box p={[0, 1.05, -0.05]} s={[0.12, 0.62, 0.12]} c="#43301d" />
    <Box p={[0.42, 1.28, -0.05]} s={[0.95, 0.11, 0.11]} c="#5e3f24" />
  </group>
  <group position={[2.2, 5.22, 0.2]} scale={0.40}>
    <Cyl r={[0, 0, Math.PI / 2]} rt={0.88} h={2.35} seg={36} c="#2e6f6a" e={0.06} />
    {[-0.85, -0.3, 0.3, 0.85].map((x, i) => (
      <Cyl key={'band131s-' + i} p={[x, 0, 0]} r={[0, 0, Math.PI / 2]} rt={0.92}
        h={0.19} seg={36} c={i % 2 ? '#a63d2a' : '#c98a2e'} e={0.07} />))}
    <Sph p={[-1.24, 0, 0]} s={[0.4, 1, 1]} rad={0.88} c="#35655e" e={0.06} />
    <Sph p={[1.24, 0, 0]} s={[0.4, 1, 1]} rad={0.88} c="#35655e" e={0.06} />
    {[-0.6, -0.3, 0, 0.3, 0.6].map((y, i) => (
      <Box key={'stave131s-' + i} p={[0, y, Math.sqrt(Math.max(0.05, 0.88 * 0.88 - y * y)) + 0.02]}
        s={[2.28, 0.055, 0.05]} c={i % 2 ? '#d8c090' : '#1e3a36'} e={0.06} />))}
    <Cyl p={[0, 1.02, 0]} rt={0.13} h={0.32} seg={18} c="#a63d2a" e={0.06} />
    <Box p={[-0.7, -1.3, 0]} s={[0.15, 1.05, 0.15]} r={[0, 0, 0.2]} c="#5e3f24" />
    <Box p={[0.7, -1.3, 0]} s={[0.15, 1.05, 0.15]} r={[0, 0, -0.2]} c="#5e3f24" />
    <Box p={[0, -1.5, 0]} s={[1.85, 0.13, 0.28]} c="#43301d" />
  </group></>);


// r138: SATU perubahan terbesar -- tepi wide t03/t15 bidang
// tengah-bawah tanpa menutup langit (langit/terang r137 dijaga,
// grade tidak disentuh). Baris subjek besar bertepi tinta di bidang
// bawah frame: peti brace-X, tong berbanding+stave, gulungan selang
// torus konsentris, ramp papan diagonal. Nada tengah bergantian
// terang/gelap supaya tepi terbaca; aksi Sam di atap t03 dan
// George/Sam t15 tidak tertutup (tokoh canvas terpisah r128).
const BidangBawahR138: React.FC<{mode: 't03' | 't15'}> = ({mode}) => {
  const z = mode === 't03' ? 2.65 : 4.3; // uji y0,42/1,62 z2,55/2,2 t03 di luar frame (hash identik r137); bidang terlihat t03 y2,05-3,0 z2,45 (DetailTengahR110)
  const y = mode === 't03' ? 2.72 : 0.85; // uji y2,12 z2,65 t03 tertutup massa foreground dek (hash identik r137), dinaikkan ke bawah kaki Sam
  const xs = mode === 't03' ? [-2.5, -1.3, -0.1, 1.1] : [-3.4, -2.0, 2.4, 3.7];
  return <group position={[0, y, z]} scale={mode === 't03' ? 0.78 : 1}>
    {xs.map((x, i) => i % 3 === 0 ? (
      <group key={'peti138-' + i} position={[x, 0.42, 0]} rotation={[0, i % 2 ? -0.18 : 0.14, 0]}>
        <Box s={[1.05, 0.84, 0.72]} c={i % 2 ? '#8a5a34' : '#a8733e'} e={0.05} />
        <Box p={[0, 0, 0.38]} s={[1.18, 0.13, 0.06]} r={[0, 0, 0.68]} c="#43301d" />
        <Box p={[0, 0, 0.38]} s={[1.18, 0.13, 0.06]} r={[0, 0, -0.68]} c="#d8b878" e={0.05} />
        <Box p={[0, 0.42, 0.38]} s={[1.08, 0.1, 0.06]} c="#2e6f6a" e={0.05} />
        <Box p={[0, -0.42, 0.38]} s={[1.08, 0.1, 0.06]} c="#a63d2a" e={0.05} />
      </group>) : i % 3 === 1 ? (
      <group key={'tong138-' + i} position={[x, 0.46, 0.1]}>
        <Cyl rt={0.42} rb={0.37} h={0.92} seg={28} c="#7c5836" e={0.05} />
        {[-0.3, 0, 0.3].map((dy, k) => (
          <Cyl key={'band138-' + k} p={[0, dy, 0]} rt={0.45} h={0.13} seg={28}
            c={k % 2 ? '#c98a2e' : '#2e6f6a'} e={0.06} />))}
        {[-0.24, 0, 0.24].map((dx, k) => (
          <Box key={'stave138-' + k} p={[dx, 0, 0.4]} s={[0.07, 0.88, 0.05]}
            c={k % 2 ? '#43301d' : '#d8b878'} e={0.05} />))}
      </group>) : (
      <group key={'selang138-' + i} position={[x, 0.48, 0.05]}>
        {[0.46, 0.34, 0.22].map((r, k) => (
          <mesh key={'coil138-' + k} position={[0, 0, k * 0.07]} castShadow>
            <torusGeometry args={[r, 0.075, 10, 36]} />
            <meshStandardMaterial color={['#43301d', '#a63d2a', '#2e6f6a'][k]} roughness={0.6} />
          </mesh>))}
        <Cyl p={[0, 0, 0.22]} r={[Math.PI / 2, 0, 0]} rt={0.11} h={0.1} seg={20} c="#c98a2e" e={0.08} />
      </group>))}
    {mode === 't03' && <group position={[0.55, -0.62, 0.4]} rotation={[0.5, 0, 0]}>
      {[-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].map((x, i) => (
        <Box key={'ramp138-' + i} p={[x, 0, 0]} s={[0.52, 0.09, 1.15]}
          c={i % 2 ? '#5e3f24' : '#b98a52'} e={0.04} />))}
      <Box p={[0, 0.08, -0.45]} s={[3.6, 0.12, 0.14]} c="#43301d" />
      <Box p={[0, 0.08, 0.45]} s={[3.6, 0.12, 0.14]} c="#2e6f6a" e={0.05} />
    </group>}
  </group>;
};


// r144: SATU perubahan terbesar -- tepi wide t03/t15 permukaan
// terlihat penuh lain: paving batu besar bertepi tinta di bidang
// bawah-tengah (pola lantai paving acuan gajah-wide), langit/grade
// tidak disentuh. Ubin nada tengah bergantian di atas alas gelap,
// celah tinta terbaca; aksi Sam t03 dan George/Sam t15 tidak
// tertutup (tokoh canvas terpisah r128).
const PavingR144: React.FC<{mode: 't03' | 't15'}> = ({mode}) => {
  const t03 = mode === 't03';
  const cols = t03 ? 7 : 8, rows = 3;
  const warna = ['#b98a52', '#8a6a44', '#a8733e', '#7c7a52', '#96703f', '#6e7a5e'];
  return <group position={t03 ? [0.2, 2.9, 1.9] : [0.2, 1.7, 3.2]} // uji1 tertutup dek/bawah frame; uji2 t03 diff 0% (tertutup foreground) + t15 alas belakang menutup badan, tanda rotasi dibalik
    rotation={t03 ? [1.25, 0, 0.04] : [1.35, 0, 0]} scale={t03 ? 0.8 : 0.95}>
    <Box p={[0, -0.045, 0]} s={[cols * 0.8 + 0.15, 0.05, rows * 0.6 + 0.15]} c="#43301d" />
    {Array.from({length: cols}, (_, i) => Array.from({length: rows}, (_, j) => (
      <Box key={'ubin144-' + i + '-' + j}
        p={[(i - (cols - 1) / 2) * 0.8 + (j % 2 ? 0.2 : -0.2), 0, (j - (rows - 1) / 2) * 0.6]}
        s={[0.7, 0.09, 0.5]} c={warna[(i * 2 + j * 3) % warna.length]} e={0.05} />)))}
    {Array.from({length: cols}, (_, i) => (
      <Cyl key={'rivet144-' + i} p={[(i - (cols - 1) / 2) * 0.8, 0.07, -0.6]}
        rt={0.055} h={0.06} seg={12} c={i % 2 ? '#e0c898' : '#2e2a33'} e={0.08} />))}
  </group>;
};



// r146: kosong/gelap t13 turun tanpa langit jatuh. Belajar: simulasi
// piksel still r145 grid b/c/s membuktikan grade saja kosong min ~47,9
// (c1,04) tetapi gelap naik 17,9; ekstra b1,03/c0,96 prediksi gelap
// 16,8->15,0 terang 35,0->36,1 langit 19,7->19,8 kosong 48,7->48,8.
// Jadi kosong dipecah geometri nada tengah di bidang datar terbesar
// non-langit: margin papan STASIUN (seam papan + stile, teks tidak
// tertutup) + pita papan foreground bawah peron. Langit tidak disentuh.
const BidangDatarR146: React.FC = () => (
  <group>
    {[3.44, 3.36, 3.0, 2.92].map((y, i) => (
      <Box key={'seam146-' + i} p={[0, y, 4.23]} s={[1.52, 0.035, 0.04]}
        c={i % 2 ? '#8a6a44' : '#a8845c'} e={0.05} />))}
    {[-0.72, -0.36, 0.36, 0.72].map((x, i) => (
      <Box key={'stile146-' + i} p={[x, 3.18, 4.22]} s={[0.045, 0.58, 0.04]}
        c="#96754c" e={0.05} />))}
    {Array.from({length: 13}, (_, i) => -4.8 + i * 0.8).map((x, i) => (
      <Box key={'pita146-' + i} p={[x, 0.66, 5.55]} s={[0.68, 0.07, 0.55]}
        r={[0, i % 2 ? 0.18 : -0.18, 0]}
        c={['#a87c50', '#96703f', '#b98a5c', '#86643f'][i % 4]} e={0.05} />))}
    {Array.from({length: 13}, (_, i) => -4.4 + i * 0.8).map((x, i) => (
      <Cyl key={'rivet146-' + i} p={[x, 0.71, 5.55]} rt={0.05} h={0.05}
        c={i % 2 ? '#5e4630' : '#d8b888'} e={0.06} />))}
  </group>);


// r148: penyeimbang kosong kamera langit t13 -- baris pita kedua
// peron tengah (z4,35, tetap terlihat sesudah geser kamera) +
// seam tambahan margin papan STASIUN. Nada tengah, langit/grade
// tidak disentuh.
const BidangDatarR148: React.FC = () => (
  <group>
    {Array.from({length: 13}, (_, i) => -4.8 + i * 0.8).map((x, i) => (
      <Box key={'pita148-' + i} p={[x, 0.64, 4.35]} s={[0.68, 0.07, 0.5]}
        r={[0, i % 2 ? -0.18 : 0.18, 0]}
        c={['#96703f', '#b98a5c', '#86643f', '#a87c50'][i % 4]} e={0.05} />))}
    {Array.from({length: 13}, (_, i) => -4.4 + i * 0.8).map((x, i) => (
      <Cyl key={'rivet148-' + i} p={[x, 0.69, 4.35]} rt={0.05} h={0.05}
        c={i % 2 ? '#b89868' : '#2e2013'} e={0.06} />))}
    {[3.28, 3.08].map((y, i) => (
      <Box key={'seam148-' + i} p={[0, y, 4.23]} s={[1.52, 0.03, 0.04]}
        c={i % 2 ? '#a8845c' : '#8a6a44'} e={0.05} />))}
  </group>);

// r152: kosong t13 47,7 -> ~46,0 (acuan 46,0) tanpa langit/terang
// lepas. Belajar: simulasi piksel still r151 grade kontras saja
// kosong min 46,5 (c1,10) tetapi terang 40,1 gelap 18,2 sat 41,5
// lepas; blok kosong non-langit terbesar pita bawah 80-100%
// (784 blok). Simulasi garis papan diagonal bidang bawah 22%
// kosong 47,7->46,1-46,7 langit 22,8 tetap. Jadi detail nada
// tengah pola r146/r148: papan diagonal foreground peron +
// rivet. Uji pertama z5,25 hanya 0,73% piksel berubah (86px
// terbawah) kosong 47,7->47,8; papan lebar z4,70 kosong 48,4
// (bidang datar besar menutup detail) jadi seam tipis pola r146
// (simulasi garis tipis bidang bawah kosong 47,7->~42; seam
// 0,38 kosong 46,7 terang 36,4 langit tetap, dirapatkan 0,30).
// Langit/grade tidak disentuh.
const BidangDatarR152: React.FC = () => (
  <group>
    {Array.from({length: 34}, (_, i) => -4.95 + i * 0.30).map((x, i) => (
      <Box key={'seam152-' + i} p={[x, 0.74, 4.70]} s={[0.07, 0.05, 1.70]}
        r={[0, i % 2 ? 0.45 : -0.45, 0]}
        c={i % 2 ? '#43301d' : '#e6c896'} e={0.05} />))}
    {Array.from({length: 19}, (_, i) => -4.7 + i * 0.55).map((x, i) => (
      <Cyl key={'rivet152-' + i} p={[x, 0.77, 4.70]} rt={0.05} h={0.05}
        c={i % 2 ? '#5e4630' : '#d8b888'} e={0.06} />))}
  </group>);

// r156: kosong t13 47,2 -> ~46,0 (acuan 46,0) tanpa langit/terang
// lepas. Belajar: simulasi piksel still r155 seam diagonal bidang
// bawah y0,80 step150 w6 kosong 47,2->45,8 tepi720 7,5->8,0 terang
// 36,5->36,8 langit 26,4 tetap; seam rapat y0,75 step90 kosong
// 44,7 terlalu jauh. t03 seam muka vertikal simulasi tepi720
// 5,6->6,1-6,2 tetapi penempatan 3D muka gerbong terbukti tertutup
// massa foreground (r153), jadi dipilih t13. Seam tipis offset
// setengah langkah dari r152 (x+0,15, z4,55, y0,79) + rivet offset,
// bukan papan lebar (terbukti kosong naik r152). Langit/grade diam.
const BidangDatarR156: React.FC = () => (
  <group>
    {Array.from({length: 34}, (_, i) => -4.80 + i * 0.30).map((x, i) => (
      <Box key={'seam156-' + i} p={[x, 0.79, 4.55]} s={[0.06, 0.05, 1.85]}
        r={[0, i % 2 ? -0.45 : 0.45, 0]}
        c={i % 2 ? '#e6c896' : '#43301d'} e={0.05} />))}
    {Array.from({length: 19}, (_, i) => -4.42 + i * 0.55).map((x, i) => (
      <Cyl key={'rivet156-' + i} p={[x, 0.82, 4.55]} rt={0.045} h={0.05}
        c={i % 2 ? '#d8b888' : '#5e4630'} e={0.06} />))}
  </group>);

// r153: tepi wide t03/t15 5,6/6,7 -> acuan 7,7, langit/terang r152
// dijaga. Belajar: simulasi piksel still r152 seam diagonal jarang
// bidang bawah (y0,78 step150 w6) tepi720 t03 5,6->6,2 t15 6,7->7,2,
// langit tetap 26,9/30,1, terang +0,3/+0,4, kosong turun ~3 (tradeoff
// jujur, kosong sudah di bawah acuan). Seam rapat terbukti kosong
// anjlok ke ~42 jadi dipakai seam tipis jarang pola r152 di permukaan
// foreground bawah terlihat penuh, bukan massa/subjek langit baru.
// Uji pertama t03 y2,02 z3,05 hash/angka identik r152 (di luar frame),
// digeser y2,58 z3,15 tetap identik (foreground dekat di bawah frame,
// kamera y3,95 z3,58) lalu ke permukaan dek terlihat y3,04 z1,15;
// t15 uji pertama tepi720 6,7->6,8 terang 17,7->18,0 langit tetap.
const BidangDatarR153: React.FC<{mode: 't03' | 't15'}> = ({mode}) => {
  const t03 = mode === 't03';
  const xs = Array.from({length: t03 ? 13 : 23}, (_, i) => (t03 ? -3.3 : -5.5) + i * (t03 ? 0.55 : 0.5));
  return <group position={t03 ? [0, 3.24, 0.9] : [0, 0.30, 4.75]} rotation={[t03 ? 0 : -0.25, 0, 0]}>
    {xs.map((x, i) => (
      <Box key={'seam153-' + i} p={[x, 0, 0]} s={[t03 ? 0.07 : 0.11, 0.05, t03 ? 1.4 : 2.2]}
        r={[0, i % 2 ? 0.45 : -0.45, 0]}
        c={i % 2 ? '#43301d' : '#e6c896'} e={0.05} />))}
    {xs.filter((_, i) => i % 2 === 0).map((x, i) => (
      <Cyl key={'rivet153-' + i} p={[x, 0.05, 0]} rt={t03 ? 0.05 : 0.07} h={0.05}
        c={i % 2 ? '#5e4630' : '#d8b888'} e={0.06} />))}
  </group>;
};


// r157: kosong t13 46,8 -> acuan 46,0 sisa 0,8 tanpa langit/
// terang lepas. Belajar: tepi t03 permukaan vertikal dicoba dulu
// -- simulasi seam fasad step150 tepi720 5,6->6,3 tetapi uji 3D
// muka fasad MassaSetR37 z-5,10 hanya 152px berubah (0,007%,
// angka identik r156) dan seam muka panel StrukturBingkaiR96
// z2,32 hanya 522px berubah (0,025%, angka identik) -- keduanya
// tertutup massa foreground, dicabut. Simulasi piksel still r156
// seam ketiga peron step200 yf0,80 kosong 46,8->46,0 tepi720
// 7,7->7,9 terang 37,0->37,2 langit 26,4 tetap; step150 kosong
// 45,2 terlalu jauh. Seam tipis diagonal offset setengah langkah
// lagi dari r156 (x+0,15, z4,40, y0,84) + rivet offset, pola
// r152/r156 yang terbukti terlihat. Langit/grade/kamera diam.
const BidangDatarR157: React.FC = () => (
  <group>
    {Array.from({length: 34}, (_, i) => -4.65 + i * 0.30).map((x, i) => (
      <Box key={'seam157-' + i} p={[x, 0.84, 4.40]} s={[0.06, 0.05, 1.85]}
        r={[0, i % 2 ? 0.45 : -0.45, 0]}
        c={i % 2 ? '#43301d' : '#e6c896'} e={0.05} />))}
    {Array.from({length: 19}, (_, i) => -4.27 + i * 0.55).map((x, i) => (
      <Cyl key={'rivet157-' + i} p={[x, 0.87, 4.40]} rt={0.045} h={0.05}
        c={i % 2 ? '#5e4630' : '#d8b888'} e={0.06} />))}
  </group>);

// r159: kosong t13 sisa 0,4 (46,4 -> acuan 46,0) tanpa terang/
// langit lepas. Belajar: simulasi piksel still r158 seam diagonal
// bidang bawah yf0,80 step400 w6 kosong 46,4->45,9 tepi720
// 7,8->7,9 terang 36,3 tetap langit 26,4 tetap; step200 kosong
// 45,2 terlalu jauh. Seam 3D r157 x-step0,30 memberi kosong -0,5
// nyata, jadi seam keempat dibuat lebih jarang x-step0,45 offset
// setengah langkah lagi (y0,89 z4,25) + rivet offset, pola
// r152/r156/r157 terbukti terlihat. Langit/grade/kamera diam.
const BidangDatarR159: React.FC = () => (
  <group>
    {Array.from({length: 21}, (_, i) => -4.50 + i * 0.45).map((x, i) => (
      <Box key={'seam159-' + i} p={[x, 0.89, 4.25]} s={[0.06, 0.05, 1.85]}
        r={[0, i % 2 ? -0.45 : 0.45, 0]}
        c={i % 2 ? '#e6c896' : '#43301d'} e={0.05} />))}
    {Array.from({length: 13}, (_, i) => -4.12 + i * 0.70).map((x, i) => (
      <Cyl key={'rivet159-' + i} p={[x, 0.92, 4.25]} rt={0.045} h={0.05}
        c={i % 2 ? '#d8b888' : '#5e4630'} e={0.06} />))}
  </group>);

// r160: tepi t03 permukaan foreground terlihat penuh lain (bukan
// fasad/panel r96 terbukti tertutup r157; bukan dek y3,24 r153 hanya
// 0,02% piksel). Belajar: simulasi piksel still r159 seam diagonal
// bidang bawah yf0,78 step150 tepi720 5,6->6,5 terang 17,8->18,4
// kosong 51,9->47,5 langit 26,9 tetap; step200 tepi720 6,3.
// Permukaan bawah yang terbukti terlihat di still+strip t03a/b/c
// adalah ramp papan BidangBawahR138 (dunia y~2,24 z~2,96), jadi
// seam tipis diagonal pola r152 ditaruh tepat di atas ramp itu
// x-step0,30 + rivet offset. Alternatif terang t13 ditolak angka:
// simulasi grade ekstra b0,998 terang tetap 36,5, b0,997 jatuh
// 35,8 (cliff V>200, tidak bisa 36,3). Langit/grade/kamera diam.
const BidangDatarR160: React.FC = () => (
  // Uji pertama y2,30 z2,96 hash identik r159 (di bawah frame:
  // sudut ~61 derajat di bawah kamera y~4,08 z~4,09, FOV/2 26,75).
  // Digeser ke pita bawah frame terhitung y2,95 z1,70 (rasio
  // dy/dz 1,13/2,39=0,47 < tan26,75=0,50, di depan muka gerbong).
  // Uji kedua y2,95 z1,70 hanya 2.162px berubah (0,104%, x771-878
  // y1546-1579), tepi720 tetap 5,6 -- sebagian besar tertutup massa
  // foreground bawah. Dinaikkan ke y3,15 z1,85 (pita seam terproyeksi
  // yf~0,75-0,91 di atas dek/peti datar bawah-kanan yang terlihat).
  <group position={[0.43, 3.15, 1.85]} rotation={[0.5, 0, 0]}>
    {Array.from({length: 13}, (_, i) => -1.8 + i * 0.30).map((x, i) => (
      <Box key={'seam160-' + i} p={[x, 0, 0]} s={[0.06, 0.05, 1.05]}
        r={[0, i % 2 ? 0.45 : -0.45, 0]}
        c={i % 2 ? '#43301d' : '#e6c896'} e={0.05} />))}
    {Array.from({length: 7}, (_, i) => -1.65 + i * 0.55).map((x, i) => (
      <Cyl key={'rivet160-' + i} p={[x, 0.05, 0]} rt={0.045} h={0.05}
        c={i % 2 ? '#5e4630' : '#d8b888'} e={0.06} />))}
  </group>);

// r163: tepi t03 lebar seam r161 diperbesar 0,08->0,10
// terkalibrasi simulasi dilate piksel still r162 (mask seam
// 36.706px; dilate gelap 2px +6.455px tepi720 5,7->6,0 terang
// 17,4->17,3 gelap 9,3->9,5 kosong 51,9->51,6 langit 26,9
// tetap; dilate 3px tepi720 6,0 gelap 9,6; mix lebih lemah).
// Lebar +25% ~ +7,5rb px seam, setara dilate ~3px. Alternatif
// terang t13 penutup terstruktur ditolak angka: 1 band/diag
// simulasi terang hanya 36,5->36,4 tetapi kosong 46,1->45,1-45,9
// (acuan 46,0, overshoot), band banyak terang anjlok 35,1-35,5.
// Warna seam r162 dipertahankan, grade/kamera/langit diam.
// r162: kontras seam r161 diperkeras terkalibrasi transformasi
// 3D (simulasi piksel still r161, mask diff r160->r161 42.832px:
// warna #1a120a/#a8885c tepi720 5,7->5,8 terang 18,0->17,4
// gelap 8,3->9,4 kosong 52,0->51,9 langit 26,9 tetap sat 49,8;
// seam ter-render V>200 31,5% walau warna terang V=200, jadi
// warna terang diturunkan ke V=168, gelap ke luma ~19 supaya
// ter-render <60). Rivet ikut digelapkan. Grade/kamera diam.
// r161: tepi t03 seam kedua offset di pita y3,15 z1,85 yang
// terbukti terlihat r160 (47.038px berubah). Belajar: simulasi
// piksel still r160 seam diagonal kedua offset setengah langkah
// di pita y1396-1647: warna sama r160 tepi720 5,7->6,1 tetapi
// terang 18,1->18,3 gelap 8,8->8,5 (menjauh acuan 17,5/9,7);
// warna gelap-tengah #3a2817/#c8a878 w8 tepi720 6,1 terang
// 17,7 gelap 9,1 kosong 50,8 langit 26,9 tetap. Jadi seam kedua
// offset x+0,15, lebar 0,08, warna gelap-tengah + rivet offset.
// Langit/grade/kamera diam.
const BidangDatarR161: React.FC = () => (
  <group position={[0.43, 3.15, 1.85]} rotation={[0.5, 0, 0]}>
    {Array.from({length: 13}, (_, i) => -1.65 + i * 0.30).map((x, i) => (
      <Box key={'seam161-' + i} p={[x, 0.02, 0]} s={[0.10, 0.05, 1.05]}
        r={[0, i % 2 ? -0.45 : 0.45, 0]}
        c={i % 2 ? '#1a120a' : '#a8885c'} e={0.05} />))}
    {Array.from({length: 7}, (_, i) => -1.375 + i * 0.55).map((x, i) => (
      <Cyl key={'rivet161-' + i} p={[x, 0.07, 0]} rt={0.045} h={0.05}
        c={i % 2 ? '#d8b888' : '#5e4630'} e={0.06} />))}
  </group>);

// r164: terang t13 36,5 -> acuan 36,3 penutup bidang terang
// sangat kecil terstruktur tanpa kosong/langit lepas. Belajar:
// simulasi piksel still r163 pita solid margin bawah papan
// STASIUN y815-840 x430-1040 (di bawah teks, bidang kosong
// rendah): segmen 68px + 2 garis mendatar terang 36,5->36,3
// kosong 46,1->45,9 langit 26,4 tetap gelap 14,1 tetap;
// pita frieze/atas papan kosong anjlok 45,5-45,8, ditolak.
// Rel segmen nada tengah y2,99 z4,24 (uji pertama y2,90
// terproyeksi y885-999 di bawah papan, terang tetap 36,5
// kosong 45,9; simulasi geser mask naik 30px terang 36,3
// kosong 46,0, jadi dinaikkan 0,09 unit) (skala papan ~319px/unit,
// 25px~0,078 unit) + garis gelap/terang + rivet. Warna gelap
// V110-134 karena seam V168 terbukti ter-render >200 sebagian
// (r162). Grade/kamera/langit diam.
const BidangDatarR164: React.FC = () => (
  <group>
    {Array.from({length: 8}, (_, i) => -0.7525 + i * 0.215).map((x, i) => (
      <Box key={'rel164-' + i} p={[x, 2.99, 4.24]} s={[0.20, 0.075, 0.04]}
        c={i % 2 ? '#86643f' : '#6e5233'} e={0.05} />))}
    <Box p={[0, 3.015, 4.245]} s={[1.72, 0.018, 0.045]} c="#3c2a1a" e={0.05} />
    <Box p={[0, 2.968, 4.245]} s={[1.72, 0.018, 0.045]} c="#a8885c" e={0.05} />
    {Array.from({length: 8}, (_, i) => -0.7525 + i * 0.215).map((x, i) => (
      <Cyl key={'rivet164-' + i} p={[x, 2.99, 4.27]} r={[Math.PI / 2, 0, 0]}
        rt={0.02} h={0.04} c={i % 2 ? '#2e2013' : '#b89868'} e={0.06} />))}
  </group>);

// r139: kosong t13 49,1 -> ~46,0 (acuan 46,0) tanpa terang/tepi
// lepas (uji y0,03 z5,9 hash identik r138 di bawah frame): papan peron foreground nada tengah + peti/tong sudut bawah
// memecah bidang datar bawah t13; langit/grade tidak disentuh.
// r170: kosong t13 naik sisa 0,5 (45,5 -> acuan 46,0) tanpa
// terang/gelap/langit lepas. Belajar angka ukur: simulasi grade
// still r169 grid b/c/s kosong naik hanya bila contrast turun dan
// terang anjlok 36,4->25-31 (ditolak); simulasi bidang rata nada
// tengah sudut kanan bawah (x>=0,82W, y>=0,94H, warna pasca-grade
// 150,118,80) kosong 45,5->46,0 sama acuan, terang 36,4->36,1,
// gelap 15,1->15,0, langit 26,3 tetap, tepi720 8,2->8,1.
// Jadi SATU perubahan: peti bidang rata foreground kanan bawah
// t13 (proyeksi kamera still frame1660: pusat ~x1,05 y0,28 z4,15
// menutup sudut kanan bawah), warna material #7a5a38 supaya
// pasca-grade t13 b1,425 mendekati nada simulasi. Langit/grade/
// kamera/aksi kerumunan tidak disentuh.
// r171: kosong t13 naik sisa 0,1 (45,9 -> acuan 46,0) tanpa
// terang/gelap/langit/tepi lepas. Simulasi piksel still r170:
// peti naik 26px saja kosong 46,1 tetapi tepi720 8,1->8,0;
// naik 26px + stile tegak gelap pita atas (step 24px lebar 4px)
// kosong 46,0 sama acuan, terang 36,2 gelap 15,0 langit 26,3
// tetap, sat 36,8 sama acuan, tepi720 8,1 tetap. Skala layar
// peti ~536px/unit vertikal: 26px = 0,05 unit. SATU perubahan:
// tinggi peti 0,5->0,55 (pusat y0,82->0,845, tutup 1,095->1,145)
// + stile tegak muka depan pita atas. Grade/kamera/langit diam.
// r172: tepi t13 pulih 0,1 (8,0 -> 8,1) tanpa kosong/terang/
// gelap/langit lepas. Belajar angka ukur: simulasi piksel still
// r171 stile terang muka peti saja tepi720 8,1 tetapi kosong
// 46,0->45,9; stile gelap/penuh kosong anjlok 44,6-45,5 dan
// gelap naik (ditolak); peti naik 20px + stile terang h50px
// step48px pita atas tepi720 8,1, kosong 46,0 tetap sama acuan,
// terang 36,2 gelap 14,9 langit 26,3 tetap, sat 36,8 sama acuan.
// Skala layar peti ~536px/unit: 20px = 0,04 unit. SATU perubahan:
// tinggi peti 0,55->0,59 (pusat y0,845->0,865, tutup
// 1,145->1,185) + stile terang muka depan pita atas di antara
// stile gelap r171. Grade/kamera/langit diam.
const BidangDatarR170: React.FC = () => (
  <group>
    {/* uji pertama y0,28 di dalam kotak peron y0-0,56 z1,9-5,3: hash identik r169, dinaikkan duduk di atas peron; uji kedua hanya 5.927px berubah x888-1079 y1566-1737 angka identik, digeser kiri+diperbesar */}
    <Box p={[0.95, 0.865, 4.3]} s={[0.85, 0.59, 0.65]} c="#7a5a38" e={0.04} />
    <Box p={[0.95, 1.185, 4.3]} s={[0.9, 0.05, 0.7]} c="#86643f" e={0.04} />
    {[0.62, 0.73, 0.84, 0.95, 1.06, 1.17, 1.28].map((x, i) => (
      <Box key={'stile171-' + i} p={[x, 1.09, 4.64]} s={[0.02, 0.09, 0.03]} c="#2e2013" e={0.04} />))}
    {[0.675, 0.785, 0.895, 1.005, 1.115, 1.225].map((x, i) => (
      <Box key={'stile172-' + i} p={[x, 1.14, 4.64]} s={[0.02, 0.09, 0.03]} c="#b89868" e={0.04} />))}
  </group>);
// r173: tepi t13 pulih 0,1 lewat permukaan lain bukan stile peti,
// kosong 46,1 turun sisa 0,1 sekalian. Belajar angka ukur: simulasi
// piksel still r172 joint tegak fascia atas papan STASIUN (x470-960
// y638-688, lebar 5px step 48px) tepi720 8,0->8,2 kosong 46,1->45,8
// terang 36,2 gelap 14,9 langit 26,3 sat 36,8 tetap; seam papan
// 5 baris tepi 8,2 kosong 46,0 terang 36,0; seam terang pita bawah
// papan tepi 8,3 kosong 45,7. Dipilih fascia: permukaan terlihat
// penuh, teks tidak tertutup, margin render ~0,1 (r172 simulasi
// 8,1 render 8,0). Skala layar fascia ~297px/unit lebar: step 48px
// = 0,16 unit, lebar 5px = 0,018 unit. Grade/kamera/langit diam.
// r174: kosong t13 naik sisa 0,3 tanpa tepi jatuh. Belajar angka
// ukur: simulasi piksel diff r172->r173, pulihkan joint selang-seling
// (step 48->96px, 5 joint) kosong 45,7->45,9 tepi720 8,1 tetap
// terang 36,2 gelap 14,9 langit 26,3 tetap sat 36,8 sama acuan;
// 3 joint kosong 46,0 sama acuan tetapi margin tepi tipis (r172
// simulasi 8,1 render 8,0) ditolak. SATU perubahan: joint fascia
// 11 -> 5 step 0,32 unit. Grade/kamera/langit diam.
// r175: kosong t13 naik sisa 0,1 tanpa tepi jatuh. Belajar angka
// ukur: simulasi piksel still r174 (pulihkan piksel r172 di klaster
// joint x527-1011 y617-680): 3 joint kosong 46,020 tepi720 8,065
// margin tipis; 4 joint kosong 45,945; joint dipersempit keep20%
// kosong 45,983 tepi720 8,076 terang/gelap/langit/sat tetap —
// margin tepi lebih besar. SATU perubahan: lebar joint fascia
// 0,018 -> 0,004 unit (5 joint tetap); uji render pertama kosong
// tetap 45,9 tepi720 8,1 gelap 15,0 (diff 1.192px), dipersempit
// lagi ke 0,002 dalam ronde yang sama. Grade/kamera/langit diam.
const BidangDatarR173: React.FC = () => (
  <group>
    {[-0.64, -0.32, 0, 0.32, 0.64].map((x, i) => (
      <Box key={'fascia173-' + i} p={[x, 3.54, 4.28]} s={[0.002, 0.09, 0.03]}
        c="#c8a878" e={0.05} />))}
  </group>);

// r178: kosong t13 naik sisa 0,2 / gelap naik sisa 0,3 lewat
// geometri bidang rata (simulasi piksel still r177: bidang rata
// gelap sudut kanan bawah ~8,5%x6% frame -> kosong 45,8->~46,0,
// gelap 14,9->~15,4, terang/langit tetap, sat +0,1; grade
// terbukti trade kosong/gelap). Bayangan rata gelap di atas peron
// sudut kanan bawah, menutup papan bertekstur, aksi tidak tertutup.
// r179: gelap t13 turun sisa 0,3 / kosong naik sisa 0,1 lewat
// warna bidang rata lebih terang (simulasi piksel diff r177->r178:
// +13 di piksel render -> gelap 15,5->15,2 sama acuan, kosong
// 45,9->46,1, terang/langit tetap, sat 36,7). Uji pertama material
// +15 -> delta render +11 saja (gelap 15,4 kosong 45,9), dinaikkan
// +20 -> delta +15 gelap 15,1 kosong 45,9; final +18/channel.
// r182: kosong t13 turun sisa 0,2 / gelap turun sisa 0,1 tanpa
// sat/terang/langit/tepi lepas. Belajar angka ukur: simulasi piksel
// still r181 pulihkan piksel r180 di separuh kiri diff r180->r181
// (x<976, 4.993px) -> kosong 46,2->46,0 sama acuan, gelap
// 15,3->15,2 sama acuan, terang/langit/sat/tepi720 tetap
// 36,3/26,3/36,8/8,0; pulihkan 0,25 kosong 46,0 gelap tetap 15,3,
// 0,6 kosong 45,9 gelap 15,2, lighten mask kosong diam gelap
// overshoot 14,9. SATU perubahan: lebar bidang rata dikembalikan
// separuh pelebaran r181 (tepi kiri 0,42->0,44, tepi kanan tetap
// 1,24): p x0,83->0,84, s x0,82->0,80; uji render kosong 46,1
// gelap 15,3 (simulasi 46,0/15,2 tidak penuh, kuantisasi blok),
// dipersempit lagi separuh langkah p x0,845 s x0,79 dalam ronde
// yang sama. Grade/kamera/langit diam.
// r183: simulasi piksel still r182 mask diff r177->r182 (27.500px)
// lighten +1/channel -> gelap 15,3->15,2 sama acuan, kosong 46,0
// terang 36,3 langit 26,3 sat 36,8 tetap; +2 gelap 15,1 overshoot.
// SATU perubahan: warna bidang rata #4c3826->#4d3927 (+1/channel).
const BidangDatarR178: React.FC = () => (
  <group>
    <Box p={[0.845, 0.85, 4.5]} s={[0.79, 0.66, 0.5]} c="#4d3927" />
  </group>);
// r184: tepi t13 naik sisa 0,7 tanpa kosong/terang/gelap/langit/sat
// lepas. Belajar angka ukur: simulasi piksel still r183 seam vertikal
// nada tengah step192px hanya di blok sibuk -> tepi720 8,0->8,5 kosong
// 46,0 tetap; seam penuh kosong anjlok (ditolak). Uji geometri pilaster
// muka gerbong z1,0 hash identik r183 dan z1,12 hanya diff 154px
// (muka gerbong tertutup panel foreground, bukan permukaan terlihat).
// Simulasi seam papan STASIUN: joint vertikal luar pita teks step64px
// warna (90,65,40) -> tepi720 8,2, kosong 45,4, terang 36,2, gelap
// 15,2, langit 26,2, sat 36,8. SATU perubahan: joint vertikal papan
// STASIUN di atas+bawah teks (permukaan terbukti terlihat, pola fascia
// r173), 9 joint step 0,18 unit lebar 0,012, material #6e5238 supaya
// render mendekati nada simulasi. Grade/kamera/langit diam.
// r186: sat t13 naik sisa 0,1 tanpa terang/kosong/gelap/langit/tepi
// lepas. Belajar angka ukur: simulasi piksel still r185 mask diff
// r184->r185 (3.418px, median render krem 205,197,186 kurang jenuh
// penyebab sat 36,8->36,7); joint diterangkan jenuh amber render
// prediksi (205,152,66) V tetap >200 -> sat 36,7->36,8 sama acuan,
// terang 36,3 kosong 46,0 gelap 15,2 langit 26,3 tepi720 8,1 tetap.
// SATU perubahan: warna 4 joint selang-seling #fff6e0 -> #ffbe50
// (rasio render/material r185 ~0,80). Grade/kamera/langit diam.
// Backup kode/src/Video.tsx.bak-r185.
// r185: terang t13 naik sisa 0,1 tanpa kosong/gelap/langit/sat
// lepas. Belajar angka ukur: simulasi piksel still r184, joint
// papan diterangkan ke render ~(215,190,150): semua 9 joint
// terang 36,2->36,4 kosong 46,0->45,9 (overshoot, ditolak);
// 5 joint selang-seling terang 36,3 kosong 45,9; 4 joint
// selang-seling (x -0,54/-0,18/0,18/0,54) terang 36,3 sama
// acuan, kosong 46,0 gelap 15,2 langit 26,3 sat 36,8 tepi720
// 8,1 semua tetap. Seam fasad bawah papan step66px tepi720 8,6
// tetapi kosong anjlok 44,9 (ditolak). SATU perubahan: warna
// 4 joint selang-seling #6e5238 -> #fff6e0. Grade/kamera/langit
// diam. Backup kode/src/Video.tsx.bak-r184.
// r187: tepi t13 naik sisa 0,6 tanpa terang/kosong/gelap/langit/sat
// lepas. Belajar angka ukur: simulasi piksel still r186 seam fasad/
// peron penuh tepi720 8,5-8,9 tetapi kosong anjlok 42,8-44,0 dan
// terang/gelap/sat lepas (ditolak); dots permukaan papan/fasad/peron
// tepi 8,7 kosong 44,4 (ditolak); grade ekstra kontras tepi 8,2-8,5
// tetapi gelap 16,1-18,3 sat 37,3-39,3 (ditolak); kompensasi expand
// bidang rata terang overshoot terang sebelum kosong pulih (ditolak).
// Terbaik: 8 joint antara joint papan STASIUN yang ada (band atas+
// bawah teks, permukaan terbukti terlihat r184) warna render
// ~(210,180,140) lebar 3-4px -> tepi720 8,1->8,3, terang 36,3->36,5,
// kosong 46,0->45,8, gelap 15,2 langit 26,3 sat 36,8 tetap.
// SATU perubahan: joint antara x -0,63..0,63 step 0,18 lebar 0,01
// material #ffde9b (rasio render/material r185/r186 ~0,8).
// Uji render pertama: tepi720 tetap 8,1 terang 36,3 kosong 45,9
// gelap/langit/sat tetap (simulasi 8,3/36,5/45,8 tidak tercapai,
// garis krem tipis teredam Kuwahara di 720; diff 5.184px median
// render 204,180,137). Koreksi dalam ronde yang sama dari angka
// render nyata: simulasi piksel still uji itu joint antara
// diperlebar w8px gelap render (60,42,26) -> tepi720 8,3 kosong
// 45,9 terang 36,1 sat 36,9; w12/16 tepi turun lagi. Jadi lebar
// 0,01->0,021, material #ffde9b->#493525. Uji render kedua: tepi720
// tetap 8,1 (tak bulat 8,067->8,078), terang 36,3->36,0, kosong
// 45,9, gelap/langit/sat tetap — joint tegak papan plateau di
// render. Koreksi terakhir dalam ronde: seam horizontal papan
// band atas+bawah teks step16px (simulasi piksel still uji kedua
// tepi720 8,6 kosong 45,5 terang 36,1 gelap 15,1 sat 37,0;
// step24 tepi 8,4 kosong 45,6). Skala vertikal band ~500px/unit:
// step 0,032 unit, tebal 0,006, lebar 1,56, warna sama #493525.
// Uji render ketiga: tepi720 tetap 8,1 (tak bulat 8,125), terang
// 35,7, kosong 45,9, gelap/langit/sat tetap — seam papan plateau
// di render, terang anjlok. Jadi koreksi gelap+hseam DICABUT,
// kembali ke joint antara krem uji pertama (angka terbaik ronde
// ini: tepi 8,1 terang 36,3 kosong 45,9 gelap 15,2 langit 26,3
// sat 36,8) dan dirender ulang sebagai bukti final r187.
// Grade/kamera/langit diam. Backup kode/src/Video.tsx.bak-r186.
const BidangDatarR184: React.FC = () => (
  <group>
    {[-0.72, -0.54, -0.36, -0.18, 0, 0.18, 0.36, 0.54, 0.72].map((x, i) => (
      <group key={'joint184-' + i}>
        <Box p={[x, 3.4, 4.22]} s={[0.012, 0.2, 0.03]} c={i % 2 ? '#ffbe50' : '#6e5238'} e={0.04} />
        <Box p={[x, 2.96, 4.22]} s={[0.012, 0.2, 0.03]} c={i % 2 ? '#ffbe50' : '#6e5238'} e={0.04} />
      </group>))}
  </group>);
const BidangPeronR139: React.FC = () => (
  <group>
    {Array.from({length: 19}, (_, i) => -4.5 + i * 0.5).map((x, i) => (
      <Box key={'papan139-' + i} p={[x, 0.59, 4.85]} s={[0.42, 0.06, 1.5]}
        c={['#96703f', '#86643f', '#a87c50', '#7c5836'][i % 4]} e={0.04} />))}
    {Array.from({length: 19}, (_, i) => -4.25 + i * 0.5).map((x, i) => (
      <Box key={'celah139-' + i} p={[x, 0.625, 4.85]} s={[0.07, 0.02, 1.5]} c="#43301d" />))}
    {[4.2, 4.39, 4.58, 4.77, 4.96, 5.15, 5.34, 5.53].map((z, i) => (
      <Box key={'palang139-' + i} p={[0, 0.63, z]} s={[9.2, 0.03, 0.12]}
        c={i % 2 ? '#43301d' : '#c49a68'} e={0.04} />))}
    <PetiTong p={[-3.1, 0.56, 4.9]} s={0.75} />
    <PetiTong p={[3.15, 0.56, 4.95]} s={0.8} />
  </group>);

// r128: canvas tokoh terpisah dari Kuwahara set saja (Claude #4
// sungguhan). layer 'set' = latar+fog+node (kena Kuwahara);
// layer 'tokoh' = hanya Character di canvas transparan di atasnya
// (wajah/garis tidak smeared). Konsekuensi jujur: properti
// foreground set tidak lagi menutup tokoh (oklusi hilang), bayangan
// tokoh ke set hilang. MASK tetap satu canvas 'semua'.
const Scene: React.FC<{t: number; f: number; take: number; layer?: 'set' | 'tokoh' | 'semua'}> = ({t, f, take, layer = 'semua'}) => {
  const s = sceneAt(t, take), c = CAHAYA[s.cahaya];
  const cam = new THREE.Vector3(...s.cam);
  return <>
    {layer !== 'tokoh' && <color attach="background" args={[MASK ? '#000000' : c.bg]} />}
    {!MASK && layer !== 'tokoh' && <fog attach="fog" args={c.fog} />}
    <CamRig s={s} /><MaskRig />
    <hemisphereLight args={c.hemi} />
    <directionalLight position={c.sun} intensity={c.i} color={c.warna} castShadow={layer !== 'tokoh'}
      shadow-mapSize={[2048, 2048]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14}
      shadow-camera-bottom={-14} shadow-camera-near={1} shadow-camera-far={50} shadow-bias={-0.0003} shadow-normalBias={0.02} />
    <directionalLight position={[-7, 4, 10]} intensity={c.isi} color="#dfe9f5" />
    {layer !== 'tokoh' && s.node}
    {layer !== 'set' && s.people.map((p, i) => <group key={i} name={i === 0 ? 'tokoh-utama' : undefined}>
      <Character c={p} f={f} cam={cam} /></group>)}
  </>;
};
const DIS = [0, 4, 5, 4, 4, 4, 5, 4, 4, 4, 5, 5, 4, 4, 5];
export const Video: React.FC<{mask?: string}> = ({mask}) => { MASK = mask ?? (getInputProps() as any)?.mask ?? '';
  const f = useCurrentFrame(), {width, height} = useVideoConfig();
  const [ready, setReady] = useState(false);
  const [h] = useState(() => delayRender('fonts'));
  useEffect(() => { document.fonts.load('400 80px "Archivo Black"').then(() => document.fonts.ready).then(() => { setReady(true); continueRender(h); }); }, [h]);
  if (!ready) return null;
  const t = f / 30;
  let take = TAKES.findIndex((a, i) => i < 15 && t >= a && t < TAKES[i + 1]);
  if (take < 0) take = 14;
  const batas = TAKES[take], lama = DIS[take] / 30, dis = !MASK && take > 0 && t < batas + lama;
  const cap = CAPS.find(([, a, bb]) => t >= a && t < bb) ?? CAPS.find(([, a, bb]) => t >= a && t <= bb + 0.10);
  const k = width / 1080;
  // r127: Kuwahara R3 (Claude #4) + grade t15 brightness
  // 1,115->1,16 contrast 0,89->0,81 (simulasi piksel still r126:
  // terang 17,3 gelap 9,0 sebelum Kuwahara; Kuwahara simulasi
  // terang -0,6 gelap +0,4 kosong +0,7 tepi720 -0,4 di t15).
  // r118: SATU perubahan terbesar -- terang t15 turun separuh
  // langkah kembali ke acuan: brightness 1,12->1,115, titik tengah
  // ambang (simulasi piksel still r117: terang 20,0->17,9 acuan
  // 17,5; 1,11 jatuh 15,6; gelap 10,0->10,4 acuan 9,7, sat
  // 49,8->50,2 acuan 49,5, kosong/langit tetap 51,1/32,0. t03
  // tidak disentuh, terang t03 dijaga ~17,5, gelap t15 ~9,7).
  // r133: bidang terang besar t04/t13 lewat grade terkalibrasi
  // simulasi piksel still r132 (t04 ekstra b1,054/c0,972 -> terang
  // ~36 gelap ~10,5; t13 ekstra b1,098 -> terang ~33,5 gelap ~15,
  // acuan terang 36,3 gelap 15,2). Langit/terang t03/t15 tidak disentuh.
  // r134: grade t04 brightness 1,18->1,168 (simulasi piksel still
  // r133 faktor 0,99: terang 37,8->36,0 acuan 36,3, gelap
  // 10,9->11,4 acuan 15,2, langit tetap 22,1).
  // r143: grade t13 brightness 1,326->1,379 contrast 0,893->0,929
  // saturate 1,092->0,895 (simulasi piksel still r142 ekstra
  // b1,04/c1,04/s0,82: terang 37,2->36,1 acuan 36,3, sat 41,5->37,5
  // acuan 36,8, kosong 48,4->47,3 acuan 46,0, langit 16,4 tetap,
  // gelap 14,9->15,9 acuan 15,2). Langit/terang t03/t15 tidak disentuh.
  // r140: grade t13 brightness 1,251->1,326 contrast 0,911->0,893
  // saturate 1,30->1,092 (simulasi piksel still r139 ekstra
  // b1,06/c0,98/s0,84: terang 37,8->36,1 acuan 36,3, sat 46,2->39,8
  // acuan 36,8, kosong 47,0->46,5 acuan 46,0, tepi720 7,2->7,5
  // acuan 8,7, gelap 15,9->15,3 acuan 15,2, langit 17,0 tetap).
  // r139: grade t13 brightness 1,277->1,251 (simulasi piksel still
  // r139 ekstra b0,98: terang 40,3->36,6 kosong 46,8 tepi720 7,2)
  // r137: grade t13 brightness 1,31->1,277 contrast 0,92->0,911
  // (simulasi piksel still r136 ekstra b0,975/c0,99: terang 38,4->~36,3
  // acuan 36,3, gelap 15,5->~15,7 acuan 15,2, langit tetap 15,3,
  // tepi720 6,9->~6,7, kosong 48,6->~49,1 acuan 46,0).
  // r136: grade t13 brightness 1,45->1,31 contrast 0,98->0,92
  // (simulasi piksel still r135 ekstra b0,90/c0,94: terang 44,6->36,6
  // acuan 36,3, gelap 15,6->15,6 acuan 15,2, langit 14,7->14,6).
  // r147: tepi wide t03/t15 lewat kontras grade (belajar: subjek/paving
  // langit-bawah terbukti menutup detail/langit; simulasi piksel still
  // r146 t03 ekstra b1,03/c1,05/s0,90 prediksi tepi720 5,1->5,5 terang
  // 17,9 gelap 9,3 langit 26,9 sat 52,2; t15 ekstra c1,05/s0,96 prediksi
  // tepi naik ~+0,4 terang ~17,6 gelap ~10,1 langit 30,4 sat ~50,7).
  // r135: grade t04 brightness 1,168->1,133 contrast 1,03->1,123
  // (simulasi piksel still r134 ekstra kontras 1,09 x terang 0,97:
  // terang 35,9 tetap acuan 36,3, gelap 11,1->15,8 acuan 15,2,
  // langit 22,1 tetap).
  // r165: kosong t13 45,9->46,0 acuan lewat grade (simulasi piksel
  // still r164 ekstra c0,99/b1,005: kosong 46,0 sama acuan, terang
  // 36,2 tetap, langit 26,4 tetap, tepi720 7,9 tetap, gelap 14,1
  // tetap, sat 36,7; c0,98 kosong overshoot 46,1 terang jatuh 35,4.
  // Alternatif tepi t03 brace+lereng simulasi tepi720 5,7->6,5
  // tetapi kosong 52,0->47,3 menjauh acuan 55,1 gelap 9,1->10,9,
  // ditolak angka). Grade t13 b1,413->1,420 c0,888->0,879.
  // r166: gelap t13 naik sisa lewat grade (simulasi piksel penuh
  // still r165 ekstra c1,03/s0,96: tepi720 7,9->8,1 terang 36,3->36,4
  // kosong 46,0->45,6 gelap 13,6->15,1 acuan 15,2 langit 26,4 tetap
  // sat 36,5->36,7 acuan 36,8). Grade t13 c0,879->0,905 s0,949->0,911.
  // r169: terang t13 naik sisa 0,5 (35,8 vs acuan 36,3) grade
  // b1,421->1,425 separuh langkah r168; simulasi piksel r168
  // plateau terang 35,8 s.d. ekstra b1,005, cliff 36,5 di b1,006,
  // kosong/gelap/langit tetap 45,5/15,2/26,3 di semua kandidat;
  // render lebih kuat dari simulasi (r167/r168 delta b 0,008 =
  // delta terang 0,8) jadi langkah diperkecil. Warwolf diam.
  // r168: koreksi overshoot terang t13 r167 (36,6 vs acuan 36,3)
  // grade b1,429->1,421; simulasi piksel r167 kosong plateau
  // grade, langit/gelap dijaga. Warwolf tidak disentuh.
  // r167: terang/gelap/sat t13 sisa lewat grade (simulasi piksel
  // penuh still r166 grid ekstra b/c/s: b1,006/c1,012/s0,985
  // terang 36,0->36,3 sama acuan gelap 14,8->15,2 sama acuan
  // langit 26,3 tetap sat 36,6->36,8 sama acuan tepi720 8,1->8,2
  // kosong 45,6 plateau, kosong+terang naik bersama tak tercapai
  // grade: kosong maks 45,9 terang jatuh). Grade t13
  // b1,420->1,429 c0,905->0,916 s0,911->0,897.
  const GRADE = ['brightness(1.19) saturate(1.90)','brightness(1.47) contrast(1.02) saturate(0.92)','brightness(1.040) contrast(0.903) saturate(1.325)','brightness(1.133) contrast(1.123) saturate(1.30)',
    'brightness(1.46) contrast(1.07) saturate(2.16)','brightness(1.18) saturate(1.72)','brightness(0.85) contrast(1.08) saturate(1.08)','brightness(1.16) saturate(2.15)',
    'brightness(1.49) contrast(1.03) saturate(2.32)','brightness(0.95) contrast(1.12) saturate(1.14)','brightness(1.51) contrast(1.07) saturate(2.02)','brightness(1.41) contrast(1.07) saturate(2.20)',
    'brightness(1.427) contrast(0.914) saturate(0.902)','brightness(1.41) contrast(0.99) saturate(1.38)','brightness(1.089) contrast(0.902) saturate(1.354)'];
  // r158: grade t13 brightness 1,420->1,413 contrast 0,892->0,888
  // (simulasi piksel still r157 ekstra b0,995/c0,995: terang
  // 37,3->36,6 acuan 36,3, kosong 46,3->46,4 acuan 46,0, gelap
  // 14,0 tetap, langit 26,4 tetap acuan 26,3, sat ~36,8 acuan 36,8;
  // b0,99 terang jatuh 35,9 terlalu jauh, plateau 36,6).
  // r150: tepi wide t03/t15 grade tahap dua simulasi piksel
  // still r149 (t03 ekstra b1,02/s0,92 prediksi tepi720 5,5->5,6
  // terang 17,7 gelap 9,9 langit 26,9 sat 49,6; t15 ekstra
  // c1,06/s0,94 prediksi tepi720 6,3->6,7 terang 18,8->17,3
  // gelap 11,8 langit 30,1 sat 51,5; belajar r147 terang t15
  // meleset +1,2, r148 kontras gelap meledak). Langit dijaga.
  // r149: grade t13 saturate 0,895->0,949 (simulasi piksel still
  // r148 ekstra s1,06: terang 33,3->36,3 sama acuan, sat 34,7->36,5
  // acuan 36,8, langit 21,2 tetap, kosong 47,2->47,1, gelap
  // 14,9->14,7 acuan 15,2, tepi720 7,5 tetap). Langit/terang
  // t03/t15 tidak disentuh.
  // r128: grade t15 saturate 1,28->1,50 + brightness 1,16->1,09
  // (uji render pertama brightness 1,10: sat 43,8->48,6 acuan
  // 49,5 tetapi terang 23,5 lewat ambang langit; simulasi piksel
  // still uji itu brightness 1,093 memprediksi terang 17,9,
  // render nyata 20,5 (rantai filter CSS tak linear); simulasi
  // piksel still itu: brightness 1,09 -> terang 17,6, gelap 9,4
  // acuan 9,7, sat 49,0 acuan 49,5, kosong 55,3 acuan 55,1).
  const canvas = (tk: number) => MASK ? (
    <div style={{position: 'absolute', inset: 0}}>
    <ThreeCanvas width={width} height={height} shadows="soft"
      gl={{antialias: true, toneMapping: THREE.NoToneMapping}} camera={{fov: 52, near: 0.05, far: 400}}>
      <Scene t={t} f={f} take={tk} />
    </ThreeCanvas></div>) : (<>
    <div style={{position: 'absolute', inset: 0, filter: GRADE[tk] || undefined}}>
    <ThreeCanvas width={width} height={height} shadows="soft"
      gl={{antialias: true, toneMapping: THREE.NoToneMapping}} camera={{fov: 52, near: 0.05, far: 400}}>
      <Scene t={t} f={f} take={tk} layer="set" />
      <EffectComposer multisampling={0}><Kuwahara seed={Math.floor(f / 3) % 8} /></EffectComposer>
    </ThreeCanvas></div>
    <div style={{position: 'absolute', inset: 0, filter: GRADE[tk] || undefined}}>
    <ThreeCanvas width={width} height={height}
      gl={{antialias: true, alpha: true, toneMapping: THREE.NoToneMapping}} camera={{fov: 52, near: 0.05, far: 400}}
      onCreated={({gl}) => gl.setClearColor(0x000000, 0)}>
      <Scene t={t} f={f} take={tk} layer="tokoh" />
    </ThreeCanvas></div></>);
  // r129: boil displacement + paper (Claude #5) di shader set
  // (DOM SVG feDisplacementMap diuji: 2 frame Preview >6 menit,
  // terlalu lambat, dicabut). Grade t15 brightness 1,09->1,089
  // (simulasi piksel r128: rasio 0,999 terang 19,1->16,3 acuan
  // 17,5, gelap 8,9->9,4 acuan 9,7; ambang langit curam).
  return <AbsoluteFill style={{backgroundColor: '#2c5ca8'}}>
    <Audio src={staticFile('audio-mix.wav')} />
    {dis && <div style={{position: 'absolute', inset: 0}}>{canvas(take - 1)}</div>}
    <div style={{position: 'absolute', inset: 0, opacity: dis ? cl((t - batas) / lama) : 1}}>{canvas(take)}</div>
    {!MASK && <div style={{position: 'absolute', inset: 0, pointerEvents: 'none',
      background: 'radial-gradient(ellipse 82% 70% at 50% 42%, rgba(255,224,178,0.10) 0%, rgba(255,190,120,0.03) 55%, rgba(24,18,54,0.10) 100%)'}} />}
    {cap && !MASK && <div style={{position: 'absolute', left: 0, right: 0, top: height * 0.705, transform: 'translateY(-50%)', textAlign: 'center',
      fontFamily: '"Archivo Black", Impact, sans-serif', fontSize: Math.min(80, 1040 / (cap[0].length * 0.66)) * k, whiteSpace: 'nowrap', lineHeight: 1.1, color: '#fff', letterSpacing: 0.5 * k,
      WebkitTextStroke: `${11 * k}px #000`, paintOrder: 'stroke fill', textShadow: `0 ${4 * k}px 0 rgba(0,0,0,.5)`, padding: `0 ${46 * k}px`}}>
      {cap[0]}</div>}
  </AbsoluteFill>;
};
