import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';

const PAGE_W = 2.08;
const PAGE_H = 2.86;
const COVER_W = 2.18;
const COVER_H = 2.98;
const COVER_THICK = 0.044;
const BLOCK_THICK = 0.24;
const TEX_W = 860;
const TEX_H = 1182;

// Cached base asset loader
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

function createPaperEdgeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#bfa87b';
  ctx.fillRect(0, 0, 128, 512);
  for (let x = 0; x < 128; x += 2) {
    const shade = 148 + Math.sin(x * 0.7) * 14 + ((x * 37) % 19);
    ctx.fillStyle = `rgb(${shade + 24}, ${shade + 7}, ${shade - 26})`;
    ctx.fillRect(x, 0, 1, 512);
  }
  // Subtle aged dust edge shading along top/bottom
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, 'rgba(65, 45, 22, 0.28)');
  grad.addColorStop(0.08, 'rgba(65, 45, 22, 0)');
  grad.addColorStop(0.92, 'rgba(65, 45, 22, 0)');
  grad.addColorStop(1, 'rgba(65, 45, 22, 0.3)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function drawCoverCanvas(canvas, kind, assets) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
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

  // Spine rib accent & antique brass fillet border
  const padL = kind === 'front-cover' ? 76 : 46;
  const padR = kind === 'front-cover' ? 46 : 76;
  const padY = 48;
  const fw = w - padL - padR;
  const fh = h - padY * 2;

  ctx.strokeStyle = 'rgba(208, 172, 96, 0.65)';
  ctx.lineWidth = 3;
  ctx.strokeRect(padL, padY, fw, fh);

  ctx.strokeStyle = 'rgba(208, 172, 96, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(padL + 12, padY + 12, fw - 24, fh - 24);

  const cx = padL + fw / 2;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (kind === 'front-cover') {
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(212, 176, 102, 0.88)';
    ctx.fillText('PERATURAN RESMI', cx, padY + 64);
  }

  // Logo medallion
  const logoSize = 166;
  const ly = kind === 'front-cover' ? h * 0.41 : h * 0.42;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cx - logoSize / 2 - 6, ly - logoSize / 2 - 6, logoSize + 12, logoSize + 12, 30);
  ctx.fillStyle = '#9c7738';
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(cx - logoSize / 2, ly - logoSize / 2, logoSize, logoSize, 24);
  ctx.clip();
  if (assets.logo) {
    ctx.filter = 'sepia(22%) contrast(96%)';
    ctx.drawImage(assets.logo, cx - logoSize / 2, ly - logoSize / 2, logoSize, logoSize);
    ctx.filter = 'none';
  }
  ctx.restore();

  // Horizontal brass rule
  const ruleY1 = ly + logoSize / 2 + 46;
  const grad1 = ctx.createLinearGradient(cx - 110, 0, cx + 110, 0);
  grad1.addColorStop(0, 'rgba(208,172,96,0)');
  grad1.addColorStop(0.5, 'rgba(208,172,96,0.9)');
  grad1.addColorStop(1, 'rgba(208,172,96,0)');
  ctx.fillStyle = grad1;
  ctx.fillRect(cx - 110, ruleY1, 220, 2);

  // Embossed Title
  ctx.font = '700 60px "Cormorant Garamond", Georgia, serif';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.fillText('RULES NUSANTARA', cx + 2, ruleY1 + 66);
  ctx.fillStyle = '#eed9aa';
  ctx.fillText('RULES NUSANTARA', cx, ruleY1 + 64);

  ctx.fillRect(cx - 110, ruleY1 + 122, 220, 2);

  if (kind === 'front-cover') {
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = 'rgba(218, 194, 144, 0.9)';
    ctx.fillText('NUSANTARA INDONESIA ROBLOX ROLEPLAY', cx, h - padY - 72);

    ctx.font = 'italic 22px "EB Garamond", Georgia, serif';
    ctx.fillStyle = 'rgba(208, 172, 96, 0.85)';
    ctx.fillText('Ketuk atau geser sampul untuk membuka →', cx, h - padY - 34);
  } else {
    ctx.font = 'italic 24px "EB Garamond", Georgia, serif';
    ctx.fillStyle = 'rgba(216, 190, 140, 0.82)';
    ctx.fillText('Menjaga Persatuan, Menegakkan Ketertiban', cx, ruleY1 + 178);
  }
}

function drawEndpaperCanvas(canvas, kind, assets) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.8);
  g.addColorStop(0, '#2e190d');
  g.addColorStop(1, '#160b05');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(201, 165, 90, 0.34)';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, w - 84, h - 84);

  if (assets.logo) {
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.roundRect(w / 2 - 74, h / 2 - 110, 148, 148, 26);
    ctx.clip();
    ctx.filter = 'sepia(50%)';
    ctx.drawImage(assets.logo, w / 2 - 74, h / 2 - 110, 148, 148);
    ctx.restore();
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(208, 172, 96, 0.8)';
  ctx.font = '700 32px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(
    kind === 'endpaper-front' ? 'RULES NUSANTARA' : 'AKHIR DOKUMEN',
    w / 2,
    h / 2 + 88
  );
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(176, 146, 92, 0.7)';
  ctx.fillText('NUSANTARA INDONESIA ROBLOX ROLEPLAY', w / 2, h / 2 + 124);
}

