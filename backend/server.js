import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '../dist');
const PORT = process.env.PORT || 3001;

const server = express();
const apiApp = createApp();

// Mount REST API
server.use('/api', apiApp);

// Serve built React frontend in production / preview mode if dist/ exists
if (fs.existsSync(DIST_DIR)) {
  server.use(express.static(DIST_DIR));
  server.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

server.listen(PORT, () => {
  console.log(`NIRR Legal Portal Backend running at http://localhost:${PORT}`);
});
