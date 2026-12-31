import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function loadDataset() {
  const candidates = [
    path.resolve(__dirname, 'data/regulations.json'),
    path.resolve(process.cwd(), 'backend/data/regulations.json')
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      return JSON.parse(fs.readFileSync(p, 'utf8'));
    }
  }
  return { generatedAt: null, totalRegulations: 0, categories: [], regulations: [] };
}

const dataset = loadDataset();
const viewCounts = new Map();

function stripHeavyFields(reg) {
  const { searchText, pages, ...summary } = reg;
  return {
    ...summary,
    views: viewCounts.get(reg.slug) || 0
  };
}

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  const api = express.Router();

  // Health & Portal Stats
  api.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'NIRR Legal Portal API',
      totalRegulations: dataset.regulations.length,
      totalCategories: dataset.categories.length,
      generatedAt: dataset.generatedAt
    });
  });

  // List all categories with regulation counts
  api.get('/categories', (_req, res) => {
    const list = dataset.categories.map((cat) => {
      const items = dataset.regulations.filter((r) => r.category === cat.slug);
      return {
        ...cat,
        count: items.length,
        sampleNumbers: items.slice(0, 3).map((r) => r.shortNumber)
      };
    });
    res.json({
      totalRegulations: dataset.regulations.length,
      totalCategories: list.length,
      categories: list
    });
  });

  // Single category + its regulations list
  api.get('/categories/:slug', (req, res) => {
    const cat = dataset.categories.find((c) => c.slug === req.params.slug);
    if (!cat) {
      return res.status(404).json({ error: 'Kategori peraturan tidak ditemukan.' });
    }
    const q = String(req.query.q || '').trim().toLowerCase();
    let items = dataset.regulations
      .filter((r) => r.category === cat.slug)
      .sort((a, b) => a.order - b.order);

    if (q) {
      items = items.filter((r) => r.searchText.includes(q));
    }

    res.json({
      category: {
        ...cat,
        count: dataset.regulations.filter((r) => r.category === cat.slug).length
      },
      regulations: items.map(stripHeavyFields)
    });
  });

  // Full-text search & filtering across all 29 regulations (including every BAB & Pasal)
  api.get('/regulations', (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim().toLowerCase();
    const domain = String(req.query.domain || '').trim().toLowerCase();

    let items = [...dataset.regulations];

    if (category && category !== 'all') {
      items = items.filter((r) => r.category === category);
    }
    if (domain && domain !== 'all' && domain !== 'lainnya') {
      items = items.filter((r) => r.domain === domain);
    }

    if (q) {
      items = items
        .filter((r) => r.searchText.includes(q))
        .map((r) => {
          // Find a helpful matching snippet from pages if query matched inside body text
          let matchSnippet = '';
          let matchPage = null;
          for (const pg of r.pages) {
            for (const blk of pg.blocks) {
              const combined = [blk.text, blk.subtitle].filter(Boolean).join(' ');
              if (combined.toLowerCase().includes(q)) {
                matchSnippet = combined.slice(0, 160);
                matchPage = pg.pageNumber;
                break;
              }
            }
            if (matchSnippet) break;
          }
          return {
            ...stripHeavyFields(r),
            matchSnippet,
            matchPage
          };
        });
      return res.json({ query: q, total: items.length, regulations: items });
    }

    res.json({
      query: '',
      total: items.length,
      regulations: items.map(stripHeavyFields)
    });
  });

  // Full structured 3D E-Book payload for a single regulation
  api.get('/regulations/:slug', (req, res) => {
    const reg = dataset.regulations.find((r) => r.slug === req.params.slug);
    if (!reg) {
      return res.status(404).json({ error: 'Peraturan tidak ditemukan.' });
    }
    const category = dataset.categories.find((c) => c.slug === reg.category);
    const { searchText, ...bookData } = reg;
    res.json({
      regulation: {
        ...bookData,
        views: viewCounts.get(reg.slug) || 0,
        categoryMeta: category || null
      }
    });
  });

  // Increment reading view counter
  api.post('/regulations/:slug/view', (req, res) => {
    const reg = dataset.regulations.find((r) => r.slug === req.params.slug);
    if (!reg) {
      return res.status(404).json({ error: 'Peraturan tidak ditemukan.' });
    }
    const nextCount = (viewCounts.get(reg.slug) || 0) + 1;
    viewCounts.set(reg.slug, nextCount);
    res.json({ slug: reg.slug, views: nextCount });
  });

  // Mount under both /api (local Express + Netlify redirect) and /.netlify/functions/api (direct Netlify invoke)
  app.use('/api', api);
  app.use('/.netlify/functions/api', api);
  app.use('/', api);

  return app;
}
