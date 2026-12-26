/* ADAPT 3.0 — Optional Local Camera/Photo-Assisted Avatar Creation Prototype
 * Privacy guarantees:
 *   - Explicit consent required before accessing camera or analyzing a photo.
 *   - Runs 100% locally in the browser using MediaPipe Pose Landmarker (if reachable).
 *   - Estimates ONLY rough shoulder-to-hip ratio to suggest one of 4 stylized body builds.
 *   - Never uploads, saves, or transmits photos, video frames, facial data, or landmarks.
 *   - Stops all camera tracks immediately on finish, cancel, or close.
 *   - Never computes attractiveness, body quality, body fat, health, or worth.
 */

import { showToast } from './utils.js';

let activeStream = null;
function stopStream() {
  if (activeStream) {
    activeStream.getTracks().forEach((t) => t.stop());
    activeStream = null;
  }
}

export function openCameraAvatarModal({ onApplyBuild }) {
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Avatar creation mode selector');
  modal.innerHTML = `
    <div class="modal-panel">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <div>
          <div class="eyebrow" style="margin:0;">Optional Prototype</div>
          <h2 style="margin:0; font-size:1.3rem;">Create Avatar Proportions</h2>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" id="cam-close">Close</button>
      </div>

      <p class="muted" style="font-size:0.86rem;">
        Choose how to set your stylized avatar's build preset. Camera/photo mode only estimates rough shoulder-to-hip proportions locally—it is <strong>not</strong> a 3D body scan and never uploads or stores images or landmarks.
      </p>

      <label style="display:flex; gap:8px; align-items:flex-start; font-size:0.84rem; margin-bottom:14px; cursor:pointer; background:rgba(99,102,241,0.1); padding:10px 12px; border-radius:10px; border:1px solid rgba(99,102,241,0.3);">
        <input type="checkbox" id="cam-consent" style="margin-top:3px;" />
        <span>I understand processing happens locally in my browser only, nothing is uploaded or saved, and I consent to estimating a rough build preset.</span>
      </label>

      <div class="grid-3" style="gap:10px; margin-bottom:14px;">
        <button type="button" class="btn btn-secondary btn-sm" id="cam-manual-btn">Create Manually</button>
        <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
          From Local Photo
          <input type="file" id="cam-photo-input" accept="image/*" class="sr-only" />
        </label>
        <button type="button" class="btn btn-primary btn-sm" id="cam-live-btn">Use Camera</button>
      </div>

      <div id="cam-stage" class="card-subtle hidden" style="text-align:center;">
        <video id="cam-video" autoplay playsinline muted style="max-width:100%; max-height:240px; border-radius:10px; display:none;"></video>
        <img id="cam-img" alt="Temporary local preview" style="max-width:100%; max-height:240px; border-radius:10px; display:none; margin:0 auto;" />
        <p id="cam-status" class="muted" style="margin:10px 0;"></p>
        <div style="display:flex; gap:8px; justify-content:center; flex-wrap:wrap;" id="cam-actions"></div>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  function cleanupAndClose() {
    stopStream();
    modal.remove();
  }

  modal.querySelector('#cam-close').addEventListener('click', cleanupAndClose);
  modal.querySelector('#cam-manual-btn').addEventListener('click', cleanupAndClose);

  function requireConsent() {
    if (!modal.querySelector('#cam-consent').checked) {
      showToast('Please check the local-processing consent box first.', 'error');
      return false;
    }
    return true;
  }

  async function estimateFromSource(el, statusEl, actionsEl) {
    statusEl.textContent = 'Loading local MediaPipe Pose Landmarker (no images leave your device)...';
    actionsEl.innerHTML = '';
    try {
      const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');
      const fileset = await vision.FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
      );
      const landmarker = await vision.PoseLandmarker.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'
        },
        runningMode: 'IMAGE',
        numPoses: 1
      });
      const result = landmarker.detect(el);
      landmarker.close();
      stopStream();

      if (!result.landmarks || !result.landmarks.length) {
        statusEl.textContent = 'Could not detect a clear full standing pose. Try standing back in good lighting, or pick a build manually.';
        return;
      }
      const lm = result.landmarks[0];
      // Rough shoulder (11,12) vs hip (23,24) width ratio only
      const shW = Math.hypot(lm[11].x - lm[12].x, lm[11].y - lm[12].y);
      const hipW = Math.hypot(lm[23].x - lm[24].x, lm[23].y - lm[24].y) || 0.01;
      const ratio = shW / hipW;
      const suggested = ratio > 1.38 ? 'broad' : ratio < 1.12 ? 'lean' : 'balanced';

      statusEl.textContent = `Suggested preset: "${suggested}" (based solely on rough local shoulder/hip ratio). Original image was not saved.`;
      actionsEl.innerHTML = `
        <button type="button" class="btn btn-primary btn-sm" id="cam-apply">Apply "${suggested}" Preset</button>
        <button type="button" class="btn btn-ghost btn-sm" id="cam-discard">Discard</button>
      `;
      actionsEl.querySelector('#cam-apply').addEventListener('click', () => {
        if (onApplyBuild) onApplyBuild(suggested);
        cleanupAndClose();
      });
      actionsEl.querySelector('#cam-discard').addEventListener('click', cleanupAndClose);
    } catch {
      stopStream();
      statusEl.textContent = 'MediaPipe model could not load (offline or blocked network). Use the full manual character creator right behind this dialog.';
    }
  }

  modal.querySelector('#cam-photo-input').addEventListener('change', (e) => {
    if (!requireConsent()) { e.target.value = ''; return; }
    const file = e.target.files?.[0];
    if (!file) return;
    const stage = modal.querySelector('#cam-stage');
    const img = modal.querySelector('#cam-img');
    const statusEl = modal.querySelector('#cam-status');
    const actionsEl = modal.querySelector('#cam-actions');
    stage.classList.remove('hidden');
    img.style.display = 'block';
    const url = URL.createObjectURL(file);
    img.onload = () => {
      estimateFromSource(img, statusEl, actionsEl).finally(() => URL.revokeObjectURL(url));
    };
    img.src = url;
  });

  modal.querySelector('#cam-live-btn').addEventListener('click', async () => {
    if (!requireConsent()) return;
    const stage = modal.querySelector('#cam-stage');
    const video = modal.querySelector('#cam-video');
    const statusEl = modal.querySelector('#cam-status');
    const actionsEl = modal.querySelector('#cam-actions');
    stage.classList.remove('hidden');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      statusEl.textContent = 'Camera access is not available in this browser.';
      return;
    }
    try {
      activeStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      video.srcObject = activeStream;
      video.style.display = 'block';
      statusEl.textContent = 'Step back so shoulders and hips are visible, then click Capture.';
      actionsEl.innerHTML = `
        <button type="button" class="btn btn-primary btn-sm" id="cam-cap-btn">Capture &amp; Estimate</button>
        <button type="button" class="btn btn-ghost btn-sm" id="cam-stop-btn">Cancel</button>
      `;
      actionsEl.querySelector('#cam-stop-btn').addEventListener('click', cleanupAndClose);
      actionsEl.querySelector('#cam-cap-btn').addEventListener('click', () => {
        const snap = document.createElement('canvas');
        snap.width = video.videoWidth || 480;
        snap.height = video.videoHeight || 640;
        snap.getContext('2d').drawImage(video, 0, 0, snap.width, snap.height);
        estimateFromSource(snap, statusEl, actionsEl);
      });
    } catch {
      statusEl.textContent = 'Camera permission denied or unavailable. Use manual customization anytime.';
    }
  });
}
