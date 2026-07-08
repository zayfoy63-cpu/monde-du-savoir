// Stockage simple sur fichiers JSON (aucune dépendance native).
// Deux collections : les cartes de connaissance et les domaines.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const CARTES_FILE = path.join(DATA_DIR, 'cartes.json');
const DOMAINES_FILE = path.join(DATA_DIR, 'domaines.json');

// Domaines par défaut (fonctionnalité 4).
const DOMAINES_DEFAUT = [
  { id: 'fiqh', nom: 'Fiqh', couleur: '#22c55e' },
  { id: 'finance', nom: 'Finance', couleur: '#3b82f6' },
  { id: 'arabe', nom: 'Arabe', couleur: '#8b5cf6' },
  { id: 'astronomie', nom: 'Astronomie', couleur: '#f97316' },
  { id: 'general', nom: 'Général', couleur: '#6b7280' },
];

function ensureData() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(CARTES_FILE)) writeJson(CARTES_FILE, []);
  if (!fs.existsSync(DOMAINES_FILE)) writeJson(DOMAINES_FILE, DOMAINES_DEFAUT);
}

function readJson(file, fallback) {
  try {
    const raw = fs.readFileSync(file, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJson(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf-8');
}

// ---- Cartes ----

export function getCartes() {
  ensureData();
  return readJson(CARTES_FILE, []);
}

export function getCarte(id) {
  return getCartes().find((c) => c.id === id) || null;
}

export function createCarte(data) {
  ensureData();
  const cartes = getCartes();
  const carte = {
    id: crypto.randomUUID(),
    titre: data.titre || 'Sans titre',
    domaine: data.domaine || 'general',
    couleur: data.couleur || '#6b7280',
    type: data.type === 'document' ? 'document' : 'note',
    contenu: data.contenu || '',
    fichierOriginal: data.fichierOriginal || null,
    position: data.position || { x: 0, y: 0 },
    enfants: Array.isArray(data.enfants) ? data.enfants : [],
    notesStructurees: null,
    dateCreation: new Date().toISOString(),
  };
  cartes.push(carte);
  writeJson(CARTES_FILE, cartes);
  return carte;
}

export function updateCarte(id, patch) {
  ensureData();
  const cartes = getCartes();
  const idx = cartes.findIndex((c) => c.id === id);
  if (idx === -1) return null;
  // On ne laisse pas écraser l'id ni la date de création.
  const { id: _ignoreId, dateCreation: _ignoreDate, ...safe } = patch || {};
  cartes[idx] = { ...cartes[idx], ...safe };
  writeJson(CARTES_FILE, cartes);
  return cartes[idx];
}

export function deleteCarte(id) {
  ensureData();
  const cartes = getCartes();
  const next = cartes.filter((c) => c.id !== id);
  writeJson(CARTES_FILE, next);
  return next.length !== cartes.length;
}

// ---- Domaines ----

export function getDomaines() {
  ensureData();
  return readJson(DOMAINES_FILE, DOMAINES_DEFAUT);
}

export function createDomaine(data) {
  ensureData();
  const domaines = getDomaines();
  const nom = (data.nom || '').trim();
  if (!nom) return null;
  // Réutilise un domaine existant portant le même nom (insensible à la casse).
  const existant = domaines.find(
    (d) => d.nom.toLowerCase() === nom.toLowerCase()
  );
  if (existant) return existant;
  const domaine = {
    id: crypto.randomUUID(),
    nom,
    couleur: data.couleur || '#6b7280',
  };
  domaines.push(domaine);
  writeJson(DOMAINES_FILE, domaines);
  return domaine;
}
