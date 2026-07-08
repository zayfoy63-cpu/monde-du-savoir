import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Tldraw, createShapeId } from 'tldraw';
import 'tldraw/tldraw.css';

import { CarteShapeUtil, carteBus } from './carteShape.jsx';
import CreationCarte from './CreationCarte.jsx';
import PanneauDomaines from './PanneauDomaines.jsx';
import BarreRecherche from './BarreRecherche.jsx';
import CarteImmersive from './CarteImmersive.jsx';

const shapeUtils = [CarteShapeUtil];

const DUREE_ZOOM = 500;

function idDeCarte(carteId) {
  return createShapeId(`carte-${carteId}`);
}

export default function CanvasAccueil({
  cartes,
  domaines,
  onAjouterCarte,
  onMajCarte,
  onMajCarteLocale,
  onSupprimerCarte,
  onAjouterDomaine,
}) {
  const [editor, setEditor] = useState(null);
  const [menuOuvert, setMenuOuvert] = useState(false);
  const [creation, setCreation] = useState(null); // { mode, position }
  const [domainesMasques, setDomainesMasques] = useState(() => new Set());

  // Ouverture immersive (Phase 2) : id de la carte affichée en plein écran,
  // et caméra sauvegardée pour y revenir exactement au retour.
  const [carteImmersiveId, setCarteImmersiveId] = useState(null);
  const camAvantImmersion = useRef(null);

  const domaineParId = useMemo(() => {
    const m = new Map();
    for (const d of domaines) m.set(d.id, d);
    return m;
  }, [domaines]);

  // Double-clic sur une carte → zoom immersif type Prezi, puis affichage du contenu.
  const ouvrirImmersion = useCallback(
    (carteId) => {
      if (!editor) {
        console.warn('ouvrirImmersion: editor pas encore monté, abandon');
        return;
      }
      if (carteImmersiveId) {
        console.warn('ouvrirImmersion: une immersion est déjà ouverte, abandon');
        return;
      }
      const shapeId = idDeCarte(carteId);
      const bounds = editor.getShapePageBounds(shapeId);
      if (!bounds) {
        console.warn('ouvrirImmersion: aucune forme trouvée pour', shapeId, '- abandon');
        return;
      }
      camAvantImmersion.current = editor.getCamera();
      editor.select(shapeId);
      console.log('zoom lancé');
      editor.zoomToBounds(bounds, { animation: { duration: DUREE_ZOOM } });
      window.setTimeout(() => {
        console.log('affichage contenu');
        setCarteImmersiveId(carteId);
      }, DUREE_ZOOM + 20);
    },
    [editor, carteImmersiveId]
  );

  const fermerImmersion = useCallback(() => {
    setCarteImmersiveId(null);
    if (!editor) return;
    if (camAvantImmersion.current) {
      editor.setCamera(camAvantImmersion.current, { animation: { duration: 400 } });
      camAvantImmersion.current = null;
    } else {
      editor.zoomToFit({ animation: { duration: 400 } });
    }
  }, [editor]);

  useEffect(() => {
    carteBus.ouvrirCarte = (carteId) => ouvrirImmersion(carteId);
    return () => {
      carteBus.ouvrirCarte = null;
    };
  }, [ouvrirImmersion]);

  // Si la carte ouverte disparaît (suppression), referme la vue immersive.
  const carteImmersive = carteImmersiveId
    ? cartes.find((c) => c.id === carteImmersiveId)
    : null;
  useEffect(() => {
    if (carteImmersiveId && !carteImmersive) {
      console.warn(
        'carteImmersiveId défini mais introuvable dans cartes[] :',
        carteImmersiveId,
        '- fermeture'
      );
      setCarteImmersiveId(null);
    }
  }, [carteImmersiveId, carteImmersive]);

  // Réconcilie les formes tldraw avec la liste des cartes.
  useEffect(() => {
    if (!editor) return;
    const idsAttendus = new Set();

    editor.run(
      () => {
        for (const carte of cartes) {
          const shapeId = idDeCarte(carte.id);
          idsAttendus.add(shapeId);
          const dom = domaineParId.get(carte.domaine);
          const props = {
            titre: carte.titre,
            couleur: carte.couleur || dom?.couleur || '#6b7280',
            domaineNom: dom?.nom || 'Général',
            typeCarte: carte.type || 'note',
            carteId: carte.id,
          };
          const existante = editor.getShape(shapeId);
          if (!existante) {
            editor.createShape({
              id: shapeId,
              type: 'carte',
              x: carte.position?.x ?? 0,
              y: carte.position?.y ?? 0,
              props,
            });
          } else {
            // On met à jour les props mais jamais la position (gérée par l'utilisateur).
            editor.updateShape({ id: shapeId, type: 'carte', props });
          }
        }
        // Supprime les formes dont la carte n'existe plus.
        const aSupprimer = editor
          .getCurrentPageShapes()
          .filter((s) => s.type === 'carte' && !idsAttendus.has(s.id))
          .map((s) => s.id);
        if (aSupprimer.length) editor.deleteShapes(aSupprimer);
      },
      { history: 'ignore' }
    );
  }, [editor, cartes, domaineParId]);

  // Filtre par domaine : les cartes masquées s'estompent (opacité réduite).
  useEffect(() => {
    if (!editor) return;
    editor.run(
      () => {
        for (const carte of cartes) {
          const shapeId = idDeCarte(carte.id);
          if (!editor.getShape(shapeId)) continue;
          const masquee = domainesMasques.has(carte.domaine);
          editor.updateShape({
            id: shapeId,
            type: 'carte',
            opacity: masquee ? 0.15 : 1,
          });
        }
      },
      { history: 'ignore' }
    );
  }, [editor, cartes, domainesMasques]);

  // Persiste la position des cartes déplacées par l'utilisateur.
  useEffect(() => {
    if (!editor) return;
    const enAttente = new Map();
    let timer = null;

    const flush = () => {
      timer = null;
      for (const [carteId, position] of enAttente) {
        onMajCarte(carteId, { position }).catch(() => {});
      }
      enAttente.clear();
    };

    const unsub = editor.store.listen(
      (change) => {
        for (const record of Object.values(change.changes.updated)) {
          const [avant, apres] = record;
          if (apres?.typeName === 'shape' && apres.type === 'carte') {
            // Ne persiste que si la position a réellement changé (déplacement),
            // pas lors des mises à jour de props/opacité programmatiques.
            if (avant.x !== apres.x || avant.y !== apres.y) {
              enAttente.set(apres.props.carteId, { x: apres.x, y: apres.y });
            }
          }
        }
        if (enAttente.size && !timer) timer = setTimeout(flush, 600);
      },
      { source: 'user', scope: 'document' }
    );

    return () => {
      unsub();
      if (timer) clearTimeout(timer);
    };
  }, [editor, onMajCarte]);

  const positionCentre = useCallback(() => {
    if (!editor) return { x: 0, y: 0 };
    const c = editor.getViewportPageBounds().center;
    return { x: Math.round(c.x - 120), y: Math.round(c.y - 65) };
  }, [editor]);

  const ouvrirCreation = (mode) => {
    setMenuOuvert(false);
    setCreation({ mode, position: positionCentre() });
  };

  // Recherche : centre et zoome la caméra sur la carte choisie.
  const allerVersCarte = useCallback(
    (carteId) => {
      if (!editor) return;
      const shapeId = idDeCarte(carteId);
      if (!editor.getShape(shapeId)) return;
      editor.select(shapeId);
      editor.zoomToSelection({ animation: { duration: 400 } });
    },
    [editor]
  );

  const toggleDomaine = (domaineId) => {
    setDomainesMasques((prev) => {
      const next = new Set(prev);
      if (next.has(domaineId)) next.delete(domaineId);
      else next.add(domaineId);
      return next;
    });
  };

  return (
    <div className="canvas-plein">
      <Tldraw
        shapeUtils={shapeUtils}
        onMount={setEditor}
        components={{ DebugMenu: null, DebugPanel: null }}
        options={{ createTextOnCanvasDoubleClick: false }}
      />

      {/* Superpositions */}
      <PanneauDomaines
        domaines={domaines}
        domainesMasques={domainesMasques}
        onToggle={toggleDomaine}
      />

      <BarreRecherche cartes={cartes} onChoisir={allerVersCarte} />

      {cartes.length === 0 && (
        <div className="message-vide">
          Créez votre première carte de connaissance
        </div>
      )}

      {/* Bouton flottant + */}
      <div className="fab-zone">
        {menuOuvert && (
          <div className="fab-menu">
            <button onClick={() => ouvrirCreation('note')}>💡 Note rapide</button>
            <button onClick={() => ouvrirCreation('document')}>
              📄 Importer un document
            </button>
            <button onClick={() => ouvrirCreation('ia')}>✨ Extraction IA</button>
          </div>
        )}
        <button
          className="fab"
          onClick={() => setMenuOuvert((v) => !v)}
          title="Créer une carte"
        >
          {menuOuvert ? '×' : '+'}
        </button>
      </div>

      {creation && (
        <CreationCarte
          mode={creation.mode}
          position={creation.position}
          domaines={domaines}
          onAjouterCarte={onAjouterCarte}
          onAjouterDomaine={onAjouterDomaine}
          onClose={() => setCreation(null)}
        />
      )}

      {carteImmersive && (
        <CarteImmersive
          carte={carteImmersive}
          onRetour={fermerImmersion}
          onMaj={onMajCarte}
          onMajLocale={onMajCarteLocale}
        />
      )}
    </div>
  );
}
