/* ADAPT 3.0 — Collectible 1080×1920 Shareable Character Card
 * Privacy-first: strictly excludes personal reflections, health notes, finances,
 * journal entries, and photos by default. User previews & toggles every field.
 */

import { getState, getLevelInfo } from '../store.js';
import { ACHIEVEMENTS } from '../data/catalog.js';
import { drawAvatar2D } from '../avatar3d.js';
import { renderMiniRadarOnCanvas } from './radar.js';
import { localDateISO, escapeHtml } from '../utils.js';

export function openShareCardModal() {
  const s = getState();
  const opts = {
    showName: true,
    showRank: true,
    showRadar: true,
    showBadges: true,
    showStats: true,
    bgTheme: 'midnight'
  };

  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Shareable Character Card Preview');
  modal.innerHTML = `
    <div class="modal-panel" style="max-width:740px;">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
        <div>
          <div class="eyebrow" style="margin:0;">1080 × 1920 Story Card</div>
          <h2 style="margin:0; font-size:1.3rem;">Shareable Character Card</h2>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" id="sc-close">Close</button>
      </div>
      <p class="muted" style="font-size:0.82rem; margin-bottom:14px;">
        Private reflections, journal entries, financial notes, substance topics, and photos are strictly excluded.
      </p>

      <div class="grid-2" style="align-items:start;">
        <div style="display:flex; justify-content:center;">
          <canvas id="sc-canvas" width="1080" height="1920" style="width:240px; height:426px; border-radius:16px; border:1px solid var(--border-bright); box-shadow:var(--shadow-md);"></canvas>
        </div>
        <div style="display:flex; flex-direction:column; gap:10px;">
          <label class="label" style="margin-bottom:0;">Background Theme</label>
          <select id="sc-bg" class="select">
            <option value="midnight">Midnight Cyan</option>
            <option value="violet">Deep Violet</option>
            <option value="gold">Mastery Gold</option>
            <option value="emerald">Emerald Grid</option>
          </select>
          <label style="display:flex; gap:8px; align-items:center; font-size:0.88rem; cursor:pointer;"><input type="checkbox" id="sc-name" checked /> Include display name</label>
          <label style="display:flex; gap:8px; align-items:center; font-size:0.88rem; cursor:pointer;"><input type="checkbox" id="sc-rank" checked /> Include rank &amp; level</label>
          <label style="display:flex; gap:8px; align-items:center; font-size:0.88rem; cursor:pointer;"><input type="checkbox" id="sc-radar" checked /> Include 6-axis radar chart</label>
          <label style="display:flex; gap:8px; align-items:center; font-size:0.88rem; cursor:pointer;"><input type="checkbox" id="sc-stats" checked /> Include quest &amp; strategy counts</label>
          <label style="display:flex; gap:8px; align-items:center; font-size:0.88rem; cursor:pointer;"><input type="checkbox" id="sc-badges" checked /> Include unlocked badges</label>
          <div style="margin-top:8px; display:flex; gap:8px;">
            <button type="button" class="btn btn-primary" id="sc-download">Download PNG</button>
          </div>
          <span class="muted" style="font-size:0.75rem;">Nothing is published automatically.</span>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const canvas = modal.querySelector('#sc-canvas');

  function render() {
    const ctx = canvas.getContext('2d');
    const info = getLevelInfo(s.xp);
    const palettes = {
      midnight: { a: '#0D223A', b: '#05080F', acc: '#00D4FF' },
      violet: { a: '#211442', b: '#07060F', acc: '#A78BFA' },
      gold: { a: '#2A1F0B', b: '#070709', acc: '#FBBF24' },
      emerald: { a: '#0C2B25', b: '#050A0A', acc: '#34D399' }
    };
    const pal = palettes[opts.bgTheme] || palettes.midnight;

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, 1080, 1920);
    grad.addColorStop(0, pal.a);
    grad.addColorStop(0.55, '#090E18');
    grad.addColorStop(1, pal.b);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1920);

    // Outer frame
    ctx.strokeStyle = pal.acc;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 6;
    ctx.strokeRect(42, 42, 996, 1836);
    ctx.globalAlpha = 1;

    // Header Branding
    ctx.fillStyle = pal.acc;
    ctx.font = 'bold 54px "Space Grotesk", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('ADAPT //', 96, 148);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 30px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('CHARACTER CARD', 984, 142);

    // Avatar inset rendered offscreen
    const avCanvas = document.createElement('canvas');
    avCanvas.width = 480;
    avCanvas.height = 560;
    drawAvatar2D(avCanvas, s.avatar, s.xp, { scale: 1.02 });
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(96, 210, 440, 520, 28);
    ctx.clip();
    ctx.drawImage(avCanvas, 96, 210, 440, 520);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(96, 210, 440, 520, 28);
    ctx.stroke();

    // Right column: Name / Rank / Level
    ctx.textAlign = 'left';
    let ry = 310;
    if (opts.showName) {
      ctx.fillStyle = '#F8FAFC';
      ctx.font = 'bold 58px "Space Grotesk", sans-serif';
      ctx.fillText((s.profile.name || 'Adapter').slice(0, 14), 580, ry);
      ry += 56;
      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 30px Inter, sans-serif';
      ctx.fillText(s.profile.specialization || 'The Strategist', 580, ry);
      ry += 90;
    }
    if (opts.showRank) {
      ctx.fillStyle = pal.acc;
      ctx.font = 'bold 42px "Space Grotesk", sans-serif';
      ctx.fillText(info.rank.toUpperCase(), 580, ry);
      ry += 84;
      ctx.fillStyle = '#F8FAFC';
      ctx.font = 'bold 82px "Space Grotesk", sans-serif';
      ctx.fillText(`LVL ${info.level}`, 580, ry);
      ry += 56;
      ctx.fillStyle = '#B3C0D4';
      ctx.font = '600 32px Inter, sans-serif';
      ctx.fillText(`${info.totalXp} Total XP`, 580, ry);
    }

    // Mini Radar Chart
    if (opts.showRadar) {
      ctx.fillStyle = 'rgba(13,20,32,0.85)';
      ctx.beginPath();
      ctx.roundRect(96, 790, 888, 520, 28);
      ctx.fill();
      ctx.strokeStyle = 'rgba(148,163,184,0.2)';
      ctx.stroke();
      renderMiniRadarOnCanvas(ctx, s.categories, 540, 1055, 165);
    }

    // Stats strip
    if (opts.showStats) {
      const boxes = [
        { lbl: 'LIFETIME QUESTS', val: String(s.lifetimeStats.questsCompleted) },
        { lbl: 'STRATEGIES', val: String(s.lifetimeStats.adaptationsSaved) },
        { lbl: 'FOCUS HOURS', val: `${((s.lifetimeStats.totalFocusMinutes || 0) / 60).toFixed(1)}h` }
      ];
      boxes.forEach((b, i) => {
        const bx = 96 + i * 304;
        ctx.fillStyle = 'rgba(13,20,32,0.88)';
        ctx.beginPath();
        ctx.roundRect(bx, 1360, 280, 168, 22);
        ctx.fill();
        ctx.strokeStyle = 'rgba(148,163,184,0.22)';
        ctx.stroke();
        ctx.fillStyle = '#F8FAFC';
        ctx.font = 'bold 62px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(b.val, bx + 140, 1445);
        ctx.fillStyle = '#94A3B8';
        ctx.font = '600 22px Inter, sans-serif';
        ctx.fillText(b.lbl, bx + 140, 1495);
      });
    }

    // Badges row
    if (opts.showBadges) {
      ctx.textAlign = 'left';
      const unlocked = s.badges.slice(0, 4).map((id) => ACHIEVEMENTS.find((a) => a.id === id)?.name).filter(Boolean);
      ctx.fillStyle = '#FBBF24';
      ctx.font = 'bold 30px "Space Grotesk", sans-serif';
      ctx.fillText(unlocked.length ? `BADGES · ${unlocked.join('  •  ')}` : 'STARTING THE JOURNEY', 96, 1620);
    }

    // Footer tagline
    ctx.fillStyle = '#B3C0D4';
    ctx.font = '500 32px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Understand yourself. Learn from setbacks. Adapt.', 540, 1765);
    ctx.fillStyle = '#64748B';
    ctx.font = '500 24px Inter, sans-serif';
    ctx.fillText(`adambschaefer-dev.github.io/metavision-app  ·  ${localDateISO()}`, 540, 1825);
  }

  render();

  modal.querySelector('#sc-bg').addEventListener('change', (e) => { opts.bgTheme = e.target.value; render(); });
  modal.querySelector('#sc-name').addEventListener('change', (e) => { opts.showName = e.target.checked; render(); });
  modal.querySelector('#sc-rank').addEventListener('change', (e) => { opts.showRank = e.target.checked; render(); });
  modal.querySelector('#sc-radar').addEventListener('change', (e) => { opts.showRadar = e.target.checked; render(); });
  modal.querySelector('#sc-stats').addEventListener('change', (e) => { opts.showStats = e.target.checked; render(); });
  modal.querySelector('#sc-badges').addEventListener('change', (e) => { opts.showBadges = e.target.checked; render(); });
  modal.querySelector('#sc-close').addEventListener('click', () => modal.remove());
  modal.querySelector('#sc-download').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `adapt-character-card-${localDateISO()}.png`;
    a.click();
  });
}
