/* ADAPT 3.0 — Evolving Full-Body 3D Character System
 * Uses Three.js ESM lazy-loaded from jsDelivr with an automatic stylized Canvas2D fallback
 * if WebGL or the CDN is unavailable.
 * Features: 360° orbit drag/touch, zoom, reset camera, idle breathing, poses,
 * quest-complete & level-up reaction animations, builds, skin tones, hairstyles, hair colors,
 * clothing, shoes, accessories, themes, auras, environments, IntersectionObserver pause,
 * and a fast snapshot dataURL helper for Share Card & Evolution Comparison.
 */

import { AVATAR_OPTIONS, COSMETIC_ITEMS, RANKS } from './data/catalog.js';
import { getLevelInfo } from './store.js';

let threePromise = null;
function loadThree() {
  if (!threePromise) {
    threePromise = import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js').catch(() => null);
  }
  return threePromise;
}

function resolveAvatarLook(avatar, xp = 0) {
  const build = AVATAR_OPTIONS.builds.find((b) => b.id === avatar.build) || AVATAR_OPTIONS.builds[0];
  const skin = AVATAR_OPTIONS.skinTones.find((t) => t.id === avatar.skinTone) || AVATAR_OPTIONS.skinTones[2];
  const hairCol = AVATAR_OPTIONS.hairColors.find((h) => h.id === avatar.hairColor) || AVATAR_OPTIONS.hairColors[0];
  const theme = AVATAR_OPTIONS.themes.find((t) => t.id === avatar.theme) || AVATAR_OPTIONS.themes[0];
  const clothing = COSMETIC_ITEMS.find((c) => c.id === avatar.clothing) || COSMETIC_ITEMS[0];
  const shoes = COSMETIC_ITEMS.find((c) => c.id === avatar.shoes) || COSMETIC_ITEMS[1];
  const accessory = COSMETIC_ITEMS.find((c) => c.id === avatar.accessory) || COSMETIC_ITEMS[3];
  const aura = COSMETIC_ITEMS.find((c) => c.id === avatar.aura) || COSMETIC_ITEMS[4];
  const env = COSMETIC_ITEMS.find((c) => c.id === avatar.environment) || COSMETIC_ITEMS[2];
  const lvl = getLevelInfo(xp);
  const rank = RANKS.find((r) => lvl.level >= r.minLevel && lvl.level <= r.maxLevel) || RANKS[0];
  return { build, skin, hairCol, theme, clothing, shoes, accessory, aura, env, lvl, rank, hairStyle: avatar.hairStyle || 'wave', pose: avatar.pose || 'ready' };
}

