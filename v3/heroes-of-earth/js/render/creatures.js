// Original procedural Canvas 2D sprites for all 24 base creatures + 24 upgraded forms.
// Drawn from scratch per REFERENCES.md — distinct silhouettes that read cleanly on hexes.

function drawEyes(ctx, x, y, dx, r = 2.2, color = '#111827', glow = null) {
  for (const s of [-1, 1]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + s * dx, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (glow) {
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x + s * dx - r * 0.2, y - r * 0.2, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawCreatureSprite(ctx, artKey, upgraded, cx, cy, size, facing = 1, timeSec = 0) {
  const s = size * 0.44;
  const bob = Math.sin(timeSec * 3.4 + cx * 0.1) * (size * 0.025);

  ctx.save();
  ctx.translate(cx, cy + bob);

  // Upgraded golden aura ring
  if (upgraded) {
    const pulse = 0.24 + Math.sin(timeSec * 4.5) * 0.08;
    ctx.fillStyle = `rgba(250, 204, 21, ${pulse.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(0, 0, s * 1.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
    ctx.lineWidth = Math.max(1.2, size * 0.03);
    ctx.stroke();
  }

  ctx.scale(facing, 1);
  const strokeCol = upgraded ? '#fde047' : 'rgba(15, 23, 42, 0.75)';
  ctx.lineWidth = Math.max(1.2, size * 0.032);

  switch (artKey) {
    // ===== OHANA HAVEN =====
    case 'scout': {
      ctx.fillStyle = '#c98a5f';
      ctx.beginPath(); ctx.ellipse(0, s * 0.22, s * 0.46, s * 0.56, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(-s * 0.44, s * 0.2, s * 0.88, s * 0.38); // shorts
      ctx.fillStyle = '#c98a5f';
      ctx.beginPath(); ctx.arc(0, -s * 0.4, s * 0.36, 0, Math.PI * 2); ctx.fill();
      // Straw/leaf hat
      ctx.fillStyle = upgraded ? '#facc15' : '#eab308';
      ctx.beginPath(); ctx.ellipse(0, -s * 0.62, s * 0.56, s * 0.16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -s * 0.68, s * 0.28, Math.PI, Math.PI * 2); ctx.fill();
      // Wooden spear
      ctx.strokeStyle = '#78350f'; ctx.lineWidth = Math.max(2, s * 0.12);
      ctx.beginPath(); ctx.moveTo(s * 0.55, s * 0.7); ctx.lineTo(s * 0.72, -s * 0.72); ctx.stroke();
      ctx.fillStyle = upgraded ? '#fde047' : '#e2e8f0';
      ctx.beginPath(); ctx.moveTo(s * 0.72, -s * 0.92); ctx.lineTo(s * 0.6, -s * 0.62); ctx.lineTo(s * 0.84, -s * 0.62); ctx.closePath(); ctx.fill();
      drawEyes(ctx, s * 0.05, -s * 0.38, s * 0.13, s * 0.07);
      break;
    }
    case 'dancer': {
      // Grass skirt + hibiscus top
      ctx.fillStyle = upgraded ? '#f97316' : '#16a34a';
      ctx.beginPath();
      ctx.moveTo(-s * 0.52, s * 0.72); ctx.lineTo(-s * 0.3, s * 0.08); ctx.lineTo(s * 0.3, s * 0.08); ctx.lineTo(s * 0.52, s * 0.72); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c98a5f';
      ctx.beginPath(); ctx.arc(0, -s * 0.38, s * 0.34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1c1917';
      ctx.beginPath(); ctx.arc(0, -s * 0.48, s * 0.34, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fb7185';
      ctx.beginPath(); ctx.arc(s * 0.25, -s * 0.62, s * 0.16, 0, Math.PI * 2); ctx.fill();
      // Fire knives for upgraded
      if (upgraded) {
        ctx.fillStyle = '#f97316';
        ctx.beginPath(); ctx.arc(s * 0.72, -s * 0.3, s * 0.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.arc(s * 0.72, -s * 0.3, s * 0.1, 0, Math.PI * 2); ctx.fill();
      }
      drawEyes(ctx, s * 0.06, -s * 0.35, s * 0.12, s * 0.07);
      break;
    }
    case 'slinger': {
      ctx.fillStyle = '#a16207';
      ctx.beginPath(); ctx.ellipse(0, s * 0.18, s * 0.48, s * 0.54, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c98a5f';
      ctx.beginPath(); ctx.arc(0, -s * 0.42, s * 0.33, 0, Math.PI * 2); ctx.fill();
      // Coconut projectile & sling
      ctx.strokeStyle = upgraded ? '#fde047' : '#78350f'; ctx.lineWidth = Math.max(2, s * 0.1);
      ctx.beginPath(); ctx.arc(s * 0.52, -s * 0.1, s * 0.3, -1.2, 1.2); ctx.stroke();
      ctx.fillStyle = '#5c3415';
      ctx.beginPath(); ctx.arc(s * 0.78, -s * 0.15, s * 0.18, 0, Math.PI * 2); ctx.fill();
      drawEyes(ctx, s * 0.05, -s * 0.4, s * 0.12, s * 0.065);
      break;
    }
    case 'surfer': {
      // Curved surfboard
      ctx.save(); ctx.rotate(-0.18);
      ctx.fillStyle = upgraded ? '#0ea5e9' : '#38bdf8';
      ctx.strokeStyle = strokeCol;
      ctx.beginPath(); ctx.ellipse(0, s * 0.62, s * 0.92, s * 0.22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-s * 0.28, -s * 0.15, s * 0.56, s * 0.58);
      ctx.fillStyle = '#c98a5f';
      ctx.beginPath(); ctx.arc(0, -s * 0.42, s * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1c1917';
      ctx.beginPath(); ctx.arc(0, -s * 0.52, s * 0.3, Math.PI, Math.PI * 2); ctx.fill();
      drawEyes(ctx, s * 0.06, -s * 0.4, s * 0.11, s * 0.06);
      break;
    }
    case 'shaman': {
      // Tiki mask & glowing staff
      ctx.fillStyle = '#15803d';
      ctx.beginPath(); ctx.ellipse(0, s * 0.22, s * 0.5, s * 0.56, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = upgraded ? '#f59e0b' : '#92400e';
      ctx.fillRect(-s * 0.36, -s * 0.68, s * 0.72, s * 0.66);
      ctx.fillStyle = '#fde047';
      drawEyes(ctx, 0, -s * 0.42, s * 0.16, s * 0.09, '#fef08a');
      // Staff
      ctx.strokeStyle = '#78350f'; ctx.lineWidth = Math.max(2, s * 0.12);
      ctx.beginPath(); ctx.moveTo(s * 0.62, s * 0.78); ctx.lineTo(s * 0.62, -s * 0.65); ctx.stroke();
      ctx.fillStyle = upgraded ? '#38bdf8' : '#84cc16';
      ctx.beginPath(); ctx.arc(s * 0.62, -s * 0.72, s * 0.2, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'colossus': {
      // Towering Tiki stone guardian
      ctx.fillStyle = upgraded ? '#ca8a04' : '#78716c';
      ctx.strokeStyle = strokeCol;
      ctx.fillRect(-s * 0.58, -s * 0.78, s * 1.16, s * 1.52);
      ctx.strokeRect(-s * 0.58, -s * 0.78, s * 1.16, s * 1.52);
      ctx.fillStyle = '#292524';
      ctx.fillRect(-s * 0.38, -s * 0.08, s * 0.76, s * 0.24);
      ctx.fillStyle = '#fde047';
      drawEyes(ctx, 0, -s * 0.42, s * 0.24, s * 0.11, upgraded ? '#38bdf8' : '#facc15');
      // Feathered crown
      for (let i = -2; i <= 2; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#fde047';
        ctx.fillRect(i * s * 0.2 - s * 0.07, -s * 1.02, s * 0.14, s * 0.26);
      }
      break;
    }

    // ===== JUMBA'S EXPERIMENTS =====
    case 'sparky': {
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = upgraded ? '#38bdf8' : '#a16207';
      ctx.beginPath(); ctx.ellipse(0, s * 0.05, s * 0.52, s * 0.56, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Lightning horns
      ctx.fillStyle = upgraded ? '#38bdf8' : '#f59e0b';
      ctx.beginPath(); ctx.moveTo(-s * 0.25, -s * 0.45); ctx.lineTo(-s * 0.5, -s * 0.96); ctx.lineTo(-s * 0.08, -s * 0.52); ctx.fill();
      ctx.beginPath(); ctx.moveTo(s * 0.25, -s * 0.45); ctx.lineTo(s * 0.5, -s * 0.96); ctx.lineTo(s * 0.08, -s * 0.52); ctx.fill();
      drawEyes(ctx, 0, -s * 0.05, s * 0.18, s * 0.11, '#0f172a', '#fff');
      break;
    }
    case 'babyfier': {
      ctx.fillStyle = upgraded ? '#ec4899' : '#f9a8d4';
      ctx.beginPath(); ctx.arc(0, s * 0.06, s * 0.62, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-s * 0.45, -s * 0.52, s * 0.22, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(s * 0.45, -s * 0.52, s * 0.22, 0, Math.PI * 2); ctx.fill();
      drawEyes(ctx, 0, 0, s * 0.22, s * 0.12, '#0f172a', '#fff');
      break;
    }
    case 'sample': {
      ctx.fillStyle = '#fb923c';
      ctx.beginPath(); ctx.ellipse(0, s * 0.12, s * 0.55, s * 0.58, 0, 0, Math.PI * 2); ctx.fill();
      // Boombox speakers
      ctx.fillStyle = '#1f2937';
      ctx.beginPath(); ctx.arc(-s * 0.52, -s * 0.55, s * 0.26, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(s * 0.52, -s * 0.55, s * 0.26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = upgraded ? '#38bdf8' : '#fde047';
      ctx.beginPath(); ctx.arc(-s * 0.52, -s * 0.55, s * 0.1, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(s * 0.52, -s * 0.55, s * 0.1, 0, Math.PI * 2); ctx.fill();
      drawEyes(ctx, 0, -s * 0.05, s * 0.18, s * 0.09);
      break;
    }
    case 'siren': {
      // Flying wings + pink alien silhouette
      ctx.fillStyle = upgraded ? 'rgba(253,224,71,0.75)' : 'rgba(244,114,182,0.55)';
      ctx.beginPath(); ctx.ellipse(-s * 0.62, -s * 0.1, s * 0.45, s * 0.24, -0.45, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(s * 0.62, -s * 0.1, s * 0.45, s * 0.24, 0.45, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f472b6';
      ctx.beginPath(); ctx.ellipse(0, s * 0.08, s * 0.44, s * 0.58, 0, 0, Math.PI * 2); ctx.fill();
      // Antennae
      ctx.strokeStyle = '#db2777'; ctx.lineWidth = Math.max(1.8, s * 0.1);
      ctx.beginPath(); ctx.moveTo(-s * 0.18, -s * 0.4); ctx.quadraticCurveTo(-s * 0.58, -s * 1.0, -s * 0.25, -s * 0.85); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 0.18, -s * 0.4); ctx.quadraticCurveTo(s * 0.58, -s * 1.0, s * 0.25, -s * 0.85); ctx.stroke();
      drawEyes(ctx, 0, -s * 0.14, s * 0.16, s * 0.1, '#0f172a', '#fff');
      break;
    }
    case 'richter': {
      ctx.fillStyle = upgraded ? '#9333ea' : '#7e22ce';
      ctx.strokeStyle = strokeCol;
      ctx.beginPath(); ctx.ellipse(0, s * 0.1, s * 0.72, s * 0.68, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Big rocky fists
      ctx.fillStyle = '#581c87';
      ctx.beginPath(); ctx.arc(-s * 0.72, s * 0.35, s * 0.28, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(s * 0.72, s * 0.35, s * 0.28, 0, Math.PI * 2); ctx.fill();
      drawEyes(ctx, 0, -s * 0.16, s * 0.22, s * 0.11, '#fde047');
      break;
    }
    case 'exp626': {
      // Iconic blue 626! Extra pair of arms when upgraded
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * s * 0.46, -s * 0.34);
        ctx.rotate(side * -0.5);
        ctx.fillStyle = '#2563eb';
        ctx.beginPath(); ctx.ellipse(0, -s * 0.34, s * 0.2, s * 0.52, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f472b6';
        ctx.beginPath(); ctx.ellipse(0, -s * 0.32, s * 0.1, s * 0.32, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      if (upgraded) {
        ctx.fillStyle = '#1d4ed8';
        ctx.beginPath(); ctx.ellipse(-s * 0.68, s * 0.15, s * 0.24, s * 0.11, -0.35, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(s * 0.68, s * 0.15, s * 0.24, s * 0.11, 0.35, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#2563eb';
      ctx.beginPath(); ctx.ellipse(0, s * 0.22, s * 0.54, s * 0.54, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#60a5fa';
      ctx.beginPath(); ctx.ellipse(0, s * 0.34, s * 0.32, s * 0.28, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2563eb';
      ctx.beginPath(); ctx.ellipse(0, -s * 0.24, s * 0.48, s * 0.38, 0, 0, Math.PI * 2); ctx.fill();
      drawEyes(ctx, 0, -s * 0.28, s * 0.2, s * 0.13, '#0f172a', '#fff');
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath(); ctx.ellipse(0, -s * 0.14, s * 0.13, s * 0.09, 0, 0, Math.PI * 2); ctx.fill();
      break;
    }

    // ===== GALACTIC FEDERATION =====
    case 'cadet': {
      ctx.fillStyle = '#93c5fd';
      ctx.fillRect(-s * 0.38, -s * 0.1, s * 0.76, s * 0.78);
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath(); ctx.arc(0, -s * 0.38, s * 0.34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(-s * 0.26, -s * 0.46, s * 0.52, s * 0.18); // visor
      // Laser rifle
      ctx.fillStyle = upgraded ? '#fde047' : '#334155';
      ctx.fillRect(s * 0.25, -s * 0.02, s * 0.65, s * 0.14);
      break;
    }
    case 'drone': {
      // Hover disc with energy shield
      ctx.fillStyle = upgraded ? '#38bdf8' : '#cbd5e1';
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.66, s * 0.34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.ellipse(0, -s * 0.12, s * 0.32, s * 0.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(0, -s * 0.12, s * 0.11, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'trooper': {
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(-s * 0.46, -s * 0.18, s * 0.92, s * 0.88);
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.arc(0, -s * 0.44, s * 0.34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(-s * 0.28, -s * 0.5, s * 0.56, s * 0.18);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(s * 0.26, -s * 0.04, s * 0.72, s * 0.18);
      if (upgraded) ctx.fillRect(s * 0.26, s * 0.2, s * 0.72, s * 0.16);
      break;
    }
    case 'sentinel': {
      ctx.fillStyle = upgraded ? '#475569' : '#64748b';
      ctx.strokeStyle = strokeCol;
      ctx.fillRect(-s * 0.56, -s * 0.42, s * 1.12, s * 1.12);
      ctx.strokeRect(-s * 0.56, -s * 0.42, s * 1.12, s * 1.12);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-s * 0.36, -s * 0.2, s * 0.72, s * 0.2);
      break;
    }
    case 'cruiser': {
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.moveTo(s * 0.88, 0); ctx.lineTo(-s * 0.56, -s * 0.46); ctx.lineTo(-s * 0.34, 0); ctx.lineTo(-s * 0.56, s * 0.46); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath(); ctx.ellipse(s * 0.15, 0, s * 0.26, s * 0.14, 0, 0, Math.PI * 2); ctx.fill();
      // Thruster glow
      ctx.fillStyle = upgraded ? '#fde047' : '#f97316';
      ctx.beginPath(); ctx.arc(-s * 0.52, 0, s * 0.18, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'gantuTitan': {
      ctx.fillStyle = '#334155';
      ctx.beginPath(); ctx.ellipse(0, s * 0.12, s * 0.72, s * 0.72, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-s * 0.58, -s * 0.1, s * 1.16, s * 0.22); // armor belt
      ctx.fillStyle = '#475569';
      ctx.beginPath(); ctx.arc(0, -s * 0.52, s * 0.36, 0, Math.PI * 2); ctx.fill();
      drawEyes(ctx, 0, -s * 0.52, s * 0.15, s * 0.08, '#fde047');
      break;
    }

    // ===== HÄMSTERVIEL'S EMPIRE =====
    case 'minion': {
      if (upgraded) {
        ctx.fillStyle = '#dc2626';
        ctx.beginPath(); ctx.moveTo(-s * 0.65, s * 0.65); ctx.lineTo(0, -s * 0.2); ctx.lineTo(s * 0.3, s * 0.65); ctx.fill();
      }
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.ellipse(0, s * 0.15, s * 0.48, s * 0.52, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-s * 0.3, -s * 0.38, s * 0.16, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(s * 0.3, -s * 0.38, s * 0.16, 0, Math.PI * 2); ctx.fill();
      drawEyes(ctx, 0, -s * 0.06, s * 0.14, s * 0.07);
      break;
    }
    case 'leroyUnit': {
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * s * 0.42, -s * 0.32);
        ctx.rotate(side * -0.95);
        ctx.fillStyle = '#dc2626';
        ctx.beginPath(); ctx.ellipse(0, -s * 0.34, s * 0.17, s * 0.52, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = upgraded ? '#b91c1c' : '#dc2626';
      ctx.beginPath(); ctx.ellipse(0, s * 0.12, s * 0.52, s * 0.56, 0, 0, Math.PI * 2); ctx.fill();
      drawEyes(ctx, 0, -s * 0.15, s * 0.18, s * 0.11, '#111', '#fde047');
      break;
    }
    case 'turret': {
      ctx.fillStyle = '#52525b';
      ctx.fillRect(-s * 0.46, s * 0.1, s * 0.92, s * 0.62);
      ctx.fillStyle = '#71717a';
      ctx.beginPath(); ctx.arc(0, -s * 0.08, s * 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#18181b';
      ctx.fillRect(s * 0.16, -s * 0.2, s * 0.72, s * 0.2);
      ctx.fillStyle = upgraded ? '#f97316' : '#ef4444';
      ctx.beginPath(); ctx.arc(0, -s * 0.08, s * 0.12, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'fibber': {
      ctx.fillStyle = upgraded ? '#ea580c' : '#f97316';
      ctx.beginPath(); ctx.ellipse(0, s * 0.1, s * 0.56, s * 0.56, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.moveTo(-s * 0.1, -s * 0.45); ctx.lineTo(s * 0.25, -s * 0.92); ctx.lineTo(s * 0.18, -s * 0.42); ctx.fill();
      drawEyes(ctx, 0, -s * 0.08, s * 0.2, s * 0.1, '#7f1d1d', '#fef08a');
      break;
    }
    case 'amnesio': {
      ctx.fillStyle = 'rgba(147, 51, 234, 0.85)';
      ctx.beginPath();
      ctx.arc(0, -s * 0.18, s * 0.48, Math.PI, Math.PI * 2);
      ctx.lineTo(s * 0.48, s * 0.55); ctx.lineTo(s * 0.18, s * 0.35); ctx.lineTo(0, s * 0.62); ctx.lineTo(-s * 0.2, s * 0.35); ctx.lineTo(-s * 0.48, s * 0.55);
      ctx.closePath(); ctx.fill();
      drawEyes(ctx, 0, -s * 0.15, s * 0.18, s * 0.11, upgraded ? '#fde047' : '#38bdf8');
      break;
    }
    case 'warbot': {
      ctx.fillStyle = '#18181b';
      ctx.strokeStyle = upgraded ? '#fde047' : '#dc2626';
      ctx.fillRect(-s * 0.64, -s * 0.52, s * 1.28, s * 1.2);
      ctx.strokeRect(-s * 0.64, -s * 0.52, s * 1.28, s * 1.2);
      // Glowing red visor
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-s * 0.44, -s * 0.28, s * 0.88, s * 0.2);
      // Shoulder cannons
      ctx.fillStyle = '#52525b';
      ctx.fillRect(-s * 0.78, -s * 0.78, s * 0.28, s * 0.45);
      ctx.fillRect(s * 0.5, -s * 0.78, s * 0.28, s * 0.45);
      break;
    }

    default: {
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath(); ctx.arc(0, 0, s * 0.52, 0, Math.PI * 2); ctx.fill();
    }
  }

  ctx.restore();
}
