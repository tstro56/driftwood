// Driftwood: The frame loop, picture quality, and starting up.
'use strict';

// how fast the shot plays. The path never changes: the ball leaps off the face, then settles to a watchable speed
const LAUNCH = 1.9,
  FLIGHT = 1.5,
  ROLL = 1.15;
const pace = () =>
  (ball.st != 'air'
    ? ROLL
    : shot.b || shot.k == 'putter'
      ? FLIGHT
      : FLIGHT + LAUNCH * clamp(shot.want / 160, 0.15, 1) * Math.exp(-shot.t / 0.38)) * (fastForward !== false ? 2 : cupSlow());
function tick(dt, draw = true) {
  if (airTouch && fastForward === false && mode == 'fly' && airTouch.mv < 20 && performance.now() - airTouch.t > 190)
    fastForward = airTouch.id;
  if (hitStop > 0) {
    hitStop -= dt;
    dt *= 0.04;
  }
  clock += dt;
  if (aimHold && mode == 'aim') {
    aimHold.t += dt;
    if (aimHold.t > 0.24)
      nudgeAim(aimHold.dir, dt * (clubIdx == 10 ? Math.min(9, 2 + aimHold.t * 4) : Math.min(26, 5 + aimHold.t * 13)));
  }
  W.U.uT.value = clock;
  if (mode == 'swing' && swing) stepSwing(dt);
  else if (mode == 'fly' && swing) stepSwing(dt);
  if (mode == 'fly') {
    stepClock += dt * pace();
    while (stepClock > 1 / 240) {
      stepClock -= 1 / 240;
      if (mode != 'fly' || (ball.st != 'air' && ball.st != 'roll')) break;
      step(1 / 240);
    }
    const l = tracePath[tracePath.length - 1];
    if (
      (ball.st == 'air' || ball.st == 'roll') &&
      l &&
      l.distanceTo(ball.p) > Math.min(1.2, l.distanceTo(camera.position) * 0.05)
    )
      tracePath.push(ball.p.clone());
  }
  if (mode == 'replay') stepReplay(dt);
  if (ball && ball.st == 'in') stepDrop(dt);
  if (
    !draw ||
    mode == 'bag' ||
    mode == 'slots' ||
    mode == 'goals' ||
    mode == 'trail' ||
    mode == 'tour' ||
    mode == 'prog' ||
    mode == 'hub'
  )
    return;
  if (mode == 'home') {
    if (!homeFly || !homeFly.c || wiping) return;
    homeFly.t += dt;
    if (homeFly.t > homeFly.d - 1.1) $('still').style.opacity = 1;
    else if (!homeFly.shot && $('still').style.opacity != 0) $('still').style.opacity = 0;
    if (homeFly.t > homeFly.d) {
      homeFly.t = 0;
      snapCamera = true;
      $('still').style.opacity = 0;
    }
    hideShot();
    moveCamera(dt);
    W.wave(clock);
    W.paint(renderer, camera, Math.min(1, (artHeight + 6) / VH));
    // the opening view is kept as a picture, and the end of each lap fades back to it
    if (homeFly.shot && homeFly.t < 0.5) {
      homeFly.shot = 0;
      const w = Math.min(renderer.domElement.width, 900),
        c = document.createElement('canvas');
      c.width = w;
      c.height = Math.round((w * artHeight) / VW);
      c.getContext('2d').drawImage(
        renderer.domElement,
        0,
        0,
        renderer.domElement.width,
        (renderer.domElement.height * artHeight) / VH,
        0,
        0,
        c.width,
        c.height,
      );
      const n = homeFly;
      c.toBlob(
        b => {
          if (homeFly !== n || !b) return;
          URL.revokeObjectURL(homeDrift.u);
          const i = new Image();
          i.onload = () => {
            if (homeFly === n && $('still').style.opacity == 0) $('still').style.backgroundImage = `url(${homeDrift.u})`;
          };
          setTimeout(() => (i.src = homeDrift.u = URL.createObjectURL(b)), 700);
        },
        'image/jpeg',
        0.86,
      );
      $('still').style.opacity = 0;
    }
  }
  if (mode == 'pause') {
    AMBIENCE.set(true);
    WATERFALL.set();
    moveCamera(dt);
    W.wave(clock);
    hideShot();
    placeLabel('mP', hole.pin, 2);
    placeLabel('mB', ball.p, 1);
    // close to the flag the two names would sit on each other, and the distance is the one that matters
    {
      const a = $('mP').getBoundingClientRect(),
        b = $('mB').getBoundingClientRect();
      if (Math.abs(a.left + a.width / 2 - b.left - b.width / 2) < 56 && Math.abs(a.top - b.top) < 30) $('mB').style.opacity = 0;
    }
    $('mP').firstChild.textContent = `${Math.round(pinDist())} yds`;
    return W.paint(renderer, camera);
  }
  if (mode == 'fly' && shot.k != 'putter' && save.spun < 4 && !shot.spin && ball.st == 'air' && shot.t > 0.9 && shot.want > 18)
    tip('Swipe for spin: down bites, up runs');
  else if (mode == 'fly' && (ball.st != 'air' || shot.spin)) tip('');
  WATERFALL.set();
  AMBIENCE.set(true);
  if (sparkAge < 1) {
    sparkAge = Math.min(1, sparkAge + dt / 0.16 + (hitStop > 0 ? 0.02 : 0));
    sparkMesh.quaternion.copy(camera.quaternion);
    sparkMesh.scale.setScalar(sparkSize);
    sparkMesh.material.uniforms.q.value = sparkAge;
    sparkMesh.visible = sparkAge < 1;
  }
  moveCamera(mode == 'fly' && fastForward !== false ? dt * 1.8 : dt);
  stepBits(dt);
  tumble(dt);
  stepRipples(dt);
  stepParty(dt);
  $('ff').hidden = !(mode == 'fly' && fastForward !== false);
  W.wave(clock * (0.6 + hole.ws * 0.05));
  W.pin.rotation.z = pinShake > 0.0004 ? ((pinShake *= Math.exp(-dt * 3.4)), pinShake * Math.sin(clock * 46)) : 0;
  {
    const u = cupMat.uniforms;
    u.C.value.copy(hole.pin);
    u.C.value.y += 0.012;
    u.R.value = 0.075 * (hole.cupx || 1);
    if (ball.st == 'in' && dropIn) {
      u.b.value.set(dropIn.x, dropIn.y, dropIn.z);
      u.r.value = dropIn.r;
      u.K.value.set((BALLS[save.ball] || BALLS.white)[1]);
    } else u.b.value.set(0, -9, 0);
  }
  ballMesh.visible = ball.st != 'wet';
  ballMesh.position.copy(ball.p);
  const d = camera.position.distanceTo(ball.p),
    s = Math.max(1.35, (d * 0.0032) / BALL_R);
  ballMesh.scale.setScalar(s);
  if (mode == 'fly' && (ball.st == 'air' || ball.st == 'roll')) {
    const v = ball.v.length();
    if (v > 0.05)
      ballMesh.rotateOnWorldAxis(
        lookTo.set(ball.v.z, 0, -ball.v.x).normalize(),
        Math.min(0.55, (v * dt) / (BALL_R * (ball.st == 'air' ? 9 : 2.2))),
      );
  }
  if (whirl > 0) {
    whirl -= dt * 1.4;
    curl.visible = whirl > 0;
    curl.position.copy(ball.p);
    curl.quaternion.copy(camera.quaternion);
    curl.rotateZ(-clock * 16 * (shot && shot.spin && (shot.spin.x > 0 || shot.spin.y > 0) ? 1 : -1));
    curl.scale.setScalar(d * 0.035 * (1.6 - whirl * 0.6));
    curlMat.opacity = clamp(whirl * 1.6, 0, 1);
  } else curl.visible = false;
  if (s > 1.4 && ball.st != 'in') ballMesh.position.y += BALL_R * (s - 1) * 0.6;
  const g = W.hAt(ball.p.x, ball.p.z),
    h = ball.p.y - g,
    so = 0.05 * Math.max(1, s * 0.72) * (1 + Math.min(3, h * 0.05));
  ballShadow.visible = ball.st != 'wet' && ball.st != 'in' && !W.wet(ball.p.x, ball.p.z);
  ballShadow.scale.set(so, so, so);
  ballShadow.position.set(ball.p.x, g + 0.012, ball.p.z);
  ballShadow.material.opacity = 0.42 / (1 + h * 0.04);
  if (tumblers[1].t <= 0 || mode == 'aim' || mode == 'swing') {
    tumblers[1].t = 0;
    teePeg.rotation.set(0, 0, 0);
    teePeg.visible = ball.lie == 'tee' && (mode == 'aim' || mode == 'swing');
    teePeg.position.set(ball.p.x, ball.p.y - BALL_R * 1.35 - 0.036, ball.p.z);
  }
  landGlow.visible = mode == 'aim' && clubIdx != 10;
  $('aL').hidden = $('aR').hidden = mode != 'aim';
  const on = mode == 'aim' || mode == 'swing' || (mode == 'fly' && swing && shot && (shot.held ? !shot.cut : shot.t < 0.8));
  rig.visible = on;
  bagGroup.visible = (ball.lie == 'tee' && !overhead) || (mode == 'fly' && shot.lie == 'tee' && !shot.cut);
  if (on) {
    const o = mode == 'fly' ? shot.from : ball.p,
      q = swing ? swing.s : 0,
      pt = clubIdx == 10;
    const bk = clubIdx < 2 ? 0.1 : clubIdx < 10 ? 0.05 : 0,
      lx = clubIdx < 10 ? -0.055 : 0,
      cs = Math.cos(aim),
      sn = Math.sin(aim);
    rig.position.set(o.x - sn * bk + cs * lx, o.y + (clubIdx < 2 ? -0.012 : 0.012), o.z + cs * bk + sn * lx);
    rig.rotation.y = -aim;
    const aa = armAngle(q, pt);
    arm.quaternion.setFromAxisAngle(AX, aa + 0.03 + (swing ? 0 : Math.sin(clock * 1.7) * 0.006));
    hinge(
      swing ? clamp(clubAngle(swing.h, pt) - aa, -2.4, 2.1) : 0,
      swing && !pt ? clamp(-swing.hv * 0.012 * flexOf(clubNow().k).b, -0.3, 0.3) : 0,
    );
    const lx2 = swing
      ? clamp(swing.l, -0.9, 0.9) * 0.45 * Math.min(1, Math.abs(swing.s) * 2.2) +
        (pt ? 0 : swing.h > 0 ? 0.5 * sm(0.08, 0.6, swing.h) : 0.3 * sm(0.1, 0.8, -swing.h))
      : 0;
    if (swing && !pt)
      arm.quaternion.premultiply(
        quatTmp.setFromAxisAngle(Z_AXIS, swing.h > 0 ? -0.4 * sm(0.3, 1, swing.h) : -0.3 * sm(0.2, 1, -swing.h)),
      );
    fan.visible = mode == 'swing' && !swing.ease && !pt;
    fan.position.copy(ball.p);
    fan.position.y += 0.03;
    fan.rotation.y = -aim;
    fan.material.opacity = mix(fan.material.opacity, 0.62, 0.12);
    if (!fan.visible) fan.material.opacity = 0;
    rig.position.x += cs * lx2;
    rig.position.z += sn * lx2;
    drawStreak(!!swing && !pt);
  } else {
    drawStreak(false);
    fan.visible = false;
  }
  const near = clubIdx == 10 || (clubIdx > 7 && pinDist() < 32),
    gr =
      (near && (mode == 'aim' || mode == 'swing')) || (mode == 'fly' && shot && (shot.k == 'putter' || (near && shot.want < 40)));
  gridFade = mix(gridFade, gr ? 1 : 0, 1 - Math.exp(-dt * 6));
  W.U.uGrid.value = gridFade;
  beads.visible = gridFade > 0.4;
  if (beads.visible) moveDots(dt);
  const pu = clubIdx == 10 && mode == 'swing' && swing && swing.put && swing.on;
  aimMesh.visible = (clubIdx == 10 && mode == 'aim') || !!pu;
  aimEnd.visible = !!pu;
  if (aimMesh.visible) aimLine(pu ? Math.max(0.15, puttRoll(swing.s) * lieFactors()[0]) : pinDist(), pu);
  drawTrace();
  if (W.def.swirl && (mode == 'aim' || mode == 'swing') && (windTick = (windTick + 1) % 5) == 0) drawWind();
  {
    const f = mode == 'fly' && shot.k != 'putter' && shot.t > 0.35 && ball.st != 'wet';
    if ($('fly').hidden == f) $('fly').hidden = !f;
    if (f) {
      const c = $('fly').children;
      c[0].firstChild.textContent = Math.round(shot.sp * 2.0455);
      c[1].firstChild.textContent = Math.max(0, Math.round((ball.p.y - shot.from.y) * 3));
      c[2].firstChild.textContent = Math.round(Math.hypot(ball.p.x - shot.from.x, ball.p.z - shot.from.z));
    }
  }
  if (!$('hud').hidden) {
    placeLabel('pinL', hole.pin, 2.75);
    $('pinL').firstChild.textContent = clubIdx == 10 ? `${Math.round(pinDist() * 3)} ft` : Math.round(pinDist());
    if (mode == 'aim') {
      placeLabel('zoneL', landPos, 0);
      // the flag's number gives way when the two would print on top of each other
      const a = $('pinL').getBoundingClientRect(),
        b = $('zoneL').getBoundingClientRect();
      if (a.right > b.left && a.left < b.right && a.bottom > b.top + 4 && a.top < b.bottom - 4) $('pinL').style.opacity = 0;
    } else if (pu) {
      $('zoneL').hidden = false;
      $('zoneL').firstChild.textContent = `${Math.round(puttRoll(swing.s) * 3)} ft`;
      placeLabel('zoneL', aimTip, 0);
    } else $('zoneL').hidden = true;
    placeCarries();
    const m = $('meter'),
      u = mode == 'swing' && swing && !swing.hit && !swing.ease && !swing.put;
    m.style.opacity = u ? 1 : 0;
    if (u) {
      const top_ = wildSwing() ? 1.28 : 1.1,
        v = clamp(swing.h, 0, top_),
        t = m.children[2],
        y = planShot().y * lieFactors()[0] * (clubIdx == 10 ? v * v : v > 1.03 && wildSwing() ? 1.03 + (v - 1.03) * 0.42 : v);
      m.children[0].style.width = (v / top_) * 100 + '%';
      m.children[1].style.left = 100 / top_ + '%'; // the line for a full swing
      m.children[0].style.backgroundColor = v > 1.06 ? '#d5432a' : v > 0.97 ? '#ffd76a' : '#fff8e2';
      t.style.left = clamp((v / top_) * 100, 9, 91) + '%';
      t.textContent = clubIdx == 10 ? `${Math.round(y * 3)} ft` : `${Math.round(y)}`;
    }
  }
  W.paint(renderer, camera);
}
let lastFrame = 0,
  avgFrame = 0.016,
  frameCount = 0,
  qualityIdx = 0,
  avgBefore = 0,
  qualityLocked = false;
