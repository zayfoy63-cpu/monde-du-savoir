// Routes de l'API REST.

import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

import * as db from './db.js';
import { extraireTexte } from './extraction.js';
import { analyserTexte, structurerNotes } from './ai.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.join(__dirname, '..', 'public', 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext).replace(/[^\w.-]+/g, '_');
    cb(null, `${Date.now()}-${base}${ext}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 25 * 1024 * 1024 } });

const router = express.Router();

// Petit utilitaire pour éviter de répéter les try/catch.
const wrap = (fn) => (req, res) => {
  Promise.resolve(fn(req, res)).catch((err) => {
    console.error(err);
    res.status(500).json({ erreur: err.message || 'Erreur serveur' });
  });
};

// ---- Domaines ----

router.get('/domaines', wrap(async (_req, res) => {
  res.json(db.getDomaines());
}));

router.post('/domaines', wrap(async (req, res) => {
  const domaine = db.createDomaine(req.body);
  if (!domaine) return res.status(400).json({ erreur: 'Nom de domaine requis' });
  res.status(201).json(domaine);
}));

// ---- Cartes ----

router.get('/cartes', wrap(async (_req, res) => {
  res.json(db.getCartes());
}));

router.get('/cartes/:id', wrap(async (req, res) => {
  const carte = db.getCarte(req.params.id);
  if (!carte) return res.status(404).json({ erreur: 'Carte introuvable' });
  res.json(carte);
}));

router.post('/cartes', wrap(async (req, res) => {
  res.status(201).json(db.createCarte(req.body));
}));

router.put('/cartes/:id', wrap(async (req, res) => {
  const carte = db.updateCarte(req.params.id, req.body);
  if (!carte) return res.status(404).json({ erreur: 'Carte introuvable' });
  res.json(carte);
}));

router.delete('/cartes/:id', wrap(async (req, res) => {
  const ok = db.deleteCarte(req.params.id);
  if (!ok) return res.status(404).json({ erreur: 'Carte introuvable' });
  res.status(204).end();
}));

// Ouverture immersive (phase 2) : réécrit le contenu d'une carte "document" en
// notes Markdown structurées via l'IA, une seule fois (résultat mis en cache
// dans la carte).
router.post('/cartes/:id/structurer', wrap(async (req, res) => {
  const carte = db.getCarte(req.params.id);
  if (!carte) return res.status(404).json({ erreur: 'Carte introuvable' });
  if (carte.notesStructurees) {
    return res.json({ notesStructurees: carte.notesStructurees });
  }
  if (!carte.contenu || !carte.contenu.trim()) {
    return res.status(400).json({ erreur: 'Aucun contenu à structurer' });
  }
  const notesStructurees = await structurerNotes(carte.contenu);
  db.updateCarte(carte.id, { notesStructurees });
  res.json({ notesStructurees });
}));

// ---- Import de document (2B) ----

router.post('/import', upload.single('fichier'), wrap(async (req, res) => {
  if (!req.file) return res.status(400).json({ erreur: 'Aucun fichier reçu' });
  let texte = '';
  try {
    texte = await extraireTexte(req.file.path);
  } catch (err) {
    texte = `(Extraction impossible : ${err.message})`;
  }
  res.json({
    texte,
    fichierOriginal: `/uploads/${req.file.filename}`,
    nomFichier: req.file.originalname,
  });
}));

// ---- Extraction IA (2C) ----

router.post('/ia/analyser', wrap(async (req, res) => {
  const texte = (req.body && req.body.texte) || '';
  if (!texte.trim()) return res.status(400).json({ erreur: 'Texte vide' });
  const cartes = await analyserTexte(texte);
  res.json({ cartes });
}));

export default router;
