# Monde du Savoir

Espace de gestion de connaissance personnel type **carte mentale** (façon Miro),
100 % local. On y crée des « cartes de connaissance » (notions, cours, notes)
que l'on organise librement sur un canvas infini zoomable.

## Stack

- **Frontend** : React + Vite
- **Canvas infini** : [tldraw](https://tldraw.dev)
- **Éditeur de texte riche** : Tiptap (`@tiptap/react`, `@tiptap/starter-kit`)
- **Backend** : Node.js + Express
- **Stockage** : fichiers JSON (aucune dépendance native)
- **Extraction de documents** : `pdfjs-dist` (PDF), `mammoth` (docx), lecture directe (txt)
- **Extraction IA** : API Anthropic (`claude-sonnet-4-20250514`)

## Installation

```bash
npm install
cp .env.example .env   # puis renseignez ANTHROPIC_API_KEY (facultatif, pour l'extraction IA)
```

## Lancement

```bash
npm start
```

Ouvrez ensuite **http://localhost:3000**.

`npm start` lance en parallèle :
- le serveur **Vite** (interface) sur le port **3000** ;
- le serveur **Express** (API + fichiers importés) sur le port **3001**.

Vite proxifie automatiquement `/api` et `/uploads` vers Express : une seule URL
à retenir, `http://localhost:3000`.

### Autres scripts

| Commande         | Rôle                                                        |
| ---------------- | ----------------------------------------------------------- |
| `npm start`      | Développement : Vite (3000) + Express (3001)                |
| `npm run build`  | Build de production du client dans `dist/`                  |
| `npm run preview`| Build puis service du tout par Express seul                 |
| `npm run server` | Serveur Express seul                                        |

## Fonctionnalités

1. **Canvas principal (Accueil)** — canvas tldraw plein écran ; chaque carte est
   un rectangle coloré avec titre, badge de domaine et icône de type
   (📄 document / 💡 note). Message d'accueil si aucune carte.
   Double-clic sur une carte → ouvre son mini-canvas.
2. **Création de carte** (bouton flottant `+` en bas à droite) :
   - **Note rapide** — éditeur Tiptap (gras, titres, listes) + titre + domaine.
   - **Importer un document** — PDF / docx / txt, extraction automatique du texte.
   - **Extraction IA** — colle un texte long, Claude propose un découpage en
     plusieurs cartes ; on coche/édite avant de créer.
3. **Mini-canvas** — second canvas dédié à une carte ; affiche son contenu
   principal et permet d'ajouter des **notes liées** (structure `enfants`
   prête pour les schémas / documents plein écran des phases 2 et 3).
4. **Organisation par domaine** — Fiqh (vert), Finance (bleu), Arabe (violet),
   Astronomie (orange), Général (gris) + création de domaines personnalisés.
   Panneau latéral rétractable pour **filtrer** (les cartes non cochées s'estompent).
5. **Recherche** — barre en haut ; recherche titre + contenu ; un clic centre et
   zoome la caméra sur la carte.

## Structure des données

Chaque carte (`data/cartes.json`) :

```json
{
  "id": "…",
  "titre": "…",
  "domaine": "fiqh",
  "couleur": "#22c55e",
  "type": "note | document",
  "contenu": "… (HTML Tiptap ou texte extrait)",
  "fichierOriginal": "/uploads/… (si document)",
  "position": { "x": 0, "y": 0 },
  "enfants": [],
  "dateCreation": "ISO-8601"
}
```

Les domaines sont dans `data/domaines.json`. Les fichiers importés sont stockés
dans `public/uploads/`. Ces dossiers sont créés automatiquement au premier
lancement et ne sont pas versionnés.

## Arborescence

```
/monde-du-savoir
  app.js              serveur Express
  vite.config.js
  .env.example
  /src
    db.js             lecture/écriture JSON
    extraction.js     PDF/docx/txt → texte
    ai.js             appel API Anthropic
    routes.js         API REST
  /client
    main.jsx
    App.jsx
    CanvasAccueil.jsx
    MiniCanvas.jsx
    CreationCarte.jsx
    PanneauDomaines.jsx
    BarreRecherche.jsx
    carteShape.jsx    forme tldraw d'une carte
    miniShapes.jsx    formes du mini-canvas
    EditeurTiptap.jsx
  /public/uploads     documents importés
  /data               cartes.json, domaines.json (générés)
```