function drawPaperPageCanvas(canvas, pageObj, side, assets, regulation, totalPages) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  const bgImg = side === 'left' ? assets.paperLeft : assets.paperRight;
  if (bgImg) {
    ctx.drawImage(bgImg, 0, 0, w, h);
  } else {
    ctx.fillStyle = '#cfba8f';
    ctx.fillRect(0, 0, w, h);
  }

  const marginLeft = side === 'left' ? 54 : 68;
  const marginRight = side === 'left' ? 68 : 54;
  const contentW = w - marginLeft - marginRight;

  if (pageObj.kind === 'muka-surat') {
    ctx.strokeStyle = 'rgba(74, 53, 30, 0.42)';
    ctx.lineWidth = 3;
    ctx.strokeRect(marginLeft, 54, contentW, h - 108);
    ctx.lineWidth = 1;
    ctx.strokeRect(marginLeft + 10, 64, contentW - 20, h - 128);

    const cx = marginLeft + contentW / 2;
    if (assets.logo) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(cx - 56, h * 0.22, 112, 112, 22);
      ctx.clip();
      ctx.filter = 'sepia(30%)';
      ctx.drawImage(assets.logo, cx - 56, h * 0.22, 112, 112);
      ctx.restore();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#632010';
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('PERATURAN RESMI KOMUNITAS', cx, h * 0.37);

    ctx.fillStyle = '#22150b';
    ctx.font = '700 50px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('RULES NUSANTARA', cx, h * 0.435);

    ctx.fillStyle = '#412d1a';
    ctx.font = '600 25px "EB Garamond", Georgia, serif';
    ctx.fillText('Nusantara Indonesia Roblox Roleplay (NIRR)', cx, h * 0.485);

    ctx.fillStyle = 'rgba(74, 53, 30, 0.45)';
    ctx.fillRect(cx - 95, h * 0.535, 190, 2);

    ctx.fillStyle = '#322114';
    ctx.font = '700 24px "EB Garamond", Georgia, serif';
    ctx.fillText('Ditetapkan oleh:', cx, h * 0.59);
    ctx.font = '400 24px "EB Garamond", Georgia, serif';
    ctx.fillText(regulation.enactedBy || 'Founder & Co-Founder NIRR', cx, h * 0.625);

    ctx.font = '700 24px "EB Garamond", Georgia, serif';
    ctx.fillText('Edisi Resmi:', cx, h * 0.685);
    ctx.font = '400 24px "EB Garamond", Georgia, serif';
    ctx.fillText(regulation.enactedDate || 'Nusantara Emas V5', cx, h * 0.72);

    ctx.font = 'italic 22px "EB Garamond", Georgia, serif';
    ctx.fillStyle = '#4f3924';
    ctx.fillText(
      `${regulation.stats?.babCount || 15} BAB • ${regulation.stats?.pasalCount || 23} Pasal • ${totalPages} Halaman`,
      cx,
      h * 0.8
    );
    return;
  }

  // Running top header
  ctx.textAlign = 'left';
  ctx.fillStyle = '#5c4630';
  ctx.font = '700 17px "Plus Jakarta Sans", sans-serif';
  const hdrTitle =
    pageObj.kind === 'toc' ? 'RULES NUSANTARA' : (pageObj.sectionTitle || 'RULES NUSANTARA').toUpperCase();
  ctx.fillText(hdrTitle.slice(0, 44), marginLeft, 66);

  ctx.textAlign = 'right';
  ctx.fillText(pageObj.kind === 'toc' ? 'DAFTAR ISI' : 'NIRR', w - marginRight, 66);

  ctx.fillStyle = 'rgba(74, 53, 30, 0.28)';
  ctx.fillRect(marginLeft, 82, contentW, 2);

  // Footer
  ctx.fillStyle = 'rgba(74, 53, 30, 0.2)';
  ctx.fillRect(marginLeft, h - 78, contentW, 1.5);
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillStyle = '#5c4630';
  ctx.textAlign = 'left';
  ctx.fillText(
    pageObj.pageNum % 2 === 0 ? `Hal. ${pageObj.pageNum}` : 'Rules Nusantara',
    marginLeft,
    h - 48
  );
  ctx.textAlign = 'right';
  ctx.fillText(pageObj.pageNum % 2 === 1 ? `Hal. ${pageObj.pageNum}` : 'NIRR', w - marginRight, h - 48);

  if (pageObj.kind === 'toc') {
    const cx = marginLeft + contentW / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#22150b';
    ctx.font = '700 34px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('DAFTAR ISI', cx, 134);

    let y = 186;
    const entries = regulation.toc || [];
    for (let idx = 0; idx < entries.length; idx++) {
      const entry = entries[idx];
      ctx.font = '500 22px "EB Garamond", Georgia, serif';
      ctx.fillStyle = '#28190d';
      ctx.textAlign = 'left';
      let lbl = entry.label;
      while (lbl.length > 10 && ctx.measureText(lbl).width > contentW - 105) {
        lbl = `${lbl.slice(0, -2)}…`;
      }
      ctx.fillText(lbl, marginLeft + 4, y);

      ctx.font = '500 19px "JetBrains Mono", monospace';
      ctx.fillStyle = '#523d28';
      ctx.textAlign = 'right';
      ctx.fillText(`Hal. ${entry.page}`, w - marginRight - 4, y);

      ctx.fillStyle = 'rgba(74, 53, 30, 0.22)';
      ctx.fillRect(marginLeft, y + 14, contentW, 1);
      y += 54;
    }
    return;
  }

  // Content & Archive Note rendering
  let y = 128;
  const maxY = h - 102;
  const blocks = pageObj.blocks || [];

  if (pageObj.isArchiveNote) {
    y = h * 0.42;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#22150b';
    ctx.font = '700 32px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('CATATAN RESMI', marginLeft + contentW / 2, y);
    y += 48;
  }

  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (y > maxY) break;

    if (b.type === 'bab') {
      y += 10;
      ctx.fillStyle = 'rgba(74, 53, 30, 0.26)';
      ctx.fillRect(marginLeft, y - 24, contentW, 1.5);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#22150b';
      ctx.font = '700 32px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(b.text, marginLeft + contentW / 2, y + 6);
      y += 38;

      if (b.subtitle) {
        ctx.fillStyle = '#632010';
        ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
        const subLines = wrapLines(ctx, b.subtitle.toUpperCase(), contentW - 24);
        for (const sl of subLines) {
          ctx.fillText(sl, marginLeft + contentW / 2, y);
          y += 28;
        }
      }
      ctx.fillStyle = 'rgba(74, 53, 30, 0.26)';
      ctx.fillRect(marginLeft, y - 8, contentW, 1.5);
      y += 18;
    } else if (b.type === 'pasal') {
      y += 10;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#22150b';
      ctx.font = '700 26px "EB Garamond", Georgia, serif';
      const lines = wrapLines(ctx, b.text, contentW);
      for (const l of lines) {
        if (y > maxY) break;
        ctx.fillText(l, marginLeft, y);
        y += 32;
      }
      y += 6;
    } else if (b.type === 'signature') {
      y += 6;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#29190c';
      ctx.font = '600 24px "EB Garamond", Georgia, serif';
      const lines = wrapLines(ctx, b.text, contentW - 20);
      for (const l of lines) {
        if (y > maxY) break;
        ctx.fillText(l, marginLeft + contentW / 2, y);
        y += 30;
      }
      y += 4;
    } else if (b.type === 'item') {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#2e1e11';
      ctx.font = '400 25.5px "EB Garamond", Georgia, serif';
      const lines = wrapLines(ctx, b.text, contentW - 18);
      for (const l of lines) {
        if (y > maxY) break;
        ctx.fillText(l, marginLeft + 18, y);
        y += 33;
      }
      y += 7;
    } else {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#2e1e11';
      ctx.font = '400 26px "EB Garamond", Georgia, serif';
      const lines = wrapLines(ctx, b.text, contentW);
      for (const l of lines) {
        if (y > maxY) break;
        ctx.fillText(l, marginLeft, y);
        y += 34;
      }
      y += 10;
    }
  }
}