const QUALITY = [
  [maxRatio, 0],
  [1.9, 0],
  [1.6, 0],
  [1.6, 1],
  [1.3, 1],
  [1.05, 1],
].filter((q, i) => !i || q[0] < maxRatio || q[1]);
const setQuality = i => {
  qualityIdx = i;
  pixelRatio = Math.min(maxRatio, QUALITY[i][0]);
  W.lite(!!QUALITY[i][1]);
  fitScreen();
  frameCount = 0;
  try {
    localStorage.setItem('dwtest1q', JSON.stringify([i, Date.now()]));
  } catch (e) {}
};
{
  try {
    const [i, at] = JSON.parse(localStorage.getItem('dwtest1q')) || [];
    if (i > 0 && i < QUALITY.length && Date.now() - at < 6048e5) setQuality(i);
  } catch (e) {}
}
function loop(t) {
  requestAnimationFrame(loop);
  if (window.__stop) return;
  const raw = (t - lastFrame) / 1000,
    dt = Math.min(0.05, raw || 0.016);
  lastFrame = t;
  tick(dt);
  if (['done', 'end', 'replay'].includes(mode)) W.prepTick(mode == 'end' ? 6 : 3);
  if (raw < 0.2 && !document.hidden) {
    avgFrame += (raw - avgFrame) * 0.04;
    frameCount++;
  }
  // a phone in low power mode draws 30 frames however light the work is, so a step that bought nothing is taken back
  if (frameCount > 110 && !qualityLocked && !wiping && mode != 'home') {
    if (avgBefore) {
      if (avgFrame > avgBefore * 0.88) {
        qualityLocked = true;
        setQuality(qualityIdx - 1);
      }
      avgBefore = 0;
    }
    if (!qualityLocked && avgFrame > 0.019 && qualityIdx < QUALITY.length - 1) {
      avgBefore = avgFrame;
      setQuality(qualityIdx + 1);
    }
  }
  if (
    mode != 'fly' &&
    mode != 'home' &&
    weather &&
    !weather.rain &&
    mode != 'pause' &&
    Math.random() < dt * (W.def.real ? 0.075 : 0.24) &&
    audio &&
    audio.state == 'running'
  )
    SND.bird(
      [0, 1, 2, 0, 2, 1, 2, 1, 2, 3, 3, 3, 3, 0, 3, 3, 3, 4, 0, 1, 2, 0, 1, 2, 4, 4, 4, 0, 1, 1, 0, 2, 1, 0, 1, 4][
        W.def.flip ?? W.n
      ] ??
        W.def.bird ??
        0,
    );
}

