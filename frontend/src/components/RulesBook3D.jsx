import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';

const PAGE_W = 2.06;
const PAGE_H = 2.84;
const COVER_W = 2.16;
const COVER_H = 2.98;
const COVER_THICK = 0.044;
const BLOCK_THICK = 0.24;
const ARCH_HEIGHT = 0.095; // Physical open-page curve rise from spine gutter!

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapLines(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (let i = 0; i < words.length; i++) {
    const test = cur ? `${cur} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && cur) {
      lines.push(cur);
      cur = words[i];
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// Resting arch curve Z offset for open book page (`u`: 0 = spine -> 1 = fore-edge)
function archProfile(u) {
  return Math.sin(u * Math.PI * 0.88) * ARCH_HEIGHT;
}

// Build a physically curved 3D resting paper block (arched page surface + curved stepped side/top/bottom edges!)
function createArchedPageBlockGeometry(side) {
  const segX = 24;
  const geom = new THREE.PlaneGeometry(PAGE_W, PAGE_H, segX, 1);
  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const rawX = pos.getX(i); // -PAGE_W/2 .. +PAGE_W/2
    const u =
      side === 'right'
        ? (rawX + PAGE_W / 2) / PAGE_W // 0 at spine (left edge) -> 1 at outer fore-edge
        : 1 - (rawX + PAGE_W / 2) / PAGE_W; // 0 at spine (right edge) -> 1 at outer fore-edge

    const xWorld = side === 'right' ? u * PAGE_W : -u * PAGE_W;
    const zArch = archProfile(u);
    pos.setX(i, xWorld);
    pos.setZ(i, zArch);

    // Subtle vertex ambient occlusion crease shadow right inside the binding gutter!
    const gutterAO = u < 0.16 ? 0.56 + 0.44 * (u / 0.16) : 1.0;
    colors[i * 3] = gutterAO;
    colors[i * 3 + 1] = gutterAO * 0.985;
    colors[i * 3 + 2] = gutterAO * 0.96;
  }

  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

// Build matching 3D fore-edge/top/bottom skirt wall under the curved resting page
function createArchedSkirtGeometry(side) {
  const segX = 24;
  const positions = [];
  const uvs = [];
  const indices = [];
  let vCursor = 0;

  const addQuad = (ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, uvScaleX = 1) => {
    positions.push(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz);
    uvs.push(0, 0, uvScaleX, 0, uvScaleX, 1, 0, 1);
    indices.push(vCursor, vCursor + 1, vCursor + 2, vCursor, vCursor + 2, vCursor + 3);
    vCursor += 4;
  };

  // Top & Bottom arched paper edges matching `archProfile(u)` down to bottom plane `z = -1` (scaled cleanly!)
  for (let i = 0; i < segX; i++) {
    const u0 = i / segX;
    const u1 = (i + 1) / segX;
    const x0 = side === 'right' ? u0 * PAGE_W : -u0 * PAGE_W;
    const x1 = side === 'right' ? u1 * PAGE_W : -u1 * PAGE_W;
    const z0 = archProfile(u0);
    const z1 = archProfile(u1);

    // Top edge (+PAGE_H/2)
    if (side === 'right') {
      addQuad(x0, PAGE_H / 2, -1, x1, PAGE_H / 2, -1, x1, PAGE_H / 2, z1, x0, PAGE_H / 2, z0);
      addQuad(x1, -PAGE_H / 2, -1, x0, -PAGE_H / 2, -1, x0, -PAGE_H / 2, z0, x1, -PAGE_H / 2, z1);
    } else {
      addQuad(x1, PAGE_H / 2, -1, x0, PAGE_H / 2, -1, x0, PAGE_H / 2, z0, x1, PAGE_H / 2, z1);
      addQuad(x0, -PAGE_H / 2, -1, x1, -PAGE_H / 2, -1, x1, -PAGE_H / 2, z1, x0, -PAGE_H / 2, z0);
    }
  }

  // Outer Fore-edge wall (at `u = 1`)
  const xOuter = side === 'right' ? PAGE_W : -PAGE_W;
  const zOuter = archProfile(1);
  if (side === 'right') {
    addQuad(xOuter, -PAGE_H / 2, -1, xOuter, PAGE_H / 2, -1, xOuter, PAGE_H / 2, zOuter, xOuter, -PAGE_H / 2, zOuter);
    // Inner Spine wall (at `x = 0`, seals vertical hollow gap!)
    addQuad(0, PAGE_H / 2, -1, 0, -PAGE_H / 2, -1, 0, -PAGE_H / 2, 0, 0, PAGE_H / 2, 0);
    // Bottom cap (at `z = -1`, seals underside!)
    addQuad(0, -PAGE_H / 2, -1, 0, PAGE_H / 2, -1, xOuter, PAGE_H / 2, -1, xOuter, -PAGE_H / 2, -1);
  } else {
    addQuad(xOuter, PAGE_H / 2, -1, xOuter, -PAGE_H / 2, -1, xOuter, -PAGE_H / 2, zOuter, xOuter, PAGE_H / 2, zOuter);
    addQuad(0, -PAGE_H / 2, -1, 0, PAGE_H / 2, -1, 0, PAGE_H / 2, 0, 0, -PAGE_H / 2, 0);
    addQuad(xOuter, -PAGE_H / 2, -1, xOuter, PAGE_H / 2, -1, 0, PAGE_H / 2, -1, 0, -PAGE_H / 2, -1);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

// Keep bottom plate & side/spine walls aligned flush with cover while top matches arched page seam cleanly!
function setSkirtThickness(geom, thickness, archScale = 1, restTopZ = null) {
  const pos = geom.attributes.position;
  // Last 4 vertices form the flat bottom plate (all 4 vertices sit at z = -thickness);
  // Preceding quads have vertices (0,1) at bottom (-thickness) and (2,3) at top arch.
  const wallLimit = pos.count - 4;
  for (let i = 0; i < wallLimit; i += 4) {
    pos.setZ(i, -thickness);
    pos.setZ(i + 1, -thickness);
    if (restTopZ) {
      pos.setZ(i + 2, restTopZ[i + 2] * archScale);
      pos.setZ(i + 3, restTopZ[i + 3] * archScale);
    }
  }
  for (let i = wallLimit; i < pos.count; i++) {
    pos.setZ(i, -thickness);
  }
  pos.needsUpdate = true;
}

function createSoftContactShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
  g.addColorStop(0, 'rgba(2, 6, 14, 0.56)');
  g.addColorStop(0.5, 'rgba(2, 6, 14, 0.25)');
  g.addColorStop(0.84, 'rgba(2, 6, 14, 0.05)');
  g.addColorStop(1, 'rgba(2, 6, 14, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createPaperEdgeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#bca476';
  ctx.fillRect(0, 0, 128, 512);
  for (let x = 0; x < 128; x += 2) {
    const shade = 146 + Math.sin(x * 0.72) * 14 + ((x * 37) % 21);
    ctx.fillStyle = `rgb(${shade + 25}, ${shade + 7}, ${shade - 26})`;
    ctx.fillRect(x, 0, 1, 512);
  }
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, 'rgba(58, 39, 18, 0.28)');
  grad.addColorStop(0.08, 'rgba(58, 39, 18, 0)');
  grad.addColorStop(0.92, 'rgba(58, 39, 18, 0)');
  grad.addColorStop(1, 'rgba(58, 39, 18, 0.3)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSpineTexture(leatherImg) {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (leatherImg) {
    ctx.drawImage(leatherImg, 0, 0, 160, 1024);
  } else {
    ctx.fillStyle = '#2d180b';
    ctx.fillRect(0, 0, 160, 1024);
  }
  const g = ctx.createLinearGradient(0, 0, 160, 0);
  g.addColorStop(0, 'rgba(0,0,0,0.45)');
  g.addColorStop(0.35, 'rgba(255,215,150,0.08)');
  g.addColorStop(0.65, 'rgba(255,215,150,0.04)');
  g.addColorStop(1, 'rgba(0,0,0,0.52)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 160, 1024);

  const ribPositions = [95, 235, 789, 929];
  for (const ry of ribPositions) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(10, ry - 6, 140, 14);
    ctx.fillStyle = 'rgba(208, 172, 96, 0.48)';
    ctx.fillRect(12, ry - 2, 136, 4);
  }

  ctx.save();
  ctx.translate(80, 512);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 28px "Cormorant Garamond", Georgia, serif';
  ctx.fillStyle = 'rgba(222, 188, 114, 0.72)';
  ctx.fillText('RULES NUSANTARA', 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function drawCoverCanvas(canvas, kind, assets) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const s = w / 860;
  const bg = kind === 'front-cover' ? assets.leatherFront : assets.leatherBack;

  if (bg) {
    ctx.drawImage(bg, 0, 0, w, h);
  } else {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#4a2b18');
    g.addColorStop(0.55, '#30190c');
    g.addColorStop(1, '#1c0d05');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  const padL = (kind === 'front-cover' ? 76 : 46) * s;
  const padR = (kind === 'front-cover' ? 46 : 76) * s;
  const padY = 48 * s;
  const fw = w - padL - padR;
  const fh = h - padY * 2;

  ctx.strokeStyle = 'rgba(208, 172, 96, 0.65)';
  ctx.lineWidth = 3 * s;
  ctx.strokeRect(padL, padY, fw, fh);

  ctx.strokeStyle = 'rgba(208, 172, 96, 0.28)';
  ctx.lineWidth = 1.5 * s;
  ctx.strokeRect(padL + 12 * s, padY + 12 * s, fw - 24 * s, fh - 24 * s);

  const cx = padL + fw / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (kind === 'front-cover') {
    ctx.font = `600 ${Math.round(20 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = 'rgba(212, 176, 102, 0.88)';
    ctx.fillText('PERATURAN RESMI', cx, padY + 64 * s);
  }

  const logoSize = 166 * s;
  const ly = h * (kind === 'front-cover' ? 0.41 : 0.42);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cx - logoSize / 2 - 6 * s, ly - logoSize / 2 - 6 * s, logoSize + 12 * s, logoSize + 12 * s, 30 * s);
  ctx.fillStyle = '#9c7738';
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(cx - logoSize / 2, ly - logoSize / 2, logoSize, logoSize, 24 * s);
  ctx.clip();
  if (assets.logo) {
    ctx.filter = 'sepia(22%) contrast(96%)';
    ctx.drawImage(assets.logo, cx - logoSize / 2, ly - logoSize / 2, logoSize, logoSize);
    ctx.filter = 'none';
  }
  ctx.restore();

  const ruleY1 = ly + logoSize / 2 + 46 * s;
  const grad1 = ctx.createLinearGradient(cx - 110 * s, 0, cx + 110 * s, 0);
  grad1.addColorStop(0, 'rgba(208,172,96,0)');
  grad1.addColorStop(0.5, 'rgba(208,172,96,0.9)');
  grad1.addColorStop(1, 'rgba(208,172,96,0)');
  ctx.fillStyle = grad1;
  ctx.fillRect(cx - 110 * s, ruleY1, 220 * s, 2 * s);

  ctx.font = `700 ${Math.round(60 * s)}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.fillText('RULES NUSANTARA', cx + 2 * s, ruleY1 + 66 * s);
  ctx.fillStyle = '#eed9aa';
  ctx.fillText('RULES NUSANTARA', cx, ruleY1 + 64 * s);

  ctx.fillRect(cx - 110 * s, ruleY1 + 122 * s, 220 * s, 2 * s);

  if (kind === 'front-cover') {
    ctx.font = `600 ${Math.round(20 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = 'rgba(218, 194, 144, 0.9)';
    ctx.fillText('NUSANTARA INDONESIA ROBLOX ROLEPLAY', cx, h - padY - 72 * s);

    ctx.font = `italic ${Math.round(22 * s)}px "EB Garamond", Georgia, serif`;
    ctx.fillStyle = 'rgba(208, 172, 96, 0.85)';
    ctx.fillText('Ketuk atau tarik sampul untuk membuka →', cx, h - padY - 34 * s);
  } else {
    ctx.font = `italic ${Math.round(24 * s)}px "EB Garamond", Georgia, serif`;
    ctx.fillStyle = 'rgba(216, 190, 140, 0.82)';
    ctx.fillText('Menjaga Persatuan, Menegakkan Ketertiban', cx, ruleY1 + 178 * s);
  }
}

function drawEndpaperCanvas(canvas, kind, assets) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const s = w / 860;
  const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 40 * s, w * 0.5, h * 0.5, w * 0.8);
  g.addColorStop(0, '#2e190d');
  g.addColorStop(1, '#160b05');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(201, 165, 90, 0.34)';
  ctx.lineWidth = 2 * s;
  ctx.strokeRect(42 * s, 42 * s, w - 84 * s, h - 84 * s);

  if (assets.logo) {
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.roundRect(w / 2 - 74 * s, h / 2 - 110 * s, 148 * s, 148 * s, 26 * s);
    ctx.clip();
    ctx.filter = 'sepia(50%)';
    ctx.drawImage(assets.logo, w / 2 - 74 * s, h / 2 - 110 * s, 148 * s, 148 * s);
    ctx.restore();
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(208, 172, 96, 0.8)';
  ctx.font = `700 ${Math.round(32 * s)}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillText(
    kind === 'endpaper-front' ? 'RULES NUSANTARA' : 'AKHIR DOKUMEN',
    w / 2,
    h / 2 + 88 * s
  );
  ctx.font = `500 ${Math.round(18 * s)}px "JetBrains Mono", monospace`;
  ctx.fillStyle = 'rgba(176, 146, 92, 0.7)';
  ctx.fillText('NUSANTARA INDONESIA ROBLOX ROLEPLAY', w / 2, h / 2 + 124 * s);
}

function drawPaperPageCanvas(canvas, pageObj, side, assets, regulation, totalPages) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const s = w / 860;

  const bgImg = side === 'left' ? assets.paperLeft : assets.paperRight;
  if (bgImg) {
    ctx.drawImage(bgImg, 0, 0, w, h);
  } else {
    ctx.fillStyle = '#cfba8f';
    ctx.fillRect(0, 0, w, h);
  }

  const marginLeft = (side === 'left' ? 54 : 68) * s;
  const marginRight = (side === 'left' ? 68 : 54) * s;
  const contentW = w - marginLeft - marginRight;

  if (pageObj.kind === 'muka-surat') {
    ctx.strokeStyle = 'rgba(74, 53, 30, 0.42)';
    ctx.lineWidth = 3 * s;
    ctx.strokeRect(marginLeft, 54 * s, contentW, h - 108 * s);
    ctx.lineWidth = 1 * s;
    ctx.strokeRect(marginLeft + 10 * s, 64 * s, contentW - 20 * s, h - 128 * s);

    const cx = marginLeft + contentW / 2;
    if (assets.logo) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(cx - 56 * s, h * 0.22, 112 * s, 112 * s, 22 * s);
      ctx.clip();
      ctx.filter = 'sepia(30%)';
      ctx.drawImage(assets.logo, cx - 56 * s, h * 0.22, 112 * s, 112 * s);
      ctx.restore();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#632010';
    ctx.font = `700 ${Math.round(18 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('PERATURAN RESMI KOMUNITAS', cx, h * 0.37);

    ctx.fillStyle = '#22150b';
    ctx.font = `700 ${Math.round(50 * s)}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillText('RULES NUSANTARA', cx, h * 0.435);

    ctx.fillStyle = '#412d1a';
    ctx.font = `600 ${Math.round(25 * s)}px "EB Garamond", Georgia, serif`;
    ctx.fillText('Nusantara Indonesia Roblox Roleplay (NIRR)', cx, h * 0.485);

    ctx.fillStyle = 'rgba(74, 53, 30, 0.45)';
    ctx.fillRect(cx - 95 * s, h * 0.535, 190 * s, 2 * s);

    ctx.fillStyle = '#322114';
    ctx.font = `700 ${Math.round(24 * s)}px "EB Garamond", Georgia, serif`;
    ctx.fillText('Ditetapkan oleh:', cx, h * 0.59);
    ctx.font = `400 ${Math.round(24 * s)}px "EB Garamond", Georgia, serif`;
    ctx.fillText(regulation.enactedBy || 'Founder & Co-Founder NIRR', cx, h * 0.625);

    ctx.font = `700 ${Math.round(24 * s)}px "EB Garamond", Georgia, serif`;
    ctx.fillText('Edisi Resmi:', cx, h * 0.685);
    ctx.font = `400 ${Math.round(24 * s)}px "EB Garamond", Georgia, serif`;
    ctx.fillText(regulation.enactedDate || 'Nusantara Emas V5', cx, h * 0.72);

    ctx.font = `italic ${Math.round(22 * s)}px "EB Garamond", Georgia, serif`;
    ctx.fillStyle = '#4f3924';
    ctx.fillText(
      `${regulation.stats?.babCount || 15} BAB • ${regulation.stats?.pasalCount || 23} Pasal • ${totalPages} Halaman`,
      cx,
      h * 0.8
    );
    return;
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#5c4630';
  ctx.font = `700 ${Math.round(17 * s)}px "Plus Jakarta Sans", sans-serif`;
  const hdrTitle =
    pageObj.kind === 'toc' ? 'RULES NUSANTARA' : (pageObj.sectionTitle || 'RULES NUSANTARA').toUpperCase();
  ctx.fillText(hdrTitle.slice(0, 44), marginLeft, 66 * s);

  ctx.textAlign = 'right';
  ctx.fillText(pageObj.kind === 'toc' ? 'DAFTAR ISI' : 'NIRR', w - marginRight, 66 * s);

  ctx.fillStyle = 'rgba(74, 53, 30, 0.28)';
  ctx.fillRect(marginLeft, 82 * s, contentW, 2 * s);

  ctx.fillStyle = 'rgba(74, 53, 30, 0.2)';
  ctx.fillRect(marginLeft, h - 78 * s, contentW, 1.5 * s);
  ctx.font = `500 ${Math.round(18 * s)}px "JetBrains Mono", monospace`;
  ctx.fillStyle = '#5c4630';
  ctx.textAlign = 'left';
  ctx.fillText(
    pageObj.pageNum % 2 === 0 ? `Hal. ${pageObj.pageNum}` : 'Rules Nusantara',
    marginLeft,
    h - 48 * s
  );
  ctx.textAlign = 'right';
  ctx.fillText(pageObj.pageNum % 2 === 1 ? `Hal. ${pageObj.pageNum}` : 'NIRR', w - marginRight, h - 48 * s);

  if (pageObj.kind === 'toc') {
    const cx = marginLeft + contentW / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#22150b';
    ctx.font = `700 ${Math.round(34 * s)}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillText('DAFTAR ISI', cx, 134 * s);

    let y = 186 * s;
    const entries = regulation.toc || [];
    for (let idx = 0; idx < entries.length; idx++) {
      const entry = entries[idx];
      ctx.font = `500 ${Math.round(22 * s)}px "EB Garamond", Georgia, serif`;
      ctx.fillStyle = '#28190d';
      ctx.textAlign = 'left';
      let lbl = entry.label;
      while (lbl.length > 10 && ctx.measureText(lbl).width > contentW - 105 * s) {
        lbl = `${lbl.slice(0, -2)}…`;
      }
      ctx.fillText(lbl, marginLeft + 4 * s, y);

      ctx.font = `500 ${Math.round(19 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#523d28';
      ctx.textAlign = 'right';
      ctx.fillText(`Hal. ${entry.page}`, w - marginRight - 4 * s, y);

      ctx.fillStyle = 'rgba(74, 53, 30, 0.22)';
      ctx.fillRect(marginLeft, y + 14 * s, contentW, 1 * s);
      y += 54 * s;
    }
    return;
  }

  let y = 128 * s;
  const maxY = h - 102 * s;
  const blocks = pageObj.blocks || [];

  if (pageObj.isArchiveNote) {
    y = h * 0.42;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#22150b';
    ctx.font = `700 ${Math.round(32 * s)}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillText('CATATAN RESMI', marginLeft + contentW / 2, y);
    y += 48 * s;
  }

  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (y > maxY) break;

    if (b.type === 'bab') {
      y += 10 * s;
      ctx.fillStyle = 'rgba(74, 53, 30, 0.26)';
      ctx.fillRect(marginLeft, y - 24 * s, contentW, 1.5 * s);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#22150b';
      ctx.font = `700 ${Math.round(32 * s)}px "Cormorant Garamond", Georgia, serif`;
      ctx.fillText(b.text, marginLeft + contentW / 2, y + 6 * s);
      y += 38 * s;

      if (b.subtitle) {
        ctx.fillStyle = '#632010';
        ctx.font = `700 ${Math.round(22 * s)}px "Plus Jakarta Sans", sans-serif`;
        const subLines = wrapLines(ctx, b.subtitle.toUpperCase(), contentW - 24 * s);
        for (const sl of subLines) {
          ctx.fillText(sl, marginLeft + contentW / 2, y);
          y += 28 * s;
        }
      }
      ctx.fillStyle = 'rgba(74, 53, 30, 0.26)';
      ctx.fillRect(marginLeft, y - 8 * s, contentW, 1.5 * s);
      y += 18 * s;
    } else if (b.type === 'pasal') {
      y += 10 * s;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#22150b';
      ctx.font = `700 ${Math.round(26 * s)}px "EB Garamond", Georgia, serif`;
      const lines = wrapLines(ctx, b.text, contentW);
      for (const l of lines) {
        if (y > maxY) break;
        ctx.fillText(l, marginLeft, y);
        y += 32 * s;
      }
      y += 6 * s;
    } else if (b.type === 'signature') {
      y += 6 * s;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#29190c';
      ctx.font = `600 ${Math.round(24 * s)}px "EB Garamond", Georgia, serif`;
      const lines = wrapLines(ctx, b.text, contentW - 20 * s);
      for (const l of lines) {
        if (y > maxY) break;
        ctx.fillText(l, marginLeft + contentW / 2, y);
        y += 30 * s;
      }
      y += 4 * s;
    } else if (b.type === 'item') {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#2e1e11';
      ctx.font = `400 ${Math.round(25.5 * s)}px "EB Garamond", Georgia, serif`;
      const lines = wrapLines(ctx, b.text, contentW - 18 * s);
      for (const l of lines) {
        if (y > maxY) break;
        ctx.fillText(l, marginLeft + 18 * s, y);
        y += 33 * s;
      }
      y += 7 * s;
    } else {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#2e1e11';
      ctx.font = `400 ${Math.round(26 * s)}px "EB Garamond", Georgia, serif`;
      const lines = wrapLines(ctx, b.text, contentW);
      for (const l of lines) {
        if (y > maxY) break;
        ctx.fillText(l, marginLeft, y);
        y += 34 * s;
      }
      y += 10 * s;
    }
  }
}

export default function RulesBook3D({ regulation, onReady }) {
  const containerRef = useRef(null);
  const [pageStatus, setPageStatus] = useState('Sampul Depan');
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  const bookPages = useMemo(() => {
    const list = [
      { kind: 'front-cover', pageNum: 1, title: 'Sampul Depan' },
      { kind: 'endpaper-front', pageNum: 2, title: 'Sampul Dalam' },
      { kind: 'muka-surat', pageNum: 3, title: 'Halaman Judul' },
      { kind: 'toc', pageNum: 4, title: 'Daftar Isi' }
    ];
    for (const pg of regulation.pages || []) {
      list.push({
        kind: 'content',
        pageNum: list.length + 1,
        title: pg.sectionTitle || `Halaman ${list.length + 1}`,
        sectionTitle: pg.sectionTitle,
        isArchiveNote: pg.isArchiveNote,
        blocks: pg.blocks || []
      });
    }
    list.push({ kind: 'endpaper-back', pageNum: list.length + 1, title: 'Sampul Dalam Belakang' });
    list.push({ kind: 'back-cover', pageNum: list.length + 1, title: 'Sampul Belakang' });
    if (list.length % 2 === 1) {
      list.splice(list.length - 1, 0, {
        kind: 'content',
        pageNum: list.length,
        title: 'Catatan Resmi',
        isArchiveNote: true,
        blocks: [{ type: 'paragraph', text: 'Akhir naskah Rules Nusantara NIRR.' }]
      });
    }
    return list;
  }, [regulation]);

  const numLeaves = bookPages.length / 2;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let disposed = false;
    let rafId = 0;

    const initW = Math.max(300, el.clientWidth);
    const initH = Math.max(360, el.clientHeight);
    const initIsMobile = initW < 768;
    const texW = initIsMobile ? 768 : 980;
    const texH = Math.round((texW * 1182) / 860);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, initW / initH, 0.1, 40);
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, initIsMobile ? 1.75 : 2));
    renderer.setSize(initW, initH);
    renderer.shadowMap.enabled = false;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.style.touchAction = 'none';
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xfff4e0, 0.92);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xffebd0, 0x101c30, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.38);
    keyLight.position.set(2.4, 4.0, 6.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x88c4ff, 0.45);
    rimLight.position.set(-4.2, -2.0, -3.2);
    scene.add(rimLight);

    // Soft floating radial contact shadow safely behind max 3D book rotation radius (never intersects book!)
    const contactShadowTex = createSoftContactShadowTexture();
    const contactShadowGeo = new THREE.PlaneGeometry(7.2, 5.4);
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72
    });
    const contactShadowMesh = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    contactShadowMesh.position.set(0, -0.1, -2.35);
    scene.add(contactShadowMesh);

    const assets = { leatherFront: null, leatherBack: null, paperLeft: null, paperRight: null, logo: null };
    const texCache = new Map();
    const fallbackPaper = new THREE.DataTexture(new Uint8Array([207, 186, 143, 255]), 1, 1);
    fallbackPaper.colorSpace = THREE.SRGBColorSpace;
    fallbackPaper.needsUpdate = true;

    const getPageTexture = (pageIdx, sideHint) => {
      if (pageIdx < 0 || pageIdx >= bookPages.length) return fallbackPaper;
      const pg = bookPages[pageIdx];
      const side = sideHint || (pageIdx % 2 === 1 ? 'left' : 'right');
      const key = `${pageIdx}:${side}`;
      if (texCache.has(key)) {
        const existing = texCache.get(key);
        texCache.delete(key);
        texCache.set(key, existing);
        return existing;
      }

      const canvas = document.createElement('canvas');
      canvas.width = texW;
      canvas.height = texH;
      if (pg.kind === 'front-cover' || pg.kind === 'back-cover') {
        drawCoverCanvas(canvas, pg.kind, assets);
      } else if (pg.kind === 'endpaper-front' || pg.kind === 'endpaper-back') {
        drawEndpaperCanvas(canvas, pg.kind, assets);
      } else {
        drawPaperPageCanvas(canvas, pg, side, assets, regulation, bookPages.length);
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
      texCache.set(key, tex);

      if (texCache.size > 18) {
        const oldestKey = texCache.keys().next().value;
        texCache.get(oldestKey)?.dispose();
        texCache.delete(oldestKey);
      }
      return tex;
    };

    const prewarmQueue = [];
    let warmTimer = 0;
    const scheduleWarm = () => {
      if (disposed || prewarmQueue.length === 0) {
        warmTimer = 0;
        return;
      }
      const nextIdx = prewarmQueue.shift();
      getPageTexture(nextIdx);
      warmTimer = window.setTimeout(scheduleWarm, 24);
    };

    const prewarmAround = (spread) => {
      const start = Math.max(0, spread * 2 - 4);
      const end = Math.min(bookPages.length - 1, spread * 2 + 5);
      for (let idx = start; idx <= end; idx++) {
        if (!texCache.has(`${idx}:${idx % 2 === 1 ? 'left' : 'right'}`)) {
          prewarmQueue.push(idx);
        }
      }
      if (!warmTimer && prewarmQueue.length > 0) {
        warmTimer = window.setTimeout(scheduleWarm, 24);
      }
    };

    // === Construct Physical 3D Book inside Centered Pivot (`outerPivot` rotates 360° in place!) ===
    const outerPivot = new THREE.Group();
    scene.add(outerPivot);
    const bookRoot = new THREE.Group();
    outerPivot.add(bookRoot);

    const paperEdgeTex = createPaperEdgeTexture();
    const initialSpineTex = createSpineTexture(null);

    const leatherBoardMat = new THREE.MeshStandardMaterial({
      color: 0x2b170b,
      roughness: 0.78,
      metalness: 0.06
    });
    const edgeMat = new THREE.MeshStandardMaterial({
      map: paperEdgeTex,
      roughness: 0.88,
      metalness: 0.02,
      side: THREE.DoubleSide
    });

    // 1. Front Cover Pivot
    const frontCoverPivot = new THREE.Group();
    bookRoot.add(frontCoverPivot);

    const frontFaceMat = new THREE.MeshStandardMaterial({
      map: fallbackPaper,
      roughness: 0.72,
      metalness: 0.08
    });
    const frontInnerMat = new THREE.MeshStandardMaterial({
      map: fallbackPaper,
      roughness: 0.8,
      metalness: 0.04
    });
    const frontCoverGeo = new THREE.BoxGeometry(COVER_W, COVER_H, COVER_THICK);
    const frontCoverMesh = new THREE.Mesh(frontCoverGeo, [
      leatherBoardMat,
      leatherBoardMat,
      leatherBoardMat,
      leatherBoardMat,
      frontFaceMat,
      frontInnerMat
    ]);
    frontCoverMesh.position.set(COVER_W / 2, 0, 0);
    frontCoverPivot.add(frontCoverMesh);

    // 2. Back Cover Pivot
    const backCoverPivot = new THREE.Group();
    bookRoot.add(backCoverPivot);

    const backInnerMat = new THREE.MeshStandardMaterial({
      map: fallbackPaper,
      roughness: 0.8,
      metalness: 0.04
    });
    const backOuterMat = new THREE.MeshStandardMaterial({
      map: fallbackPaper,
      roughness: 0.72,
      metalness: 0.08
    });
    const backCoverGeo = new THREE.BoxGeometry(COVER_W, COVER_H, COVER_THICK);
    const backCoverMesh = new THREE.Mesh(backCoverGeo, [
      leatherBoardMat,
      leatherBoardMat,
      leatherBoardMat,
      leatherBoardMat,
      backInnerMat,
      backOuterMat
    ]);
    backCoverMesh.position.set(COVER_W / 2, 0, 0);
    backCoverPivot.add(backCoverMesh);

    // 3. Solid Closed 360° Cylindrical Leather Spine (seals top/bottom & back spine joints completely!)
    const spineMat = new THREE.MeshStandardMaterial({
      map: initialSpineTex,
      roughness: 0.72,
      metalness: 0.08
    });
    const spineRadius = (BLOCK_THICK + COVER_THICK * 2) * 0.5;
    const spineGeo = new THREE.CylinderGeometry(
      spineRadius,
      spineRadius,
      COVER_H,
      24,
      1,
      false
    );
    const spineMesh = new THREE.Mesh(spineGeo, spineMat);
    spineMesh.rotation.y = Math.PI * 0.5;
    bookRoot.add(spineMesh);

    // 4. Arched 3D Paper Stacks (Closed Solid Stack + Curved Open Right & Left Stacks!)
    const rightPageFaceMat = new THREE.MeshStandardMaterial({
      map: fallbackPaper,
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.01
    });
    const leftPageFaceMat = new THREE.MeshStandardMaterial({
      map: fallbackPaper,
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.01
    });

    const closedBlockGeo = new THREE.BoxGeometry(PAGE_W, PAGE_H, 1);
    const closedRightBlock = new THREE.Mesh(closedBlockGeo, [
      edgeMat,
      edgeMat,
      edgeMat,
      edgeMat,
      rightPageFaceMat,
      edgeMat
    ]);
    bookRoot.add(closedRightBlock);

    const closedLeftBlock = new THREE.Mesh(closedBlockGeo, [
      edgeMat,
      edgeMat,
      edgeMat,
      edgeMat,
      leftPageFaceMat,
      edgeMat
    ]);
    bookRoot.add(closedLeftBlock);

    const rightArchGroup = new THREE.Group();
    const leftArchGroup = new THREE.Group();
    bookRoot.add(rightArchGroup);
    bookRoot.add(leftArchGroup);

    const archedRightGeo = createArchedPageBlockGeometry('right');
    const archedLeftGeo = createArchedPageBlockGeometry('left');
    const rightSkirtGeo = createArchedSkirtGeometry('right');
    const leftSkirtGeo = createArchedSkirtGeometry('left');
    const restRightSkirtTopZ = new Float32Array(rightSkirtGeo.attributes.position.count);
    for (let i = 0; i < restRightSkirtTopZ.length; i++) {
      restRightSkirtTopZ[i] = rightSkirtGeo.attributes.position.getZ(i);
    }
    const restLeftSkirtTopZ = new Float32Array(leftSkirtGeo.attributes.position.count);
    for (let i = 0; i < restLeftSkirtTopZ.length; i++) {
      restLeftSkirtTopZ[i] = leftSkirtGeo.attributes.position.getZ(i);
    }

    const rightArchedTop = new THREE.Mesh(archedRightGeo, rightPageFaceMat);
    const rightArchedSkirt = new THREE.Mesh(rightSkirtGeo, edgeMat);
    rightArchGroup.add(rightArchedTop);
    rightArchGroup.add(rightArchedSkirt);

    const leftArchedTop = new THREE.Mesh(archedLeftGeo, leftPageFaceMat);
    const leftArchedSkirt = new THREE.Mesh(leftSkirtGeo, edgeMat);
    leftArchGroup.add(leftArchedTop);
    leftArchGroup.add(leftArchedSkirt);

    // 5. Real-Time Curved 3D Turning Page Mesh (smoothly blends into resting arch!)
    const SEGS_X = 32;
    const SEGS_Y = 10;
    const turnGroup = new THREE.Group();
    turnGroup.visible = false;
    bookRoot.add(turnGroup);

    const turnFrontGeo = new THREE.PlaneGeometry(PAGE_W, PAGE_H, SEGS_X, SEGS_Y);
    const turnBackGeo = new THREE.PlaneGeometry(PAGE_W, PAGE_H, SEGS_X, SEGS_Y);
    const backUv = turnBackGeo.attributes.uv;
    for (let i = 0; i < backUv.count; i++) {
      backUv.setX(i, 1 - backUv.getX(i));
    }
    backUv.needsUpdate = true;
    const restFrontPos = new Float32Array(turnFrontGeo.attributes.position.array);

    const turnFrontMat = new THREE.MeshStandardMaterial({
      map: fallbackPaper,
      roughness: 0.88,
      metalness: 0.01,
      side: THREE.FrontSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });
    const turnBackMat = new THREE.MeshStandardMaterial({
      map: fallbackPaper,
      roughness: 0.88,
      metalness: 0.01,
      side: THREE.BackSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });

    const turnFrontMesh = new THREE.Mesh(turnFrontGeo, turnFrontMat);
    const turnBackMesh = new THREE.Mesh(turnBackGeo, turnBackMat);
    turnGroup.add(turnFrontMesh);
    turnGroup.add(turnBackMesh);

    function updateCurvedPage(progress, zRight, zLeft, cornerBias = -0.35) {
      const fPos = turnFrontGeo.attributes.position;
      const bPos = turnBackGeo.attributes.position;

      const clamped = Math.max(0.001, Math.min(0.999, progress));
      const baseTheta = -clamped * Math.PI;
      const archBell = Math.sin(clamped * Math.PI);
      const zSpineAnchor = zRight * (1 - clamped) + zLeft * clamped;

      for (let i = 0; i < fPos.count; i++) {
        const origX = restFrontPos[i * 3];
        const origY = restFrontPos[i * 3 + 1];

        const u = (origX + PAGE_W / 2) / PAGE_W;
        const v = origY / (PAGE_H / 2);

        const verticalDrag = (1 + cornerBias * v) * 0.22;
        const localTheta = Math.max(
          -Math.PI,
          Math.min(0, baseTheta - archBell * Math.sin(u * Math.PI * 0.88) * verticalDrag)
        );

        const r = u * PAGE_W;
        const restCurveZ = archProfile(u) * (1 - archBell * 0.35);
        const liftArch = archBell * Math.sin(u * Math.PI) * 0.22;

        const wx = r * Math.cos(localTheta);
        const wz =
          zSpineAnchor +
          restCurveZ -
          r * Math.sin(localTheta) +
          liftArch * Math.abs(Math.sin(localTheta * 0.5 + 0.5));
        const wy = origY;

        fPos.setXYZ(i, wx, wy, wz);
        const nx = Math.sin(localTheta) * 0.0024;
        const nz = -Math.cos(localTheta) * 0.0024;
        bPos.setXYZ(i, wx + nx, wy, wz + nz);
      }
      fPos.needsUpdate = true;
      bPos.needsUpdate = true;
      turnFrontGeo.computeVertexNormals();
      turnBackGeo.computeVertexNormals();
    }

    // === State, Interactive Page-Play Drag & PC/Mobile Zoom ===
    const state = {
      isMobile: initIsMobile,
      spread: 0,
      mobileStep: 0,
      flipAnim: null,
      liveDrag: null,
      orbitYaw: 0,
      orbitPitch: 0,
      resetOrbit: false,
      hoverYaw: 0,
      hoverPitch: 0,
      zoomScale: 1.0,
      panX: 0,
      panY: 0,
      targetCamX: 0,
      targetCamZ: 6.2,
      curCamX: 0,
      curCamY: -0.04,
      curCamZ: 6.2,
      curBookX: -PAGE_W / 2
    };

    const getMobileMaxStep = () => bookPages.length - 2;

    const mobileStepToTarget = (step) => {
      if (step <= 0) return { spread: 0, focus: 'center', pageNum: 1 };
      const pIdx = step + 1;
      if (pIdx >= bookPages.length - 1) {
        return { spread: numLeaves, focus: 'center', pageNum: bookPages.length };
      }
      const spread = Math.floor((pIdx + 1) / 2);
      const focus = pIdx % 2 === 1 ? 'left' : 'right';
      return { spread, focus, pageNum: pIdx + 1 };
    };

    const updateStatusText = (spread, mobileStep) => {
      if (state.isMobile) {
        const info = mobileStepToTarget(mobileStep);
        const pg = bookPages[info.pageNum - 1];
        setPageStatus(
          info.pageNum === 1
            ? 'Sampul Depan'
            : info.pageNum >= bookPages.length
            ? 'Sampul Belakang'
            : `Hal. ${info.pageNum} • ${pg?.title || ''}`
        );
      } else {
        if (spread <= 0) setPageStatus('Sampul Depan');
        else if (spread >= numLeaves) setPageStatus('Sampul Belakang');
        else {
          const rPg = bookPages[spread * 2];
          setPageStatus(`Hal. ${spread * 2}–${spread * 2 + 1} • ${rPg?.title || ''}`);
        }
      }
    };

    const thickForRight = (sp) => {
      const f = Math.min(1, Math.max(0, (sp - 1) / Math.max(1, numLeaves - 2)));
      return 0.016 + (BLOCK_THICK - 0.016) * (1 - f);
    };
    const thickForLeft = (sp) => {
      const f = Math.min(1, Math.max(0, (sp - 1) / Math.max(1, numLeaves - 2)));
      return 0.016 + (BLOCK_THICK - 0.016) * f;
    };

    const syncStaticMeshes = (spread, coverProgress = null) => {
      const openFrac =
        coverProgress !== null ? coverProgress : spread <= 0 || spread >= numLeaves ? 0 : 1;

      const rightThick = thickForRight(spread);
      const leftThick = thickForLeft(spread);

      frontFaceMat.map = getPageTexture(0, 'right');
      frontInnerMat.map = getPageTexture(1, 'left');
      backInnerMat.map = getPageTexture(bookPages.length - 2, 'right');
      backOuterMat.map = getPageTexture(bookPages.length - 1, 'left');

      if (spread <= 0) {
        frontCoverPivot.position.set(0, 0, BLOCK_THICK / 2 + COVER_THICK / 2);
        frontCoverPivot.rotation.y = 0;
        backCoverPivot.position.set(0, 0, -BLOCK_THICK / 2 - COVER_THICK / 2);
        backCoverPivot.rotation.y = 0;

        closedRightBlock.visible = true;
        closedLeftBlock.visible = false;
        rightArchGroup.visible = false;
        leftArchGroup.visible = false;

        closedRightBlock.scale.z = BLOCK_THICK;
        closedRightBlock.position.set(PAGE_W / 2, 0, 0);
        rightPageFaceMat.map = getPageTexture(2, 'right');

        spineMesh.visible = true;
        spineMesh.position.set(0.015, 0, 0);
        spineMesh.rotation.set(0, Math.PI * 0.5, 0);
        spineMesh.scale.set(1.05, 1.005, 1.04);
      } else if (spread >= numLeaves) {
        frontCoverPivot.position.set(0, 0, -BLOCK_THICK / 2 - COVER_THICK / 2);
        frontCoverPivot.rotation.y = -Math.PI;
        backCoverPivot.position.set(0, 0, BLOCK_THICK / 2 + COVER_THICK / 2);
        backCoverPivot.rotation.y = -Math.PI;

        closedRightBlock.visible = false;
        closedLeftBlock.visible = true;
        rightArchGroup.visible = false;
        leftArchGroup.visible = false;

        closedLeftBlock.scale.z = BLOCK_THICK;
        closedLeftBlock.position.set(-PAGE_W / 2, 0, 0);
        leftPageFaceMat.map = getPageTexture(bookPages.length - 3, 'left');

        spineMesh.visible = true;
        spineMesh.position.set(-0.015, 0, 0);
        spineMesh.rotation.set(0, -Math.PI * 0.5, 0);
        spineMesh.scale.set(1.05, 1.005, 1.04);
      } else {
        // Keep both open covers completely flat & flush under the paper stacks (0mm gap!)
        frontCoverPivot.position.set(0, 0, -BLOCK_THICK / 2 - COVER_THICK / 2);
        frontCoverPivot.rotation.y = -Math.PI;
        backCoverPivot.position.set(0, 0, -BLOCK_THICK / 2 - COVER_THICK / 2);
        backCoverPivot.rotation.y = 0;

        closedRightBlock.visible = false;
        closedLeftBlock.visible = false;
        rightArchGroup.visible = true;

        const baseZ = -BLOCK_THICK / 2;
        rightArchGroup.position.set(0, 0, baseZ + rightThick);
        rightArchedTop.scale.z = 1;
        setSkirtThickness(rightSkirtGeo, rightThick, 1, restRightSkirtTopZ);
        rightPageFaceMat.map = getPageTexture(spread * 2, 'right');

        if (spread >= 2) {
          leftArchGroup.visible = true;
          leftArchGroup.position.set(0, 0, baseZ + leftThick);
          leftArchedTop.scale.z = 1;
          setSkirtThickness(leftSkirtGeo, leftThick, 1, restLeftSkirtTopZ);
          leftPageFaceMat.map = getPageTexture(spread * 2 - 1, 'left');
        } else {
          leftArchGroup.visible = false;
        }

        spineMesh.visible = true;
        spineMesh.position.set(0, 0, -BLOCK_THICK / 2 - COVER_THICK / 2 - 0.004);
        spineMesh.rotation.set(0, 0, 0);
        spineMesh.scale.set(0.42, 1.005, 1.15);
      }
    };

    const prepareSheetVisuals = (fromSpread, toSpread, direction) => {
      const leafIdx = direction === 1 ? fromSpread : toSpread;
      turnFrontMat.map = getPageTexture(leafIdx * 2, 'right');
      turnBackMat.map = getPageTexture(leafIdx * 2 + 1, 'left');

      closedLeftBlock.visible = false;
      closedRightBlock.visible = false;
      rightArchGroup.visible = true;
      rightArchedTop.scale.z = 1;

      const leftSpread = direction === 1 ? fromSpread : toSpread;
      const rightSpread = direction === 1 ? toSpread : fromSpread;
      const baseZ = -BLOCK_THICK / 2;
      const rightThick = thickForRight(rightSpread);
      const leftThick = thickForLeft(leftSpread);

      if (leftSpread >= 2) {
        leftArchGroup.visible = true;
        leftArchGroup.position.set(0, 0, baseZ + leftThick);
        leftArchedTop.scale.z = 1;
        setSkirtThickness(leftSkirtGeo, leftThick, 1, restLeftSkirtTopZ);
        leftPageFaceMat.map = getPageTexture(leftSpread * 2 - 1, 'left');
      } else {
        leftArchGroup.visible = false;
      }

      rightArchGroup.position.set(0, 0, baseZ + rightThick);
      setSkirtThickness(rightSkirtGeo, rightThick, 1, restRightSkirtTopZ);
      rightPageFaceMat.map = getPageTexture(rightSpread * 2, 'right');
    };

    const applyTurnProgress = (kind, progress, cornerBias = -0.35, fromSp = state.spread, toSp = state.spread) => {
      if (kind === 'cover') {
        const coverStartZ = BLOCK_THICK / 2 + COVER_THICK / 2;
        const coverEndZ = -BLOCK_THICK / 2 - COVER_THICK / 2;
        const frontZ = coverStartZ + (coverEndZ - coverStartZ) * progress;

        frontCoverPivot.position.set(0, 0, frontZ);
        frontCoverPivot.rotation.y = -progress * Math.PI;

        backCoverPivot.position.set(0, 0, coverEndZ);
        backCoverPivot.rotation.y = 0;

        const archScale = Math.max(0, Math.min(1, (progress - 0.2) / 0.8));
        closedRightBlock.visible = false;
        closedLeftBlock.visible = false;
        leftArchGroup.visible = false;
        rightArchGroup.visible = true;
        rightArchGroup.position.set(0, 0, BLOCK_THICK / 2);
        rightArchedTop.scale.z = archScale;
        setSkirtThickness(rightSkirtGeo, BLOCK_THICK, archScale, restRightSkirtTopZ);
        rightPageFaceMat.map = getPageTexture(2, 'right');

        spineMesh.visible = true;
        spineMesh.position.set(0.015 * (1 - progress), 0, (frontZ + coverEndZ) * 0.5 - 0.004 * progress);
        spineMesh.rotation.set(0, Math.PI * 0.5 * (1 - progress), 0);
        spineMesh.scale.set(1.05 - progress * 0.63, 1.005, 1.04 + progress * 0.11);
      } else if (kind === 'back') {
        const backStartZ = -BLOCK_THICK / 2 - COVER_THICK / 2;
        const backEndZ = BLOCK_THICK / 2 + COVER_THICK / 2;
        const backZ = backStartZ + (backEndZ - backStartZ) * progress;

        frontCoverPivot.position.set(0, 0, backStartZ);
        frontCoverPivot.rotation.y = -Math.PI;
        backCoverPivot.position.set(0, 0, backZ);
        backCoverPivot.rotation.y = -progress * Math.PI;

        const archScale = Math.max(0, Math.min(1, (0.8 - progress) / 0.8));
        closedRightBlock.visible = false;
        closedLeftBlock.visible = false;
        rightArchGroup.visible = false;
        leftArchGroup.visible = true;
        leftArchGroup.position.set(0, 0, BLOCK_THICK / 2);
        leftArchedTop.scale.z = archScale;
        setSkirtThickness(leftSkirtGeo, BLOCK_THICK, archScale, restLeftSkirtTopZ);
        leftPageFaceMat.map = getPageTexture(bookPages.length - 3, 'left');

        spineMesh.visible = true;
        spineMesh.position.set(-0.015 * progress, 0, (backStartZ + backZ) * 0.5 - 0.004 * (1 - progress));
        spineMesh.rotation.set(0, -Math.PI * 0.5 * progress, 0);
        spineMesh.scale.set(0.42 + progress * 0.63, 1.005, 1.15 - progress * 0.11);
      } else {
        const leftS = Math.max(fromSp, toSp);
        const rightS = Math.min(fromSp, toSp);
        const zRight = -BLOCK_THICK / 2 + thickForRight(rightS) + 0.008;
        const zLeft = -BLOCK_THICK / 2 + thickForLeft(leftS) + 0.008;
        updateCurvedPage(progress, zRight, zLeft, cornerBias);
      }
    };

    const startFlip = (
      targetSpread,
      nextMobileStep = null,
      startProgOverride = null,
      cornerBias = -0.35
    ) => {
      if (state.flipAnim) return;
      const clampedSpread = Math.max(0, Math.min(numLeaves, targetSpread));
      if (nextMobileStep !== null) state.mobileStep = nextMobileStep;

      if (clampedSpread === state.spread && startProgOverride === null) {
        updateStatusText(state.spread, state.mobileStep);
        return;
      }

      const direction = clampedSpread > state.spread ? 1 : -1;
      const fromSpread = state.spread;
      const toSpread = clampedSpread;
      prewarmAround(toSpread);

      let kind = 'sheet';
      if (fromSpread === 0 || toSpread === 0) kind = 'cover';
      else if (fromSpread === numLeaves || toSpread === numLeaves) kind = 'back';

      const startProgress =
        startProgOverride !== null ? startProgOverride : direction === 1 ? 0.001 : 0.999;
      const endProgress = direction === 1 ? 0.999 : 0.001;
      const dist = Math.abs(endProgress - startProgress);

      // Smoothly bring any 360° rotated angle back toward upright reading angle on page flip
      const twoPi = Math.PI * 2;
      state.orbitYaw = ((((state.orbitYaw + Math.PI) % twoPi) + twoPi) % twoPi) - Math.PI;
      state.resetOrbit = true;

      if (kind === 'sheet') {
        prepareSheetVisuals(fromSpread, toSpread, direction);
        applyTurnProgress(kind, startProgress, cornerBias, fromSpread, toSpread);
        turnGroup.visible = true;
      }

      state.flipAnim = {
        fromSpread,
        toSpread,
        targetMobileStep: nextMobileStep,
        direction,
        kind,
        startProgress,
        endProgress,
        cornerBias,
        startTime: performance.now(),
        duration: Math.max(160, (kind === 'sheet' ? 520 : 620) * dist)
      };
      updateStatusText(toSpread, state.mobileStep);
    };

    const goNext = () => {
      if (state.flipAnim || state.liveDrag) return;
      if (state.isMobile) {
        const maxS = getMobileMaxStep();
        if (state.mobileStep >= maxS) return;
        const nextS = state.mobileStep + 1;
        const tgt = mobileStepToTarget(nextS);
        startFlip(tgt.spread, nextS);
      } else {
        if (state.spread >= numLeaves) return;
        startFlip(state.spread + 1);
      }
    };

    const goPrev = () => {
      if (state.flipAnim || state.liveDrag) return;
      if (state.isMobile) {
        if (state.mobileStep <= 0) return;
        const prevS = state.mobileStep - 1;
        const tgt = mobileStepToTarget(prevS);
        startFlip(tgt.spread, prevS);
      } else {
        if (state.spread <= 0) return;
        startFlip(state.spread - 1);
      }
    };

    // === Camera & Responsive Mobile/Desktop Framing + Zoom ===
    const updateLayoutTargets = () => {
      const w = el.clientWidth || window.innerWidth;
      const h = el.clientHeight || window.innerHeight;
      const aspect = w / Math.max(1, h);
      state.isMobile = w < 768;

      let baseZ = 6.2;
      if (state.isMobile) {
        const tgt = mobileStepToTarget(state.mobileStep);
        // Frame slightly wider (~10% breathing room) so leather cover trim, spine crease & 3D arch stay visibly 3D!
        const fitW = tgt.focus === 'center' ? COVER_W * 1.28 : PAGE_W * 1.26;
        const fitZ = Math.max(5.2, fitW / (2 * Math.tan((38 * Math.PI) / 360) * aspect));
        baseZ = Math.min(8.4, fitZ);
        if (tgt.focus === 'left') state.targetCamX = -PAGE_W * 0.48;
        else if (tgt.focus === 'right') state.targetCamX = PAGE_W * 0.48;
        else state.targetCamX = 0;
      } else {
        const spreadW = COVER_W * 2.08;
        const spreadH = COVER_H * 1.15;
        const fovRad = (38 * Math.PI) / 180;
        const zForH = spreadH / (2 * Math.tan(fovRad / 2));
        const zForW = spreadW / (2 * Math.tan(fovRad / 2) * aspect);
        baseZ = Math.max(5.5, zForH, zForW);
        state.targetCamX = 0;
      }

      state.targetCamZ = Math.max(2.3, Math.min(12.0, baseZ / state.zoomScale));
    };

    const onResize = () => {
      const w = Math.max(260, el.clientWidth || window.innerWidth);
      const h = Math.max(300, el.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      updateLayoutTargets();
    };
    window.addEventListener('resize', onResize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(el);

    // === Multi-Pointer Interaction: Left-Button Page Click/Play + Raycasted 3D Orbit + Zoom ===
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const bookHitMeshes = [
      frontCoverMesh,
      backCoverMesh,
      closedRightBlock,
      closedLeftBlock,
      rightArchedTop,
      leftArchedTop,
      turnFrontMesh,
      turnBackMesh
    ];
    const isHitOnBook = (clientX, clientY) => {
      const r = el.getBoundingClientRect();
      pointerNdc.x = ((clientX - r.left) / Math.max(1, r.width)) * 2 - 1;
      pointerNdc.y = -(((clientY - r.top) / Math.max(1, r.height)) * 2 - 1);
      raycaster.setFromCamera(pointerNdc, camera);
      return raycaster.intersectObjects(bookHitMeshes, false).some((hit) => {
        let cur = hit.object;
        while (cur) {
          if (!cur.visible) return false;
          cur = cur.parent;
        }
        return true;
      });
    };

    const activePointers = new Map();
    let gesture = null;

    const initLiveDrag = (dir, cornerBias) => {
      if (state.isMobile) {
        if (dir === 1) {
          const maxS = getMobileMaxStep();
          if (state.mobileStep >= maxS) return null;
          const nextS = state.mobileStep + 1;
          const tgt = mobileStepToTarget(nextS);
          if (tgt.spread === state.spread) {
            return { kind: 'pan', direction: 1, fromStep: state.mobileStep, toStep: nextS, progress: 0 };
          }
          const kind = state.spread === 0 ? 'cover' : tgt.spread >= numLeaves ? 'back' : 'sheet';
          if (kind === 'sheet') {
            prepareSheetVisuals(state.spread, tgt.spread, 1);
            applyTurnProgress(kind, 0.002, cornerBias, state.spread, tgt.spread);
            turnGroup.visible = true;
          }
          prewarmAround(tgt.spread);
          return {
            kind,
            direction: 1,
            fromSpread: state.spread,
            toSpread: tgt.spread,
            fromStep: state.mobileStep,
            toStep: nextS,
            progress: 0.002,
            cornerBias
          };
        } else {
          if (state.mobileStep <= 0) return null;
          const prevS = state.mobileStep - 1;
          const tgt = mobileStepToTarget(prevS);
          if (tgt.spread === state.spread) {
            return { kind: 'pan', direction: -1, fromStep: state.mobileStep, toStep: prevS, progress: 0 };
          }
          const kind = tgt.spread === 0 ? 'cover' : state.spread >= numLeaves ? 'back' : 'sheet';
          if (kind === 'sheet') {
            prepareSheetVisuals(state.spread, tgt.spread, -1);
            applyTurnProgress(kind, 0.998, cornerBias, state.spread, tgt.spread);
            turnGroup.visible = true;
          }
          prewarmAround(tgt.spread);
          return {
            kind,
            direction: -1,
            fromSpread: state.spread,
            toSpread: tgt.spread,
            fromStep: state.mobileStep,
            toStep: prevS,
            progress: 0.998,
            cornerBias
          };
        }
      } else {
        if (dir === 1) {
          if (state.spread >= numLeaves) return null;
          const toS = state.spread + 1;
          const kind = state.spread === 0 ? 'cover' : toS >= numLeaves ? 'back' : 'sheet';
          if (kind === 'sheet') {
            prepareSheetVisuals(state.spread, toS, 1);
            applyTurnProgress(kind, 0.002, cornerBias, state.spread, toS);
            turnGroup.visible = true;
          }
          prewarmAround(toS);
          return {
            kind,
            direction: 1,
            fromSpread: state.spread,
            toSpread: toS,
            progress: 0.002,
            cornerBias
          };
        } else {
          if (state.spread <= 0) return null;
          const toS = state.spread - 1;
          const kind = toS === 0 ? 'cover' : state.spread >= numLeaves ? 'back' : 'sheet';
          if (kind === 'sheet') {
            prepareSheetVisuals(state.spread, toS, -1);
            applyTurnProgress(kind, 0.998, cornerBias, state.spread, toS);
            turnGroup.visible = true;
          }
          prewarmAround(toS);
          return {
            kind,
            direction: -1,
            fromSpread: state.spread,
            toSpread: toS,
            progress: 0.998,
            cornerBias
          };
        }
      }
    };

    const finishOrSpringBackDrag = (drag, vx, dtDrag = 999, totalDx = 0) => {
      if (!drag) return;
      if (drag.kind === 'pan') {
        if (drag.progress >= 0.3 || Math.abs(vx) > 0.24 || (dtDrag < 380 && Math.abs(totalDx) >= 24)) {
          state.mobileStep = drag.toStep;
        }
        updateStatusText(state.spread, state.mobileStep);
        state.liveDrag = null;
        return;
      }

      const quickFlick = dtDrag < 380 && Math.abs(totalDx) >= 24;
      if (drag.direction === 1) {
        const commit = drag.progress >= 0.3 || vx < -0.25 || (quickFlick && totalDx < 0);
        if (commit) {
          startFlip(drag.toSpread, drag.toStep ?? null, drag.progress, drag.cornerBias);
        } else {
          state.flipAnim = {
            fromSpread: drag.fromSpread,
            toSpread: drag.fromSpread,
            targetMobileStep: drag.fromStep ?? null,
            direction: -1,
            kind: drag.kind,
            startProgress: drag.progress,
            endProgress: 0,
            cornerBias: drag.cornerBias,
            startTime: performance.now(),
            duration: Math.max(160, 420 * drag.progress)
          };
        }
      } else {
        const commit = drag.progress <= 0.7 || vx > 0.25 || (quickFlick && totalDx > 0);
        if (commit) {
          startFlip(drag.toSpread, drag.toStep ?? null, drag.progress, drag.cornerBias);
        } else {
          state.flipAnim = {
            fromSpread: drag.fromSpread,
            toSpread: drag.fromSpread,
            targetMobileStep: drag.fromStep ?? null,
            direction: 1,
            kind: drag.kind,
            startProgress: drag.progress,
            endProgress: 1,
            cornerBias: drag.cornerBias,
            startTime: performance.now(),
            duration: Math.max(160, 420 * (1 - drag.progress))
          };
        }
      }
      state.liveDrag = null;
    };

    const getPinchMetrics = () => {
      const pts = Array.from(activePointers.values());
      const dx = pts[1].x - pts[0].x;
      const dy = pts[1].y - pts[0].y;
      return {
        dist: Math.hypot(dx, dy),
        cx: (pts[0].x + pts[1].x) * 0.5,
        cy: (pts[0].y + pts[1].y) * 0.5
      };
    };

    const onPointerDown = (e) => {
      try {
        dom.setPointerCapture?.(e.pointerId);
      } catch (_) {}
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 2) {
        if (state.liveDrag) {
          finishOrSpringBackDrag(state.liveDrag, 0, 999, 0);
        }
        const m = getPinchMetrics();
        gesture = {
          mode: 'pinch',
          prevPinchDist: Math.max(10, m.dist),
          prevCx: m.cx,
          prevCy: m.cy
        };
        return;
      }

      if (state.flipAnim) return;
      const now = performance.now();
      const isRightOrMiddle = e.button === 2 || e.button === 1;
      const onBook = !isRightOrMiddle && isHitOnBook(e.clientX, e.clientY);

      gesture = {
        mode: isRightOrMiddle ? 'orbit' : 'pending',
        onBook,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        totalMove: 0,
        downTime: now,
        lastMoveTime: now,
        vx: 0
      };
    };

    const onPointerMove = (e) => {
      const rect = el.getBoundingClientRect();
      if (!state.isMobile && activePointers.size === 0 && !state.flipAnim) {
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        state.hoverYaw = nx * 0.035;
        state.hoverPitch = ny * 0.022;
      }

      if (!activePointers.has(e.pointerId)) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      // 2-Finger Pinch Zoom (dua jari menjauh -> menjauh, dua jari mendekat -> mendekat)
      if (activePointers.size === 2 && gesture?.mode === 'pinch') {
        const m = getPinchMetrics();
        const ratio = gesture.prevPinchDist / Math.max(10, m.dist);
        state.zoomScale = Math.max(0.55, Math.min(2.35, state.zoomScale * ratio));
        gesture.prevPinchDist = Math.max(10, m.dist);

        const panStepX = (m.cx - gesture.prevCx) * 0.0045;
        const panStepY = (m.cy - gesture.prevCy) * 0.0045;
        state.panX = Math.max(-1.6, Math.min(1.6, state.panX - panStepX));
        state.panY = Math.max(-1.6, Math.min(1.6, state.panY + panStepY));
        gesture.prevCx = m.cx;
        gesture.prevCy = m.cy;
        return;
      }

      if (!gesture || activePointers.size !== 1 || state.flipAnim) return;

      const now = performance.now();
      const dt = Math.max(1, now - gesture.lastMoveTime);
      const dx = e.clientX - gesture.lastX;
      const dy = e.clientY - gesture.lastY;
      gesture.vx = dx / dt;
      gesture.lastMoveTime = now;
      gesture.lastX = e.clientX;
      gesture.lastY = e.clientY;
      gesture.totalMove += Math.hypot(dx, dy);

      const totalDx = e.clientX - gesture.startX;
      const totalDy = e.clientY - gesture.startY;

      // Full 360° horizontal orbit (`orbitYaw` unclamped) + generous vertical tilt!
      if (gesture.mode === 'pending' && gesture.totalMove > 14) {
        if (!gesture.onBook) {
          // Touching/dragging outside the book ALWAYS triggers effortless 360° rotation!
          gesture.mode = 'orbit';
          state.resetOrbit = false;
        } else {
          const preferPage =
            (!state.isMobile && gesture.onBook) ||
            Math.abs(totalDx) > Math.abs(totalDy) * 1.45;

          if (preferPage && Math.abs(totalDx) >= 4) {
            const dir = totalDx < 0 ? 1 : -1;
            const relY = ((gesture.startY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
            const cornerBias = Math.max(-0.45, Math.min(0.45, relY * 0.55));
            const drag = initLiveDrag(dir, cornerBias);
            if (drag) {
              state.liveDrag = drag;
              gesture.mode = 'page-drag';
              state.resetOrbit = true;
            } else {
              gesture.mode = 'orbit';
              state.resetOrbit = false;
            }
          } else if (state.isMobile) {
            // Vertical drag anywhere on Mobile enters continuous 360° 3D rotation!
            gesture.mode = 'orbit';
            state.resetOrbit = false;
          }
        }
      }

      if (gesture.mode === 'page-drag' && state.liveDrag) {
        const dragSpan = Math.min(state.isMobile ? rect.width * 0.58 : rect.width * 0.34, 280);
        const drag = state.liveDrag;

        if (drag.kind === 'pan') {
          const p = drag.direction === 1 ? -totalDx / dragSpan : totalDx / dragSpan;
          drag.progress = Math.max(0, Math.min(1, p));
        } else if (drag.direction === 1) {
          const p = Math.max(0.002, Math.min(0.995, -totalDx / dragSpan));
          drag.progress = p;
          applyTurnProgress(drag.kind, p, drag.cornerBias, drag.fromSpread, drag.toSpread);
        } else {
          const p = Math.max(0.005, Math.min(0.998, 1 - totalDx / dragSpan));
          drag.progress = p;
          applyTurnProgress(drag.kind, p, drag.cornerBias, drag.fromSpread, drag.toSpread);
        }
      } else if (gesture.mode === 'orbit') {
        state.resetOrbit = false;
        const rotSens = state.isMobile ? 0.013 : 0.008;
        state.orbitYaw += dx * rotSens;
        state.orbitPitch = Math.max(-1.35, Math.min(1.35, state.orbitPitch + dy * rotSens));
      }
    };

    const onPointerUp = (e) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size > 0) return;
      if (!gesture) return;

      const g = gesture;
      gesture = null;

      if (g.mode === 'pinch') return;

      if (g.mode === 'page-drag' && state.liveDrag) {
        const dtDrag = performance.now() - g.downTime;
        const totalDx = e.clientX - g.startX;
        const recentFlick = performance.now() - g.lastMoveTime < 140;
        const effectiveVx = recentFlick ? g.vx : 0;

        if (g.totalMove < 26 && dtDrag < 420) {
          const drag = state.liveDrag;
          state.liveDrag = null;
          if (drag.kind === 'sheet' || drag.kind === 'cover' || drag.kind === 'back') {
            startFlip(drag.toSpread, drag.toStep ?? null, drag.progress, drag.cornerBias);
          } else if (drag.kind === 'pan') {
            state.mobileStep = drag.toStep;
            updateStatusText(state.spread, state.mobileStep);
          }
          return;
        }
        finishOrSpringBackDrag(state.liveDrag, effectiveVx, dtDrag, totalDx);
        return;
      }

      const rect = el.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / Math.max(1, rect.width);

      // Any clean click on the book (no orbital drag) turns the page immediately;
      // tapping outside while rotated smoothly snaps the book back to reading view.
      if (g.mode === 'pending' && g.totalMove < 26) {
        if (!g.onBook && (Math.abs(state.orbitYaw) > 0.12 || Math.abs(state.orbitPitch) > 0.12)) {
          state.resetOrbit = true;
          return;
        }
        if ((state.spread <= 0 && !state.isMobile) || (state.isMobile && state.mobileStep === 0)) {
          goNext();
        } else if (state.spread >= numLeaves && !state.isMobile) {
          goPrev();
        } else if (relX >= 0.48) {
          goNext();
        } else {
          goPrev();
        }
      }
    };

    const onContextMenu = (e) => e.preventDefault();

    const onWheel = (e) => {
      e.preventDefault();
      const step = Math.sign(e.deltaY) * Math.min(0.14, Math.abs(e.deltaY) * 0.0012);
      state.zoomScale = Math.max(0.55, Math.min(2.35, state.zoomScale - step));
      if (state.zoomScale <= 1.05) {
        state.panX *= 0.6;
        state.panY *= 0.6;
      }
    };

    const onKeyDown = (e) => {
      if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goPrev();
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);

    Promise.all([
      loadImage('/textures/old-leather-front.png'),
      loadImage('/textures/old-leather-back.png'),
      loadImage('/textures/old-paper-left.png'),
      loadImage('/textures/old-paper-right.png'),
      loadImage('/logo-nirr.jpg'),
      document.fonts?.ready || Promise.resolve()
    ]).then(([lf, lb, pl, pr, logo]) => {
      if (disposed) return;
      assets.leatherFront = lf;
      assets.leatherBack = lb;
      assets.paperLeft = pl;
      assets.paperRight = pr;
      assets.logo = logo;

      const updatedSpineTex = createSpineTexture(lf);
      spineMat.map?.dispose();
      spineMat.map = updatedSpineTex;
      spineMat.needsUpdate = true;

      texCache.forEach((t) => t.dispose());
      texCache.clear();
      prewarmAround(state.spread);
      syncStaticMeshes(state.spread);
      renderer.render(scene, camera);
      requestAnimationFrame(() => {
        if (!disposed) onReadyRef.current?.();
      });
    });

    onResize();
    syncStaticMeshes(0);
    updateStatusText(0, 0);

    let lastTick = performance.now();
    const tick = (now) => {
      if (disposed) return;
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - lastTick) / 1000);
      lastTick = now;

      if (state.flipAnim) {
        const anim = state.flipAnim;
        const rawT = Math.min(1, (now - anim.startTime) / anim.duration);
        const ease =
          rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;
        const progress =
          anim.startProgress + (anim.endProgress - anim.startProgress) * ease;

        applyTurnProgress(anim.kind, progress, anim.cornerBias, anim.fromSpread, anim.toSpread);

        if (rawT >= 1) {
          turnGroup.visible = false;
          state.spread = anim.toSpread;
          if (anim.targetMobileStep !== null) {
            state.mobileStep = anim.targetMobileStep;
          }
          state.flipAnim = null;
          syncStaticMeshes(state.spread);
          prewarmAround(state.spread);
          updateStatusText(state.spread, state.mobileStep);
        }
      }

      // Smooth centering of book & mobile camera tracking during live drag + flip animations!
      updateLayoutTargets();
      const smooth = 1 - Math.exp(-10 * dt);

      let coverOpenFrac = state.spread <= 0 ? 0 : state.spread >= numLeaves ? 2 : 1;
      let animEase = 0;
      if (state.liveDrag?.kind === 'cover') {
        coverOpenFrac = state.liveDrag.progress;
      } else if (state.flipAnim) {
        const anim = state.flipAnim;
        const rawT = Math.min(1, (now - anim.startTime) / anim.duration);
        animEase = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;
        if (anim.kind === 'cover') {
          coverOpenFrac = anim.startProgress + (anim.endProgress - anim.startProgress) * animEase;
        }
      }

      let targetBookX = 0;
      if (coverOpenFrac <= 1) {
        targetBookX = -PAGE_W * 0.5 * (1 - coverOpenFrac);
      } else {
        targetBookX = PAGE_W * 0.5 * (coverOpenFrac - 1);
      }
      state.curBookX += (targetBookX - state.curBookX) * smooth;
      bookRoot.position.x = state.curBookX;

      const spreadOpen = coverOpenFrac > 0.35 && coverOpenFrac < 1.5;
      const orbitAmt = Math.min(1, (Math.abs(state.orbitYaw) + Math.abs(state.orbitPitch)) / 0.25);

      // Mobile live X tracking: keep camera smoothly centered over turning/panning page,
      // and auto-center & zoom out slightly when spinning 360° so the whole book stays in view!
      let mobileDynCamX = state.targetCamX;
      if (state.isMobile) {
        const focusToX = (f) => (f === 'left' ? -PAGE_W * 0.48 : f === 'right' ? PAGE_W * 0.48 : 0);
        if (state.liveDrag) {
          const d = state.liveDrag;
          if (d.kind === 'pan') {
            const fromF = mobileStepToTarget(d.fromStep).focus;
            const toF = mobileStepToTarget(d.toStep).focus;
            mobileDynCamX = focusToX(fromF) + (focusToX(toF) - focusToX(fromF)) * d.progress;
          } else {
            const fromF = mobileStepToTarget(d.fromStep).focus;
            const toF = mobileStepToTarget(d.toStep).focus;
            const tFrac = d.direction === 1 ? d.progress : 1 - d.progress;
            mobileDynCamX = focusToX(fromF) + (focusToX(toF) - focusToX(fromF)) * tFrac;
          }
        } else if (state.flipAnim && state.flipAnim.targetMobileStep !== null) {
          const anim = state.flipAnim;
          const prevStep =
            anim.toSpread === anim.fromSpread
              ? anim.targetMobileStep
              : anim.direction === 1
              ? anim.targetMobileStep - 1
              : anim.targetMobileStep + 1;
          const fromF = mobileStepToTarget(prevStep).focus;
          const toF = mobileStepToTarget(anim.targetMobileStep).focus;
          mobileDynCamX = focusToX(fromF) + (focusToX(toF) - focusToX(fromF)) * animEase;
        }
        if (orbitAmt > 0.001) {
          mobileDynCamX *= 1 - orbitAmt;
        }
      }

      const desiredCamX = mobileDynCamX + (state.zoomScale > 1.05 ? state.panX : 0);
      const desiredCamY = -0.04 + (state.zoomScale > 1.05 ? state.panY : 0);
      const desiredCamZ = state.targetCamZ + (state.isMobile && spreadOpen ? orbitAmt * 2.2 : 0);

      state.curCamX += (desiredCamX - state.curCamX) * smooth;
      state.curCamY += (desiredCamY - state.curCamY) * smooth;
      state.curCamZ += (desiredCamZ - state.curCamZ) * smooth;

      camera.position.set(state.curCamX, state.curCamY, state.curCamZ);
      camera.lookAt(state.curCamX, state.curCamY + 0.04, 0);

      contactShadowMesh.position.set(0, -0.1, -2.35);
      contactShadowMesh.scale.set(spreadOpen ? 1.55 : 0.92, 1.0, 1.0);

      if (activePointers.size === 0) {
        if (state.resetOrbit) {
          state.orbitYaw *= Math.pow(0.015, dt);
          state.orbitPitch *= Math.pow(0.015, dt);
          if (Math.abs(state.orbitYaw) < 0.005 && Math.abs(state.orbitPitch) < 0.005) {
            state.orbitYaw = 0;
            state.orbitPitch = 0;
            state.resetOrbit = false;
          }
        }
        if (state.zoomScale <= 1.05) {
          state.panX *= Math.pow(0.04, dt);
          state.panY *= Math.pow(0.04, dt);
        }
      }

      const isClosedFront = coverOpenFrac < 0.08;
      const isClosedBack = state.spread >= numLeaves;
      const defaultPitch = isClosedFront || isClosedBack ? 0.17 : 0.14;
      // Show subtle 3D paper-edge stack on closed cover (+0.16) & gentle open perspective on mobile!
      const mobileFocusYaw =
        state.isMobile && spreadOpen
          ? mobileStepToTarget(state.mobileStep).focus === 'right'
            ? -0.08
            : 0.08
          : 0;
      const defaultYaw = isClosedFront
        ? 0.16
        : isClosedBack
        ? -0.16
        : mobileFocusYaw;

      outerPivot.rotation.x = defaultPitch + state.orbitPitch + state.hoverPitch;
      outerPivot.rotation.y = defaultYaw + state.orbitYaw + state.hoverYaw;

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (warmTimer) clearTimeout(warmTimer);
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);

      texCache.forEach((t) => t.dispose());
      texCache.clear();
      paperEdgeTex.dispose();
      contactShadowTex.dispose();
      spineMat.map?.dispose();
      fallbackPaper.dispose();
      frontCoverGeo.dispose();
      backCoverGeo.dispose();
      spineGeo.dispose();
      closedBlockGeo.dispose();
      archedRightGeo.dispose();
      archedLeftGeo.dispose();
      rightSkirtGeo.dispose();
      leftSkirtGeo.dispose();
      turnFrontGeo.dispose();
      turnBackGeo.dispose();
      contactShadowGeo.dispose();
      contactShadowMat.dispose();
      leatherBoardMat.dispose();
      edgeMat.dispose();
      spineMat.dispose();
      frontFaceMat.dispose();
      frontInnerMat.dispose();
      backInnerMat.dispose();
      backOuterMat.dispose();
      rightPageFaceMat.dispose();
      leftPageFaceMat.dispose();
      turnFrontMat.dispose();
      turnBackMat.dispose();
      renderer.dispose();
    };
  }, [bookPages, numLeaves, regulation]);

  return (
    <div className="relative w-full h-full flex flex-col">
      <div ref={containerRef} className="book-canvas-wrap flex-1" />

      <div className="pointer-events-none absolute bottom-4 left-0 right-0 flex flex-col items-center gap-1 px-4 text-center z-20">
        <div className="font-mono text-[11px] sm:text-xs text-sky-300/85 tracking-wide">
          {pageStatus}
        </div>
        <div className="text-[10.5px] sm:text-[11px] text-slate-400/75">
          Geser / ketuk halaman • Tarik luar / vertikal putar 360° • 2 jari / scroll zoom
        </div>
      </div>
    </div>
  );
}