export default function RulesBook3D({ regulation }) {
  const containerRef = useRef(null);
  const [pageStatus, setPageStatus] = useState('Sampul Depan');

  // Build ordered even list of book faces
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

    // Scene, Camera & WebGL Renderer
    const scene = new THREE.Scene();
    const initW = Math.max(300, el.clientWidth);
    const initH = Math.max(360, el.clientHeight);

    const camera = new THREE.PerspectiveCamera(38, initW / initH, 0.1, 40);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    // Rich 3D Studio Lighting for Physical Depth
    const ambientLight = new THREE.AmbientLight(0xfff5e4, 0.85);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xffe8c2, 0x101c30, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.55);
    keyLight.position.set(2.4, 4.2, 6.4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x8bc6ff, 0.52);
    rimLight.position.set(-4.5, -2.5, -3.5);
    scene.add(rimLight);

    // Subtle desk contact shadow plane
    const shadowPlaneGeo = new THREE.PlaneGeometry(14, 14);
    const shadowPlaneMat = new THREE.ShadowMaterial({ opacity: 0.34 });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.position.set(0, 0, -0.58);
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    // Texture cache (on-demand Canvas textures with LRU eviction so mobile GPU RAM stays tiny!)
    const assets = { leatherFront: null, leatherBack: null, paperLeft: null, paperRight: null, logo: null };
    const texCache = new Map();
    const fallbackWhite = new THREE.DataTexture(new Uint8Array([207, 186, 143, 255]), 1, 1);
    fallbackWhite.colorSpace = THREE.SRGBColorSpace;
    fallbackWhite.needsUpdate = true;

    const getPageTexture = (pageIdx, sideHint) => {
      if (pageIdx < 0 || pageIdx >= bookPages.length) return fallbackWhite;
      const pg = bookPages[pageIdx];
      const side = sideHint || (pageIdx % 2 === 1 ? 'left' : 'right');
      const key = `${pageIdx}:${side}`;
      if (texCache.has(key)) return texCache.get(key);

      const canvas = document.createElement('canvas');
      canvas.width = TEX_W;
      canvas.height = TEX_H;
      if (pg.kind === 'front-cover' || pg.kind === 'back-cover') {
        drawCoverCanvas(canvas, pg.kind, assets);
      } else if (pg.kind === 'endpaper-front' || pg.kind === 'endpaper-back') {
        drawEndpaperCanvas(canvas, pg.kind, assets);
      } else {
        drawPaperPageCanvas(canvas, pg, side, assets, regulation, bookPages.length);
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
      texCache.set(key, tex);

      // Keep cache lean (max ~16 textures in GPU RAM)
      if (texCache.size > 16) {
        const oldestKey = texCache.keys().next().value;
        texCache.get(oldestKey)?.dispose();
        texCache.delete(oldestKey);
      }
      return tex;
    };

    const prewarmAround = (spread) => {
      const start = Math.max(0, spread * 2 - 4);
      const end = Math.min(bookPages.length - 1, spread * 2 + 5);
      for (let idx = start; idx <= end; idx++) {
        getPageTexture(idx);
      }
    };

    // === Construct Physical 3D Book Assembly ===
    const bookRoot = new THREE.Group();
    scene.add(bookRoot);

    const paperEdgeTex = createPaperEdgeTexture();
    const leatherBoardMat = new THREE.MeshStandardMaterial({
      color: 0x2b170b,
      roughness: 0.78,
      metalness: 0.06
    });
    const edgeMat = new THREE.MeshStandardMaterial({
      map: paperEdgeTex,
      roughness: 0.88,
      metalness: 0.02
    });

    // 1. Front Cover Pivot (at spine x=0, swings 0 -> -Math.PI + 0.03)
    const frontCoverPivot = new THREE.Group();
    bookRoot.add(frontCoverPivot);

    const frontFaceMat = new THREE.MeshStandardMaterial({
      map: fallbackWhite,
      roughness: 0.72,
      metalness: 0.08
    });
    const frontInnerMat = new THREE.MeshStandardMaterial({
      map: fallbackWhite,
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
    frontCoverMesh.castShadow = true;
    frontCoverMesh.receiveShadow = true;
    frontCoverPivot.add(frontCoverMesh);

    // 2. Back Cover Pivot (spine hinge, closes flat or turns up when closed at back)
    const backCoverPivot = new THREE.Group();
    bookRoot.add(backCoverPivot);

    const backInnerMat = new THREE.MeshStandardMaterial({
      map: fallbackWhite,
      roughness: 0.8,
      metalness: 0.04
    });
    const backOuterMat = new THREE.MeshStandardMaterial({
      map: fallbackWhite,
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
    backCoverMesh.castShadow = true;
    backCoverMesh.receiveShadow = true;
    backCoverPivot.add(backCoverMesh);

    // 3. 3D Spine Strip bridging Front & Back covers
    const spineMat = new THREE.MeshStandardMaterial({
      color: 0x2e180c,
      roughness: 0.74,
      metalness: 0.1
    });
    const spineGeo = new THREE.BoxGeometry(0.06, COVER_H, BLOCK_THICK + COVER_THICK * 2);
    const spineMesh = new THREE.Mesh(spineGeo, spineMat);
    spineMesh.castShadow = true;
    bookRoot.add(spineMesh);

    // 4. Right Stack & Left Stack (dynamic thickness as pages turn!)
    const rightPageFaceMat = new THREE.MeshStandardMaterial({
      map: fallbackWhite,
      roughness: 0.9,
      metalness: 0.01
    });
    const leftPageFaceMat = new THREE.MeshStandardMaterial({
      map: fallbackWhite,
      roughness: 0.9,
      metalness: 0.01
    });

    const stackGeo = new THREE.BoxGeometry(PAGE_W, PAGE_H, 1);
    const rightStackMesh = new THREE.Mesh(stackGeo, [
      edgeMat,
      edgeMat,
      edgeMat,
      edgeMat,
      rightPageFaceMat,
      edgeMat
    ]);
    rightStackMesh.castShadow = true;
    rightStackMesh.receiveShadow = true;
    bookRoot.add(rightStackMesh);

    const leftStackMesh = new THREE.Mesh(stackGeo, [
      edgeMat,
      edgeMat,
      edgeMat,
      edgeMat,
      leftPageFaceMat,
      edgeMat
    ]);
    leftStackMesh.castShadow = true;
    leftStackMesh.receiveShadow = true;
    bookRoot.add(leftStackMesh);

    // 5. Real-Time Curved 3D Turning Page Mesh (front + back surfaces curved synchronously!)
    const SEGS_X = 28;
    const SEGS_Y = 12;
    const turnGroup = new THREE.Group();
    turnGroup.visible = false;
    bookRoot.add(turnGroup);

    const turnFrontGeo = new THREE.PlaneGeometry(PAGE_W, PAGE_H, SEGS_X, SEGS_Y);
    const turnBackGeo = new THREE.PlaneGeometry(PAGE_W, PAGE_H, SEGS_X, SEGS_Y);
    // Flip horizontal UVs on back face so text reads forward (left-to-right) when folded to the left spread!
    const backUv = turnBackGeo.attributes.uv;
    for (let i = 0; i < backUv.count; i++) {
      backUv.setX(i, 1 - backUv.getX(i));
    }
    backUv.needsUpdate = true;
    // Store rest UVs (0..1 across width & -0.5..0.5 across height)
    const restFrontPos = new Float32Array(turnFrontGeo.attributes.position.array);

    const turnFrontMat = new THREE.MeshStandardMaterial({
      map: fallbackWhite,
      roughness: 0.88,
      metalness: 0.01,
      side: THREE.FrontSide
    });
    const turnBackMat = new THREE.MeshStandardMaterial({
      map: fallbackWhite,
      roughness: 0.88,
      metalness: 0.01,
      side: THREE.BackSide
    });

    const turnFrontMesh = new THREE.Mesh(turnFrontGeo, turnFrontMat);
    const turnBackMesh = new THREE.Mesh(turnBackGeo, turnBackMat);
    turnFrontMesh.castShadow = true;
    turnFrontMesh.receiveShadow = true;
    turnBackMesh.castShadow = true;
    turnBackMesh.receiveShadow = true;
    turnGroup.add(turnFrontMesh);
    turnGroup.add(turnBackMesh);

    // Deform vertices along cylindrical spine curve + natural corner peel wave!
    function updateCurvedPage(progress, zBase, cornerBias = -0.35) {
      const fPos = turnFrontGeo.attributes.position;
      const bPos = turnBackGeo.attributes.position;

      const clamped = Math.max(0, Math.min(1, progress));
      // Flip angle sweeps from 0 (right) -> -PI (left)
      const baseTheta = -clamped * Math.PI;
      const archBell = Math.sin(clamped * Math.PI);

      for (let i = 0; i < fPos.count; i++) {
        const origX = restFrontPos[i * 3]; // -PAGE_W/2 .. +PAGE_W/2
        const origY = restFrontPos[i * 3 + 1]; // -PAGE_H/2 .. +PAGE_H/2

        const u = (origX + PAGE_W / 2) / PAGE_W; // 0 (spine) -> 1 (outer edge)
        const v = origY / (PAGE_H / 2); // -1 .. +1 vertical

        // Corner lag creates natural diagonal flexible paper curl!
        const verticalDrag = (1 + cornerBias * v) * 0.22;
        const localTheta = Math.max(
          -Math.PI,
          Math.min(0, baseTheta - archBell * Math.sin(u * Math.PI * 0.88) * verticalDrag)
        );

        const r = u * PAGE_W;
        const bendLift = archBell * Math.sin(u * Math.PI) * 0.22;

        const wx = r * Math.cos(localTheta);
        const wz = zBase - r * Math.sin(localTheta) + bendLift * Math.abs(Math.sin(localTheta * 0.5 + 0.5));
        const wy = origY;

        fPos.setXYZ(i, wx, wy, wz);
        // Offset back face slightly along local normal to avoid Z-fighting
        const nx = Math.sin(localTheta) * 0.0022;
        const nz = -Math.cos(localTheta) * 0.0022;
        bPos.setXYZ(i, wx + nx, wy, wz + nz);
      }
      fPos.needsUpdate = true;
      bPos.needsUpdate = true;
      turnFrontGeo.computeVertexNormals();
      turnBackGeo.computeVertexNormals();
    }

    // === State & Smooth Navigation / Mobile Camera Focus ===
    // Navigation steps work seamlessly on BOTH PC (spread-by-spread) and Mobile (page-by-page)!
    const state = {
      isMobile: initW < 768,
      spread: 0, // 0 = closed cover, 1..numLeaves-1 = open spread, numLeaves = closed back
      mobileStep: 0, // 0 = cover, 1 = title, 2 = toc, ..., last = back cover
      flipAnim: null, // { fromSpread, toSpread, startTime, duration, direction, kind: 'cover'|'sheet'|'back' }
      // Interactive 3D orbital angles
      orbitYaw: 0,
      orbitPitch: 0,
      hoverYaw: 0,
      hoverPitch: 0,
      targetCamX: 0,
      targetCamZ: 6.2,
      curCamX: 0,
      curCamZ: 6.2,
      curBookX: -PAGE_W / 2
    };

    const getMobileMaxStep = () => bookPages.length - 2; // 0 (cover) + (page 2..last)

    const mobileStepToTarget = (step) => {
      if (step <= 0) return { spread: 0, focus: 'center', pageNum: 1 };
      const pIdx = step + 1; // skip decorative inner cover on mobile (1 -> pageIdx 2 = Lembar Judul)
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

    const syncStaticMeshes = (spread, coverProgress = null) => {
      const openFrac =
        coverProgress !== null
          ? coverProgress
          : spread <= 0
          ? 0
          : spread >= numLeaves
          ? 0
          : 1;

      const bodyFrac = spread <= 1 ? 0 : Math.min(1, (spread - 1) / Math.max(1, numLeaves - 2));
      const rightThick = Math.max(0.012, BLOCK_THICK * (1 - bodyFrac));
      const leftThick = Math.max(0.012, BLOCK_THICK * bodyFrac);

      // Update textures for static faces
      frontFaceMat.map = getPageTexture(0, 'right');
      frontInnerMat.map = getPageTexture(1, 'left');
      backInnerMat.map = getPageTexture(bookPages.length - 2, 'right');
      backOuterMat.map = getPageTexture(bookPages.length - 1, 'left');

      if (spread <= 0) {
        frontCoverPivot.position.set(0, 0, BLOCK_THICK / 2 + COVER_THICK / 2);
        frontCoverPivot.rotation.y = 0;
        backCoverPivot.position.set(0, 0, -BLOCK_THICK / 2 - COVER_THICK / 2);
        backCoverPivot.rotation.y = 0;
        leftStackMesh.visible = false;
        rightStackMesh.visible = true;
        rightStackMesh.scale.z = BLOCK_THICK;
        rightStackMesh.position.set(PAGE_W / 2, 0, 0);
        rightPageFaceMat.map = getPageTexture(2, 'right');
        spineMesh.position.set(-0.028, 0, 0);
        spineMesh.scale.z = 1;
        spineMesh.rotation.y = 0;
      } else if (spread >= numLeaves) {
        // Closed onto Back Cover facing viewer
        frontCoverPivot.position.set(0, 0, -BLOCK_THICK / 2 - COVER_THICK / 2);
        frontCoverPivot.rotation.y = -Math.PI;
        backCoverPivot.position.set(0, 0, BLOCK_THICK / 2 + COVER_THICK / 2);
        backCoverPivot.rotation.y = -Math.PI;
        leftStackMesh.visible = true;
        rightStackMesh.visible = false;
        leftStackMesh.scale.z = BLOCK_THICK;
        leftStackMesh.position.set(-PAGE_W / 2, 0, 0);
        leftPageFaceMat.map = getPageTexture(bookPages.length - 3, 'left');
        spineMesh.position.set(0.028, 0, 0);
        spineMesh.scale.z = 1;
        spineMesh.rotation.y = 0;
      } else {
        // Open Book Spread! Keep frontCoverPivot strictly behind leftStackMesh (-Z) with zero clipping!
        const coverAngle = -Math.PI - 0.015 * Math.min(1, openFrac);
        frontCoverPivot.position.set(0, 0, -BLOCK_THICK / 2 - COVER_THICK / 2 - 0.004);
        frontCoverPivot.rotation.y = coverAngle;

        backCoverPivot.position.set(0, 0, -BLOCK_THICK / 2 - COVER_THICK / 2 - 0.004);
        backCoverPivot.rotation.y = 0.015;

        // Right stack rests directly above back cover
        rightStackMesh.visible = true;
        rightStackMesh.scale.z = rightThick;
        rightStackMesh.position.set(PAGE_W / 2, 0, -BLOCK_THICK / 2 + rightThick / 2);
        rightPageFaceMat.map = getPageTexture(spread * 2, 'right');

        // Left stack grows cleanly from spread >= 2 (spread 1 reveals front endpaper on left!)
        if (spread >= 2) {
          leftStackMesh.visible = true;
          leftStackMesh.scale.z = leftThick;
          leftStackMesh.position.set(-PAGE_W / 2, 0, -BLOCK_THICK / 2 + leftThick / 2);
          leftPageFaceMat.map = getPageTexture(spread * 2 - 1, 'left');
        } else {
          leftStackMesh.visible = false;
        }

        spineMesh.position.set(0, 0, -BLOCK_THICK / 2 - COVER_THICK / 2);
        spineMesh.scale.z = 0.25;
      }

      frontFaceMat.needsUpdate = true;
      frontInnerMat.needsUpdate = true;
      backInnerMat.needsUpdate = true;
      backOuterMat.needsUpdate = true;
      rightPageFaceMat.needsUpdate = true;
      leftPageFaceMat.needsUpdate = true;
    };

    const startFlip = (targetSpread, nextMobileStep = null) => {
      if (state.flipAnim) return;
      const clampedSpread = Math.max(0, Math.min(numLeaves, targetSpread));
      if (nextMobileStep !== null) state.mobileStep = nextMobileStep;

      if (clampedSpread === state.spread) {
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

      // Set up turning curved sheet textures & reveal target page underneath
      if (kind === 'sheet') {
        const leafIdx = direction === 1 ? fromSpread : toSpread;
        turnFrontMat.map = getPageTexture(leafIdx * 2, 'right');
        turnBackMat.map = getPageTexture(leafIdx * 2 + 1, 'left');
        turnFrontMat.needsUpdate = true;
        turnBackMat.needsUpdate = true;
        turnGroup.visible = true;

        // While sheet turns forward, right stack shows toSpread right page & left stack shows fromSpread left page!
        const leftSpread = direction === 1 ? fromSpread : toSpread;
        const rightSpread = direction === 1 ? toSpread : fromSpread;
        if (leftSpread >= 2) {
          leftStackMesh.visible = true;
          leftPageFaceMat.map = getPageTexture(leftSpread * 2 - 1, 'left');
        } else {
          leftStackMesh.visible = false;
        }
        rightStackMesh.visible = true;
        rightPageFaceMat.map = getPageTexture(rightSpread * 2, 'right');
      }

      state.flipAnim = {
        fromSpread,
        toSpread,
        direction,
        kind,
        startTime: performance.now(),
        duration: kind === 'sheet' ? 560 : 650
      };
      updateStatusText(toSpread, state.mobileStep);
    };

    const goNext = () => {
      if (state.flipAnim) return;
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
      if (state.flipAnim) return;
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

    // === Camera & Responsive Framing ===
    const updateLayoutTargets = () => {
      const w = el.clientWidth || window.innerWidth;
      const h = el.clientHeight || window.innerHeight;
      const aspect = w / Math.max(1, h);
      state.isMobile = w < 768;

      if (state.isMobile) {
        const tgt = mobileStepToTarget(state.mobileStep);
        // Fit single page cleanly across ~84% width of narrow phones
        const fitZ = Math.max(5.1, (PAGE_W * 1.18) / (2 * Math.tan((38 * Math.PI) / 360) * aspect));
        state.targetCamZ = Math.min(7.8, fitZ);
        if (tgt.focus === 'left') state.targetCamX = -PAGE_W * 0.5;
        else if (tgt.focus === 'right') state.targetCamX = PAGE_W * 0.5;
        else state.targetCamX = 0;
      } else {
        // Fit entire 2-page 3D spread comfortably on desktop
        const spreadW = COVER_W * 2.08;
        const spreadH = COVER_H * 1.15;
        const fovRad = (38 * Math.PI) / 180;
        const zForH = spreadH / (2 * Math.tan(fovRad / 2));
        const zForW = spreadW / (2 * Math.tan(fovRad / 2) * aspect);
        state.targetCamZ = Math.max(5.5, zForH, zForW);
        state.targetCamX = 0;
      }
    };

    const onResize = () => {
      const w = el.clientWidth || window.innerWidth;
      const h = el.clientHeight || window.innerHeight;
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      updateLayoutTargets();
    };
    window.addEventListener('resize', onResize);

    // === Unified Pointer Interaction (Direct Click/Swipe Page Turns + 3D Orbit Tilt) ===
    let pointerDown = false;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;
    let totalMove = 0;
    let downTime = 0;

    const onPointerDown = (e) => {
      if (e.button === 2) return;
      pointerDown = true;
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
      totalMove = 0;
      downTime = performance.now();
    };

    const onPointerMove = (e) => {
      const rect = el.getBoundingClientRect();
      if (!state.isMobile) {
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        state.hoverYaw = nx * 0.11;
        state.hoverPitch = ny * 0.07;
      }

      if (!pointerDown) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      totalMove += Math.hypot(dx, dy);
      lastX = e.clientX;
      lastY = e.clientY;

      // Tilt the 3D book interactively during vertical / orbital drag
      if (Math.abs(e.clientY - startY) > 14 || e.buttons === 2 || Math.abs(e.clientX - startX) > 14) {
        state.orbitYaw = Math.max(-0.68, Math.min(0.68, state.orbitYaw + dx * 0.0042));
        state.orbitPitch = Math.max(-0.45, Math.min(0.48, state.orbitPitch + dy * 0.0042));
      }
    };

    const onPointerUp = (e) => {
      if (!pointerDown) return;
      pointerDown = false;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const dt = performance.now() - downTime;
      const rect = el.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / Math.max(1, rect.width);

      // Horizontal swipe turns page smoothly
      if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy) * 1.1 && dt < 550) {
        state.orbitYaw *= 0.25;
        if (dx < 0) goNext();
        else goPrev();
        return;
      }

      // Clean click/tap without long drag turns page directly!
      if (totalMove < 12 && dt < 320) {
        if (state.spread <= 0 && !state.isMobile) {
          goNext();
        } else if (state.spread >= numLeaves && !state.isMobile) {
          goPrev();
        } else if (state.isMobile && state.mobileStep === 0) {
          goNext();
        } else if (relX >= 0.48) {
          goNext();
        } else {
          goPrev();
        }
      }
    };

    const onKeyDown = (e) => {
      if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goPrev();
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);

    // Load baked antique textures & fonts, then populate textures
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
      texCache.forEach((t) => t.dispose());
      texCache.clear();
      prewarmAround(state.spread);
      syncStaticMeshes(state.spread);
    });

    onResize();
    syncStaticMeshes(0);
    updateStatusText(0, 0);

    // === 60FPS Animation Loop ===
    const tick = (now) => {
      if (disposed) return;
      rafId = requestAnimationFrame(tick);

      // Update active 3D page flip or cover swing
      if (state.flipAnim) {
        const anim = state.flipAnim;
        const rawT = Math.min(1, (now - anim.startTime) / anim.duration);
        // Smooth cubic in-out easing
        const ease = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;
        const progress = anim.direction === 1 ? ease : 1 - ease;

        if (anim.kind === 'cover') {
          frontCoverPivot.position.set(0, 0, BLOCK_THICK / 2 - progress * BLOCK_THICK);
          frontCoverPivot.rotation.y = -progress * Math.PI;
          rightStackMesh.visible = true;
          rightStackMesh.scale.z = BLOCK_THICK;
          rightStackMesh.position.set(PAGE_W / 2, 0, 0);
          leftStackMesh.visible = false;
          rightPageFaceMat.map = getPageTexture(2, 'right');
          spineMesh.position.set(-0.025 * (1 - progress), 0, -BLOCK_THICK * 0.5 * progress);
          spineMesh.scale.z = Math.max(0.25, 1 - progress * 0.75);
        } else if (anim.kind === 'back') {
          const bProg = anim.toSpread >= numLeaves ? ease : 1 - ease;
          backCoverPivot.position.set(0, 0, -BLOCK_THICK / 2 + bProg * BLOCK_THICK);
          backCoverPivot.rotation.y = -bProg * Math.PI;
          leftStackMesh.visible = true;
          rightStackMesh.visible = false;
          leftStackMesh.scale.z = BLOCK_THICK;
          leftStackMesh.position.set(-PAGE_W / 2, 0, 0);
          leftPageFaceMat.map = getPageTexture(bookPages.length - 3, 'left');
        } else {
          updateCurvedPage(progress, 0.015);
        }

        if (rawT >= 1) {
          turnGroup.visible = false;
          state.spread = anim.toSpread;
          state.flipAnim = null;
          syncStaticMeshes(state.spread);
          prewarmAround(state.spread);
        }
      }

      // Smoothly update camera & centered book position (closed cover centered, open book centered!)
      updateLayoutTargets();
      const targetBookX =
        state.spread <= 0 ? -PAGE_W / 2 : state.spread >= numLeaves ? PAGE_W / 2 : 0;
      state.curBookX += (targetBookX - state.curBookX) * 0.1;
      bookRoot.position.x = state.curBookX;

      state.curCamX += (state.targetCamX - state.curCamX) * 0.11;
      state.curCamZ += (state.targetCamZ - state.curCamZ) * 0.11;
      camera.position.set(state.curCamX, -0.05, state.curCamZ);
      camera.lookAt(state.curCamX, 0, 0);

      // Gently damp orbital drag back toward default flattering 3D perspective angle
      if (!pointerDown) {
        state.orbitYaw *= 0.94;
        state.orbitPitch *= 0.94;
      }

      const defaultPitch = state.spread <= 0 || state.spread >= numLeaves ? 0.18 : 0.14;
      const defaultYaw = state.spread <= 0 ? -0.18 : state.spread >= numLeaves ? 0.18 : 0;

      bookRoot.rotation.x = defaultPitch + state.orbitPitch + state.hoverPitch;
      bookRoot.rotation.y = defaultYaw + state.orbitYaw + state.hoverYaw;

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);

      texCache.forEach((t) => t.dispose());
      texCache.clear();
      paperEdgeTex.dispose();
      fallbackWhite.dispose();
      frontCoverGeo.dispose();
      backCoverGeo.dispose();
      spineGeo.dispose();
      stackGeo.dispose();
      turnFrontGeo.dispose();
      turnBackGeo.dispose();
      shadowPlaneGeo.dispose();
      shadowPlaneMat.dispose();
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
      {/* 3D WebGL Viewport */}
      <div ref={containerRef} className="book-canvas-wrap flex-1" />

      {/* Minimal Ambient Page Indicator / Gesture Whisper Only (NO control panel buttons!) */}
      <div className="pointer-events-none absolute bottom-4 left-0 right-0 flex flex-col items-center gap-1 px-4 text-center z-20">
        <div className="font-mono text-[11px] sm:text-xs text-sky-300/85 tracking-wide">
          {pageStatus}
        </div>
        <div className="text-[10.5px] sm:text-[11px] text-slate-400/75">
          Ketuk atau geser halaman untuk membalik • Tarik untuk memutar buku 3D
        </div>
      </div>
    </div>
  );
}
