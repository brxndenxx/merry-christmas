/* Keepsake: live old-camera looks in WebGL, photos and videos kept on the phone. */
const $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms));
const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || (/Mac/.test(UA) && navigator.maxTouchPoints > 1), ANDROID = /Android/.test(UA);
const APP = matchMedia('(display-mode: standalone)').matches || navigator.standalone, INAPP = /Instagram|FBAN|FBAV|FB_IAB|Line\/|TikTok|musical_ly|Bytedance|MicroMessenger|Snapchat/i.test(UA);

/* ---------- the cameras. Change numbers here to change a look ---------- */
const BASE = { sat: 1, con: 1, bri: 1, tint: [1, 1, 1], lift: [0, 0, 0], shad: [0, 0, 0], high: [0, 0, 0], halo: [1, .5, .3], grain: .1, vig: .3, glow: .2, ca: .002, leak: 0, soft: 0, scan: 0, dust: 0, crunch: 0 };
const CAMS = [
  { name: 'Weekend ’98', short: 'Weekend', body: '#e9b02f', on: '#1d1b4b', shape: 'still', stamp: 'led', look: { sat: 1.12, con: 1.16, bri: 1.04, tint: [1.07, 1, .9], lift: [.035, .03, .05], shad: [0, .03, .035], high: [.05, .015, -.04], grain: .15, vig: .5, glow: .3, leak: .38, ca: .004 } },
  { name: 'December', short: 'December', body: '#c22b48', on: '#fff8f0', shape: 'still', stamp: 'led', look: { sat: 1.1, con: 1.06, bri: 1.03, tint: [1.1, .98, .86], lift: [.06, .02, .05], shad: [.05, 0, .03], high: [.05, .02, -.03], halo: [1, .55, .22], grain: .11, vig: .45, glow: 1.1, soft: .3, leak: .25, ca: .003 } },
  { name: 'Album ’74', short: 'Album', body: '#a85b32', on: '#fff8f0', shape: 'still', stamp: null, look: { sat: .68, con: .84, bri: 1.05, tint: [1.12, 1, .78], lift: [.15, .09, .07], shad: [.04, .01, 0], grain: .15, vig: .42, glow: .25, soft: .35, leak: .2, dust: .3 } },
  { name: 'Instant ’83', short: 'Instant', body: '#f3e9da', on: '#1d1b4b', shape: 'instant', stamp: 'hand', frame: 'instant', look: { sat: .82, con: .93, bri: 1.08, tint: [1.03, 1.01, .93], lift: [.09, .1, .13], shad: [0, .03, .06], high: [.04, .02, -.04], grain: .08, vig: .36, glow: .35, soft: .45 } },
  { name: 'Tape ’94', short: 'Tape', body: '#4a4e63', on: '#fff8f0', shape: 'tape', stamp: 'vhs', look: { sat: 1.2, con: 1.04, bri: 1.03, tint: [1, .98, 1.05], lift: [.06, .05, .08], grain: .17, vig: .25, glow: .25, soft: .55, scan: 1, ca: .003 } },
  { name: 'Digi ’04', short: 'Digi', body: '#a9c3dc', on: '#1d1b4b', shape: 'digi', stamp: 'digi', look: { sat: 1.06, con: 1.18, bri: 1.08, tint: [1, 1, 1.05], lift: [.015, .02, .05], halo: [.75, .85, 1], grain: .13, vig: .2, glow: .55, crunch: 1, ca: .003 } },
  { name: 'Reel ’68', short: 'Reel', body: '#2f7a70', on: '#fff8f0', shape: 'tape', stamp: null, frame: 'reel', look: { sat: .88, con: 1.12, bri: 1.05, tint: [1.12, 1, .8], lift: [.06, .035, .02], shad: [.03, 0, 0], grain: .22, vig: .7, glow: .4, soft: .4, dust: 1, leak: .22 } },
  { name: 'Noir ’62', short: 'Noir', body: '#23222b', on: '#fff8f0', shape: 'still', stamp: null, look: { sat: 0, con: 1.32, bri: 1.05, lift: [.03, .03, .03], halo: [1, 1, 1], grain: .24, vig: .6, glow: .35, soft: .12 } }
];
const lens = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#17151f"/><circle cx="${x}" cy="${y}" r="${r * .66}" fill="#3a3f7a"/><circle cx="${x - r * .25}" cy="${y - r * .28}" r="${r * .2}" fill="#fff" opacity=".85"/>`;
function drawCam(c, cls = '') {
  const b = c.body, s = `stroke="#17151f" stroke-width="3" stroke-linejoin="round"`, g = {
    still: `<rect x="22" y="7" width="14" height="10" rx="3" fill="#d02f4e" ${s}/><rect x="6" y="14" width="108" height="66" rx="12" fill="${b}" ${s}/><path d="M7.5 36h105v16h-105z" fill="#fff8f0" opacity=".9"/><rect x="82" y="20" width="24" height="11" rx="3" fill="#fff8f0" ${s}/><rect x="46" y="19" width="17" height="10" rx="3" fill="#17151f"/>${lens(56, 53, 21)}`,
    instant: `<path d="M20 12h80l12 40v26a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6V52z" fill="${b}" ${s}/><rect x="50" y="26" width="6" height="58" fill="#d02f4e"/><rect x="56" y="26" width="6" height="58" fill="#ffd257"/><rect x="62" y="26" width="6" height="58" fill="#4f8fd0"/><rect x="78" y="19" width="18" height="11" rx="3" fill="#fff" ${s}/><rect x="25" y="19" width="15" height="11" rx="3" fill="#17151f"/><path d="M20 74h80" ${s} stroke-linecap="round"/>${lens(59, 48, 18)}`,
    tape: `<rect x="34" y="6" width="42" height="13" rx="5" fill="#17151f"/><rect x="26" y="18" width="76" height="54" rx="10" fill="${b}" ${s}/><rect x="6" y="28" width="22" height="34" rx="5" fill="#17151f"/><circle cx="90" cy="29" r="4" fill="#ff4a4a"/><rect x="100" y="24" width="15" height="17" rx="4" fill="#17151f"/><rect x="58" y="38" width="36" height="25" rx="4" fill="#fff8f0" opacity=".9"/>${lens(43, 47, 13)}`,
    digi: `<rect x="20" y="13" width="22" height="9" rx="3" fill="#fff8f0" ${s}/><rect x="6" y="19" width="108" height="58" rx="9" fill="${b}" ${s}/><rect x="14" y="27" width="20" height="9" rx="2" fill="#fff" ${s}/><path d="M16 68h22" stroke="#17151f" stroke-width="3" stroke-linecap="round"/>${lens(74, 48, 23)}`
  }[c.shape];
  return `<svg class="${cls}" viewBox="0 0 120 88" aria-hidden="true">${g}</svg>`;
}

