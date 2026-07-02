// Serveur Express : API + fichiers uploadés (+ build client en production).

import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import routes from './src/routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json({ limit: '10mb' }));

// Documents importés.
app.use('/uploads', express.static(path.join(__dirname, 'public', 'uploads')));

// API.
app.use('/api', routes);

// En production, on sert le build Vite. En dev, c'est le serveur Vite (port 3000)
// qui sert le client et proxifie /api et /uploads vers ce serveur.
const distDir = path.join(__dirname, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`[savoir] API prête sur http://localhost:${PORT}`);
});
