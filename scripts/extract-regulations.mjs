import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_PATH = path.resolve(ROOT_DIR, 'backend/data/regulations.json');

const CATEGORIES = [
  {
    slug: 'rules',
    name: 'Rules Nusantara',
    shortName: 'Rules Nusantara',
    overline: 'KITAB PERATURAN RESMI KOMUNITAS',
    domain: 'utama',
    icon: 'book',
    description:
      'Kitab peraturan resmi seluruh anggota Nusantara Indonesia Roblox Roleplay (NIRR), mencakup ketentuan umum, larangan, keamanan, anti-leak Nusantara Emas V5, serta sanksi.',
    coverTheme: {
      gradient: 'linear-gradient(155deg, #4b2b18 0%, #311a0e 54%, #1d0e06 100%)',
      accent: '#d4af63',
      ribbonText: 'RULES NUSANTARA'
    }
  }
];

const SOURCE_MANIFEST = [
  {
    file: 'rules.pdf',
    slug: 'rules-nusantara',
    category: 'rules',
    domain: 'utama',
    number: 'RULES NUSANTARA',
    shortNumber: 'Rules Nusantara',
    title: 'Rules Nusantara',
    about:
      'Peraturan Resmi Komunitas Nusantara Indonesia Roblox Roleplay (NIRR) yang wajib dibaca, dipahami, dan ditaati oleh seluruh anggota tanpa terkecuali — mencakup Ketentuan Umum, Larangan, Alt Account, Perlindungan Komunitas, Anti-Leak Nusantara Emas V5, Anti-Doxing, Anti-Hoaks, Ketertiban Roleplay, hingga Sanksi.',
    enactedBy: 'Founder & Co-Founder NIRR',
    enactedDate: 'Edisi Resmi NIRR • Nusantara Emas V5',
    order: 1
  }
];

function cleanPdfLine(line) {
  return line
    .replace(/\uFFFD/g, '-')
    .replace(/antaranggot\u0430/g, 'antaranggota')
    .replace(/\bBAB\s+([IVX]+)\s+([IVX]+)\b/gi, 'BAB $1$2')
    .replace(/([A-Za-z0-9])\s+-\s+([A-Za-z0-9])/g, '$1-$2')
    .replace(/\s+/g, ' ')
    .trim();
}

async function extractPdfLines(filePath) {
  const data = new Uint8Array(fs.readFileSync(filePath));
  const loadingTask = pdfjsLib.getDocument({
    data,
    useSystemFonts: true,
    disableFontFace: true,
    verbosity: 0
  });
  const doc = await loadingTask.promise;
  const allLines = [];

  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    const rows = [];

    for (const item of content.items) {
      if (!item.str || !item.str.trim()) continue;
      const y = Math.round(item.transform[5] / 3) * 3;
      const x = item.transform[4];
      let row = rows.find((r) => Math.abs(r.y - y) <= 4);
      if (!row) {
        row = { y, items: [] };
        rows.push(row);
      }
      row.items.push({ x, str: item.str });
    }

    rows.sort((a, b) => b.y - a.y);
    for (const row of rows) {
      row.items.sort((a, b) => a.x - b.x);
      const line = cleanPdfLine(row.items.map((i) => i.str).join(' '));
      if (line) allLines.push(line);
    }
  }

  return { numPdfPages: doc.numPages, lines: allLines };
}