/* ---------- the look ---------- */
const VS = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
const FS = `precision highp float;varying vec2 v;uniform sampler2D tex;uniform vec4 crop;uniform float mir,time,seed,asp,sat,con,bri,grain,vig,glow,ca,leak,soft,scan,dust,crunch,flash,shot;uniform vec3 tint,lift,shad,high,halo;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),f.x),f.y);}
vec3 S(vec2 p){p=clamp(p,.001,.999);if(mir>.5)p.x=1.-p.x;return texture2D(tex,p*crop.xy+crop.zw).rgb;}
float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){
  vec2 p=v;float tk=floor(time*12.);
  p+=(vec2(h(vec2(tk,1.)),h(vec2(tk,2.)))-.5)*.004*dust;
  float band=smoothstep(.05,0.,abs(p.y-(shot>.5?.03:fract(time*.09)*1.3-.15)))*scan;
  p.x+=(n(vec2(p.y*46.,time*7.))-.5)*.005*scan+(n(vec2(p.y*160.,time*20.))-.5)*.05*band;
  if(crunch>.5){vec2 R=vec2(660.*asp,660.);p=(floor(p*R)+.5)/R;}
  vec2 d=p-.5;vec3 c=vec3(S(p+d*ca).r,S(p).g,S(p-d*ca).b),sb=vec3(0.),gb=vec3(0.);
  for(int i=0;i<16;i++){float f=float(i),r=sqrt((f+.5)/16.);vec2 o=vec2(cos(f*2.39996),sin(f*2.39996))*r;o.x/=asp;sb+=S(p+o*.0065);gb+=max(S(p+o*.055)-.52,0.);}
  c=mix(c,sb/16.,soft);
  if(scan>.5){vec3 w=(S(p-vec2(.008,0.))+S(p-vec2(.016,0.))+S(p-vec2(.026,0.)))/3.;c=vec3(L(c))+(w-L(w))*1.1;}
  c+=gb/16.*halo*glow*1.7;
  c*=1.+flash*(.6-.95*length(d));
  c*=bri*tint;float l=L(c);c=mix(vec3(l),c,sat);c=(c-.5)*con+.5;l=clamp(L(c),0.,1.);
  c+=shad*(1.-l)*(1.-l)+high*l*l;c=clamp(c,0.,1.);c=c*c*(3.-2.*c)*.25+c*.75;c=lift+c*(1.-lift);
  float x=h(vec2(seed,3.))>.5?v.x:1.-v.x,e=smoothstep(.42,0.,x+(n(vec2(v.y*2.3+seed*9.,seed*5.))-.38)*.7);
  c=1.-(1.-c)*(1.-(vec3(1.,.36,.1)*e+vec3(.5,.35,.1)*e*e)*leak);
  c*=1.-vig*smoothstep(.28,.86,length((v-.5)*vec2(mix(1.,asp,.3),1.)));
  vec2 q=v*vec2(720.*asp,720.);float z=fract(time*7.13)*91.;
  float g=n(q+z)*.65+n(q*.5-z)*.35-.5;c+=g*grain*(1.25-.7*l)*1.5;
  if(dust>0.){vec2 k=v*vec2(34.*asp,34.),ci=floor(k);float s=step(.996,h(ci+tk*1.7));c+=s*smoothstep(.3,.05,length(fract(k)-.5+(h(ci)-.5)*.4))*.7*dust;
    float hx=h(vec2(floor(time*1.5),7.));c+=smoothstep(.0014,0.,abs(v.x-hx))*step(.55,h(vec2(floor(time*1.5),8.)))*.22*dust;c*=1.+(h(vec2(tk,5.))-.5)*.09*dust;}
  if(scan>.5){c*=.93+.07*sin(v.y*1500.);c+=band*(h(vec2(floor(v.x*150.),floor(v.y*300.)+tk))-.35)*.35;}
  gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
const glc = document.createElement('canvas'), gl = glc.getContext('webgl', { alpha: false, antialias: false });
let prog, U = {};
function initGL() {
  const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  prog = gl.createProgram(); gl.attachShader(prog, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog); U = {};
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
}
const uni = k => k in U ? U[k] : U[k] = gl.getUniformLocation(prog, k);
glc.addEventListener('webglcontextlost', e => e.preventDefault()); glc.addEventListener('webglcontextrestored', initGL);

const video = document.createElement('video'); video.playsInline = true; video.muted = true; video.autoplay = true;
let stream = null, still = null, face = 'environment', cam = 0, mode = 'photo', flashOn = false, timer = 0, dated = store.get('ks-date') !== '0', seed = Math.random(), boost = 0, started = false, recorder = null, recAt = 0, busy = false;
const src = () => still || (video.readyState >= 2 && video.videoWidth ? video : null), dims = s => s === video ? [video.videoWidth, video.videoHeight] : [s.width, s.height];

/* draws one finished frame (look + frame + date) onto canvas c, w x h */
function layout(w, h) { // where the picture sits inside the finished print
  if (CAMS[cam].frame === 'instant') { const m = Math.round(w * .055); return { x: m, y: m, w: w - 2 * m, h: w - 2 * m }; }
  return { x: 0, y: 0, w, h };
}
function size(long) { const land = still ? still.width > still.height : innerWidth > innerHeight, e = x => Math.round(x / 2) * 2; if (CAMS[cam].frame === 'instant') return [e(long * .82), long]; return land ? [long, e(long * .75)] : [e(long * .75), long]; }
function render(c, w, h, shot = 0) { // shot 1: a photo, so the tape glitch stays off people's faces
  const s = src(); if (!s) return false; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const k = { ...BASE, ...CAMS[cam].look }, b = layout(w, h), [vw, vh] = dims(s), A = b.w / b.h, B = vw / vh, sx = B > A ? A / B : 1, sy = B > A ? 1 : B / A, t = (performance.now() / 1000) % 600;
  if (glc.width !== b.w || glc.height !== b.h) { glc.width = b.w; glc.height = b.h; } gl.viewport(0, 0, b.w, b.h);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, s);
  for (const n in k) { const x = k[n]; Array.isArray(x) ? gl.uniform3fv(uni(n), x) : gl.uniform1f(uni(n), x); }
  gl.uniform4f(uni('crop'), sx, sy, (1 - sx) / 2, (1 - sy) / 2); gl.uniform1f(uni('mir'), s === video && face === 'user' ? 1 : 0); gl.uniform1f(uni('time'), t); gl.uniform1f(uni('seed'), seed); gl.uniform1f(uni('asp'), A); gl.uniform1f(uni('flash'), boost); gl.uniform1f(uni('shot'), shot); gl.drawArrays(gl.TRIANGLES, 0, 3);
  const g = c.getContext('2d'); if (b.x) { g.fillStyle = '#fbf7ee'; g.fillRect(0, 0, w, h); } g.drawImage(glc, b.x, b.y, b.w, b.h); decorate(g, w, h, b, t); return true;
}
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
function led(g, txt, x, y, s, col) { // little seven-segment date, right-aligned at x
  const W = s * .56, one = ch => ch === ' ' ? s * .4 : ch === '’' ? s * .25 : W + s * .2; x -= [...txt].reduce((a, c) => a + one(c), 0); g.save(); g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = s * .115; g.shadowColor = col; g.shadowBlur = s * .35; g.beginPath();
  for (const ch of txt) { if (ch === '’') { g.moveTo(x + s * .08, y); g.lineTo(x, y + s * .2); } else if (SEG[ch]) { const q = s * .08, L = { a: [q, 0, W - q, 0], b: [W, q, W, s / 2 - q], c: [W, s / 2 + q, W, s - q], d: [q, s, W - q, s], e: [0, s / 2 + q, 0, s - q], f: [0, q, 0, s / 2 - q], g: [q, s / 2, W - q, s / 2] }; for (const m of SEG[ch]) { const [a, b, c, d] = L[m]; g.moveTo(x + a, y + b); g.lineTo(x + c, y + d); } } x += one(ch); }
  g.stroke(); g.restore();
}
function decorate(g, w, h, b, t) {
  const C = CAMS[cam], D = new Date(), p = x => String(x).padStart(2, '0'), u = Math.min(w, h) / 720, M = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][D.getMonth()];
  if (C.frame === 'instant') { g.save(); g.strokeStyle = 'rgba(40,30,30,.22)'; g.lineWidth = 2 * u; g.strokeRect(b.x, b.y, b.w, b.h); g.restore(); }
  if (C.frame === 'reel') { g.save(); g.fillStyle = '#0c0a08'; g.beginPath(); g.rect(0, 0, w, h); const m = 14 * u, r = 46 * u; g.moveTo(m + r, m); g.arcTo(m, m, m, h - m, r); g.arcTo(m, h - m, w - m, h - m, r); g.arcTo(w - m, h - m, w - m, m, r); g.arcTo(w - m, m, m, m, r); g.closePath(); g.fill('evenodd'); g.restore(); }
  if (!dated || !C.stamp) return;
  if (C.stamp === 'led') led(g, `’${p(D.getFullYear() % 100)} ${p(D.getMonth() + 1)} ${p(D.getDate())}`, w - 40 * u, h - 78 * u, 34 * u, '#ff8a2b');
  if (C.stamp === 'digi') { g.save(); g.font = `${46 * u}px VT323,monospace`; g.textAlign = 'right'; g.fillStyle = '#ffe94a'; g.shadowColor = '#5a3a00'; g.shadowOffsetX = g.shadowOffsetY = 2 * u; g.fillText(`${D.getFullYear()}/${p(D.getMonth() + 1)}/${p(D.getDate())} ${p(D.getHours())}:${p(D.getMinutes())}`, w - 34 * u, h - 36 * u); g.restore(); }
  if (C.stamp === 'hand') { g.save(); g.font = `${72 * u}px "Reenie Beanie",cursive`; g.textAlign = 'center'; g.fillStyle = '#2b2a55'; g.fillText(D.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), w / 2, b.y + b.h + (h - b.y - b.h) / 2 + 18 * u); g.restore(); }
  if (C.stamp === 'vhs') { g.save(); g.font = `${54 * u}px VT323,monospace`; g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowOffsetX = g.shadowOffsetY = 3 * u; const H = D.getHours(); g.fillText(recorder ? 'REC' : 'PLAY', 40 * u, 74 * u); if (recorder) { if (t % 1 < .6) { g.fillStyle = '#ff4a4a'; g.beginPath(); g.arc(126 * u, 58 * u, 11 * u, 0, 7); g.fill(); g.fillStyle = '#fff'; } } else { g.beginPath(); g.moveTo(136 * u, 40 * u); g.lineTo(162 * u, 56 * u); g.lineTo(136 * u, 72 * u); g.fill(); } g.fillText(`${H < 12 ? 'AM' : 'PM'} ${H % 12 || 12}:${p(D.getMinutes())}`, 40 * u, h - 92 * u); g.fillText(`${M}. ${D.getDate()} ${D.getFullYear()}`, 40 * u, h - 44 * u); g.restore(); }
}
let last = 0; function loop(t) { requestAnimationFrame(loop); if (!started || t - last < 30 || document.hidden && !recorder) return; last = t; try { render($('out'), ...(recorder ? recorder.size : size(960))); } catch (e) { console.error(e); } if (recorder) { const s = Math.floor((Date.now() - recAt) / 1000); $('rec').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (s >= 60) stopRec(); } }

/* ---------- the real camera ---------- */
let turn = 0;
async function openCam() {
  const me = ++turn; stopCam(); $('msg').hidden = true; still = null; $('retry').textContent = 'Try again';
  const M = navigator.mediaDevices; if (!M || !M.getUserMedia) return fail('This browser can’t reach the camera. Open the link in Safari or Chrome, or use a photo you already have.');
  const v = { facingMode: { ideal: face }, width: { ideal: 1920 }, height: { ideal: 1440 } }; let s;
  try { try { s = await M.getUserMedia({ video: v, audio: mode === 'video' }); } catch (e) { if (mode !== 'video') throw e; s = await M.getUserMedia({ video: v }); toast('No microphone, so videos will be silent.'); } }
  catch (e) { if (me !== turn) return; return fail(e.name === 'NotAllowedError' ? 'The camera is blocked. Allow it in your browser settings for this page, then try again.' : e.name === 'NotFoundError' ? 'No camera found here. You can still use a photo you already have.' : 'The camera didn’t start. Another app may be using it.'); }
  if (me !== turn) { s.getTracks().forEach(t => t.stop()); return; }
  stream = s; video.srcObject = s; const f = s.getVideoTracks()[0].getSettings().facingMode; if (f) face = f; else if (!IOS && !ANDROID) face = 'user'; try { await video.play(); } catch (e) {}
}
function stopCam() { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; }
function fail(m) { if (self !== top) m = 'The camera can’t run inside this preview. Open the link in Safari or Chrome, or use a photo you already have.'; $('msg').hidden = false; $('msg').querySelector('p').textContent = m; }
document.addEventListener('visibilitychange', () => { if (!started) return; if (document.hidden) { if (recorder) stopRec(); if (!still) { turn++; stopCam(); } } else if (!still && !stream) openCam(); });

/* ---------- sounds ---------- */
let ac; function click(wind) {
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const hit = (t, d, f, v) => { const n = ac.sampleRate * d, b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; g.gain.value = v; s.connect(q).connect(g).connect(ac.destination); s.start(ac.currentTime + t); };
    hit(0, .03, 2600, 1); hit(.055, .05, 1300, .9); if (wind) for (let i = 0; i < 9; i++) hit(.32 + i * .045, .018, 3300 + i * 60, .28); } catch (e) {}
}

/* ---------- taking things ---------- */
let tt; function toast(m) { $('toast').textContent = m; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), 3200); }
async function countdown() { for (let i = timer; i > 0; i--) { $('count').textContent = i; await sleep(1000); } $('count').textContent = ''; }
async function torch(on) { const t = stream && stream.getVideoTracks()[0]; try { if (t && t.getCapabilities && t.getCapabilities().torch) { await t.applyConstraints({ advanced: [{ torch: on }] }); return true; } } catch (e) {} return false; }
async function shoot() {
  if (busy) return; if (recorder) return stopRec(); if (!src()) return; busy = true; lock();
  try {
    if (timer) await countdown(); if (mode === 'video' && !still) return startRec(); let lit = false, w;
    if (flashOn && !still) { if (face === 'user') { w = document.createElement('div'); w.id = 'flash'; document.body.append(w); await sleep(420); } else { lit = await torch(true); if (lit) await sleep(380); } } boost = flashOn ? (lit ? .3 : .5) : 0;
    const s = src(); if (!s) { if (w) w.remove(); throw new Error('camera closed'); } const [a, b] = dims(s), c = document.createElement('canvas'), long = Math.max(1280, Math.min(2048, Math.max(a, b))); render(c, ...size(long), 1); if (w) w.remove(); if (lit) torch(false);
    click(CAMS[cam].shape === 'still'); $('blink').classList.remove('on'); void $('blink').offsetWidth; $('blink').classList.add('on'); boost = 0; seed = Math.random();
    const blob = await new Promise((r, j) => c.toBlob(x => x ? r(x) : j(new Error('no picture')), 'image/jpeg', .93)); const it = keep(blob, 'image/jpeg', 'jpg', thumb(c)); if (items.length === 1) toast('Your first memory is on the roll.'); if (still) view(it);
  } catch (e) { console.error(e); toast('That one didn’t come out. Try again.'); } finally { boost = 0; busy = false; lock(); }
}
const thumb = c => { const k = 260 / Math.max(c.width, c.height), t = document.createElement('canvas'); t.width = c.width * k; t.height = c.height * k; t.getContext('2d').drawImage(c, 0, 0, t.width, t.height); return t.toDataURL('image/jpeg', .8); };
const KINDS = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
function startRec() {
  const c = $('out'); if (!window.MediaRecorder || !c.captureStream) { toast('This browser can’t record video, but photos work.'); return; }
  const sz = size(960); render(c, ...sz); const s = c.captureStream(30); if (stream) stream.getAudioTracks().forEach(t => s.addTrack(t)); const type = KINDS.find(k => MediaRecorder.isTypeSupported(k)) || '', r = new MediaRecorder(s, { ...(type && { mimeType: type }), videoBitsPerSecond: 6e6 }), parts = [], th = thumb(c);
  r.ondataavailable = e => { if (e.data.size) parts.push(e.data); }; r.onerror = () => stopRec();
  r.onstop = async () => { s.getVideoTracks().forEach(t => t.stop()); const m = (r.mimeType || type || 'video/webm').split(';')[0]; try { if (!parts.length) throw 0; keep(new Blob(parts, { type: m }), m, m.includes('mp4') ? 'mp4' : 'webm', th); toast('Saved to your roll.'); } catch (e) { toast('That video didn’t come out. Try again.'); } };
  r.start(1000); r.size = sz; recorder = r; recAt = Date.now(); if (flashOn && face !== 'user') torch(true); $('rec').hidden = false; $('shut').classList.add('rec'); $('shut').setAttribute('aria-label', 'Stop recording');
}
function stopRec() { const r = recorder; if (!r) return; recorder = null; if (r.state !== 'inactive') r.stop(); torch(false); $('rec').hidden = true; $('shut').classList.remove('rec'); seed = Math.random(); lock(); }
function lock() { const b = busy || !!recorder; document.querySelectorAll('#strip button,#mode button,#flip,#rollb,.tool,#name').forEach(x => { x.disabled = b; }); $('shut').setAttribute('aria-label', recorder ? 'Stop recording' : mode === 'video' ? 'Start recording' : 'Take a photo'); }

/* ---------- the film roll, kept in this browser ---------- */
let items = [], db; const open = () => db || (db = new Promise((r, j) => { const q = indexedDB.open('keepsake', 1); q.onupgradeneeded = () => q.result.createObjectStore('roll', { keyPath: 'id' }); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); }));
const tx = async (m, f) => { const d = await open(); return new Promise((r, j) => { const t = d.transaction('roll', m), q = f(t.objectStore('roll')); t.oncomplete = () => r(q.result); t.onerror = t.onabort = () => j(t.error); }); };
let warned = false;
function keep(blob, type, ext, th) { // on the roll straight away, stored in the background
  const it = { id: Math.max(Date.now(), items[0] ? items[0].id + 1 : 0), blob, type, ext, th, cam: CAMS[cam].short }; items.unshift(it); badge();
  tx('readwrite', s => s.put(it)).then(() => { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); }).catch(() => { if (!warned) { warned = true; toast('Your roll can’t be stored here. Save each photo to your phone.'); } }); return it;
}
function badge() { const i = items[0]; $('rollb').innerHTML = i ? `<img alt="" src="${i.th}">` : 'Roll'; }
function openRoll() { $('rolltip').textContent = items.length ? 'These live in this browser only. Save the ones you love to your phone.' : 'It’s empty for now. Go and take the first one.'; $('grid').replaceChildren(...items.map(it => { const b = document.createElement('button'); b.innerHTML = `<img alt="" src="${it.th}">${it.type[0] === 'v' ? '<span>Video</span>' : ''}`; b.setAttribute('aria-label', `${it.type[0] === 'v' ? 'Video' : 'Photo'} from ${new Date(it.id).toLocaleString()}`); b.onclick = () => view(it); return b; })); if (!$('roll').open) $('roll').showModal(); }
let cur, url, file;
function view(it) {
  cur = it; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(it.blob); const v = it.type[0] === 'v', m = document.createElement(v ? 'video' : 'img'); if (v) { m.controls = m.playsInline = m.loop = true; m.poster = it.th; } else m.alt = 'Your photo'; m.src = url; $('media').replaceChildren(m);
  const d = new Date(it.id), z = x => String(x).padStart(2, '0'); file = new File([it.blob], `keepsake-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.${it.ext}`, { type: it.type });
  $('share').hidden = IOS || !canShare(); $('vtip').textContent = IOS && canShare() ? `Tap Save, then choose “Save ${v ? 'Video' : 'Image'}”.` : ''; $('del').textContent = 'Delete'; if (!$('view').open) $('view').showModal();
}
const canShare = () => { try { return !!(navigator.canShare && navigator.canShare({ files: [file] })); } catch (e) { return false; } };
const share = async () => { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') $('vtip').textContent = 'That didn’t work. Press and hold the picture to save it.'; } };
$('save').onclick = () => { if (IOS && canShare()) return share(); const a = document.createElement('a'); a.href = url; a.download = file.name; document.body.append(a); a.click(); a.remove(); $('vtip').textContent = 'Saved. Look in your Downloads or gallery.'; };
$('share').onclick = share;
$('del').onclick = async () => { if ($('del').textContent === 'Delete') { $('del').textContent = 'Really delete?'; return; } items = items.filter(i => i !== cur); badge(); $('view').close(); try { await tx('readwrite', s => s.delete(cur.id)); } catch (e) {} if ($('roll').open) openRoll(); };
$('view').addEventListener('close', () => { $('media').replaceChildren(); });

/* ---------- controls ---------- */
function setCam(i, scroll = true) {
  cam = i; const C = CAMS[i]; store.set('ks-cam', i); document.documentElement.style.setProperty('--body', C.body); document.documentElement.style.setProperty('--on', C.on); $('name').textContent = C.name; seed = Math.random(); $('da').hidden = !C.stamp;
  [...$('strip').children].forEach((b, k) => { b.setAttribute('aria-checked', k === i); b.tabIndex = k === i ? 0 : -1; if (k === i && scroll) $('strip').scrollTo({ left: b.offsetLeft - $('strip').offsetLeft - ($('strip').clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); });
}
CAMS.forEach((c, i) => { const b = document.createElement('button'); b.setAttribute('role', 'radio'); b.innerHTML = drawCam(c) + c.short; b.onclick = () => setCam(i); $('strip').append(b); });
$('strip').onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); setCam((cam + d + CAMS.length) % CAMS.length); $('strip').children[cam].focus(); } };
$('name').onclick = () => setCam((cam + 1) % CAMS.length);
$('fl').onclick = () => { flashOn = !flashOn; $('fl').setAttribute('aria-pressed', flashOn); };
$('ti').onclick = () => { timer = { 0: 3, 3: 10, 10: 0 }[timer]; $('ti').setAttribute('aria-pressed', !!timer); $('ti').querySelector('span').textContent = timer ? timer + ' sec' : 'Timer'; };
$('da').onclick = () => { dated = !dated; store.set('ks-date', dated ? '1' : '0'); $('da').setAttribute('aria-pressed', dated); }; $('da').setAttribute('aria-pressed', dated);
$('flip').onclick = () => { face = face === 'user' ? 'environment' : 'user'; openCam(); };
document.querySelectorAll('#mode button').forEach(b => b.onclick = () => { if (mode === b.dataset.m && !still) return; mode = b.dataset.m; document.querySelectorAll('#mode button').forEach(x => x.setAttribute('aria-pressed', x === b)); lock(); openCam(); });
$('shut').onclick = shoot; $('rollb').onclick = openRoll; $('retry').onclick = openCam; $('pick').onclick = $('pick2').onclick = () => $('file').click();
$('file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const u = URL.createObjectURL(f), m = new Image(); m.src = u; await m.decode(); const k = Math.min(1, 2048 / Math.max(m.naturalWidth, m.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(m.naturalWidth * k); c.height = Math.round(m.naturalHeight * k); c.getContext('2d').drawImage(m, 0, 0, c.width, c.height); URL.revokeObjectURL(u); turn++; stopCam(); still = c; mode = 'photo'; document.querySelectorAll('#mode button').forEach(x => x.setAttribute('aria-pressed', x.dataset.m === 'photo')); lock(); $('msg').hidden = true; $('info').close(); toast('Pick a camera, then press the button.'); } catch (x) { toast('That picture couldn’t be opened.'); } };
document.querySelectorAll('[data-x]').forEach(b => b.onclick = () => b.closest('dialog').close());
addEventListener('keydown', e => { if (started && e.code === 'Space' && !document.querySelector('dialog[open]') && e.target === document.body) { e.preventDefault(); shoot(); } });

/* ---------- install ---------- */
let ask; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; });
const GUIDE = {
  ios: '<ol><li>Open this page in <b>Safari</b>.</li><li>Tap the <b>Share</b> button, the square with an arrow. It may be inside the <b>•••</b> menu.</li><li>Scroll down and choose <b>Add to Home Screen</b>, then tap <b>Add</b>.</li></ol>',
  android: '<ol><li>Open this page in <b>Chrome</b>.</li><li>Tap the <b>⋮</b> menu at the top.</li><li>Choose <b>Install app</b> or <b>Add to Home screen</b>.</li></ol>'
};
function guide(k) {
  document.querySelectorAll('#os button').forEach(b => b.setAttribute('aria-pressed', b.dataset.os === k)); $('inst').hidden = !ask || APP || k === 'ios';
  $('how').innerHTML = (INAPP ? '<p><b>First, leave this app:</b> tap ••• or the share icon and choose <b>Open in browser</b>. Then:</p>' : '') + (ask && k === 'android' ? '<p>Press the button below and it goes on your home screen like any other app.</p>' : GUIDE[k]) + '<p><b>Then open it once with internet.</b> After that it needs no mobile data or Wi-Fi at all, so you can use it anywhere.</p>';
}
document.querySelectorAll('#os button').forEach(b => b.onclick = () => guide(b.dataset.os));
function info() {
  $('os').hidden = APP; if (APP) { $('inst').hidden = true; $('how').innerHTML = '<p>It’s installed, and it needs no mobile data or Wi-Fi. Take it everywhere.</p>'; } else guide(IOS ? 'ios' : 'android');
  $('info').showModal();
}
if (APP) $('app').hidden = true; else { $('more').querySelector('svg').innerHTML = '<path d="M12 3v11M7 10l5 5 5-5M4 17v3h16v-3"/>'; $('more').querySelector('span').textContent = 'Install'; }
$('app').onclick = $('more').onclick = info; $('inst').onclick = async () => { const a = ask; ask = null; a.prompt(); await a.userChoice; $('info').close(); };
$('again').onclick = () => { $('info').close(); $('gift').hidden = false; requestAnimationFrame(() => $('gift').classList.remove('off')); $('gift').inert = false; $('cam').inert = true; $('open').textContent = 'Back to my camera'; };
if (INAPP) { $('inapp').hidden = false; if (ANDROID) { $('chrome').hidden = false; $('chrome').href = `intent://${location.host}${location.pathname}#Intent;scheme=https;package=com.android.chrome;end`; } }
$('copy').onclick = async () => { try { await navigator.clipboard.writeText(location.href); $('copy').textContent = 'Copied. Paste it in your browser'; } catch (e) { $('copy').textContent = location.href; } };
function begin() { $('gift').classList.add('off'); $('gift').inert = true; $('cam').inert = false; setTimeout(() => { if ($('gift').classList.contains('off')) $('gift').hidden = true; }, 650); store.set('ks-open', '1'); if (!started) { started = true; if (!gl) return fail('This browser is too old for the camera looks. Try Safari or Chrome.'); initGL(); openCam(); requestAnimationFrame(loop); } }
$('open').onclick = begin; $('hero').innerHTML = drawCam(CAMS[1], 'hero');
setCam(Math.min(CAMS.length - 1, Math.max(0, +store.get('ks-cam') || 0)), false); lock();
tx('readonly', s => s.getAll()).then(a => { items = [...items, ...a.reverse()]; badge(); }).catch(() => {});
if (document.fonts) ['46px VT323', '72px "Reenie Beanie"'].forEach(f => document.fonts.load(f));
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  if (APP && !store.get('ks-offline')) navigator.serviceWorker.ready.then(async () => { await sleep(1500); store.set('ks-offline', '1'); toast('Ready. It works without internet from now on.'); });
}
if (APP && store.get('ks-open')) begin();