/** Stylized high-detail Canvas2D full-body avatar renderer (instant fallback & share card export). */
export function drawAvatar2D(canvas, avatar, xp = 0, options = {}) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const look = resolveAvatarLook(avatar, xp);
  const rot = options.angle || 0;
  const breath = options.breath || 0;
  const scale = options.scale || 1;
  const sx = Math.cos(rot) * 0.16 + 0.84;

  // Background environment
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.32, w * 0.05, w * 0.5, h * 0.5, h * 0.72);
  bg.addColorStop(0, look.theme.secondary + '33');
  bg.addColorStop(0.55, look.env.bg || '#0D1420');
  bg.addColorStop(1, '#05080F');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle floor grid / pedestal
  ctx.save();
  ctx.translate(w / 2, h * 0.84);
  ctx.fillStyle = 'rgba(0,212,255,0.08)';
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.28 * scale, h * 0.045 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = look.rank.color;
  ctx.lineWidth = 2.5 * scale;
  ctx.stroke();
  if (look.aura.color !== 'none') {
    ctx.strokeStyle = look.aura.color;
    ctx.lineWidth = 3 * scale;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.ellipse(0, -6 * scale, w * 0.34 * scale, h * 0.06 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // Character body proportions
  const cx = w / 2;
  const footY = h * 0.82;
  const charH = h * 0.68 * look.build.height * scale;
  const shW = charH * 0.19 * look.build.shoulder * sx;
  const waistW = charH * 0.13 * look.build.waist * sx;
  const headR = charH * 0.092;
  const headY = footY - charH + headR + breath * 3;
  const shY = headY + headR * 1.38;
  const hipY = shY + charH * 0.29;

  ctx.save();
  // Legs
  const legColor = '#111827';
  ctx.fillStyle = legColor;
  ctx.strokeStyle = look.theme.primary + '55';
  ctx.lineWidth = 1.5 * scale;
  [-1, 1].forEach((side) => {
    const spread = look.pose === 'athletic' ? 1.3 : 1;
    const lx = cx + side * waistW * 0.56 * spread;
    ctx.beginPath();
    ctx.roundRect(lx - waistW * 0.34, hipY, waistW * 0.68, footY - hipY - charH * 0.05, 10 * scale);
    ctx.fill();
    ctx.stroke();
    // Shoes
    ctx.fillStyle = look.shoes.color === 'none' ? '#334155' : look.shoes.color;
    ctx.beginPath();
    ctx.roundRect(lx - waistW * 0.38, footY - charH * 0.06, waistW * 0.82, charH * 0.06, 6 * scale);
    ctx.fill();
    ctx.fillStyle = legColor;
  });

  // Torso / Jacket
  ctx.fillStyle = look.clothing.color || '#1E293B';
  ctx.beginPath();
  ctx.moveTo(cx - shW, shY);
  ctx.lineTo(cx + shW, shY);
  ctx.lineTo(cx + waistW, hipY + 8 * scale);
  ctx.lineTo(cx - waistW, hipY + 8 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = look.theme.primary;
  ctx.lineWidth = 2 * scale;
  ctx.stroke();

  // Luminous chest seam
  ctx.strokeStyle = look.theme.primary;
  ctx.beginPath();
  ctx.moveTo(cx, shY + 6 * scale);
  ctx.lineTo(cx, hipY);
  ctx.stroke();

  // Arms
  [-1, 1].forEach((side) => {
    const raise = look.pose === 'victory' ? -0.9 : look.pose === 'focused' ? -0.2 : 0;
    const ax = cx + side * (shW + 5 * scale);
    const ay = shY + 4 * scale;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(side * (0.14 + raise));
    ctx.fillStyle = look.clothing.color || '#1E293B';
    ctx.beginPath();
    ctx.roundRect(-shW * 0.22, 0, shW * 0.44, charH * 0.25, 10 * scale);
    ctx.fill();
    ctx.fillStyle = look.skin.hex;
    ctx.beginPath();
    ctx.arc(0, charH * 0.26, shW * 0.16, 0, Math.PI * 2);
    ctx.fill();
    // Chrono Band
    if (look.accessory.id === 'acc_watch' && side === -1) {
      ctx.fillStyle = '#00D4FF';
      ctx.fillRect(-shW * 0.22, charH * 0.21, shW * 0.44, 5 * scale);
    }
    ctx.restore();
  });

  // Neck & Head
  ctx.fillStyle = look.skin.hex;
  ctx.fillRect(cx - headR * 0.34, headY + headR * 0.72, headR * 0.68, headR * 0.65);
  ctx.beginPath();
  ctx.ellipse(cx, headY, headR * 0.88, headR, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair styles
  ctx.fillStyle = look.hairCol.hex;
  if (look.hairStyle === 'locs') {
    ctx.beginPath();
    ctx.arc(cx, headY - headR * 0.22, headR * 0.94, Math.PI, 0);
    ctx.fill();
    [-1, -0.7, 0.7, 1].forEach((s) => ctx.fillRect(cx + s * headR * 0.75 - 4 * scale, headY - 2 * scale, 8 * scale, headR * 1.45));
  } else if (look.hairStyle === 'bun') {
    ctx.beginPath();
    ctx.arc(cx, headY - headR * 0.25, headR * 0.92, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, headY - headR * 1.15, headR * 0.38, 0, Math.PI * 2);
    ctx.fill();
  } else if (look.hairStyle === 'curly') {
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.arc(cx + i * headR * 0.25, headY - headR * (0.72 - Math.abs(i) * 0.08), headR * 0.34, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.beginPath();
    ctx.ellipse(cx, headY - headR * 0.35, headR * 0.92, headR * 0.68, 0, Math.PI, 0);
    ctx.fill();
  }

  // Facial eyes
  ctx.fillStyle = '#0F172A';
  const ex = headR * 0.32;
  ctx.beginPath();
  ctx.arc(cx - ex, headY - headR * 0.02, 2.5 * scale, 0, Math.PI * 2);
  ctx.arc(cx + ex, headY - headR * 0.02, 2.5 * scale, 0, Math.PI * 2);
  ctx.fill();

  // Tactical visor
  if (look.accessory.id === 'acc_visor') {
    ctx.fillStyle = 'rgba(0, 212, 255, 0.7)';
    ctx.beginPath();
    ctx.roundRect(cx - headR * 0.78, headY - headR * 0.2, headR * 1.56, headR * 0.36, 6 * scale);
    ctx.fill();
  }
  // Shoulder crest
  if (look.accessory.id === 'acc_crest') {
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.moveTo(cx + shW * 1.15, shY - 18 * scale);
    ctx.lineTo(cx + shW * 1.32, shY - 6 * scale);
    ctx.lineTo(cx + shW * 1.15, shY + 6 * scale);
    ctx.lineTo(cx + shW * 0.98, shY - 6 * scale);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Interactive 3D Character Viewer (Three.js WebGL with seamless Canvas2D fallback).
 * Returns { update(avatar, xp), react(kind), resetCamera(), dispose(), snapshot() }.
 */
export function mountAvatarViewer(container, avatar, xp = 0, { compact = false } = {}) {
  container.innerHTML = '';
  container.classList.add('avatar-stage');
  if (compact) container.classList.add('compact');

  const canvas = document.createElement('canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Interactive 3D character preview. Drag to rotate.');
  container.appendChild(canvas);

  const hud = document.createElement('div');
  hud.className = 'avatar-hud-controls';
  hud.innerHTML = `
    <span class="badge" id="av-mode-badge" style="font-size:0.68rem;">Loading 3D...</span>
    <div style="display:flex; gap:4px;">
      <button type="button" class="btn btn-ghost btn-sm" data-av-zoom="in" style="min-height:28px; padding:2px 8px;" aria-label="Zoom in">+</button>
      <button type="button" class="btn btn-ghost btn-sm" data-av-zoom="out" style="min-height:28px; padding:2px 8px;" aria-label="Zoom out">−</button>
      <button type="button" class="btn btn-ghost btn-sm" data-av-reset style="min-height:28px; padding:2px 8px;" aria-label="Reset camera">Reset</button>
    </div>
  `;
  container.appendChild(hud);

  let currentAvatar = { ...avatar };
  let currentXp = xp;
  let yaw = 0.2;
  let zoom = compact ? 3.9 : 3.55;
  let dragging = false;
  let lastX = 0;
  let reactionTimer = 0;
  let reactionKind = '';
  let isVisible = true;
  let disposed = false;
  let rafId = 0;
  let webglApi = null;

  // Pointer orbit controls
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    canvas.setPointerCapture?.(e.pointerId);
  });
  window.addEventListener('pointermove', (e) => {
    if (!dragging || disposed) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    yaw += dx * 0.012;
  });
  window.addEventListener('pointerup', () => { dragging = false; });

  hud.querySelector('[data-av-zoom="in"]')?.addEventListener('click', () => { zoom = Math.max(2.2, zoom - 0.35); });
  hud.querySelector('[data-av-zoom="out"]')?.addEventListener('click', () => { zoom = Math.min(5.5, zoom + 0.35); });
  hud.querySelector('[data-av-reset]')?.addEventListener('click', () => { yaw = 0.2; zoom = compact ? 3.9 : 3.55; });

  const io = typeof IntersectionObserver !== 'undefined'
    ? new IntersectionObserver((entries) => {
        isVisible = entries.some((en) => en.isIntersecting);
      })
    : null;
  if (io) io.observe(container);

  function size2D() {
    const rect = container.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(260, Math.round(rect.width * dpr));
    canvas.height = Math.max(200, Math.round(rect.height * dpr));
  }

  function start2DFallback() {
    const badge = hud.querySelector('#av-mode-badge');
    if (badge) badge.textContent = 'Interactive 2.5D';
    let t = 0;
    const loop = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(loop);
      if (!isVisible || document.hidden) return;
      t += 0.04;
      size2D();
      if (reactionTimer > 0) reactionTimer -= 1;
      const bounce = reactionTimer > 0 ? Math.sin(t * 5) * 2.5 : 0;
      drawAvatar2D(canvas, currentAvatar, currentXp, {
        angle: yaw,
        breath: Math.sin(t) + bounce,
        scale: 3.55 / zoom
      });
    };
    loop();
  }

  // Try Three.js WebGL full-body 3D humanoid
  loadThree().then((THREE) => {
    if (disposed) return;
    if (!THREE) { start2DFallback(); return; }

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    } catch {
      start2DFallback();
      return;
    }

    const badge = hud.querySelector('#av-mode-badge');
    if (badge) badge.textContent = '3D · Drag to Rotate';

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);

    // Lighting
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 1.15);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffffff, 1.5);
    key.position.set(2.5, 4, 3);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x00d4ff, 1.1);
    rim.position.set(-3, 2, -2.5);
    scene.add(rim);

    let rootGroup = new THREE.Group();
    scene.add(rootGroup);

    let parts = {};

    function buildModel(av, xpVal) {
      scene.remove(rootGroup);
      rootGroup = new THREE.Group();
      scene.add(rootGroup);

      const look = resolveAvatarLook(av, xpVal);
      const skinMat = new THREE.MeshStandardMaterial({ color: look.skin.hex, roughness: 0.55 });
      const hairMat = new THREE.MeshStandardMaterial({ color: look.hairCol.hex, roughness: 0.65 });
      const clothMat = new THREE.MeshStandardMaterial({ color: look.clothing.color || '#1E293B', roughness: 0.48, metalness: 0.18 });
      const pantMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.62 });
      const shoeMat = new THREE.MeshStandardMaterial({ color: look.shoes.color === 'none' ? '#334155' : look.shoes.color, roughness: 0.4, metalness: 0.25 });
      const accentMat = new THREE.MeshStandardMaterial({ color: look.theme.primary, emissive: look.theme.primary, emissiveIntensity: 0.5, roughness: 0.3 });

      rim.color.set(look.theme.primary);
      container.style.background = `radial-gradient(circle at 50% 35%, ${look.theme.secondary}30 0%, ${look.env.bg || '#070A10'} 78%)`;

      const hScale = look.build.height;
      const sh = look.build.shoulder;
      const wa = look.build.waist;

      // Pedestal
      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.85, 0.08, 36),
        new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.4, metalness: 0.5 })
      );
      ped.position.y = -0.04;
      rootGroup.add(ped);

      const pedRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.78, 0.018, 12, 48),
        new THREE.MeshBasicMaterial({ color: look.rank.color })
      );
      pedRing.rotation.x = Math.PI / 2;
      pedRing.position.y = 0.01;
      rootGroup.add(pedRing);

      // Optional Aura Ring
      let auraMesh = null;
      if (look.aura.color !== 'none') {
        auraMesh = new THREE.Mesh(
          new THREE.TorusGeometry(0.95, 0.022, 12, 64),
          new THREE.MeshBasicMaterial({ color: look.aura.color, transparent: true, opacity: 0.7 })
        );
        auraMesh.rotation.x = Math.PI / 2;
        auraMesh.position.y = 0.08;
        rootGroup.add(auraMesh);
      }

      const body = new THREE.Group();
      body.scale.set(1, hScale, 1);
      rootGroup.add(body);

      // Legs & Shoes
      [-0.14, 0.14].forEach((x) => {
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.085 * wa, 0.56, 6, 12), pantMat);
        leg.position.set(x * (look.pose === 'athletic' ? 1.25 : 1), 0.44, 0);
        body.add(leg);
        const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.24), shoeMat);
        shoe.position.set(x * (look.pose === 'athletic' ? 1.25 : 1), 0.05, 0.04);
        body.add(shoe);
      });

      // Pelvis & Torso
      const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * wa, 0.19 * wa, 0.2, 16), pantMat);
      pelvis.position.y = 0.82;
      body.add(pelvis);

      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26 * sh, 0.19 * wa, 0.54, 18), clothMat);
      torso.position.y = 1.18;
      body.add(torso);

      // Jacket luminous stripe
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.48, 0.02), accentMat);
      stripe.position.set(0, 1.18, 0.22 * sh);
      body.add(stripe);

      // Arms
      const armL = new THREE.Group();
      armL.position.set(-0.32 * sh, 1.38, 0);
      const armR = new THREE.Group();
      armR.position.set(0.32 * sh, 1.38, 0);

      [armL, armR].forEach((g, idx) => {
        const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.42, 6, 12), clothMat);
        upper.position.y = -0.25;
        g.add(upper);
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 12), skinMat);
        hand.position.y = -0.52;
        g.add(hand);
        if (idx === 0 && look.accessory.id === 'acc_watch') {
          const watch = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.04, 16), accentMat);
          watch.position.y = -0.42;
          g.add(watch);
        }
        body.add(g);
      });

      if (look.pose === 'victory') { armL.rotation.z = -2.4; armR.rotation.z = 2.4; }
      else if (look.pose === 'focused') { armL.rotation.x = -0.6; armR.rotation.x = -0.6; }
      else if (look.pose === 'athletic') { armL.rotation.z = -0.25; armR.rotation.z = 0.25; }
      else { armL.rotation.z = -0.1; armR.rotation.z = 0.1; }

      // Neck & Head
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.14, 12), skinMat);
      neck.position.y = 1.5;
      body.add(neck);

      const head = new THREE.Group();
      head.position.y = 1.7;
      body.add(head);

      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.18, 22, 22), skinMat);
      skull.scale.set(0.92, 1.05, 0.96);
      head.add(skull);

      // Eyes
      const eyeMat = new THREE.MeshBasicMaterial({ color: '#0F172A' });
      [-0.06, 0.06].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), eyeMat);
        eye.position.set(ex, 0.02, 0.16);
        head.add(eye);
      });

      // Hairstyles
      if (look.hairStyle === 'bun') {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
        head.add(cap);
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 14), hairMat);
        bun.position.set(0, 0.22, -0.06);
        head.add(bun);
      } else if (look.hairStyle === 'locs') {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.188, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
        head.add(cap);
        [-0.14, -0.09, 0.09, 0.14].forEach((lx) => {
          const strand = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.26, 4, 8), hairMat);
          strand.position.set(lx, -0.08, -0.04);
          head.add(strand);
        });
      } else if (look.hairStyle === 'curly') {
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const puff = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), hairMat);
          puff.position.set(Math.cos(a) * 0.1, 0.14, Math.sin(a) * 0.1);
          head.add(puff);
        }
      } else {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), hairMat);
        cap.position.y = look.hairStyle === 'wave' ? 0.025 : 0.005;
        head.add(cap);
      }

      // Accessories
      if (look.accessory.id === 'acc_visor') {
        const visor = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.075, 0.1),
          new THREE.MeshStandardMaterial({ color: look.theme.primary, emissive: look.theme.primary, emissiveIntensity: 0.7, transparent: true, opacity: 0.85 })
        );
        visor.position.set(0, 0.03, 0.14);
        head.add(visor);
      }
      if (look.accessory.id === 'acc_pack') {
        const pack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.14), new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.4, roughness: 0.4 }));
        pack.position.set(0, 1.24, -0.22);
        body.add(pack);
      }
      if (look.accessory.id === 'acc_crest') {
        const crest = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.09, 0),
          new THREE.MeshStandardMaterial({ color: '#FBBF24', emissive: '#FBBF24', emissiveIntensity: 0.5 })
        );
        crest.position.set(0.45 * sh, 1.62, 0);
        body.add(crest);
        parts.crest = crest;
      }

      parts = { body, auraMesh, crest: parts.crest };
    }

    buildModel(currentAvatar, currentXp);

    webglApi = {
      rebuild: () => buildModel(currentAvatar, currentXp),
      snapshot: () => {
        renderer.render(scene, camera);
        return canvas.toDataURL('image/png');
      }
    };

    let t = 0;
    const renderLoop = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(renderLoop);
      if (!isVisible || document.hidden) return;
      const rect = container.getBoundingClientRect();
      const w = Math.max(200, Math.round(rect.width));
      const h = Math.max(180, Math.round(rect.height));
      if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) {
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
      t += 0.025;
      if (parts.body) {
        const breath = Math.sin(t * 2) * 0.012;
        parts.body.position.y = reactionTimer > 0 ? Math.abs(Math.sin(t * 10)) * (reactionKind === 'levelup' ? 0.22 : 0.1) : breath;
      }
      if (parts.auraMesh) {
        parts.auraMesh.rotation.z += 0.012;
        parts.auraMesh.position.y = 0.08 + Math.sin(t * 2.5) * 0.03;
      }
      if (parts.crest) {
        parts.crest.rotation.y += 0.035;
        parts.crest.position.y = 1.62 + Math.sin(t * 3) * 0.05;
      }
      if (reactionTimer > 0) {
        reactionTimer -= 1;
        if (reactionKind === 'levelup') yaw += 0.08;
      }
      rootGroup.rotation.y = yaw;
      camera.position.set(0, 1.18, zoom);
      camera.lookAt(0, 1.0, 0);
      renderer.render(scene, camera);
    };
    renderLoop();
  });

  return {
    update(newAv, newXp) {
      currentAvatar = { ...newAv };
      currentXp = newXp;
      if (webglApi) webglApi.rebuild();
    },
    react(kind = 'quest') {
      reactionKind = kind;
      reactionTimer = kind === 'levelup' ? 95 : 42;
    },
    resetCamera() {
      yaw = 0.2;
      zoom = compact ? 3.9 : 3.55;
    },
    snapshot() {
      if (webglApi) return webglApi.snapshot();
      return canvas.toDataURL('image/png');
    },
    dispose() {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (io) io.disconnect();
    }
  };
}
