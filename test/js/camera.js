// Driftwood: Where the camera stands in every mode.
'use strict';

// ===== camera =====
const camTo = new V3(),
  lookTo = new V3(),
  proj = new V3();
let gridFade = 0,
  zoomIn = 0;
// is there a wall between the ball and a camera b yards behind it?
function wallBehind(b, h, sx, sz) {
  if (!W.solids.length) return false;
  for (let t = 0.8; t <= b + 0.6; t += 0.4)
    if (W.hitSolid(W.solids, ball.p.x - sx * t, ball.p.y + h * Math.min(1, t / b), ball.p.z - sz * t)) return true;
  return false;
}
function moveCamera(dt) {
  let k = 1 - Math.exp(-dt * 7);
  if (mode != 'fly') zoomIn = 0;
  const sx = Math.sin(aim),
    sz = -Math.cos(aim);
  if (mapOff && mode != 'home' && mode != 'pause') {
    mapOff = 0;
    camera.clearViewOffset();
  }
  if (mode == 'home') {
    // an even pace, easing away from the tee and settling at the green
    const u = homeFly.t / homeFly.d;
    flyAt(homeFly.c, 0.5 * u + 0.5 * u * u * (3 - 2 * u), camTo, lookTo);
    camPos.copy(camTo);
    camLook.copy(lookTo);
    // the picture area is a window onto a taller screen: this is its own lens, and what we look at sits just below its middle
    mapOff = artHeight * 0.59 - VH / 2;
    fov = 2 * Math.atan((Math.tan(VW > VH ? 0.38 : 0.5) * VH) / artHeight) * 57.3;
    if (VW > VH) fov /= 0.8;
  } else if (mode == 'replay') {
    camTo.copy(replayNow.c);
    lookTo.copy(replayNow.T);
    {
      const q = ball.p.distanceTo(camTo),
        e =
          replayNow.t > replayNow.te && replayNow.ring
            ? sm(0, 0.45, replayNow.t - replayNow.te)
            : replayNow.ring
              ? 0.25
              : 0.5 * sm(4, 30, q);
      proj.copy(ball.p).sub(camTo).normalize().multiplyScalar(camTo.distanceTo(replayNow.T)).add(camTo);
      lookTo.lerp(proj, e);
    }
    lookTo.y += replayNow.ring ? 0 : 0.35;
    camPos.copy(camTo);
    camLook.copy(lookTo);
    fov = replayNow.ring ? 62 : mix(56, 42, sm(24, 3, ball.p.distanceTo(replayNow.T)));
  } else if (mode == 'pause') {
    camTo.copy(mapPos);
    lookTo.copy(mapLook);
    snapCamera = true;
  } else if (mode == 'intro') {
    flyover.t += dt;
    const st_ = lessMotion.matches,
      u = Math.min(1, flyover.t / (st_ ? 2.2 : flyover.d)),
      e = st_ ? 0.12 : u * u * (3 - 2 * u) * 0.5 + u * 0.5;
    flyAt(flyover.c, e, camTo, lookTo);
    camPos.copy(camTo);
    camLook.copy(lookTo);
    fov = VW > VH ? 58 : 62;
    if (u >= 1 && !wiping) teeUp();
  } else if (mode == 'aim' || mode == 'swing') {
    const pt = clubIdx == 10;
    if (overhead) {
      const d = pt ? pinDist() : Math.hypot(landPos.x - ball.p.x, landPos.z - ball.p.z),
        up_ = pt ? d * 0.75 + 4 : clamp(d * 0.24, 12, 50),
        bk = pt ? d * 0.45 + 2.5 : up_ * 1.45;
      if (pt) lookTo.set((ball.p.x + hole.pin.x) / 2, hole.pin.y, (ball.p.z + hole.pin.z) / 2);
      else {
        lookTo.copy(landPos);
        lookTo.x += sx * up_ * 0.42;
        lookTo.z += sz * up_ * 0.42;
      }
      camTo.set(lookTo.x - sx * bk, lookTo.y + up_, lookTo.z - sz * bk);
      k = 1 - Math.exp(-dt * 4.2);
      fov = mix(fov, 54, k);
    } else {
      const b = pt ? 3.3 : 6.35,
        h = pt ? 2.0 + Math.min(1, pinDist() * 0.07) : 2.62,
        r = pt ? 0.04 : 0.1;
      let bf = b,
        hf_ = h;
      if (!pt)
        while (
          bf > 2.6 &&
          (W.hAt(ball.p.x - sx * bf - sz * r, ball.p.z - sz * bf + sx * r) > ball.p.y + hf_ - (bf < b ? 0.55 : 0.9) ||
            wallBehind(bf, hf_, sx, sz))
        ) {
          bf -= 0.25;
          hf_ = h * Math.max(0.5, bf / b);
        }
      camTo.set(ball.p.x - sx * bf - sz * r, 0, ball.p.z - sz * bf + sx * r);
      camTo.y = Math.max(ball.p.y + hf_, W.hAt(camTo.x, camTo.z) + (bf < b ? 0.55 : 0.9));
      lookTo.set(
        ball.p.x + sx * 10,
        ball.p.y - (pt ? 2.55 : -0.1) + (pt ? 0 : clamp(((landPos.y - ball.p.y) / Math.max(20, planShot().y)) * 9, -1.6, 1.6)),
        ball.p.z + sz * 10,
      );
      if (pt) {
        // on a long putt the camera rises, and the ball has to stay clear of the club bar
        const lens = Math.tan((26 * (VW > VH ? 0.8 : 1)) / 57.3),
          lo = Math.atan(((2 * (barTop() - 44)) / VH - 1) * lens),
          dn = Math.atan2(camTo.y - ball.p.y, bf) - lo;
        lookTo.y = Math.min(lookTo.y, camTo.y - Math.tan(dn) * (bf + 10));
      } else {
        const dn = Math.atan2(camTo.y - ball.p.y, bf) - 0.335;
        if (dn > 0) lookTo.y = Math.min(lookTo.y, camTo.y - Math.tan(dn) * (bf + 10));
      }
      // a hoop in the sky belongs in the picture too
      const hp = hoop && !hoop.arch && !pt;
      if (hp) {
        const up = Math.atan2(hoop.c.y + hoop.V * 1.1 - camTo.y, Math.hypot(hoop.c.x - camTo.x, hoop.c.z - camTo.z)),
          lens = Math.tan((32 * (VW > VH ? 0.8 : 1)) / 57.3),
          p = Math.min(-0.03, up - Math.atan((1 - (2 * (readTop() + 8)) / VH) * lens));
        lookTo.y = Math.max(lookTo.y, camTo.y + Math.tan(p) * (bf + 10));
      }
      fov = mix(fov, pt ? 52 : hp ? 64 : 55, k);
    }
  } else if (mode == 'done' && dropIn && dropIn.t < 1.25 && !lessMotion.matches) {
    const b = 1.25;
    camTo.set(hole.pin.x - dropIn.ux * b, hole.pin.y + 1.12, hole.pin.z - dropIn.uz * b);
    lookTo.copy(hole.pin);
    k = 1 - Math.exp(-dt * 5.5);
    fov = mix(fov, 36, 1 - Math.exp(-dt * 4));
  } else if (mode == 'end' || mode == 'done') {
    const a = clock * 0.12,
      b = !$('cheer').hidden && $('cheer').className != 'l1' ? 1 : 0;
    camTo.set(hole.pin.x + Math.sin(a) * (9 + b * 4), hole.pin.y + 3.4 - b, hole.pin.z + Math.cos(a) * (9 + b * 4));
    lookTo.copy(hole.pin);
    lookTo.y += b ? 4 : -1.2;
    k = 1 - Math.exp(-dt * 1.6);
    fov = mix(fov, 52, k);
  } else if (shot) {
    const dx = ball.p.x - shot.from.x,
      dz = ball.p.z - shot.from.z,
      D = Math.hypot(dx, dz),
      ux = D > 1 ? dx / D : sx,
      uz = D > 1 ? dz / D : sz;
    lookTo.copy(ball.p);
    const pd_ = pinDist(),
      cl_ = lessMotion.matches ? 0 : 1;
    if (shot.k == 'putter') {
      const b = mix(3.4, 2.0, cl_ * sm(2.2, 0.4, pd_));
      camTo.set(ball.p.x - ux * b, ball.p.y + b * 0.44, ball.p.z - uz * b);
      k = 1 - Math.exp(-dt * 2.4);
    } else if (shot.pw * shot.want > 18 && shot.t < (shot.pw * shot.want > 60 ? 1.4 : 0.85)) {
      shot.held = 1;
      camTo.copy(camPos);
      lookTo.copy(camLook);
      lookTo.y += dt * 3;
    } else {
      if (shot.held && !shot.cut) {
        shot.cut = 1;
        snapCamera = true;
      }
      const b = clamp(D * 0.09 + 3.5, 4, 17);
      camTo.set(ball.p.x - ux * b, ball.p.y + b * 0.36 + (ball.st == 'air' ? 1 : 1.6), ball.p.z - uz * b);
      if (ball.st != 'air') lookTo.y += 0.4;
      k = 1 - Math.exp(-dt * 3.1);
      const z = cl_ * sm(34, 9, pd_) * (ball.st == 'roll' || ball.v.y < 0 ? 1 : 0);
      if (z) {
        lookTo.lerp(proj.set(hole.pin.x, hole.pin.y + 0.4, hole.pin.z), z * 0.3);
        zoomIn = mix(zoomIn, z, 1 - Math.exp(-dt * 2.2));
      }
    }
    camTo.y = Math.max(camTo.y, W.hAt(camTo.x, camTo.z) + (shot.k == 'putter' ? 0.8 : 1.2));
    fov = mix(fov, 50 - 11 * zoomIn, k);
  }
  if (snapCamera) {
    camPos.copy(camTo);
    camLook.copy(lookTo);
    snapCamera = false;
  } else {
    camPos.lerp(camTo, k);
    camLook.lerp(lookTo, 1 - Math.exp(-dt * (mode == 'fly' ? 9 : overhead ? 4.2 : mode == 'aim' || mode == 'swing' ? 8 : 3)));
  }
  // never film from inside a barn
  if (mode == 'fly' && W.solids.length) {
    const q = W.hitSolid(W.solids, camPos.x, camPos.y, camPos.z);
    if (q) {
      camPos.x += q.n[0] * (q.d + 0.6);
      camPos.y += q.n[1] * (q.d + 0.6);
      camPos.z += q.n[2] * (q.d + 0.6);
    }
  }
  const g = W.hAt(camPos.x, camPos.z) + (mode == 'intro' ? 2.5 : 0.5);
  if (camPos.y < g) camPos.y = g;
  camera.position.copy(camPos);
  camera.lookAt(camLook);
  if (kick > 0.001) {
    kick *= Math.exp(-dt * 11);
    const a = kick * Math.cos(clock * 75);
    camera.rotateX(-kick * 0.042 + a * 0.01);
    camera.rotateZ(a * 0.013);
    camera.fov -= kick * 5;
  }
  camera.fov = fov * (VW > VH ? 0.8 : 1);
  if (swing && swing.lean > 0.002) {
    camera.fov -= swing.lean * 3.2;
    camera.rotateX(-swing.lean * 0.012);
  }
  if (mapOff) camera.setViewOffset(VW, VH, 0, -mapOff, VW, VH);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
// where the readout ends and the club bar begins, measured once and again when the screen changes
let topBottom = 0,
  barAt = 0;
const readTop = () => topBottom || (topBottom = $('yd').getBoundingClientRect().bottom),
  barTop = () => barAt || (barAt = $('bar').getBoundingClientRect().top) || VH * 0.87;
addEventListener('resize', () => {
  topBottom = barAt = 0;
});
function placeLabel(el, p, dy) {
  proj.copy(p);
  proj.y += dy;
  proj.project(camera);
  const e = $(el),
    v =
      proj.z < 1 &&
      Math.abs(proj.x) < (el == 'pinL' && mode == 'aim' ? 0.8 : 1.05) &&
      Math.abs(proj.y) < 1 &&
      !((el == 'pinL' || el.startsWith('cr')) && ((1 - proj.y) / 2) * VH < readTop() + 30);
  e.style.opacity = v ? 1 : 0;
  if (v)
    e.style.transform = `translate(${(((proj.x + 1) / 2) * VW).toFixed(1)}px,${(((1 - proj.y) / 2) * VH).toFixed(1)}px) translate(-50%,${el == 'zoneL' ? '25%' : '-100%'})`;
}