function parseLinesToBlocks(lines) {
  const blocks = [];
  let i = 0;

  // Preserve the official opening notice right before BAB I while skipping duplicate header lines
  let bodyStart = 0;
  for (let idx = 0; idx < Math.min(lines.length, 10); idx++) {
    if (/^Seluruh anggota diwajibkan membaca/i.test(lines[idx])) {
      bodyStart = idx;
      break;
    }
    if (/^BAB\s+I\b/i.test(lines[idx])) {
      bodyStart = idx;
      break;
    }
  }

  const preamble = lines.slice(0, bodyStart);
  const working = lines.slice(bodyStart);

  while (i < working.length) {
    const line = working[i].trim();
    if (!line || /^[_─—-]{3,}$/.test(line) || /^\d{1,2}$/.test(line)) {
      i++;
      continue;
    }

    // BAB heading
    if (/^BAB\s+[IVX0-9]+/i.test(line)) {
      const m = line.match(/^(BAB\s+[IVX0-9]+)\s*[:\-–—]?\s*(.*)$/i);
      const babLabel = m[1].toUpperCase();
      let subtitle = (m[2] || '').trim();
      if (!subtitle && i + 1 < working.length && !/^(Pasal|BAB|\d+\.)/i.test(working[i + 1])) {
        i++;
        subtitle = working[i].trim();
      }
      blocks.push({ type: 'bab', text: babLabel, subtitle });
      i++;
      continue;
    }

    // Pasal heading
    if (/^Pasal\s+\d+/i.test(line)) {
      blocks.push({ type: 'pasal', text: line });
      i++;
      continue;
    }

    // "Ketentuan Khusus:" callout label
    if (/^Ketentuan Khusus\s*:?$/i.test(line)) {
      blocks.push({ type: 'pasal', text: line });
      i++;
      continue;
    }

    // Closing establishment / signature lines
    if (
      /^(DITETAPKAN OLEH|FOUNDER\s*&\s*CO-?FOUNDER|NUSANTARA INDONESIA ROBLOX ROLEPLAY|Menjaga Persatuan,|NUSANTARA EMAS V5)/i.test(
        line
      )
    ) {
      blocks.push({ type: 'signature', text: line });
      i++;
      continue;
    }

    // List item: 1. ... / a. ...
    if (/^(\(\d+\)|\d+\.|[a-zA-Z]\.|[o○●•\-])\s+/.test(line)) {
      let text = line.replace(/^[o○●•]\s+/, '• ');
      while (
        i + 1 < working.length &&
        !/^(\(\d+\)|\d+\.|[a-zA-Z]\.|[o○●•\-]\s+|BAB\s+|Pasal\s+\d+|Ketentuan Khusus|DITETAPKAN OLEH|FOUNDER|NUSANTARA|Menjaga Persatuan)/i.test(
          working[i + 1]
        ) &&
        !/^[_─—-]{3,}$/.test(working[i + 1])
      ) {
        if (
          working[i + 1].length < 40 &&
          working[i + 1] === working[i + 1].toUpperCase() &&
          /[A-Z]{3,}/.test(working[i + 1])
        ) {
          break;
        }
        i++;
        text += ' ' + working[i].trim();
      }
      blocks.push({ type: 'item', text: text.replace(/\s+/g, ' ').trim() });
      i++;
      continue;
    }

    // Regular paragraph — merge wrapped lines until next heading/list/separator
    let para = line;
    while (
      i + 1 < working.length &&
      !/^(\(\d+\)|\d+\.|[a-zA-Z]\.|[o○●•\-]\s+|BAB\s+|Pasal\s+\d+|Ketentuan Khusus|DITETAPKAN OLEH|FOUNDER|NUSANTARA|Menjaga Persatuan)/i.test(
        working[i + 1]
      ) &&
      !/^[_─—-]{3,}$/.test(working[i + 1])
    ) {
      const next = working[i + 1].trim();
      if (next.length < 42 && next === next.toUpperCase() && /[A-Z]{4,}/.test(next)) break;
      if (para.endsWith(':') && para.length < 75) break;
      i++;
      para += ' ' + next;
    }
    blocks.push({ type: 'paragraph', text: para.replace(/\s+/g, ' ').trim() });
    i++;
  }

  return { preamble, blocks };
}

function blockWeight(b) {
  const len = (b.text || '').length + (b.subtitle || '').length;
  switch (b.type) {
    case 'bab':
      return 3.1 + Math.ceil((b.subtitle || '').length / 44);
    case 'pasal':
      return 2.0 + Math.ceil(len / 46);
    case 'signature':
      return 1.65;
    case 'item':
      return 0.65 + Math.ceil(len / 48);
    default:
      return 0.75 + Math.ceil(len / 48);
  }
}

function paginateBlocks(blocks) {
  const MAX_LINES = 19.8;
  const pages = [];
  let current = [];
  let weight = 0;

  for (let idx = 0; idx < blocks.length; idx++) {
    const b = blocks[idx];
    const w = blockWeight(b);
    const isHeading = b.type === 'bab' || b.type === 'pasal';
    const nextW = idx + 1 < blocks.length ? Math.min(blockWeight(blocks[idx + 1]), 5) : 0;
    const needed = isHeading ? w + Math.min(nextW, 3.2) : w;

    if (current.length > 0 && weight + needed > MAX_LINES) {
      pages.push(current);
      current = [];
      weight = 0;
    }

    current.push(b);
    weight += w;
  }

  if (current.length > 0) pages.push(current);
  return pages;
}