// ===== start, or pick a hole back up after a page update =====
const startGame = d => {
  if (d && d.on && d.b && d.H) restoreRound(d);
  else {
    W.load(LOOPS[save.pick] ? LOOPS[save.pick].h[0] : +save.pick);
    newHole();
    homeScreen();
  }
  applyLooks();
  W.warm(renderer, camera);
  $('load').hidden = true;
  requestAnimationFrame(loop);
  connectCloud();
};
const hotReload = window.claude?.hot;
hotReload?.snapshot?.(() =>
  hole && ball && !eventKind() && ['aim', 'swing', 'rest', 'fly', 'pause'].includes(mode) ? { on: true, ...captureRound() } : {},
);
if (hotReload?.ready) hotReload.ready(startGame);
else startGame(hotReload?.data);
if (!openLink()) window.dwApp?.guide?.();
setTimeout(welcome, 900);
window.oxbow = {
  equip,
  openBag,
  set bagSlot(v) {
    bagSlot = v;
  },
  set bagLine(v) {
    bagSeek = v;
  },
  set shopPart(v) {
    shopPart = v;
  },
  startEvent,
  fieldFor,
  boardAt,
  raceFor,
  tourScreen,
  eventCard,
  levelUp,
  sparkAt,
  replay,
  get rp() {
    return replayNow;
  },
  mull: mulligan,
  canMu: canMulligan,
  muN: mulligansLeft,
  resumeCh: resumeChallenge,
  coach,
  carries: findCarries,
  get cry() {
    return carryMarks;
  },
  get aer() {
    return overhead;
  },
  set aer(v) {
    overhead = v;
    hud();
  },
  settle: finishFlight,
  ORD: TRAIL_ORDER,
  spare,
  statT: statText,
  KIND,
  sleeve,
  ballQ: ballPicker,
  teeOff,
  bkOf: ballKind,
  splash,
  thud,
  impact,
  get dr() {
    return dropIn;
  },
  get zm() {
    return zoomIn;
  },
  hole_() {
    holed();
  },
  startCh: startChallenge,
  chCard: challengeCard,
  trailP: trailScreen,
  bag: bagScreen,
  wear,
  chEnd: challengeEnd,
  CHS: CHALLENGES,
  FLEX,
  bagG: bagGroup,
  starsN: starTotal,
  get HP() {
    return hoop;
  },
  set bagT(v) {
    bagT = v;
  },
  set who(v) {
    shopClub = v;
  },
  party_(l) {
    mode = 'done';
    swing = null;
    ball.st = 'in';
    ball.p.copy(hole.pin);
    snapCamera = true;
    tick(0.03);
    cheer(l, ['', 'Birdie', 'Eagle', 'Hole in one!'][l], ['', '8 ft putt', 'Holed from 124 yds', 'Holed from 128 yds'][l]);
    for (let i = 0; i < 45; i++) tick(0.03, true);
  },
  daily: startDaily,
  plan_: dailyPlan,
  GOALS,
  BALLS,
  TRAILS,
  LOOPS,
  cheer,
  feat,
  goalsP: goalsScreen,
  dress: applyLooks,
  goals_: checkGoals,
  get lv() {
    return [pixelRatio, qualityIdx, qualityLocked];
  },
  spin: addSpin,
  tee: teeHole,
  round: startRound,
  done: showResult,
  pause,
  unpause,
  resume: resumeRound,
  intro,
  cap: captureRound,
  get fp() {
    return flyover;
  },
  get T() {
    return clock;
  },
  get RD() {
    return round;
  },
  set RD(v) {
    round = v;
  },
  rig,
  rd: renderer,
  get S() {
    return save;
  },
  get H() {
    return hole;
  },
  get bl() {
    return ball;
  },
  get shot() {
    return shot;
  },
  get mode() {
    return mode;
  },
  get sw() {
    return swing;
  },
  get aim() {
    return aim;
  },
  set aim(v) {
    aim = v;
    hud();
  },
  get ci() {
    return clubIdx;
  },
  set ci(v) {
    clubIdx = v;
    hud();
  },
  tick,
  setup,
  newHole,
  home: homeScreen,
  roll: rollPrize,
  CL: CLUB_LIST,
  cam: camera,
  W,
  wind: windVec,
  COST,
  snap() {
    snapCamera = true;
  },
};
