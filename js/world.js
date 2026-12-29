// Driftwood: the world. Builds a hole's land, water, trees and buildings from its description, and paints the picture.
// Units are yards. Downrange is -z, written as d = -z.
'use strict';
const W = (() => {
  const sm = (a, b, x) => {
      x = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return x * x * (3 - 2 * x);
    },
    mix = (a, b, t) => a + (b - a) * t;
  const hsh = (x, y) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const noi = (x, y) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = sm(0, 1, x - i),
      v = sm(0, 1, y - j);
    return mix(mix(hsh(i, j), hsh(i + 1, j), u), mix(hsh(i, j + 1), hsh(i + 1, j + 1), u), v) * 2 - 1;
  };
  const fbm = (x, y) => noi(x, y) * 0.6 + noi(x * 2.1 + 7, y * 2.1) * 0.3 + noi(x * 4.3, y * 4.3 + 3) * 0.1;
  const poly = (P, x, d) => {
    let m = 1e9;
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i],
        b = P[i + 1],
        ux = b[0] - a[0],
        uy = b[1] - a[1];
      let t = ((x - a[0]) * ux + (d - a[1]) * uy) / (ux * ux + uy * uy);
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      m = Math.min(m, Math.hypot(x - a[0] - ux * t, d - a[1] - uy * t) - mix(a[2], b[2], t));
    }
    return m;
  };
  const ell = (E, x, d) => {
    const u = (x - E[0]) / E[2],
      v = (d - E[1]) / E[3],
      k = Math.hypot(u, v);
    return (k - 1) * Math.min(E[2], E[3]);
  };

  const HOLES = EVERGREEN({ sm, mix, noi, fbm });
  const DS = DESERT({ sm, mix, noi, fbm });
  const HV = HARVEST({ sm, mix, noi, fbm, hsh });
  const FR = FROST({ sm, mix, noi, fbm });
  HOLES.push(...DS.HOLES, ...HV.HOLES, ...FR.HOLES);
  let def,
    FW,
    GREEN,
    BK,
    TEES,
    PINS,
    B,
    WL,
    NX,
    NZ,
    HG,
    sw,
    sh,
    trees,
    cells,
    rockP_ = [],
    solids = [],
    cur = -1;
  const S = 2;
  function sd(x, z) {
    if (def.real) {
      const c = def.real.sd(x, -z);
      c.t = 1e9;
      for (const k in TEES) c.t = Math.min(c.t, Math.max(Math.abs(x - TEES[k][0]) - 4, Math.abs(-z - TEES[k][1]) - 5));
      return c;
    }
    const d = -z,
      w = noi(x * 0.05, d * 0.05) * 2.2,
      ang = Math.atan2(d - GREEN[1], x - GREEN[0]);
    let g = ell(GREEN, x, d) - 1.6 * Math.sin(ang * 3 + 0.6) - 0.6 * Math.sin(ang * 5);
    let b = 1e9;
    for (const k of BK) b = Math.min(b, Math.hypot(x - k[0], d - k[1]) - k[2]);
    b += noi(x * 0.22, d * 0.22) * 0.9;
    if (def.WA) for (const p of def.WA) b = Math.min(b, poly(p, x, d) + noi(x * 0.09, d * 0.09) * 2.2);
    let r = 1e9;
    for (const p of def.RV) r = Math.min(r, poly(p, x, d));
    if (def.PO)
      for (const e of def.PO)
        r = Math.min(
          r,
          ell(e, x, d) +
            (noi(x * 0.045 + e[0], d * 0.045) * 0.65 + noi(x * 0.12, d * 0.12 + e[1]) * 0.22) * Math.min(e[2], e[3]) * 0.55,
        );
    const raw = r;
    r += noi(x * 0.035 + 4, d * 0.035) * 3.2;
    if (def.gorge) {
      const q = 0.12 + 0.88 * sm(3, 24, g);
      r = raw + (r - raw + noi(x * 0.16, d * 0.16) * 1.5) * q;
    }
    let t = 1e9;
    for (const k in TEES) {
      const T = TEES[k];
      t = Math.min(t, Math.max(Math.abs(x - T[0]) - 4, Math.abs(d - T[1]) - 5));
    }
    let f = poly(FW, x, d) + w;
    for (const e of def.SH) f = Math.min(f, ell(e, x, d) + w * 0.7);
    return { f, g, b, r, t };
  }
  const greenH = (x, d) => {
    const u = x - GREEN[0],
      v = d - GREEN[1];
    return (
      def.gy +
      0.048 * Math.sin(0.2 * u + 1) +
      0.044 * Math.sin(0.24 * v + 0.4) +
      0.02 * Math.sin(0.33 * (u + v)) +
      0.016 * Math.sin(0.31 * (u - v) + 2) +
      0.008 * v
    );
  };
  function H(x, z) {
    const d = -z,
      c = sd(x, z);
    let ch = 1e9;
    for (const p of def.chute) ch = Math.min(ch, poly(p, x, d));
    let h = def.real ? def.real.land(x, d, c, WL) : def.land(x, d, c, Math.min(c.f, c.g, c.r, ch));
    if (!def.real)
      for (const k in TEES) {
        const T = TEES[k],
          q = Math.max(Math.abs(x - T[0]) - 5, Math.abs(d - T[1]) - 6);
        if (q < 8) h = mix(def.teeY(T[1]) + 0.25, h, sm(0, 8, q));
      }
    if (!def.real)
      for (const k in TEES) {
        const T = TEES[k],
          q = Math.max(Math.abs(x - T[0]) - 4, Math.abs(d - T[1]) - 5);
        if (q < 1) h = mix(def.teeY(T[1]) + 0.25, h, sm(0, 1, q));
      }
    if (def.real) {
      if (c.b < 1.5 && c.g > 1) h -= 0.8 * sm(1, -2.4, c.b) - 0.2 * sm(1.5, 0.3, c.b) * sm(-1, 0.3, c.b);
      return h;
    }
    if (def.gorge) {
      const k = c.r / def.gorge.wall;
      if (k < 1)
        h =
          k < 0
            ? WL - 2.4 * Math.min(1, -c.r / 3)
            : mix(WL + 0.1, h, Math.pow(sm(0, 1, k), 0.6) * (1 - 0.1 * Math.abs(noi(x * 0.3, d * 0.3)) * (1 - k)));
    } else if (c.r < 9) h = mix(h, WL - 2.4, sm(9, -5, c.r) * (c.r > 0 ? sm(0, 7, c.t) : 1)); // the bank leaves a tee box standing
    if (def.stacks)
      for (const k of def.stacks) {
        const q = Math.hypot(x - k[0], d - k[1]) / k[2] + 0.12 * noi(x * 0.4, d * 0.4);
        if (q < 1.4) h = Math.max(h, mix(k[3] + noi(x * 0.3, d * 0.3), WL - 2.4, Math.pow(sm(0.55, 1.4, q), 1.5)));
      }
    const gw = def.gorge ? mix(2, 9, sm(7, 17, c.r)) : 9;
    if (c.g < gw) h = mix(h, greenH(x, d), sm(gw, 0.4, c.g));
    if (c.b < 1.5 && c.g > 1) h -= 1 * sm(1, -3, c.b) - 0.25 * sm(1.5, 0.3, c.b) * sm(-1, 0.3, c.b);
    return h;
  }
  // the height grid is shared by the mesh and the ball
  // planks over the water: flat, and part of the ground as far as the ball is concerned
  function deck(x, z) {
    for (const P of def.walks)
      for (let i = 0; i < P.length - 1; i++) {
        const a = P[i],
          b = P[i + 1],
          ux = b[0] - a[0],
          uy = b[1] - a[1],
          L = ux * ux + uy * uy;
        let t = ((x - a[0]) * ux + (-z - a[1]) * uy) / L;
        if (t < -0.02 || t > 1.02) continue;
        t = Math.min(1, Math.max(0, t));
        if (Math.hypot(x - a[0] - ux * t, -z - a[1] - uy * t) < (P.w || 1.2) && hG(x, z) < (P.y || WL)) return P.y || WL + 0.6;
      }
    return null;
  }
  const icy = (x, z) => def.ice && hG(x, z) < WL;
  const hAt = (x, z) => {
    if (icy(x, z)) return WL;
    if (def.walks) {
      const k = deck(x, z);
      if (k != null) return k;
    }
    return hG(x, z);
  };
  function hG(x, z) {
    let u = (x - B.x0) / S,
      v = (z - B.z0) / S;
    u = Math.min(NX - 1.001, Math.max(0, u));
    v = Math.min(NZ - 1.001, Math.max(0, v));
    const i = u | 0,
      j = v | 0,
      f = u - i,
      g = v - j,
      k = j * NX + i,
      a = HG[k],
      b = HG[k + 1],
      c = HG[k + NX],
      d = HG[k + NX + 1];
    return f + g < 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g);
  }
  const grad = (x, z) => {
    if ((def.walks && deck(x, z) != null) || icy(x, z)) return [0, 0];
    const e = 0.6;
    return [(H(x + e, z) - H(x - e, z)) / (2 * e), (H(x, z + e) - H(x, z - e)) / (2 * e)];
  };
  // standing corn, except where it would crowd the short grass, the water or a tee
  const cornHere = (x, z, c) =>
    (c = c || sd(x, z)) && c.f > 2.5 && c.g > 7 && c.b > 2 && c.r > 4 && c.t > 6 && HV.cornAt(def, x, -z);
  // is this spot under water? On the real course the valley below the dam is lower than the lake, but dry
  const wet = (x, z, g = hG(x, z)) => g < WL && (!def.real || sd(x, z).r < 0);
  const d_ = z => -z;
  function lie(x, z) {
    if (def.walks && deck(x, z) != null) return 'deck';
    const c = sd(x, z),
      y = hAt(x, z);
    if (icy(x, z)) return 'ice';
    // a tee out on a sea stack is still a tee, whatever is around it
    if (c.t < 0 && c.r < 0 && y > WL + 1) return 'tee';
    if ((def.real ? c.r < 0 : y < WL) || (def.gorge && (c.r < 0 || (c.r < def.gorge.wall && y < WL + def.gorge.lost))))
      return 'water';
    if (x < B.x0 + 12 || x > B.x1 - 12 || z < B.z0 + 12 || z > B.z1 - 8) return 'ob';
    const hs = def.lodge || def.pueblo;
    if (hs && Math.abs(x - hs[0]) < 22 && Math.abs(d_(z) - hs[1]) < 11) return 'ob';
    if (c.g < 0) return 'green';
    if (c.b < 0) return 'bunker';
    if (c.t < 0) return 'tee';
    if (c.g < 2) return 'fringe';
    if (c.f < 0) return 'fairway';
    if (def.real && def.real.road(x, -z) < 0) return 'path';
    if (def.farm) {
      if (cornHere(x, z, c)) return 'corn';
      if (c.f > 1 && c.g > 3 && HV.patchAt(def, x, -z)) return 'patch';
    }
    if (c.f < 11 || c.g < 11) return 'rough';
    return def.snow ? 'snow' : 'deep rough';
  }

  // ---- shared GLSL
  const COM = `uniform vec3 uSun,uSunC,uAmb,uFogC,uTop,uHor;uniform float uFogD,uT;uniform vec2 uMist;uniform sampler2D tN,tB;uniform vec3 uShd,uLit;uniform float uRed;uniform vec3 uPal[12];
// banded sandstone: cream, orange and rust laid down in uneven beds
vec3 beds(vec3 c,float y,float n){float b=sin(y*1.05+n)*.42+sin(y*2.7+n*2.+1.)*.34+sin(y*.37+2.)*.36;c=mix(c,c*vec3(1.16,1.24,1.30)+.05,smoothstep(.25,.62,b));return mix(c,c*vec3(.74,.60,.64),smoothstep(-.18,-.62,b));}
// noise with rounded, not square, patches
vec4 sn(vec2 p){p=p*256.+.5;vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return texture2D(tN,(i+f-.5)/256.);}
// brush strokes that stay about the same size on screen however far away they are, as they would on a canvas
vec3 br(vec2 p,float d,float k){float l=log2(max(d,2.)*k),v=floor(l),f=l-v,s=.17/exp2(v);vec2 a=dFdx(p)*s,b=dFdy(p)*s;return mix(texture2DGradEXT(tB,p*s,a,b).rgb,texture2DGradEXT(tB,p*s*.5+.31,a*.5,b*.5).rgb,smoothstep(.2,.8,f))-.5;}
vec3 fog(vec3 c,vec3 p){float d=distance(p,cameraPosition);float f=1.-exp(-pow(d*uFogD,1.35));f=max(f,smoothstep(uMist.x,uMist.x-30.,p.y)*uMist.y);vec3 v=normalize(p-cameraPosition);return mix(c,uFogC+uSunC*.20*pow(max(dot(v,uSun),0.),5.),f);}`;
  const ZONE = `uniform vec4 uZone;vec3 zone(vec3 c,vec2 p){if(uZone.w<.01)return c;float d=distance(p,uZone.xy),r=uZone.z,w=max(.22,r*.055);
float a=smoothstep(w,w*.5,abs(d-r))*.95+step(d,r)*.3+smoothstep(w*1.2,w*.7,d);return mix(c,vec3(1.,.82,.32),min(a,.95)*uZone.w);}`;
  const U = {
    uSun: { value: new THREE.Vector3(0, 1, 0) },
    uSunC: { value: new THREE.Color() },
    uAmb: { value: new THREE.Color() },
    uFogC: { value: new THREE.Color() },
    uTop: { value: new THREE.Color() },
    uHor: { value: new THREE.Color() },
    uFogD: { value: 0.001 },
    uPx: { value: 1 },
    uT: { value: 0 },
    tN: { value: null },
    uZone: { value: new THREE.Vector4() },
    tSdf: { value: null },
    tShade: { value: null },
    uGrid: { value: 0 },
    uB: { value: new THREE.Vector4() },
    tB: { value: null },
    uShd: { value: new THREE.Color() },
    uLit: { value: new THREE.Color() },
    uPal: { value: [] },
    uMist: { value: new THREE.Vector2() },
    uGale: { value: 0.5 },
    uDisc: { value: new THREE.Vector2(0.995, 0.9975) },
    uPk: { value: new THREE.Vector4(0.3, 0.235, 1, 0) },
    uSea: { value: 0 },
    uIce: { value: 0 },
    uAur: { value: 0 },
    uReal: { value: 0 },
    tWay: { value: null },
    uTall: { value: 1 },
    uMap: { value: 0 }, // 1 while the pause map is up
    uTee: { value: [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()] },
    uWL: { value: 0 },
    uGo: { value: new THREE.Vector4(0, 0, 0, 1) },
    uGc: { value: new THREE.Vector3(1, 10, 4) },
    tG: { value: null },
    uRed: { value: 0 },
    uCloud: { value: 0.4 },
    uWet: { value: 0 },
  };
  const mat = (vs, fs, o = {}) =>
    new THREE.ShaderMaterial(
      Object.assign(
        {
          uniforms: Object.assign({}, U, o.u || {}),
          vertexShader: 'uniform float uPx;\n' + vs,
          fragmentShader: COM + fs,
          extensions: { derivatives: true, shaderTextureLOD: true },
        },
        (delete o.u, o),
      ),
    );
  const scene = new THREE.Scene();
  let rs = 7;
  const rnd = () => {
    rs = (rs * 16807) % 2147483647;
    return rs / 2147483647;
  };
  {
    const n = 256,
      a = new Uint8Array(n * n * 4);
    for (let i = 0; i < a.length; i++) a[i] = rnd() * 255;
    const t = new THREE.DataTexture(a, n, n, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    U.tN.value = t;
  }
  // brush tile: overlapping bristle strokes. r = light and dark, g = warm and cool, b = a second light and dark
  {
    const n = 1024,
      c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d');
    x.fillStyle = 'rgb(128,128,128)';
    x.fillRect(0, 0, n, n);
    x.lineCap = 'round';
    for (let i = 0; i < 1500; i++) {
      const X = rnd() * n,
        Y = rnd() * n,
        a = (rnd() - 0.5) * 1.5,
        l = 130 * (0.5 + rnd()),
        w = 24 * (0.5 + rnd() * 0.9),
        v = () => 128 + (rnd() - 0.5) * 180,
        V = [v(), v(), v()],
        bx = (Math.cos(a) * l) / 2,
        by = (Math.sin(a) * l) / 2,
        cv = (rnd() - 0.5) * l * 0.5,
        sa = Math.sin(a),
        ca = Math.cos(a);
      for (const ox of [-n, 0, n])
        for (const oy of [-n, 0, n]) {
          if (X + ox < -l || X + ox > n + l || Y + oy < -l || Y + oy > n + l) continue;
          for (let h = 0; h < 9; h++) {
            const o = (h / 8 - 0.5) * w,
              e = (((h * 37) % 11) - 5) * 3.4,
              k = 1 - Math.abs(h / 4 - 1) * 0.25;
            x.globalAlpha = 0.5;
            x.strokeStyle = `rgb(${(V[0] + e) | 0},${(V[1] + e * 0.4) | 0},${(V[2] + e) | 0})`;
            x.lineWidth = w / 5;
            x.beginPath();
            x.moveTo(X + ox - bx * k - sa * o, Y + oy - by * k + ca * o);
            x.quadraticCurveTo(
              X + ox + cv * sa - sa * o,
              Y + oy - cv * ca + ca * o,
              X + ox + bx * k - sa * o,
              Y + oy + by * k + ca * o,
            );
            x.stroke();
          }
        }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    U.tB.value = t;
  }
  // ---- ground
  const terrM = mat(
    `varying vec3 vP,vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    ZONE +
      `
uniform sampler2D tSdf,tShade;uniform vec4 uB;uniform vec2 uTee[3];uniform float uWL,uGrid,uWet;uniform vec4 uGo;uniform vec3 uGc;uniform sampler2D tWay;uniform float uReal,uMap;varying vec3 vP,vN;
void main(){vec2 p=vP.xz,uv=(p-uB.xy)/uB.zw;vec4 s=texture2D(tSdf,uv)*31.875-16.;float dist=distance(vP,cameraPosition);
vec3 kf=br(p*1.07+5.,dist,.024),k=br(p,dist,.058),K=br(p.yx*.9+7.,dist,.020),big=sn(p*.00011).rgb*.6+sn(p*.00027+.4).rgb*.4-.5,md=sn(p*.0011).rgb-.5;float wob=(k.r*.7+k.b*.4+md.r*.8)*(.25+min(dist,160.)*.0065);
// woodland floor: moss, fern and drifts of fallen leaves
vec3 c=mix(uPal[0],uPal[1],smoothstep(-.18,.20,big.r+K.r*.3+md.g*.3));c=mix(c,uPal[2],smoothstep(.04,.40,big.g+md.b*.32+K.g*.22)*.62);
vec3 rgh=mix(uPal[3],mix(uPal[3],uPal[4],.45),smoothstep(-.2,.25,K.r*.6+big.b+md.r*.4));float m=min(s.r,s.g);c=mix(c,rgh,smoothstep(12.4,10.2,m+wob*3.));
float te=1e3;for(int i=0;i<3;i++){vec2 tq=abs(vec2(p.x,-p.y)-uTee[i]);te=min(te,uReal>.5?length(max(tq-vec2(1.6,2.8),0.))-2.7:max(tq.x-4.,tq.y-5.));}c=mix(c,rgh,smoothstep(5.,3.4,te+wob));
// mown stripes, bent towards and away from you
float st=smoothstep(-.30,.30,sin(dot(p,vec2(.86,.5))*.42)+wob*.4);vec3 fw=mix(uPal[4],uPal[5],st*.8+big.r*.5+md.g*.3);c=mix(c,rgh*1.08,smoothstep(2.6,1.7,s.r+wob*.7));c=mix(c,fw,smoothstep(.3,-.3,min(s.r,te)+wob*.6));
c=mix(c,mix(uPal[4],uPal[3],.35),smoothstep(2.5,1.9,s.g+wob*.4));
c=mix(c,mix(uPal[8],uPal[0]*.74,uReal)*.85,smoothstep(3.6-uReal*1.6,2.-uReal*1.1,s.a+wob*1.5)*step(1.,m));
c=mix(c,rgh*.70,smoothstep(1.2,.6,s.b+wob*.5));c=mix(c,uPal[7]*(1.+k.r*.12),smoothstep(.25,-.15,s.b+wob*.4));
float gm=smoothstep(.12,-.12,s.g+wob*.12);c=mix(c,uPal[6]*(1.+.035*sin(dot(p,vec2(.7,.7))*1.6)),gm);
// rock: broad vertical knife strokes, lit planes against violet shade, moss on the ledges
float rk=(1.-smoothstep(.62,.80,vN.y+k.r*.10+uReal*.16))*step(1.,s.b)*step(.6,s.g);
if(rk>.01){float a=p.x*.8+p.y*.6;vec3 q=br(vec2(vP.y*.5,a),dist,.035),Q=sn(vec2(a*.0010,vP.y*.00022)).rgb-.5;float f=dot(normalize(vN.xz+1e-4),normalize(uSun.xz+1e-4))*.5+.5,led=sn(vec2(a*.00025,vP.y*.0016)).g-.5;
 vec3 rc=mix(uPal[9],uPal[8],smoothstep(.20,.80,f*.45+.28+q.r*.45+Q.r*.7));rc*=1.+br(vec2(vP.y*.6,a*1.3)+2.,dist,.014).r*.42;rc=mix(rc,uPal[9]*.62,smoothstep(.16,.34,Q.g+q.b*.25)*.7);rc=mix(rc,uPal[8]*1.18,smoothstep(.12,.30,led+q.g*.3)*.45);if(uRed>.5)rc=beds(mix(uPal[9],uPal[8],smoothstep(.18,.72,f*.55+.25+q.r*.3+Q.r*.4))*(1.+br(vec2(a*.7,vP.y*1.7),dist,.03).r*.5),vP.y,Q.g*2.4+q.b*.8);c=mix(c,rc,rk);if(uRed<.5)c=mix(c,uPal[3]*.8,rk*smoothstep(.16,.34,Q.b+vN.y*.35-.08+q.b*.2)*.8);}
if(uReal>.5){vec3 wy=texture2D(tWay,uv).rgb*smoothstep(.4,1.6,te+wob*.4);c=mix(c,vec3(.74,.70,.62)*(1.+k.r*.08),smoothstep(.35,.65,wy.g));c=mix(c,mix(vec3(.49,.46,.42),vec3(.58,.55,.51),smoothstep(-.2,.3,K.r+md.g))*(1.+k.r*.18),smoothstep(.35,.65,wy.r));c=mix(c,vec3(.86,.68,.24),smoothstep(.4,.8,wy.b)*.85);}
c=mix(c,uPal[9]*.6,smoothstep(.1,-.5,vP.y-uWL)*(1.-uReal*step(1.5,s.a)));
// colour wanders a little from stroke to stroke, less on the short grass
float am=mix(1.,.95,smoothstep(.2,-.2,min(s.r,te)))*(1.-gm*.55);c*=1.+(k.r*.34+kf.r*.26+K.r*.20+md.r*.16)*am;c=mix(c,c*vec3(1.17,1.03,.78),smoothstep(0.,.35,k.g+md.b*.4)*.6*am);c=mix(c,c*vec3(.80,.98,1.10),smoothstep(0.,-.35,k.g+md.b*.4)*.6*am);
vec3 N=normalize(vN);float sh=mix(texture2D(tShade,uv).r,1.,uMap*mix(.35,.62,uReal)),x=max(dot(N,uSun),0.)/max(uSun.y,.27)*smoothstep(.15,.95,sh)+k.b*.16*(1.-gm*.6);
c*=mix(uShd,uLit,smoothstep(.10,.62,x)*.66+smoothstep(.62,1.05,x)*.34);c*=1.-uWet*.12;
if(uGrid>.01&&s.g<.3){vec2 o=p-uGo.xy;float a=-dot(o,uGo.zw),b=dot(o,vec2(-uGo.w,uGo.z));vec2 q=vec2(a,b)/uGc.x,e=abs(fract(q+.5)-.5)*uGc.x,fw=max(fwidth(q)*uGc.x,vec2(.0005));
float l=max(1.-smoothstep(.004,.004+fw.x*1.1,e.x),1.-smoothstep(.004,.004+fw.y*1.1,e.y));
float sl=length(vN.xz)/vN.y;vec3 gc=mix(mix(vec3(.86,1.,.92),vec3(.97,.76,.22),smoothstep(.008,.018,sl)),vec3(.92,.24,.12),smoothstep(.020,.034,sl));
float in_=smoothstep(uGc.z,uGc.z-uGc.x*.6,abs(b))*smoothstep(-uGc.x*3.2,-uGc.x*2.6,a)*smoothstep(uGc.y,uGc.y-uGc.x*.6,a)*smoothstep(.2,-.2,s.g)*uGrid;c*=1.-.12*in_;c=mix(c,mix(vec3(.86,1.,.92),gc,.6),l*.42*in_);}
c=mix(c,zone(c,p),smoothstep(.45,.75,vN.y));gl_FragColor=vec4(fog(c,vP),0.);}`,
  );
  // ---- water
  const watM = mat(
    `varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    ZONE +
      `uniform sampler2D tSdf,tShade;uniform vec4 uB;uniform float uSea,uIce,uReal,uMap;varying vec3 vP;
void main(){vec2 p=vP.xz,uv=(p-uB.xy)/uB.zw;float r=texture2D(tSdf,uv).a*31.875-16.,d=distance(vP,cameraPosition);if((uReal>.5||uMap*(1.-uSea)>.5)&&r>1.4)discard;if(uSea+uMap+uReal<.5&&(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.))discard;float r0=r;
if(uSea>.5&&(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.))r=-16.;vec3 V=normalize(cameraPosition-vP);vec2 w=(sn(p*.00016+uT*.00003).rg-.5)*7.;vec3 k=br(vec2(p.x*.55-uT*.55+w.x,p.y*1.5+w.y),d,.035),q=br(vec2(p.x*.38-uT*.8+w.y,p.y*1.1-w.x+3.),d,.08);
float F=pow(1.-V.y,3.);vec3 c=mix(uPal[10],uPal[11],smoothstep(-.26,.30,k.r*.8+q.b*.35+F*.4-.12));c=mix(c,mix(uHor,uLit,.3),smoothstep(.06,.34,q.r+k.b*.3+F*.12)*.62);
c=mix(c,vec3(1.,.985,.93),smoothstep(.24,.36,k.b*.8+q.g*.4)*.75);
if(uSea>.5){float n=sn(p*.00035).r*6.,sw=sin(dot(p,vec2(.16,.07))+uT*.9+n);c=mix(c,uPal[11],smoothstep(.2,1.,sw+k.r)*.35);c=mix(c,vec3(1.,.99,.95),smoothstep(.86,1.,sw+k.b*.5)*smoothstep(500.,40.,d)*.55);
 float ph=fract(-r*.115-uT*.11+n*.4+k.r*.18);c=mix(c,vec3(1.,.99,.95),smoothstep(.72,.96,ph)*smoothstep(-15.5,-9.,r)*.85);c=mix(c,vec3(1.,.99,.95),smoothstep(-4.5,.5,r+k.b*4.+sin(uT*.8+n)*1.6)*.9);}
// foam along the banks comes and goes
float fm=sin(uT*.8+p.x*.35+w.x)*.35;c=mix(c,vec3(.97,.97,.92),smoothstep(-.9,.5,r+k.r*1.8+fm)*.6);
if(uIce>.5){vec3 a=sn(p*.0016).rgb-.5,b=sn(p*.0061+.3).rgb-.5,e=br(p,d,.05);c=mix(uPal[10],uPal[11],smoothstep(-.24,.26,a.r+b.g*.5+e.r*.3));float ck=smoothstep(.020,.002,abs(a.g+b.r*.34))+smoothstep(.013,.001,abs(a.b+b.b*.4));c=mix(c,vec3(.97,.99,1.),min(1.,ck)*.72);c=mix(c,vec3(.98,.99,1.),smoothstep(-4.5,.4,r+b.r*7.+e.g*2.)*.9);c=mix(c,uLit,smoothstep(.15,.9,F)*.32);}
c*=mix(uShd,uLit,.78);
// on the map the land carries on where the hole's own land stops
if(uMap*uSea>.5&&r0>-1.){vec3 a=br(p,d,.058),e=br(p.yx*.9+7.,d,.020),n1=sn(p*.00011).rgb*.6+sn(p*.00027+.4).rgb*.4-.5,n2=sn(p*.0011).rgb-.5;vec3 l=mix(uPal[0],uPal[1],smoothstep(-.18,.20,n1.r+e.r*.3+n2.g*.3));l=mix(l,uPal[2],smoothstep(.04,.40,n1.g+n2.b*.32+e.g*.22)*.62);l*=(1.+a.r*.34+e.r*.2+n2.r*.16)*mix(uShd,uLit,.72);c=mix(c,l,smoothstep(-1.,.6,r0+a.r));}
c=zone(c,p);gl_FragColor=vec4(fog(c,vP),0.);}`,
  );
  // ---- sky, ridges and the snow peak
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1500, 32, 24),
    mat(
      `varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position.z=gl_Position.w*.99999;}`,
      `uniform float uCloud;uniform vec4 uPk;uniform vec2 uDisc;uniform float uAur,uMap,uSea;varying vec3 vD;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.1+3.)*.27+vn(p*4.3+9.)*.15+vn(p*8.7)*.08;}
vec2 cld(vec2 q){float m=fb(q*2.3+4.)*.35;return vec2(fb(q),fb(q+vec2(.12*sign(uSun.x),.35)))+m;}
void main(){vec3 d=normalize(vD);float e=d.y,a=atan(d.x,-d.z),a0=a,bk=smoothstep(-.3,.3,abs(a)-1.5708),fr_=step(abs(a),1.7);if(abs(a)>1.5708)a=sign(a)*(3.14159-abs(a));
// the sky behind you is another stretch of sky, brushed into this one at your shoulders
vec3 k=mix(texture2D(tB,vec2(a0*1.1,e*2.6)).rgb,texture2D(tB,vec2(a*1.1+.43,e*2.6)).rgb,bk)-.5,K=mix(texture2D(tB,vec2(a0*.45+.2,e*1.1)).rgb,texture2D(tB,vec2(a*.45+.71,e*1.1)).rgb,bk)-.5;
float g=clamp(e*1.8+k.r*.10+K.r*.12,0.,1.);vec3 c=mix(uHor,uTop,smoothstep(.0,.80,g));c*=1.+K.b*.10;c=mix(c,c*vec3(1.09,1.,.90),smoothstep(0.,.3,k.g)*.5);
float sd=max(dot(d,uSun),0.);c=mix(c,uLit,smoothstep(.72,1.,sd+k.r*.05)*.45);c=mix(c,vec3(1.,.97,.86),smoothstep(uDisc.x,uDisc.y,sd));if(uPk.w>.5){vec2 g2=vec2(a*24.,e*24.);float st=h2(floor(g2*3.));c+=vec3(1.,.96,.85)*step(.955,st)*smoothstep(.16,.05,length(fract(g2*3.)-.5))*smoothstep(.12,.4,e)*(.55+.45*sin(uT*2.+st*90.));}
if(uAur>.01)for(int i=0;i<2;i++){float f=float(i),y=e-(.17+f*.16+.07*sin(a*(2.6+f)+uT*.05+f*2.)+.13*(fb(vec2(a*3.+f*7.,uT*.03))-.5)),b=smoothstep(-.012,.03,y)*smoothstep(.36,.02,y)*(.35+.9*fb(vec2(a*34.+f*5.,uT*.16+y*2.)));c+=mix(vec3(.10,.85,.50),vec3(.52,.22,.85),smoothstep(.05,.27,y))*b*uAur*(.85-f*.3);}
// clouds: lit tops, violet bellies
vec2 cd=vec2(0.);if(bk<1.)cd=cld(vec2(a0*2.6+uT*.006,e*6.));if(bk>0.)cd=mix(cd,cld(vec2(a*2.6+uT*.006+31.,e*6.)),bk);float n=cd.x+k.r*.12,lo=smoothstep(.01,.10,e)*mix(smoothstep(.66,.30,e),1.,smoothstep(.7,1.,uCloud)),cl=smoothstep(.86-uCloud*.30,.98-uCloud*.30,n)*lo;float up=smoothstep(-.05,.12,cd.y-n+.05+k.b*.14);c=mix(c,mix(mix(mix(uHor,uShd,.55),uTop,uCloud*.35),mix(vec3(1.,.97,.90)*uLit,uHor,uCloud*.3),up),cl*.92);
// the snow peak
vec2 r=vec2(cos(a),sin(a));float px=(a-uPk.x)/(uPk.y*1.87),pk=uPk.y*pow(max(0.,1.-abs(px)),1.2)+(fb(vec2(a*15.,2.))-.5)*.034;pk*=step(abs(px),1.);float ax=abs(px)+(vn(vec2(a*60.,3.))-.5)*.03;if(uRed>.5)pk=uPk.y*(max(smoothstep(.56,.50,ax)*(.93+.07*smoothstep(.2,.7,vn(vec2(a*22.,7.)))),smoothstep(.74,.68,ax)*.62)+0.)*step(ax,.74)+0.;if(uRed>.5)pk=max(pk,uPk.y*.46*max(0.,1.-abs(px))*1.5);
if(e<pk*fr_){vec3 w=texture2D(tB,vec2(a*2.-e*2.6,e*3.4)).rgb-.5;float sw=smoothstep(.075,.115,e+w.r*.09),li=smoothstep(-.09,.09,px*-sign(uSun.x)+w.g*.6);vec3 m=mix(mix(uHor,mix(uPal[9],uShd,.4),.70),mix(mix(uShd,vec3(.72,.82,.95),.65),vec3(1.,.98,.93)*mix(vec3(1.),uLit,.7),li),sw);if(uRed>.5){float l2=smoothstep(-.35,.25,px*-sign(uSun.x)+w.g*.7+(vn(vec2(a*44.,1.))-.5)*.9);m=beds(mix(uPal[9],uPal[8],l2)*mix(uShd,uLit,.35+.5*l2),e*190.,w.r*1.5);m=mix(m,uFogC,.34);c=mix(m,uHor,smoothstep(.07,.0,e)*.6);}else c=mix(m,uHor,smoothstep(.11,.0,e)*.7+uCloud*.10);}
// three ridges of firs, each bluer than the one in front
for(int i=0;i<3;i++){float f=float(i),s=2.6+f*1.9,w=70.-f*16.;float y=uPk.z*(.108-f*.026)+uPk.z*((fb(r*s+f*11.)-.5)*(.13-f*.022)+(1.-abs(fract(a*w)*2.-1.))*h2(vec2(floor(a*w),f))*(.008+f*.007))-(1.-uPk.z)*.06;if(uRed>.5){float n=vn(vec2(a*(5.+f*3.)+f*9.,f))*.7+vn(vec2(a*(17.+f*8.),f+4.))*.3;y=.012+(2.-f)*.004+(.085-f*.022)*(smoothstep(.47,.50,n)*.5+smoothstep(.57,.60,n)*.32+smoothstep(.66,.68,n)*.3)+(n-.5)*.02;}float ed=smoothstep(y+.0016,y-.0016,e);if(ed>0.){if(uRed>.5){vec3 w3=texture2D(tB,vec2(a*3.+f*.3,e*7.)).rgb-.5;vec3 mc=beds(mix(uPal[9],uPal[8],.45+w3.r*.8)*mix(uShd,uLit,.6),e*260.+f*3.,w3.g*2.);c=mix(c,mix(uFogC,mc,.30+f*.20),ed);continue;}vec3 w2=texture2D(tB,vec2(a*2.2+f*.3,e*5.)).rgb-.5;c=mix(c,mix(uFogC,mix(uPal[0],uShd,.40)*(1.+w2.r*.5),.34+f*.22),ed);}}
// from the blimp the land goes on past the edge of the hole
if(uMap>.5&&e<0.){vec2 p=cameraPosition.xz+d.xz*(cameraPosition.y-8.)/max(.03,-e);float D=distance(vec3(p.x,8.,p.y),cameraPosition);vec3 k1=br(p,D,.058),k2=br(p.yx*.9+7.,D,.020),n1=sn(p*.00011).rgb*.6+sn(p*.00027+.4).rgb*.4-.5,n2=sn(p*.0011).rgb-.5;
c=mix(uPal[0],uPal[1],smoothstep(-.18,.20,n1.r+k2.r*.3+n2.g*.3));c=mix(c,uPal[2],smoothstep(.04,.40,n1.g+n2.b*.32+k2.g*.22)*.62);if(uSea>.5)c=mix(uPal[10],uPal[11],.3+k1.r*.5);c*=1.+(k1.r*.34+k2.r*.2+n2.r*.16);c*=mix(uShd,uLit,.9);}
gl_FragColor=vec4(c,0.);}`,
      { side: THREE.BackSide, depthWrite: false },
    ),
  );
  sky.renderOrder = 9;
  sky.frustumCulled = false;
  scene.add(sky);
  // ---- painted tree sprites
  const atlas = document.createElement('canvas');
  atlas.width = 2048;
  atlas.height = 2048;
  {
    const c = atlas.getContext('2d'),
      T = ['#123330', '#22543f', '#4f8040', '#c3aa4a'],
      T2 = ['#6f3a1c', '#b0591f', '#dd9030', '#f8cf62'];
    c.scale(2, 2);
    // one loaded brush mark: fat where it lands, tapering as it lifts
    const dab = (x, y, w, h, a, f, al) => {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.globalAlpha = al;
      c.fillStyle = f;
      c.beginPath();
      c.moveTo(-w, 0);
      c.bezierCurveTo(-w * 0.7, -h * 1.3, w * 0.4, -h * 1.1, w * 1.25, h * 0.25);
      c.bezierCurveTo(w * 0.3, h * 0.9, -w * 0.6, h * 1.2, -w, 0);
      c.fill();
      c.restore();
    };
    const fir = (ox, wd, gap) => {
      const cx = ox + 128;
      c.globalAlpha = 1;
      const g = c.createLinearGradient(cx - 6, 0, cx + 6, 0);
      g.addColorStop(0, '#7a5238');
      g.addColorStop(1, '#33241f');
      c.fillStyle = g;
      c.fillRect(cx - 5, 400, 10, 112);
      const R = gap ? 11 : 15;
      for (let i = 0; i < R; i++) {
        const t = (i + 1) / R,
          y = 14 + t * (gap ? 420 : 470),
          w = (7 + Math.pow(t, 0.9) * wd) * (0.8 + rnd() * 0.34),
          h = (470 / R) * 1.4;
        for (let L = 0; L < 4; L++) {
          const n = [34, 30, 22, 10][L] * (0.45 + t * 0.75);
          for (let k = 0; k < n; k++) {
            const u = rnd() * 2 - 1;
            if (L > 1 && u > 0.5 - (L - 2) * 0.45) continue;
            const x = cx + u * w * (1 - L * 0.06) - L * 2,
              yy = y - h * (1 - Math.abs(u)) * (0.6 + rnd() * 0.4) + Math.abs(u) * h * 0.28 - L * 3 + rnd() * 5,
              z = 11 * (0.55 + rnd() * 0.7) * (1 - L * 0.11) * (0.55 + t * 0.5);
            dab(x, yy, z * 1.35, z * 0.42, (u > 0 ? 1 : -1) * (0.35 + rnd() * 0.5) + (u > 0 ? 0 : Math.PI), T[L], 0.92);
          }
        }
      }
    };
    fir(0, 92, 0);
    fir(256, 64, 0);
    fir(512, 88, 1);
    const cx = 896;
    c.globalAlpha = 1;
    c.strokeStyle = '#5b4030';
    c.lineCap = 'round';
    c.lineWidth = 10;
    c.beginPath();
    c.moveTo(cx, 512);
    c.quadraticCurveTo(cx - 8, 400, cx + 4, 280);
    c.stroke();
    c.lineWidth = 5;
    for (const a of [-46, 50]) {
      c.beginPath();
      c.moveTo(cx, 400);
      c.quadraticCurveTo(cx + a * 0.3, 330, cx + a, 270);
      c.stroke();
    }
    for (let L = 0; L < 4; L++)
      for (const [bx, by, q_] of [
        [0, 150, 78],
        [-56, 220, 58],
        [60, 212, 60],
        [-10, 280, 62],
        [42, 96, 46],
        [-38, 104, 50],
        [74, 276, 40],
        [-70, 286, 38],
      ])
        for (let k = 0; k < [95, 70, 44, 20][L]; k++) {
          const an = rnd() * 6.28,
            q = Math.sqrt(rnd()) * q_ * (1 - L * 0.12) * (1 + 0.12 * Math.sin(an * 5));
          dab(
            cx + bx + Math.cos(an) * q - L * 8,
            by + Math.sin(an) * q * 0.9 - L * 9,
            5 + rnd() * 6,
            3 + rnd() * 3,
            rnd() * 6.3,
            T2[L],
            0.92,
          );
        }
    c.save();
    c.translate(0, 512);
    c.lineCap = 'round';
    const R = (col, n, w0, h0) => {
      for (let i = 0; i < n; i++) {
        const x = 128 + (rnd() - 0.5) * w0,
          h = h0 * (0.55 + rnd() * 0.45),
          l = (rnd() - 0.5) * 46;
        c.strokeStyle = pick_(col);
        c.lineWidth = 2.2 + rnd() * 2.6;
        c.globalAlpha = 0.95;
        c.beginPath();
        c.moveTo(x, 512);
        c.quadraticCurveTo(x + l * 0.2, 512 - h * 0.6, x + l, 512 - h);
        c.stroke();
        if (rnd() < 0.1) {
          c.strokeStyle = '#5c3a22';
          c.lineWidth = 9;
          c.beginPath();
          c.moveTo(x + l * 0.86, 512 - h * 0.9);
          c.lineTo(x + l, 512 - h);
          c.stroke();
        }
      }
    };
    const pick_ = a => a[(rnd() * a.length) | 0];
    R(['#3c4a2c', '#5f6a35', '#4a5a30'], 70, 190, 330);
    R(['#8f8742', '#b59a4e', '#d8b963', '#77803c'], 80, 200, 440);
    {
      const cx = 256 + 128;
      c.globalAlpha = 1;
      c.strokeStyle = '#4a362b';
      c.lineWidth = 13;
      c.beginPath();
      c.moveTo(cx - 34, 512);
      c.bezierCurveTo(cx - 30, 400, cx - 6, 330, cx + 18, 190);
      c.stroke();
      c.lineWidth = 6;
      for (const [y, a] of [
        [330, 70],
        [280, -56],
        [235, 64],
      ]) {
        c.beginPath();
        c.moveTo(cx - 6 + (330 - y) * 0.16, y + 14);
        c.quadraticCurveTo(cx + a * 0.5, y, cx + a, y - 14);
        c.stroke();
      }
      for (let L = 0; L < 4; L++)
        for (const [bx, by, w, h] of [
          [22, 150, 78, 30],
          [60, 206, 58, 24],
          [-26, 222, 58, 24],
          [66, 286, 50, 20],
          [-6, 112, 48, 24],
          [84, 250, 36, 18],
        ])
          for (let k = 0; k < [70, 56, 34, 16][L]; k++) {
            const an = rnd() * 6.28,
              q = Math.sqrt(rnd());
            dab(
              cx + bx + Math.cos(an) * q * w - L * 5,
              by + Math.sin(an) * q * h - L * 7,
              8 + rnd() * 6,
              3 + rnd() * 2.5,
              rnd() * 0.8 - 0.4 + (rnd() < 0.5 ? 0 : 3.14),
              T[L],
              0.94,
            );
          }
    }
    {
      const cx = 512 + 128;
      c.globalAlpha = 1;
      c.strokeStyle = '#cfc6b0';
      c.lineWidth = 8;
      c.beginPath();
      c.moveTo(cx, 512);
      c.quadraticCurveTo(cx + 4, 300, cx - 2, 90);
      c.stroke();
      c.strokeStyle = '#4e4438';
      c.lineWidth = 2.5;
      for (let y = 330; y < 505; y += 17) {
        c.beginPath();
        c.moveTo(cx - 3, y);
        c.lineTo(cx + 2, y + 2);
        c.stroke();
      }
      const T3 = ['#8a5a1c', '#c4861f', '#edb52f', '#ffe07a'];
      for (let L = 0; L < 4; L++)
        for (let i = 0; i < 13; i++) {
          const t = (i + 0.5) / 13,
            y = 36 + t * 360,
            w = (16 + 62 * Math.sin(Math.min(1, t * 1.25) * 1.75)) * (0.86 + 0.2 * rnd());
          for (let k = 0; k < [24, 20, 13, 6][L]; k++) {
            const u = rnd() * 2 - 1;
            dab(cx + u * w - L * 7, y + (rnd() - 0.5) * 44 - L * 5, 4.5 + rnd() * 5, 2.6 + rnd() * 2.4, rnd() * 6.3, T3[L], 0.94);
          }
        }
    }
    {
      const cx = 768 + 128;
      c.globalAlpha = 1;
      for (const [o, col] of [
        [4, '#4d4a4c'],
        [0, '#97918c'],
        [-3, '#cfc8bd'],
      ]) {
        c.strokeStyle = col;
        const w = o == 4 ? 15 : o ? 4 : 10;
        c.lineWidth = w;
        c.beginPath();
        c.moveTo(cx + o, 512);
        c.quadraticCurveTo(cx + o - 10, 300, cx + o + 6, 60);
        c.stroke();
        c.lineWidth = w * 0.45;
        for (const [y, a, u] of [
          [330, 60, -50],
          [270, -66, -60],
          [215, 52, -54],
          [165, -40, -46],
          [380, -48, -30],
        ]) {
          c.beginPath();
          c.moveTo(cx + o - 3, y);
          c.quadraticCurveTo(cx + o + a * 0.6, y - 6, cx + o + a, y + u);
          c.stroke();
        }
      }
    }
    c.restore();
  }
  // ---- trees
  const tx = new THREE.CanvasTexture(atlas);
  tx.anisotropy = 4;
  const treeOf = t_ =>
      mat(
        `attribute vec3 iP;attribute vec4 iS;varying vec2 vU;varying vec3 vP;varying float vT,vX,vD;uniform float uT,uGale,uTall,uMap,uReal;
void main(){vec3 to=cameraPosition-iP;vec2 f=normalize(to.xz);vec3 r=vec3(f.y,0.,-f.x);float gu=.55+.45*sin(uT*.5-iP.x*.03+iP.z*.02),sw=(sin(uT*1.5+iP.x*.3+iP.z*.2)*.6+sin(uT*3.1+iP.x*1.7)*.25)*.017*uGale*gu*position.y*position.y*iS.y;
vec3 p=iP+r*(position.x*iS.x+sw)+vec3(0.,position.y*iS.y*uTall,0.);vP=p;float u=position.x+.5;vX=position.x*2.;if(iS.z<0.)u=1.-u;float ty=iS.w,lo=step(3.5,ty);vU=vec2((ty-lo*4.+.01+u*.98)/4.,(position.y*.985+.004+1.-lo)*.5);vT=abs(iS.z);vD=length(to)*min(1.,15.8/iS.x);
// on the pause map an oak is its crown seen from above, facing the blimp, with no trunk
if(uMap*uReal>.5&&iS.w!=3.&&iS.w!=4.){vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),U_=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);p=iP+vec3(0.,iS.y*.6+iS.x*.5,0.)+(R*position.x+U_*(position.y-.5)*.94)*iS.x;vP=p;vU.y=((.22+.77*position.y)*.985+.004+1.-lo)*.5;}
gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
        `uniform sampler2D tA;varying vec2 vU;varying vec3 vP;varying float vT,vX,vD;
void main(){if(vD<9.5)discard;vec4 t=texture2D(tA,vU);if(t.a<mix(.42,.22,smoothstep(50.,300.,vD)))discard;t.rgb/=max(t.a,.4);vec3 R=normalize(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])),V=normalize(vP-cameraPosition);
float side=dot(R,uSun)*vX;vec3 c=t.rgb*(.88+.30*(vT-.75))*mix(uShd*.95,uLit*1.1,smoothstep(-.5,.6,side*.8+vU.y-.40));c=mix(c,c*vec3(1.22,1.06,.72),step(1.,vT)*(vT-1.)*2.2);gl_FragColor=vec4(fog(c,vP),0.);}`,
        { u: { tA: { value: t_ } }, side: THREE.DoubleSide },
      ),
    treeM = treeOf(tx);
  let cactM = null;
  const cact = () => {
    if (!cactM) {
      const t = new THREE.CanvasTexture(DS.plants(rnd));
      t.anisotropy = 4;
      cactM = treeOf(t);
    }
    return cactM;
  };
  let oakM = null;
  const oak = () => {
    if (!oakM) {
      const t = new THREE.CanvasTexture(YL.sheet());
      t.anisotropy = 4;
      oakM = treeOf(t);
    }
    return oakM;
  };
  let snowM = null;
  const snow = () => {
    if (!snowM) {
      const t = new THREE.CanvasTexture(FR.snowy(atlas));
      t.anisotropy = 4;
      snowM = treeOf(t);
    }
    return snowM;
  };
  let farmM = null;
  const farm = () => {
    if (!farmM) {
      const t = new THREE.CanvasTexture(HV.plants(rnd));
      t.anisotropy = 4;
      farmM = treeOf(t);
    }
    return farmM;
  };
  // ---- tree shadows, repainted when the sun moves
  const shC = document.createElement('canvas');
  shC.width = shC.height = 2048;
  const shT = new THREE.CanvasTexture(shC);
  shT.flipY = false;
  shT.generateMipmaps = false;
  shT.minFilter = THREE.LinearFilter;
  U.tShade.value = shT;
  function shade(str) {
    const c = shC.getContext('2d'),
      s = U.uSun.value,
      kx = 2048 / sw,
      kz = 2048 / sh,
      l = Math.min(3, 1 / Math.max(0.25, Math.tan(Math.asin(s.y)))),
      a = Math.atan2(-s.z, -s.x);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#fff';
    c.fillRect(0, 0, 2048, 2048);
    for (const t of trees) {
      const L = Math.min(48, t.h * l * 0.8);
      c.setTransform(kx, 0, 0, kz, (t.x - B.x0) * kx, (t.z - B.z0) * kz);
      c.rotate(a);
      c.fillStyle = `rgba(0,0,0,${str})`;
      c.beginPath();
      if (def.real) {
        // oaks throw a round, lumpy shadow, joined to the foot of the trunk
        if (t.ty == 34) continue;
        const q = t.w / 2.1,
          l_ = Math.min(L, 26);
        c.moveTo(0, -0.3);
        c.lineTo(l_ * 0.6, -0.4);
        c.lineTo(l_ * 0.6, 0.4);
        c.lineTo(0, 0.3);
        for (let i = 0; i < 7; i++) {
          const b = i * 0.9 + t.x,
            r_ = q * (0.52 + 0.16 * hsh(t.x + i, t.z)),
            X = l_ * 0.62 + Math.cos(b) * (l_ * 0.22 + q * 0.3),
            Z = Math.sin(b) * q * 0.5;
          c.moveTo(X + r_, Z);
          c.arc(X, Z, r_, 0, 6.284);
        }
        c.fill();
        continue;
      }
      c.moveTo(-t.r * 0.6, 0);
      c.quadraticCurveTo(0, -t.r * 1.25, L * 0.45, -t.r * 0.62);
      c.lineTo(L, 0);
      c.lineTo(L * 0.45, t.r * 0.62);
      c.quadraticCurveTo(0, t.r * 1.25, -t.r * 0.6, 0);
      c.fill();
    }
    // buildings throw a long square shadow
    for (const o of solids) {
      const L = Math.min(48, (o.e + (o.r || 0) * 0.6) * l);
      c.setTransform(kx, 0, 0, kz, (o.x - B.x0) * kx, (o.z - B.z0) * kz);
      c.fillStyle = `rgba(0,0,0,${str})`;
      const a_ = o.a,
        b_ = o.b || o.a,
        C = o.c == null ? 1 : o.c,
        S_ = o.s || 0,
        P = [];
      for (const [u, v] of [
        [-a_, -b_],
        [a_, -b_],
        [a_, b_],
        [-a_, b_],
      ]) {
        const X = u * C + v * S_,
          Z = -u * S_ + v * C;
        P.push([X, Z], [X + Math.cos(a) * L, Z + Math.sin(a) * L]);
      }
      // the outline round both ends of the shadow
      P.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
      const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]),
        half = Q => {
          const h = [];
          for (const p of Q) {
            while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop();
            h.push(p);
          }
          h.pop();
          return h;
        };
      c.beginPath();
      [...half(P), ...half(P.reverse())].forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
      c.fill();
    }
    shT.needsUpdate = true;
  }
  // ---- grass tufts, moved to wherever the ball lies
  const TN = 4200,
    tP = new Float32Array(TN * 4);
  let tufts;
  {
    const v = [];
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4,
        r = 0.06 + 0.05 * (i % 3),
        x = Math.cos(a) * r,
        z = Math.sin(a) * r,
        w = 0.012,
        ln = 0.6 + 0.4 * hsh(i, 3);
      v.push(x - w * Math.sin(a), 0, z + w * Math.cos(a), x + w * Math.sin(a), 0, z - w * Math.cos(a), x * 2.3, ln, z * 2.3);
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.setAttribute('iP', new THREE.InstancedBufferAttribute(tP, 4).setUsage(THREE.DynamicDrawUsage));
    tufts = new THREE.Mesh(
      g,
      mat(
        `attribute vec4 iP;varying float vH,vR,vW;varying vec3 vP;uniform float uT;void main(){vH=position.y;vW=iP.w;vR=fract(iP.x*7.3+iP.z*3.1);float a=vR*6.28;vec3 q=position;q.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*q.xz;q.y*=iP.w;q.xz*=.22+iP.w*2.7;q.x+=sin(uT*2.+iP.x)*.05*q.y;vP=iP.xyz+q;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
        `varying float vH,vR,vW;varying vec3 vP;uniform float uIce;void main(){vec3 c=mix(uPal[3]*.75,mix(uPal[4],uPal[5]*1.12,vR),smoothstep(0.,.8,vH));if(uIce>.5&&vW>.02)c=mix(vec3(.50,.50,.42),vec3(.93,.96,1.),smoothstep(.1,.75,vH));gl_FragColor=vec4(fog(c*uLit,vP),0.);}`,
        { side: THREE.DoubleSide },
      ),
    );
    tufts.frustumCulled = false;
    scene.add(tufts);
  }
  function plant(x, z, ax, az) {
    for (let i = 0; i < TN; i++) {
      const near = i < 2500,
        r = near ? 0.12 + Math.sqrt(Math.random()) * 3.6 : 0.6 + Math.pow(Math.random(), 0.7) * 24,
        a = Math.random() * 6.283,
        o = near ? 0.4 : 7,
        px = x + Math.cos(a) * r + ax * o,
        pz = z + Math.sin(a) * r + az * o,
        c = sd(px, pz),
        h = def.walks && deck(px, pz) != null ? -99 : hAt(px, pz),
        D = Math.hypot(px - x, pz - z);
      let t = 0;
      if (c.g < 2.1 || c.b < 0.5 || (def.real ? c.r < 0.6 || def.real.road(px, -pz) < 0.2 : h < WL + 0.2) || D < 0.1) t = 0;
      else if (c.f < 0 || c.t < 0) t = near ? 0.012 + Math.random() * 0.012 : 0;
      else if (c.f < 2.2) t = near ? 0.022 + Math.random() * 0.02 : 0.03;
      else if (Math.min(c.f, c.g) < 11 || c.t < 4) t = 0.05 + Math.random() * 0.08;
      else t = 0.11 + Math.random() * 0.28;
      // only the odd stalk stands up out of deep snow
      if (def.snow && t > 0.045) t = i % 3 ? 0 : t * 0.55;
      if (D < 1.1) t *= 0.6;
      tP.set([px, t ? h - 0.004 : -99, pz, t], i * 4);
    }
    tufts.geometry.attributes.iP.needsUpdate = true;
  }
  // ---- rain
  const rain = (() => {
    const a = [];
    for (let i = 0; i < 900; i++) {
      const x = rnd() * 30 - 15,
        y = rnd() * 16,
        z = rnd() * 30 - 15;
      a.push(x, y, z, x, y, z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
    g.setAttribute(
      'e',
      new THREE.Float32BufferAttribute(
        a.map((_, i) => (i % 6 < 3 ? 0 : 1)).filter((_, i) => i % 3 == 0),
        1,
      ),
    );
    const m = new THREE.LineSegments(
      g,
      mat(
        `attribute float e;uniform float uT;void main(){vec3 p=position;p.y=mod(p.y-uT*17.,16.)-7.+e*.42;p.xz+=e*.03;gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition,1.);}`,
        `void main(){gl_FragColor=vec4(.85,.9,.95,.28);}`,
        { transparent: true, depthWrite: false },
      ),
    );
    m.frustumCulled = false;
    m.visible = false;
    scene.add(m);
    return m;
  })();
  const PAINTED = {
    blending: THREE.CustomBlending,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  };
  // ---- waterfall: a sheet that hugs the cliff, streaked and falling, with spray at the foot
  const fallM = mat(
    `varying vec2 u_;varying vec3 vP;void main(){u_=uv;vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    `varying vec2 u_;varying vec3 vP;
void main(){float x=abs(u_.x*2.-1.);vec3 a=texture2D(tB,vec2(u_.y*.018-uT*.34,u_.x*.55)).rgb-.5,b=texture2D(tB,vec2(u_.y*.040-uT*.62,u_.x*1.2+.3)).rgb-.5;float s=a.r*.7+b.r*.6;
vec3 c=mix(mix(uPal[11],uShd,.25),vec3(.99,.99,.96),smoothstep(-.24,.20,s));c=mix(c,vec3(1.),smoothstep(.12,.34,b.g+a.b*.6)*.7)*mix(vec3(1.),uLit,.35);float al=smoothstep(1.,.80,x+(b.b+a.g)*.45);gl_FragColor=vec4(fog(c,vP),al);}`,
    { transparent: true, depthWrite: false, side: THREE.DoubleSide, ...PAINTED },
  );
  const mistM = mat(
    `attribute float k;varying float vA;uniform float uT;void main(){float t=fract(uT*.11+k);vec3 p=position;p.y+=t*9.;p.x+=sin(k*40.+t*4.)*2.5*t;p.z+=t*5.*(k-.3);vA=(1.-t)*smoothstep(0.,.15,t);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=uPx*(4.+t*9.)*900./-m.z*.16;}`,
    `varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(uFogC,vec3(1.),.6),smoothstep(1.,0.,r)*.26*vA);}`,
    { transparent: true, depthWrite: false, ...PAINTED },
  );
  const birdM = mat(
    `attribute vec2 k;uniform float uT;uniform vec3 uBird;varying vec3 vP;void main(){float a=uT*.16*(1.+k.y*.12)+k.x*.35+k.y*2.6,R=34.+k.y*16.+sin(k.x*7.)*5.,fl=sin(uT*(7.+k.y)+k.x*2.3)*smoothstep(-.5,.3,sin(uT*.7+k.x));vec3 o=uBird+vec3(cos(a)*R*1.5,k.y*7.+sin(uT*.4+k.x)*3.,sin(a)*R);vec2 f=normalize(vec2(-sin(a)*1.5,cos(a)));vec3 q=position*1.15*smoothstep(45.,85.,distance(o,cameraPosition));q.y+=abs(q.x)*fl*.8;vec3 p=o+vec3(f.x*q.z-f.y*q.x,q.y,f.y*q.z+f.x*q.x);vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    `varying vec3 vP;void main(){gl_FragColor=vec4(fog(mix(uPal[9]*.35,uShd*.3,.4),vP),.8);}`,
    { side: THREE.DoubleSide, u: { uBird: { value: new THREE.Vector3() } } },
  );
  {
    const p = [],
      k = [];
    for (let i = 0; i < 15; i++) {
      const w = [0, 0, 0.55, 0, 0, -0.45, 1.25, 0, -0.25, 0, 0, 0.55, -1.25, 0, -0.25, 0, 0, -0.45];
      p.push(...w);
      for (let j = 0; j < 6; j++) k.push(i % 6, (i / 6) | 0);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('k', new THREE.Float32BufferAttribute(k, 2));
    const m = new THREE.Mesh(g, birdM);
    m.frustumCulled = false;
    scene.add(m);
  }
  const driftM = mat(
    `attribute vec3 k;uniform float uT,uGale;varying float vA,vK;void main(){vec3 b=vec3(36.,14.,36.),p=k*b;p+=vec3(uT*(.5+uGale*1.6),-uT*(.35+k.x*.4),uT*.4)+vec3(sin(uT*1.3+k.y*20.),0.,cos(uT*1.1+k.x*20.))*.5;p=mod(p-cameraPosition,b)-b*.5+cameraPosition;vK=k.z;vec4 m=viewMatrix*vec4(p,1.);vA=smoothstep(18.,12.,-m.z)*smoothstep(3.,6.,-m.z)*(.55+.45*sin(uT*3.+k.x*30.));gl_Position=projectionMatrix*m;gl_PointSize=uPx*min(9.,(.05+k.z*.05)*1500./max(1.,-m.z)*.5);}`,
    `uniform vec3 uDr;varying float vA,vK;void main(){vec2 q=gl_PointCoord-.5;float r=length(q*mat2(.8,-.6,.6,.8)*vec2(2.,3.4));gl_FragColor=vec4(mix(uDr,uDr*vec3(.85,.6,.4),vK),smoothstep(1.,.6,r)*vA);}`,
    { transparent: true, depthWrite: false, u: { uDr: { value: new THREE.Color() } } },
  );
  {
    const p = [];
    for (let i = 0; i < 70; i++) p.push(rnd(), rnd(), rnd());
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('k', new THREE.Float32BufferAttribute(p, 3));
    const m = new THREE.Points(g, driftM);
    m.frustumCulled = false;
    m.renderOrder = 4;
    scene.add(m);
  }
  // snow in the air, all round the camera
  const flakeM = (() => {
    const k = [];
    // its own numbers, so the trees on every hole stay where they are
    for (let i = 0; i < 700; i++) k.push(hsh(i, 1.7), hsh(i, 5.3), hsh(i, 9.1));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(k, 3));
    const m = new THREE.Points(
      g,
      mat(
        `uniform float uT,uGale;varying float vA;void main(){vec3 k=position,b=vec3(46.,22.,46.),p=k*b;p+=vec3(uT*(.4+uGale*2.4),-uT*(1.1+k.x*.9),uT*.5)+vec3(sin(uT*1.1+k.y*20.),0.,cos(uT*.9+k.x*20.))*.6;p=mod(p-cameraPosition,b)-b*.5+cameraPosition;vec4 m=viewMatrix*vec4(p,1.);vA=smoothstep(23.,14.,-m.z)*smoothstep(1.5,4.,-m.z);gl_Position=projectionMatrix*m;gl_PointSize=uPx*(.35+k.z*.5)*170./max(1.,-m.z)*.16;}`,
        `varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,1.,1.,smoothstep(1.,.35,r)*vA*.9);}`,
        { transparent: true, depthWrite: false },
      ),
    );
    m.frustumCulled = false;
    m.renderOrder = 4;
    m.visible = false;
    scene.add(m);
    return m;
  })();
  const glowM = mat(
    `uniform float uT;varying float vA;void main(){vec4 m=viewMatrix*vec4(position,1.);vA=.85+.15*sin(uT*3.+position.x*7.);gl_Position=projectionMatrix*m;gl_PointSize=uPx*min(260.,5200./max(1.,-m.z));}`,
    `varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.72,.30),pow(max(0.,1.-r),2.2)*.62*vA);}`,
    { transparent: true, depthWrite: false, ...PAINTED, blendDst: THREE.OneFactor },
  );
  const ck = (x, z) => (Math.floor(x / 12) + 500) * 2000 + Math.floor(z / 12) + 1000;
  // ---- shared scenery helpers
  const lit = o => new THREE.MeshPhongMaterial(o);
  const rockG = new THREE.IcosahedronGeometry(1, 2);
  {
    const p = rockG.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = 0.8 + 0.35 * hsh(Math.round(p.getX(i) * 50), Math.round(p.getY(i) * 50 + p.getZ(i) * 90));
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.65, p.getZ(i) * k);
    }
    rockG.computeVertexNormals();
  }
  const rockM = lit({ color: 0x9a8a80, shininess: 0, opacity: 0 }),
    rockR = lit({ color: 0xb0623f, shininess: 0, opacity: 0 }),
    RS0 = rs,
    built = {};
  // ---- free-standing sandstone: the arches
  const archM = mat(
    `varying vec3 vP,vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    `varying vec3 vP,vN;void main(){vec3 N=normalize(vN);float d=distance(vP,cameraPosition),a=vP.x*.8+vP.z*.6;vec3 q=br(vec2(a*.8,vP.y*1.5),d,.03),k=br(vec2(vP.y*.6,a),d,.05);float x=dot(N,uSun)*.5+.5;vec3 c=beds(mix(uPal[9],uPal[8],smoothstep(.25,.75,x+q.r*.4))*(1.+k.r*.4+q.b*.25),vP.y*.8,q.g*2.);c*=mix(uShd,uLit,smoothstep(.35,.85,x+k.b*.25));gl_FragColor=vec4(fog(c,vP),0.);}`,
  );
  function arch(a, G) {
    const [x, d, w, h, r, rot] = a,
      N = 46,
      M = 18,
      P = [],
      p = [],
      ix = [],
      y0 = H(x, -d) - 3;
    for (let i = 0; i <= N; i++) {
      const t = i / N,
        an = Math.PI * t,
        X = -Math.cos(an) * w * (1 + 0.06 * Math.sin(t * 9)),
        Y = y0 + Math.pow(Math.sin(an), 0.72) * (h + 3) * (1 + 0.05 * Math.sin(t * 7 + 1)),
        R = r * (0.78 + 1.15 * Math.pow(Math.abs(t * 2 - 1), 3) + 0.16 * Math.sin(t * 23 + x));
      P.push([x + X * Math.cos(rot), Y, -d + X * Math.sin(rot), R]);
    }
    for (let i = 0; i <= N; i++) {
      const A = P[Math.max(0, i - 1)],
        C = P[Math.min(N, i + 1)],
        T = new THREE.Vector3(C[0] - A[0], C[1] - A[1], C[2] - A[2]).normalize(),
        S1 = new THREE.Vector3(-Math.sin(rot), 0, Math.cos(rot)),
        S2 = new THREE.Vector3().crossVectors(T, S1);
      for (let j = 0; j <= M; j++) {
        const q = ((j % M) / M) * Math.PI * 2,
          k = P[i][3] * (1 + 0.2 * noi(i * 0.42 + x, Math.cos(q) * 2 + 5) + 0.1 * noi(i * 1.1, Math.sin(q) * 4 + x)),
          u = Math.cos(q) * k * 1.25,
          v = Math.sin(q) * k;
        p.push(P[i][0] + S1.x * u + S2.x * v, P[i][1] + S1.y * u + S2.y * v, P[i][2] + S1.z * u + S2.z * v);
        if (i < N && j < M) {
          const e = i * (M + 1) + j;
          ix.push(e, e + 1, e + M + 1, e + 1, e + M + 2, e + M + 1);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, archM);
    archM.side = THREE.DoubleSide;
    m.frustumCulled = false;
    G.add(m);
    return P;
  }
  // ---- build one hole, once
  function bake(G) {
    const K = { lit: [], glow: [] },
      c = new THREE.Color();
    for (const m of [...G.children])
      if (m.isMesh && ['BoxGeometry', 'ExtrudeGeometry', 'CylinderGeometry'].includes(m.geometry.type)) {
        const M = [].concat(m.material),
          g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(),
          n = g.attributes.position.count,
          C = new Float32Array(n * 3);
        for (const q of M.length > 1 ? g.groups : [{ start: 0, count: n, materialIndex: 0 }]) {
          c.copy(M[q.materialIndex].color);
          for (let i = q.start; i < q.start + q.count; i++) C.set([c.r, c.g, c.b], i * 3);
        }
        m.updateMatrix();
        g.applyMatrix4(m.matrix);
        K[M[0].isMeshBasicMaterial ? 'glow' : 'lit'].push([g, C, n]);
        G.remove(m);
        m.geometry.dispose();
      }
    for (const k in K) {
      const L = K[k],
        n = L.reduce((a, q) => a + q[2], 0);
      if (!n) continue;
      const o = new THREE.BufferGeometry(),
        A = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), color: new Float32Array(n * 3) };
      let i = 0;
      for (const [g, C, m] of L) {
        A.position.set(g.attributes.position.array, i * 3);
        A.normal.set(g.attributes.normal.array, i * 3);
        A.color.set(C, i * 3);
        i += m;
      }
      for (const a in A) o.setAttribute(a, new THREE.BufferAttribute(A[a], 3));
      G.add(new THREE.Mesh(o, BAKED[k]));
    }
  }
  const BAKED = {
    lit: lit({ vertexColors: true, shininess: 0, opacity: 0 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, opacity: 0 }),
  };
  function* build(n) {
    const G = new THREE.Group();
    rs = (RS0 + n * 7919) % 2147483647;
    sw = B.x1 - B.x0;
    sh = B.z1 - B.z0;
    NX = sw / S + 1;
    NZ = sh / S + 1;
    HG = new Float32Array(NX * NZ);
    for (let j = 0; j < NZ; j++) {
      if (!(j % 6)) yield;
      for (let i = 0; i < NX; i++) HG[j * NX + i] = H(B.x0 + i * S, B.z0 + j * S);
    }
    yield;
    const k_ = 768,
      a = new Uint8Array(k_ * k_ * 4),
      q8 = v => Math.max(0, Math.min(255, (v + 16) * 8));
    for (let j = 0; j < k_; j++)
      for (let i = 0; i < k_; i++) {
        if (!i && !(j % 4)) yield;
        const c = sd(B.x0 + ((i + 0.5) / k_) * sw, B.z0 + ((j + 0.5) / k_) * sh),
          k = (j * k_ + i) * 4;
        a[k] = q8(c.f);
        a[k + 1] = q8(c.g);
        a[k + 2] = q8(c.b);
        a[k + 3] = q8(c.r);
      }
    const sdf = new THREE.DataTexture(a, k_, k_, THREE.RGBAFormat);
    sdf.magFilter = sdf.minFilter = THREE.LinearFilter;
    sdf.needsUpdate = true;
    yield;
    {
      const P = new Float32Array(NX * NZ * 3),
        N = new Float32Array(NX * NZ * 3),
        I = new Uint32Array((NX - 1) * (NZ - 1) * 6),
        v = new THREE.Vector3();
      let q = 0;
      for (let j = 0; j < NZ; j++)
        for (let i = 0; i < NX; i++) {
          const k = j * NX + i;
          P.set([B.x0 + i * S, HG[k], B.z0 + j * S], k * 3);
          const l = HG[j * NX + Math.max(0, i - 1)],
            r = HG[j * NX + Math.min(NX - 1, i + 1)],
            u = HG[Math.max(0, j - 1) * NX + i],
            d = HG[Math.min(NZ - 1, j + 1) * NX + i];
          v.set((l - r) / (2 * S), 1, (u - d) / (2 * S)).normalize();
          N.set([v.x, v.y, v.z], k * 3);
          if (i < NX - 1 && j < NZ - 1) {
            I.set([k, k + NX, k + 1, k + 1, k + NX, k + NX + 1], I.length - q - 6);
            q += 6;
          }
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      g.setIndex(new THREE.BufferAttribute(I, 1));
      G.add(new THREE.Mesh(g, terrM));
    }
    {
      const g = def.sea
        ? new THREE.PlaneGeometry(3600, 3600)
        : def.real
          ? new THREE.PlaneGeometry(sw, sh)
          : new THREE.PlaneGeometry(sw * 3, sh * 3);
      g.rotateX(-Math.PI / 2);
      g.translate((B.x0 + B.x1) / 2, WL, (B.z0 + B.z1) / 2);
      G.add(new THREE.Mesh(g, watM));
    }
    trees = [];
    cells = new Map();
    const addT = (x, z, h, ty) =>
        trees.push({
          x,
          z,
          y: H(x, z) - 0.4,
          h,
          ty,
          r:
            h *
            (ty > 19
              ? [0.3, 0.27, 0.2, 0.17, 0.1, 0.23, 0.12, 0.12][ty - 20]
              : ty > 9
                ? [0.09, 0.08, 0.16, 0.28, 0.1, 0.25, 0.16, 0.2][ty - 10]
                : ty == 3 || ty == 5
                  ? 0.27
                  : ty == 1 || ty == 6
                    ? 0.13
                    : ty == 7
                      ? 0.07
                      : 0.18),
          tint: 0.75 + rnd() * 0.5,
        }),
      edge = def.gorge ? def.gorge.wall + 2 : 6.5;
    if (!def.dry)
      for (const k of def.stacks || [])
        for (let i = 0; i < 4; i++) {
          const a = i * 1.7 + k[0];
          addT(k[0] + Math.cos(a) * k[2] * 0.38, -k[1] + Math.sin(a) * k[2] * 0.38, 8 + i * 2.4, i % 2);
        }
    for (const g of def.giants || []) addT(g[0], -g[1], g[2], trees.length % 2 ? 2 : 0);
    for (const [x, d] of HV.rowsOf(def)) {
      const c = sd(x, -d);
      if (c.f > 4 && c.g > 9 && c.b > 3 && c.t > 8) addT(x, -d, 5.6 + rnd() * 1.8, 21);
    }
    for (const q of def.crows || []) addT(q[0], -q[1], 2.9, 26);
    // keep the woods out of the fields and off the buildings
    const field = (x, d) =>
      [...(def.corn || []), ...(def.patch || [])].some(q => Math.abs(x - q[0]) < q[2] + 3 && Math.abs(d - q[1]) < q[3] + 3) ||
      [...(def.barns || []), ...(def.silos || []), ...(def.snowmen || []), def.chalet, def.bridge, def.mill, def.haunt].some(
        q => q && Math.hypot(x - q[0], d - q[1]) < 24,
      ) ||
      (def.rows || []).some(q => x > Math.min(q[0], q[2]) - 6 && x < Math.max(q[0], q[2]) + 6 && d > q[1] - 6 && d < q[3] + 6);
    if (def.real)
      for (const q of YL.trees(def, rnd)) {
        addT(q.x, -q.d, q.h, q.ty);
        const t = trees[trees.length - 1];
        t.w = q.w;
        t.r = q.r;
        if (q.reed) t.y = Math.max(WL, t.y) - 0.15;
      }
    yield;
    let tries = 0;
    while (trees.length < def.trees && tries++ < def.trees * 9) {
      if (!(tries % 160)) yield;
      const x = B.x0 + 3 + rnd() * (sw - 6),
        z = B.z0 + 3 + rnd() * (sh - 6),
        d = -z,
        c = sd(x, z);
      if (c.f < 13 || c.g < 13 || c.r < edge || c.t < 8 || c.b < 6) continue;
      let ch = 1e9;
      for (const p of def.open) ch = Math.min(ch, poly(p, x, d));
      if (ch < 0 || def.clear(x, d) || ((def.farm || def.snow) && field(x, d))) continue;
      const near = Math.min(c.f, c.g, ch),
        th = def.thin(x, d);
      if (th < 1 && rnd() > th) continue;
      if (near < 24 && rnd() > 0.3) continue;
      const k = rnd(),
        ty =
          (
            def.mix || [
              [0, 0.42],
              [1, 0.7],
              [2, 0.86],
              [3, 1],
            ]
          ).find(q => k <= q[1])[0] + (def.farm ? 20 : 0);
      let h =
        (ty == 3
          ? 11 + rnd() * 8
          : ty == 5
            ? 9 + rnd() * 7
            : ty == 6
              ? 13 + rnd() * 10
              : ty == 7
                ? 12 + rnd() * 9
                : ty > 19
                  ? [2.7, 6, 11 + rnd() * 9, 12 + rnd() * 10, 2, 13 + rnd() * 11, 2.9, 11 + rnd() * 9][ty - 20]
                  : ty > 9
                    ? [
                        9 + rnd() * 7,
                        6 + rnd() * 6,
                        6 + rnd() * 5,
                        8 + rnd() * 5,
                        2,
                        13 + rnd() * 8,
                        11 + rnd() * 9,
                        2.6 + rnd() * 3.2,
                      ][ty - 10]
                    : 18 + rnd() * 17) *
        def.small(x, d) *
        (ty == 3 ? 1 : def.tall);
      if (near < 20) h *= 0.8;
      if (
        def.dry &&
        ((c.b < 8 && ty != 17) || Math.abs(H(x + 1.5, z) - H(x - 1.5, z)) + Math.abs(H(x, z + 1.5) - H(x, z - 1.5)) > 3)
      )
        continue;
      addT(x, z, h, ty);
    }
    for (const t of trees)
      for (let a = -1; a < 2; a++)
        for (let b = -1; b < 2; b++) {
          const k = ck(t.x + a * 12, t.z + b * 12);
          cells.has(k) || cells.set(k, []);
          cells.get(k).push(t);
        }
    {
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      const reeds = [];
      if (def.reeds) {
        let q = 0;
        while (reeds.length < def.reeds && q++ < def.reeds * 9) {
          const x = B.x0 + rnd() * sw,
            z = B.z0 + rnd() * sh,
            c = sd(x, z);
          if (
            c.r < (def.dry ? -1.2 : -7) ||
            c.r > (def.dry ? 4 : 9) ||
            Math.min(c.f, c.g, c.t) < 4 ||
            (c.r < -2.5 && rnd() < 0.6)
          )
            continue;
          const near =
              def.dry ||
              def.farm ||
              poly(
                [
                  [2, 0, 0],
                  [-4, 190, 0],
                  [28, 344, 0],
                ],
                x,
                -z,
              ) < 16,
            h = (near ? 0.9 : 1.5) + rnd() * 1.7;
          reeds.push({ x, z, y: Math.max(WL, H(x, z)) - 0.25, h, ty: def.dry ? 14 : def.farm ? 24 : 4, tint: 0.7 + rnd() * 0.5 });
        }
      }
      for (const [cx, cd, rx, ry] of def.corn || []) {
        yield;
        for (let x = cx - rx + 0.8; x < cx + rx; x += 2)
          for (let d = cd - ry + 0.8; d < cd + ry; d += 2.2) {
            const X = x + rnd() * 0.7,
              D = d + rnd() * 0.7;
            if (cornHere(X, -D))
              reeds.push({ x: X, z: -D, y: H(X, -D) - 0.1, h: 2.5 + rnd() * 0.6, ty: 20, tint: 0.75 + rnd() * 0.45 });
          }
      }
      const o = trees.concat(reeds).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
      g.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(o.flatMap(t => [t.x, t.y, t.z])), 3));
      g.setAttribute(
        'iS',
        new THREE.InstancedBufferAttribute(
          new Float32Array(
            o.flatMap(t => [
              t.w ||
                t.h *
                  (t.ty == 20
                    ? 0.95
                    : t.ty == 21
                      ? 0.66
                      : t.ty % 10 == 4
                        ? 1.15
                        : t.ty == 3 || t.ty == 5 || t.ty == 13
                          ? 0.62
                          : t.ty == 17
                            ? 0.8
                            : 0.5),
              t.h,
              t.tint * (hsh(t.x, t.z) > 0.5 ? 1 : -1),
              t.ty % 10,
            ]),
          ),
          4,
        ),
      );
      const m = new THREE.Mesh(g, def.real ? oak() : def.dry ? cact() : def.farm ? farm() : def.snow ? snow() : treeM);
      m.frustumCulled = false;
      G.add(m);
    }
    if (def.RV.length) {
      const m = new THREE.InstancedMesh(rockG, def.dry ? rockR : rockM, 170),
        M = new THREE.Matrix4(),
        Q = new THREE.Quaternion(),
        Y = new THREE.Vector3(0, 1, 0);
      let c_ = 0,
        t_ = 0;
      while (c_ < 170 && t_++ < 9000) {
        const p = def.RV[(rnd() * def.RV.length) | 0],
          i = (rnd() * (p.length - 1)) | 0,
          u = rnd(),
          e = rnd() < 0.5 ? -1 : 1,
          A = p[i],
          C = p[i + 1],
          L = Math.hypot(C[0] - A[0], C[1] - A[1]),
          w = mix(A[2], C[2], u) + rnd() * 7 - 3,
          x = mix(A[0], C[0], u) - ((C[1] - A[1]) / L) * w * e,
          z = -(mix(A[1], C[1], u) + ((C[0] - A[0]) / L) * w * e);
        if (x < B.x0 || x > B.x1 || z < B.z0 || z > B.z1) continue;
        const c = sd(x, z);
        if (c.r < -4 || c.r > (def.gorge ? -0.5 : 3) || c.f < 3 || c.g < 4) continue;
        const s = (0.35 + rnd() * rnd() * 2) * (def.gorge ? 1.7 : 1) * (c.t < 10 ? 0.25 : 1); // only pebbles beside a tee
        Q.setFromAxisAngle(Y, rnd() * 6);
        M.compose(new THREE.Vector3(x, H(x, z) + 0.05, z), Q, new THREE.Vector3(s, s, s));
        m.setMatrixAt(c_++, M);
      }
      m.count = c_;
      m.frustumCulled = false;
      G.add(m);
    }
    const box = (w, h, d, x, y, z, col, rot = 0, o = {}) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        o.glow ? new THREE.MeshBasicMaterial({ color: col, opacity: 0 }) : lit({ color: col, shininess: 0, opacity: 0 }),
      );
      m.position.set(x, y, z);
      m.rotation.y = rot;
      G.add(m);
      return m;
    };
    if (def.walks)
      for (const P of def.walks) {
        for (let i = 0; i < P.length - 1; i++) {
          const a = P[i],
            b = P[i + 1],
            L = Math.hypot(b[0] - a[0], b[1] - a[1]),
            r = Math.atan2(b[0] - a[0], b[1] - a[1]);
          for (let q = 0; q < L; q += 0.62) {
            const x = mix(a[0], b[0], q / L),
              d = mix(a[1], b[1], q / L);
            let y = 0;
            if (deck(x, -d) == null) continue;
            y = (P.y || WL + 0.6) - 0.045;
            box((P.w || 1.15) * 2, 0.09, 0.52, x, y, -d, q % 1.24 < 0.62 ? 0x9a8168 : 0x84694f, -r);
            if (q % 3.1 < 0.62)
              for (const e of [0.05 - (P.w || 1.15), (P.w || 1.15) - 0.05])
                box(0.14, P.y ? 5 : 1.5, 0.14, x + Math.cos(r) * e, y - (P.y ? 2.5 : 0.66), -d + Math.sin(r) * e, 0x5c4634, -r);
          }
        }
      }
    if (def.lodge) {
      const [lx, ld] = def.lodge,
        y = 5.4,
        z = -ld,
        W_ = 0x7a4f33,
        D_ = 0x4b3426,
        S_ = 0x8b8580,
        RF = 0x37474a,
        GL = 0xffc95e;
      const gable = (w, h, d, x, yy, zz, rot, col) => {
        const sh = new THREE.Shape();
        sh.moveTo(-w / 2, 0);
        sh.lineTo(0, h);
        sh.lineTo(w / 2, 0);
        sh.closePath();
        const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false });
        g.translate(0, 0, -d / 2);
        const m = new THREE.Mesh(g, lit({ color: col, shininess: 0, opacity: 0 }));
        m.position.set(x, yy, zz);
        m.rotation.y = rot;
        G.add(m);
      };
      box(38, 1.3, 15, lx, y + 0.4, z, S_);
      box(34, 6, 11, lx, y + 4, z, W_);
      for (let i = 0; i < 5; i++) box(34.2, 0.14, 11.2, lx, y + 1.9 + i * 1.15, z, D_);
      gable(14.5, 6.2, 37, lx, y + 7, z, Math.PI / 2, RF);
      box(11, 8.6, 14, lx - 1, y + 5.2, z + 2.4, W_);
      gable(14.4, 6.6, 17, lx - 1, y + 9.4, z + 2.4, 0, RF);
      gable(11.4, 5.2, 0.2, lx - 1, y + 9.5, z + 11.0, 0, W_);
      for (const e of [-3.1, 0, 3.1]) {
        box(2.5, 4.2, 0.2, lx - 1 + e, y + 4, z + 9.5, GL, 0, { glow: 1 });
        box(2.5, 1.7, 0.2, lx - 1 + e, y + 7.6, z + 9.5, GL, 0, { glow: 1 });
      }
      box(1.7, 2, 0.2, lx - 1, y + 11, z + 11.15, GL, 0, { glow: 1 });
      for (const e of [-14.5, -10.5, 8.6, 12, 15]) box(2, 2.6, 0.2, lx + e, y + 4.6, z + 5.6, GL, 0, { glow: 1 });
      for (const e of [-13, -4, 11]) {
        box(1.8, 2.2, 2.6, lx + e, y + 10.3, z + 3.6, W_);
        box(1.3, 1.4, 0.2, lx + e, y + 10.4, z + 5, GL, 0, { glow: 1 });
      }
      box(3, 14, 3, lx + 13, y + 8, z - 1, S_);
      box(3.6, 0.7, 3.6, lx + 13, y + 15, z - 1, D_);
      box(38, 0.4, 5, lx, y + 1.2, z + 9.4, 0x8f6b4a);
      for (let i = -9; i <= 9; i++) box(0.25, 1.5, 0.25, lx + i * 2, y + 2, z + 11.6, D_);
      box(38, 0.2, 0.25, lx, y + 2.7, z + 11.6, D_);
      // lanterns down to the green
      const lp = [];
      for (const e of [-1, 1])
        for (let i = 0; i < 5; i++) {
          const x = lx + e * (15 + i * 2.2),
            d = ld - 16 - i * 7.5,
            h = H(x, -d);
          box(0.16, 1.7, 0.16, x, h + 0.8, -d, D_);
          box(0.42, 0.5, 0.42, x, h + 1.8, -d, GL, 0, { glow: 1 });
          lp.push(x, h + 1.8, -d);
        }
      for (const e of [-3, 0, 3]) lp.push(lx - 1 + e, y + 4.6, z + 10.2);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
      const m = new THREE.Points(g, glowM);
      m.renderOrder = 3;
      m.frustumCulled = false;
      G.add(m);
    }
    const rockP = [],
      sol = [];
    if (def.real) YL.build({ def, G, H, box, lit, rockG, rockM, solids: sol, rockP });
    if (def.snow) FR.build({ def, G, H, box, lit, glowM, U, solids: sol, rockP });
    if (def.farm)
      HV.build({
        def: {
          ...def,
          keep: (x, d) => {
            const c = sd(x, -d);
            return c.f < 2 || c.g < 4 || c.b < 1 || c.t < 5 || c.r < 5;
          },
        },
        G,
        H,
        WL,
        box,
        lit,
        glowM,
        rnd,
        solids: sol,
        rockP,
      });
    yield;
    for (const a of def.arch || []) rockP.push(...arch(a, G));
    if (def.pueblo) {
      const [lx, ld] = def.pueblo,
        y = 5.6,
        z = -ld,
        A = [0xb9835e, 0xc7926a, 0xa87452],
        D_ = 0x4b3426,
        GL = 0xffc95e,
        lp = [];
      for (const [x, yy, w, h, d, zz, k] of [
        [0, 0, 42, 7, 14, 0, 0],
        [-9, 7, 20, 6, 11, -1, 1],
        [12, 7, 12, 5, 10, -1, 2],
        [-12, 13, 10, 5, 8, -1.5, 0],
        [-24, 0, 8, 5, 10, 1, 1],
        [25, 0, 8, 4.4, 9, 1.5, 2],
      ]) {
        box(w, h + 0.6, d, lx + x, y + yy + h / 2, z + zz, A[k]);
        box(w + 0.7, 0.7, d + 0.7, lx + x, y + yy + h + 0.1, z + zz, 0x9a6a4a);
        for (let q = -w / 2 + 1.4; q < w / 2 - 1; q += 2.6)
          box(0.42, 0.42, 1.3, lx + x + q, y + yy + h - 1.1, z + zz + d / 2 + 0.5, D_);
        for (let q = -w / 2 + 2.6, i = 0; q < w / 2 - 2; q += 4.6, i++) {
          const t = i % 3 == 1 && yy == 0;
          box(t ? 2 : 1.5, t ? 3.6 : 1.7, 0.2, lx + x + q, y + yy + (t ? 1.9 : h * 0.5), z + zz + d / 2 + 0.06, GL, 0, {
            glow: 1,
          });
          if (i % 2) lp.push(lx + x + q, y + yy + h * 0.5, z + zz + d / 2 + 0.8);
        }
      }
      for (const [x, yy, zz] of [
        [-4, 0, 7.6],
        [4, 7, 5.2],
      ])
        for (const e of [-0.7, 0.7]) {
          const m = box(0.22, 8.6, 0.22, lx + x + e, y + yy + 4, z + zz + 0.4, 0x7a5638);
          m.rotation.x = -0.16;
          if (e > 0)
            for (let i = 0; i < 8; i++) box(1.5, 0.16, 0.16, lx + x, y + yy + 0.8 + i, z + zz + 1.0 - i * 0.16, 0x7a5638);
        }
      // paper lanterns down both sides of the walk to the green, and a fire
      for (const e of [-1, 1])
        for (let i = 0; i < 7; i++) {
          const x = lx + e * (17 + i * 1.4),
            d = ld - 15 - i * 6.6,
            h = H(x, -d);
          box(0.62, 0.72, 0.62, x, h + 0.36, -d, 0xffd889, 0, { glow: 1 });
          lp.push(x, h + 0.6, -d);
        }
      const fx = lx + 24,
        fd = ld - 19,
        fh = H(fx, -fd);
      for (let i = 0; i < 4; i++) box(0.3, 0.3, 2.1, fx, fh + 0.3, -fd, D_, i * 0.8);
      for (const [w, h, c] of [
        [1, 1.2, 0xff7a2a],
        [0.6, 1.9, 0xffc04a],
      ])
        box(w, h, w, fx, fh + h / 2 + 0.2, -fd, c, 0.7, { glow: 1 });
      for (let i = 0; i < 3; i++) lp.push(fx, fh + 1 + i * 0.3, -fd);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
      const m = new THREE.Points(g, glowM);
      m.renderOrder = 3;
      m.frustumCulled = false;
      G.add(m);
    }
    // cut-log tee markers with painted ends
    for (const [k, col] of [
      ['white', 0xf4f4ee],
      ['blue', 0x2b62c4],
      ['black', 0x15171a],
    ])
      for (const s of [-3, 3]) {
        const T = TEES[k],
          m = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.42, 14).rotateX(Math.PI / 2), [
            lit({ color: 0x6b4a2e }),
            lit({ color: col }),
            lit({ color: col }),
          ]);
        // a flipped hole plays the other way, and its tees sit close, so they stand wider
        const X = T[0] + s * (def.flip == null ? 0.8 : 1.25),
          Z = -T[1] - (def.flip == null ? 1.6 : -1.6);
        if (def.stacks && def.flip == 7) continue; // no room up there
        m.position.set(X, hAt(X, Z) + 0.08, Z);
        m.rotation.y = 0.12 * s;
        G.add(m);
      }
    if (def.fall) {
      const f = def.fall,
        R = 40,
        C = 8,
        p = [],
        u = [],
        ix = [];
      let run = 0,
        py = null;
      for (let j = 0; j <= R; j++) {
        const d = mix(f.d0, f.d1, j / R);
        let y = 0;
        for (let i = 0; i <= C; i++) y = Math.max(y || -99, H(f.x + (i / C - 0.5) * f.w * 0.7, -d));
        for (const q of [-3, -1.5, 1.5, 3]) y = Math.max(y, H(f.x, -d + q) - 1.2);
        y = Math.max(WL + 0.1, y) + 0.9;
        if (py != null) {
          y = Math.min(y, py);
          run += Math.hypot(py - y, (f.d0 - f.d1) / R);
        }
        py = y;
        for (let i = 0; i <= C; i++) {
          const e = i / C - 0.5;
          p.push(f.x + e * f.w * (1 + (0.25 * j) / R), y - Math.abs(e) * 0.5, -d);
          u.push(i / C, run);
          if (i < C && j < R) {
            const a = j * (C + 1) + i;
            ix.push(a, a + C + 1, a + 1, a + 1, a + C + 1, a + C + 2);
          }
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
      g.setIndex(ix);
      const m = new THREE.Mesh(g, fallM);
      m.renderOrder = 2;
      G.add(m);
      const mp = [],
        mk = [];
      for (let i = 0; i < 46; i++) {
        mp.push(f.x + (rnd() - 0.5) * f.w * 1.7, WL + rnd() * 3, -(f.d1 - 1 - rnd() * 7));
        mk.push(rnd());
      }
      const q = new THREE.BufferGeometry();
      q.setAttribute('position', new THREE.Float32BufferAttribute(mp, 3));
      q.setAttribute('k', new THREE.Float32BufferAttribute(mk, 1));
      const mm = new THREE.Points(q, mistM);
      mm.renderOrder = 3;
      mm.frustumCulled = false;
      G.add(mm);
    }
    yield;
    bake(G);
    yield;
    G.visible = false;
    scene.add(G);
    let way = null;
    if (def.real) {
      way = new THREE.CanvasTexture(YL.ways(def, sw, sh));
      way.flipY = false;
      way.anisotropy = 4;
    }
    return { way, G, rockP, solids: sol, HG, NX, NZ, sw, sh, trees, cells, sdf };
  }
  let shK = ''; // which shadows are painted
  const near_ = [];
  // the next hole is painted in small pieces while you read the scorecard. Each piece borrows the hole's own numbers, then puts yours back
  const ctx = () => ({ def, FW, GREEN, BK, TEES, PINS, B, WL, NX, NZ, HG, sw, sh, trees, cells, rs }),
    ctxIn = c => {
      ({ def, FW, GREEN, BK, TEES, PINS, B, WL, NX, NZ, HG, sw, sh, trees, cells, rs } = c);
    };
  let job = null;
  const run = g => {
    let r = g.next();
    while (!r.done) r = g.next();
    return r.value;
  };
  // Hard builds its own copy of a long hole. id is the hole, plus 1000 for that copy
  const idOf = n => (typeof wantHard == 'function' && wantHard() && HOLES[n] && HOLES[n].par > 3 ? n + 1000 : n),
    defOf = id => (id >= 1000 ? FL.hard(HOLES[id - 1000], poly) : HOLES[id]);
  let curId = -1;
  function prep(m) {
    if (m == null || !HOLES[m]) return;
    const n = idOf(m);
    if (n == curId || built[n] || (job && job.n == n)) return;
    const d = defOf(n);
    job = {
      n,
      g: build(m),
      c: { ...ctx(), def: d, FW: d.FW, GREEN: d.GREEN, BK: d.BK, TEES: d.TEES, PINS: d.PINS, B: d.B, WL: d.WL },
    };
  }
  function prepTick(ms) {
    if (!job) return;
    const me = ctx(),
      t = performance.now(),
      j = job;
    ctxIn(j.c);
    let r;
    try {
      do r = j.g.next();
      while (!r.done && performance.now() - t < ms);
    } finally {
      j.c = ctx();
      ctxIn(me);
    }
    if (r.done) {
      built[j.n] = r.value;
      keepN(j.n);
      job = null;
    }
  }
  function keepN(n) {
    const i = near_.indexOf(n);
    if (i >= 0) near_.splice(i, 1);
    near_.push(n);
    while (near_.length > 4) {
      const k = near_.findIndex(q => q != curId && q != n),
        o = near_.splice(k, 1)[0],
        q = built[o];
      delete built[o];
      scene.remove(q.G);
      q.G.traverse(m => {
        if (m.geometry) m.geometry.dispose();
      });
      for (const k in q) if (q[k] && q[k].isTexture) q[k].dispose();
    }
  }
  function load(m) {
    const n = idOf(m);
    if (curId == n) return;
    if (curId >= 0) built[curId].G.visible = false;
    def = defOf(n);
    ({ FW, GREEN, BK, TEES, PINS, B, WL } = def);
    if (job && job.n == n) {
      ctxIn(job.c);
      built[n] = run(job.g);
      job = null;
    }
    const b = built[n] || (built[n] = run(build(m)));
    cur = m;
    curId = n;
    keepN(n);
    ({ HG, NX, NZ, sw, sh, trees, cells, rockP: rockP_, solids } = b);
    b.G.visible = true;
    U.tSdf.value = b.sdf;
    U.uReal.value = def.real ? 1 : 0;
    U.tWay.value = b.way;
    U.uB.value.set(B.x0, B.z0, sw, sh);
    Object.values(TEES).forEach((t, i) => U.uTee.value[i].set(t[0], t[1]));
    U.uWL.value = WL;
    shK = '';
  }
  const pin = new THREE.Group();
  {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 2.5, 8), lit({ color: 0xf3f1e6 }));
    p.position.y = 1.25;
    const c = new THREE.Mesh(
      new THREE.CircleGeometry(0.075, 28),
      new THREE.MeshBasicMaterial({ color: 0x0b0f0b, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    );
    c.rotation.x = -Math.PI / 2;
    c.position.y = 0.012;
    const r = new THREE.Mesh(
      new THREE.RingGeometry(0.073, 0.084, 28),
      new THREE.MeshBasicMaterial({ color: 0xf5f5ee, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }),
    );
    r.rotation.x = -Math.PI / 2;
    r.position.y = 0.014;
    const fg = new THREE.PlaneGeometry(0.72, 0.46, 10, 3);
    fg.translate(0.37, 2.24, 0);
    const f = new THREE.Mesh(fg, lit({ color: 0xf0613a, side: THREE.DoubleSide, emissive: 0x3a1206 }));
    pin.add(p, c, r, f);
    pin.flag = f;
    pin.base = fg.attributes.position.array.slice();
    scene.add(pin);
  }
  function wave(t) {
    const a = pin.flag.geometry.attributes.position,
      b = pin.base;
    for (let i = 0; i < a.count; i++) {
      const x = b[i * 3];
      a.array[i * 3 + 2] = ((Math.sin(t * 6 - x * 8) * 0.09 + Math.sin(t * 3.7 - x * 5 + i) * 0.03) * x) / 0.72;
    }
    a.needsUpdate = true;
  }
  // ---- moods: every hole has its own light. 12 paints: two woodland, leaves, rough, two fairway, green, sand, lit rock, shaded rock, deep and light water
  const C3 = h => new THREE.Color(h),
    MOOD = [
      {
        n: 'Golden hour',
        el: 24,
        az: -62,
        sh: '#6468a4',
        li: '#ffe7bd',
        top: '#3d7ab8',
        hor: '#ffc582',
        fog: '#efc096',
        d: 0.00105,
        c: 0.42,
        k: 0.86,
        dr: '#f0a63a',
        mist: [0, 0],
        p: [
          '#1d4b41',
          '#4c6f36',
          '#b8652c',
          '#4a7834',
          '#62893f',
          '#7f9f4a',
          '#9ab75c',
          '#fbdda4',
          '#dba37a',
          '#64506f',
          '#165f7c',
          '#4aa6a8',
        ],
      },
      {
        n: 'Storm light',
        el: 31,
        az: 138,
        sh: '#56608e',
        li: '#fff0cc',
        top: '#34466a',
        hor: '#d9c4a4',
        fog: '#94a1b4',
        d: 0.00125,
        c: 0.86,
        k: 0.62,
        dr: '#dfe8ea',
        mist: [-3, 0.8],
        p: [
          '#163f3e',
          '#3a5f4a',
          '#93603a',
          '#416d43',
          '#5f8850',
          '#789c5a',
          '#90b06a',
          '#f0e2be',
          '#b9a698',
          '#4d4f63',
          '#1a5266',
          '#74b0b2',
        ],
      },
      {
        n: 'Morning mist',
        el: 28,
        az: -38,
        sh: '#4f7c8c',
        li: '#fff0c8',
        top: '#78b3c6',
        hor: '#f7efcb',
        fog: '#c6dfce',
        d: 0.0021,
        c: 0.3,
        k: 0.6,
        dr: '#fff3b0',
        mist: [0, 0],
        p: [
          '#123f39',
          '#326645',
          '#a0662e',
          '#336a40',
          '#4d7d45',
          '#688f50',
          '#88b05e',
          '#fbe9bb',
          '#b5a58c',
          '#4c5a62',
          '#1d676b',
          '#76c0b2',
        ],
      },
      {
        n: 'High autumn',
        el: 42,
        az: -118,
        sh: '#6a76ac',
        li: '#fff4dc',
        top: '#2f74c0',
        hor: '#d3e6ee',
        fog: '#c5d9e0',
        d: 0.0009,
        c: 0.36,
        k: 0.7,
        dr: '#f7bd3c',
        mist: [0, 0],
        pk: [-0.55, 0.17, 1, 0],
        p: [
          '#3b5a34',
          '#7a7a36',
          '#c9822c',
          '#55803a',
          '#6b9743',
          '#85ad4e',
          '#9cc262',
          '#f7e6bd',
          '#c9b39a',
          '#675f70',
          '#1b6484',
          '#58b2be',
        ],
      },
      {
        n: 'Alpine noon',
        el: 48,
        az: -112,
        sh: '#5f7bb8',
        li: '#fffaf0',
        top: '#2c6fc4',
        hor: '#cfe7f3',
        fog: '#bfdbe8',
        d: 0.0008,
        c: 0.42,
        k: 0.66,
        dr: '#ffffff',
        mist: [0, 0],
        pk: [0.03, 0.4, 0.92, 0],
        p: [
          '#1d4d47',
          '#3f7550',
          '#a07a48',
          '#3f7f4e',
          '#569650',
          '#6fae5c',
          '#8ac56e',
          '#f3ecd6',
          '#d4cfc6',
          '#69708a',
          '#0f6f92',
          '#4fc2c8',
        ],
      },
      {
        n: 'Sunrise',
        el: 15,
        az: -96,
        sh: '#6c74b0',
        li: '#ffdcae',
        top: '#4a86c4',
        hor: '#ffcfa4',
        fog: '#f0c8b0',
        d: 0.00095,
        c: 0.5,
        k: 0.7,
        dr: '#ffe2b8',
        mist: [16, 0.42],
        pk: [0.16, 0.34, 1.05, 0],
        p: [
          '#1e4a48',
          '#4a6f4a',
          '#a8683c',
          '#427246',
          '#5b8c4a',
          '#78a654',
          '#94bc62',
          '#fbdfb4',
          '#d8ad92',
          '#5f5a7c',
          '#1c6484',
          '#6fb6bc',
        ],
      },
      {
        n: 'Dusk fog',
        el: 17,
        az: 28,
        sh: '#8274a8',
        li: '#ffd9ae',
        top: '#46407c',
        hor: '#ff9f7c',
        fog: '#d08f98',
        d: 0.0023,
        c: 0.58,
        k: 0.42,
        dr: '#ffd98a',
        mist: [0, 0],
        pk: [-0.5, 0.16, 0.8, 1],
        p: [
          '#33443c',
          '#5f6238',
          '#9a5c36',
          '#5a7a45',
          '#7c9a50',
          '#9ab55e',
          '#b2c86e',
          '#f4cfa4',
          '#b89080',
          '#4e4260',
          '#3d3f72',
          '#d98f94',
        ],
      },
      {
        n: 'Sea wind',
        el: 36,
        az: -128,
        sh: '#5c7bac',
        li: '#fff6e0',
        top: '#3b86cc',
        hor: '#dcebee',
        fog: '#cadfe6',
        d: 0.00085,
        c: 0.62,
        k: 0.62,
        dr: '#ffffff',
        mist: [-20, 0.45],
        pk: [-0.9, 0.13, 0.45, 0],
        p: [
          '#2d4f42',
          '#66743f',
          '#a98448',
          '#4d7a40',
          '#649345',
          '#80ac52',
          '#9bc266',
          '#f6e7c4',
          '#b9a593',
          '#4a4c5c',
          '#0d5a80',
          '#3fa9b4',
        ],
      },
      {
        n: 'Lights on',
        el: 16,
        az: -46,
        sh: '#6f78b8',
        li: '#ffcf9e',
        top: '#27386e',
        hor: '#ff9a66',
        fog: '#b98a94',
        d: 0.0011,
        c: 0.46,
        k: 0.44,
        dr: '#ffcf73',
        mist: [0, 0],
        pk: [0.42, 0.24, 1, 1],
        p: [
          '#1b3c3e',
          '#425a3a',
          '#a4582e',
          '#487642',
          '#66924a',
          '#83ab58',
          '#9cc068',
          '#f3cc9a',
          '#b88c78',
          '#4a4264',
          '#2a3f70',
          '#d08a7c',
        ],
      },
    ];
  MOOD.push(...DS.MOOD, ...HV.MOOD, ...FR.MOOD);
  // the Flip Side is built from all of the above
  const FL = FLIP({ HOLES, MOOD, mix });
  HOLES.push(...FL.HOLES);
  MOOD.push(...FL.MOOD);
  // the home course, after the flips so every hole keeps its number
  const YL = YOSEMITE({ sm, mix, noi, hsh });
  HOLES.push(...YL.HOLES);
  MOOD.push(...YL.MOOD);
  function sky_(i) {
    U.uRed.value = def.dry ? 1 : 0;
    const k = MOOD[cur],
      e = (k.el * Math.PI) / 180,
      a = (k.az * Math.PI) / 180,
      wet = i == 4;
    U.uSun.value.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
    U.uPal.value = k.p.map(C3);
    U.uShd.value.set(k.sh);
    U.uLit.value.set(k.li).multiplyScalar(1.08);
    U.uTop.value.set(k.top);
    U.uHor.value.set(k.hor);
    U.uFogC.value.set(k.fog);
    U.uFogD.value = k.d * (wet ? 1.4 : 1);
    U.uCloud.value = wet ? 1 : k.c;
    U.uSunC.value.set(k.li).multiplyScalar(0.8);
    U.uAmb.value.set('#b9b6b4');
    U.uMist.value.set(...k.mist);
    U.uPk.value.set(...(k.pk || [0.3, 0.235, 1, 0]));
    U.uDisc.value.set(...(k.disc || [0.995, 0.9975]));
    U.uSea.value = def.sea || 0;
    U.uIce.value = def.ice || 0;
    U.uAur.value = k.aur || 0;
    flakeM.visible = !!def.flakes;
    flakeM.geometry.setDrawRange(0, Math.round((def.flakes || 0) * 700));
    U.uWet.value = wet ? 1 : 0;
    rain.visible = wet;
    driftM.uniforms.uDr.value.set(k.dr);
    birdM.uniforms.uBird.value.set((GREEN[0] + 20) * 0.6, def.sea ? 6 : WL < -9 ? 1 : cur % 36 == 5 ? 58 : 34, -GREEN[1] * 0.62);
    sun.color.set(k.li);
    sun.position.copy(U.uSun.value).multiplyScalar(50);
    amb.color.set('#dfe6ee');
    amb.intensity = 1.05;
    if (shK != cur + '_' + i) {
      shK = cur + '_' + i;
      shade(k.k);
    }
    return { n: wet ? 'Light rain' : k.n, rain: wet };
  }
  // ---- the paint pass: every patch of the picture takes the colour of its calmest neighbourhood, smeared along edges the way a brush follows a form.
  // The world writes alpha 0; the ball, club, flag and lines write 1 and stay crisp
  let rt = null,
    PX = 1;
  const qs = new THREE.Scene(),
    qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    qmOf = RINGS =>
      new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        defines: { RINGS },
        uniforms: { t: { value: null }, tN: U.tN, z: { value: new THREE.Vector2() }, px: { value: 1 } },
        vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: `varying vec2 u;uniform sampler2D t,tN;uniform vec2 z;uniform float px;
const vec3 lw=vec3(.3,.55,.15);float lm(vec2 o){return dot(texture2D(t,u+o).rgb,lw);}
void main(){vec2 e=px/z;vec4 o=texture2D(t,u);if(o.a>.9){gl_FragColor=vec4(o.rgb,1.);return;}
float l0=lm(vec2(-1.3,0.)*e),l1=lm(vec2(1.3,0.)*e),l2=lm(vec2(0.,-1.3)*e),l3=lm(vec2(0.,1.3)*e);vec2 g=vec2(l1-l0,l3-l2);float gl=length(g);vec2 T=normalize(mix(vec2(1.,.12),vec2(-g.y,g.x)/max(gl,1e-4)*sign(-g.y+1e-5),smoothstep(.006,.03,gl)));vec2 N=vec2(-T.y,T.x);
vec3 R[24];float C[24];for(int r=0;r<RINGS;r++){float q=float(r)*.80+.62;for(int i=0;i<8;i++){float a=(float(i)+.5*float(r))*.7854;vec4 s=texture2D(t,u+(T*cos(a)*1.35+N*sin(a)*.70)*q*e);R[r*8+i]=s.rgb;C[r*8+i]=1.-s.a;}}
vec3 c=vec3(0.);float W=0.;for(int i=0;i<8;i++){int a=i<7?i+1:0,b=i>0?i-1:7;vec3 m=o.rgb*(1.-o.a)*1.1,q=m*o.rgb;float n=(1.-o.a)*1.1+1e-4;
for(int r=0;r<RINGS;r++){float w0=C[r*8+i],w1=C[r*8+a]*.5,w2=C[r*8+b]*.5;vec3 A=R[r*8+i],B=R[r*8+a],D=R[r*8+b];m+=A*w0+B*w1+D*w2;q+=A*A*w0+B*B*w1+D*D*w2;n+=w0+w1+w2;}
m/=n;vec3 v=abs(q/n-m*m);float k=1./(pow(dot(v,vec3(1.))*900.,3.)+.02)*step(.3,n);c+=m*k;W+=k;}
c=W>0.?c/W:o.rgb;c=mix(c,o.rgb,.22);c*=1.+clamp((dot(o.rgb,lw)-(l0+l1+l2+l3)*.25)*2.2,-.16,.16);
// raised paint catches the light from the upper left; a hint of canvas underneath
float hd=clamp((l3-l2)-(l1-l0),-.12,.12);c*=1.+hd*.38*(1.-smoothstep(.05,.2,gl));float cv=texture2D(tN,u*z/px/330.).r*.6+texture2D(tN,u*z/px/150.).g*.4-.5;c*=1.+cv*.045;c=mix(vec3(dot(c,lw)),c,1.10);
vec2 d=u-.5;c*=1.-dot(d,d)*.22;gl_FragColor=vec4(mix(c,o.rgb,smoothstep(.2,.85,o.a)),1.);}`,
      });
  let qm = qmOf(2);
  const QM = [qm, qmOf(1)];
  QM[1].uniforms = qm.uniforms;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), qm);
  qs.add(quad);
  const vz = new THREE.Vector2();
  // clip: only the top part of the screen is on show, so only that part is drawn
  function paint(rd, cam, clip = 1) {
    if (!rd.capabilities.isWebGL2) {
      rd.setRenderTarget(null);
      rd.render(scene, cam);
      return;
    }
    rd.getDrawingBufferSize(vz);
    if (!rt || rt.width != vz.x || rt.height != vz.y) {
      rt && rt.dispose();
      rt = rd.capabilities.isWebGL2
        ? new THREE.WebGLMultisampleRenderTarget(vz.x, vz.y, { stencilBuffer: true })
        : new THREE.WebGLRenderTarget(vz.x, vz.y, { stencilBuffer: true });
      qm.uniforms.z.value.copy(vz);
      qm.uniforms.px.value = rd.getPixelRatio();
    }
    const cy = Math.floor(vz.y * (1 - clip));
    rt.scissorTest = clip < 1;
    rt.scissor.set(0, cy, vz.x, vz.y - cy);
    rd.setRenderTarget(rt);
    rd.render(scene, cam);
    rd.setRenderTarget(null);
    rd.setScissorTest(clip < 1);
    if (clip < 1) {
      const q = rd.getPixelRatio();
      rd.setScissor(0, cy / q, vz.x / q, (vz.y - cy) / q);
    }
    qm.uniforms.t.value = rt.texture;
    rd.render(qs, qc);
    rd.setScissorTest(false);
  }
  const lite = on => {
    quad.material = qm = QM[on ? 1 : 0];
  };
  // compile every shader in the scene, shown or not, so nothing has to be built in the middle of a swing
  let warmed = 0;
  function warm(rd, cam) {
    const n = scene.children.length + (def.dry ? 1000 : def.farm ? 2000 : def.snow ? 3000 : def.real ? 4000 : 0);
    if (warmed == n) return;
    warmed = n;
    rd.compile(scene, cam);
    const now = quad.material;
    for (const m of QM) {
      quad.material = m;
      rd.compile(qs, qc);
    }
    quad.material = now;
  }
  const sun = new THREE.DirectionalLight(0xffffff, 1),
    amb = new THREE.HemisphereLight(0xdfe9f0, 0x4a5a35, 0.6);
  scene.add(sun, sun.target, amb);
  // playing length along the fairway, from any tee
  function len(n, t) {
    const h = HOLES[n];
    let L = 0,
      p = h.TEES[t];
    for (const q of [...(h.par > 3 ? h.FW : []), h.GREEN]) {
      L += Math.hypot(q[0] - p[0], q[1] - p[1]);
      p = q;
    }
    return Math.round(L);
  }
  // one plant cut out of its sheet, for the trail map
  const spr = {};
  function sprite(id) {
    if (spr[id]) return spr[id];
    const k = id[0],
      i = +id.slice(1),
      a =
        k == 's'
          ? cact().uniforms.tA.value.image
          : k == 'h'
            ? farm().uniforms.tA.value.image
            : k == 'o'
              ? oak().uniforms.tA.value.image
              : k == 'w'
                ? snow().uniforms.tA.value.image
                : atlas,
      c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    c.getContext('2d').drawImage(a, (i % 4) * 512, ((i / 4) | 0) * 1024, 512, 1024, 0, 0, 128, 256);
    return (spr[id] = c.toDataURL());
  }
  return {
    warm,
    prep,
    prepTick,
    get job() {
      return job && job.n;
    },
    built,
    deck,
    sprite,
    paint,
    lite,
    MOOD,
    birds: birdM.uniforms.uBird.value,
    scene,
    U,
    HOLES,
    load,
    len,
    sd,
    H,
    hAt,
    grad,
    lie,
    ck,
    plant,
    pin,
    wave,
    setSky: sky_,
    sun,
    poly,
    sm,
    mix,
    lit,
    get n() {
      return cur;
    },
    get def() {
      return def;
    },
    get par() {
      return def.par;
    },
    get TEES() {
      return TEES;
    },
    get PINS() {
      return PINS;
    },
    get GREEN() {
      return GREEN;
    },
    get FW() {
      return FW;
    },
    wet,
    top: (x, z) => (def.real && !wet(x, z) ? hAt(x, z) : Math.max(WL, hAt(x, z))),
    get WL() {
      return WL;
    },
    get rocks() {
      return rockP_;
    },
    get solids() {
      return solids;
    },
    hitSolid: HV.hitSolid,
    cornHere,
    get trees() {
      return trees;
    },
    get cells() {
      return cells;
    },
    get B() {
      return B;
    },
  };
})();