async function run() {
  const regulations = [];

  for (const meta of SOURCE_MANIFEST) {
    const fullPath = path.join(ROOT_DIR, meta.file);
    if (!fs.existsSync(fullPath)) {
      throw new Error(`Missing source file: ${meta.file}`);
    }

    const extracted = await extractPdfLines(fullPath);
    const { preamble, blocks } = parseLinesToBlocks(extracted.lines);
    const contentPages = paginateBlocks(blocks);

    const toc = [];
    let babCount = 0;
    let pasalCount = 0;

    contentPages.forEach((pageBlocks, pIdx) => {
      const displayPageNum = 5 + pIdx;
      for (const b of pageBlocks) {
        if (b.type === 'bab') {
          babCount++;
          const label = b.subtitle ? `${b.text} — ${b.subtitle}` : b.text;
          toc.push({ label, page: displayPageNum, level: 1 });
        } else if (b.type === 'pasal' && /^Pasal\s+\d+/i.test(b.text)) {
          pasalCount++;
        }
      }
    });

    const fullText = blocks.map((b) => [b.text, b.subtitle].filter(Boolean).join(' ')).join('\n');

    let runningSection = meta.shortNumber;
    const formattedContentPages = contentPages.map((pageBlocks, pIdx) => {
      const heading = pageBlocks.find((b) => b.type === 'bab');
      if (heading) {
        runningSection = heading.subtitle ? `${heading.text} — ${heading.subtitle}` : heading.text;
      }
      return {
        pageNumber: 5 + pIdx,
        sectionTitle: runningSection.slice(0, 52),
        blocks: pageBlocks
      };
    });

    if (formattedContentPages.length % 2 === 1) {
      formattedContentPages.push({
        pageNumber: 5 + formattedContentPages.length,
        sectionTitle: 'Catatan Pengesahan Klasik',
        isArchiveNote: true,
        blocks: [
          {
            type: 'paragraph',
            text: 'Naskah Rules Nusantara ini dihimpun secara resmi sebagai pedoman tunggal ketertiban komunitas Nusantara Indonesia Roblox Roleplay (NIRR).'
          }
        ]
      });
    }

    const totalBookPages = 4 + formattedContentPages.length + 2;

    regulations.push({
      slug: meta.slug,
      category: meta.category,
      domain: meta.domain,
      order: meta.order,
      number: meta.number,
      shortNumber: meta.shortNumber,
      title: meta.title,
      about: meta.about,
      enactedBy: meta.enactedBy,
      enactedDate: meta.enactedDate,
      sourceFile: meta.file,
      stats: {
        babCount,
        pasalCount,
        sourcePages: extracted.numPdfPages,
        bookPages: totalBookPages
      },
      preamble: preamble.slice(0, 6),
      toc,
      pages: formattedContentPages,
      searchText: `${meta.number} ${meta.title} ${meta.about} ${fullText}`.toLowerCase()
    });

    console.log(
      `✓ ${meta.slug} | PDF p:${extracted.numPdfPages} | BAB:${babCount} | Pasal:${pasalCount} | BookPages:${totalBookPages}`
    );
  }

  const payload = {
    generatedAt: new Date().toISOString(),
    totalRegulations: regulations.length,
    categories: CATEGORIES,
    regulations
  };
  const jsonText = JSON.stringify(payload, null, 2);

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, jsonText, 'utf8');
  fs.writeFileSync(
    path.resolve(ROOT_DIR, 'backend/data/regulations.js'),
    `// Auto-generated from rules.pdf (bundled cleanly for Node ESM & Netlify Functions)\nexport default ${jsonText};\n`,
    'utf8'
  );

  console.log(`\nDone! Extracted ${regulations.length} book (Rules Nusantara) to ${OUTPUT_PATH} & regulations.js`);
}

run().catch((err) => {
  console.error('Extraction failed:', err);
  process.exit(1);
});
