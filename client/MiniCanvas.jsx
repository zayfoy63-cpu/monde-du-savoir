import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Tldraw, createShapeId } from 'tldraw';
import 'tldraw/tldraw.css';

import { ContenuCarteShapeUtil, NoteEnfantShapeUtil } from './miniShapes.jsx';

const shapeUtils = [ContenuCarteShapeUtil, NoteEnfantShapeUtil];

const idContenu = (carteId) => createShapeId(`contenu-${carteId}`);
const idEnfant = (enfantId) => createShapeId(`enfant-${enfantId}`);

export default function MiniCanvas({ carte, onRetour, onMaj }) {
  const [editor, setEditor] = useState(null);
  const carteRef = useRef(carte);
  carteRef.current = carte;

  // Initialise le mini-canvas : contenu principal + notes enfants existantes.
  useEffect(() => {
    if (!editor) return;
    editor.run(
      () => {
        // Contenu principal.
        const cid = idContenu(carte.id);
        if (!editor.getShape(cid)) {
          editor.createShape({
            id: cid,
            type: 'contenuCarte',
            x: 80,
            y: 120,
            props: {
              titre: carte.titre,
              html: carte.contenu || '',
              typeCarte: carte.type || 'note',
              fichier: carte.fichierOriginal || '',
            },
          });
        }
        // Notes enfants persistées.
        for (const enf of carte.enfants || []) {
          const eid = idEnfant(enf.id);
          if (!editor.getShape(eid)) {
            editor.createShape({
              id: eid,
              type: 'noteEnfant',
              x: enf.position?.x ?? 480,
              y: enf.position?.y ?? 120,
              props: { texte: enf.contenu || '', enfantId: enf.id },
            });
          }
        }
      },
      { history: 'ignore' }
    );
    editor.zoomToFit({ animation: { duration: 0 } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, carte.id]);

  // Sérialise les notes enfants (source de vérité = formes tldraw) vers la carte.
  useEffect(() => {
    if (!editor) return;
    let timer = null;

    const serialiser = () => {
      timer = null;
      const enfants = editor
        .getCurrentPageShapes()
        .filter((s) => s.type === 'noteEnfant')
        .map((s) => ({
          id: s.props.enfantId,
          type: 'note',
          contenu: s.props.texte,
          position: { x: s.x, y: s.y },
        }));
      onMaj(carteRef.current.id, { enfants }).catch(() => {});
    };

    const unsub = editor.store.listen(
      (change) => {
        const touche = [
          ...Object.values(change.changes.added),
          ...Object.values(change.changes.updated).map((r) => r[1]),
          ...Object.values(change.changes.removed),
        ].some((r) => r?.typeName === 'shape' && r.type === 'noteEnfant');
        if (touche && !timer) timer = setTimeout(serialiser, 600);
      },
      { source: 'user', scope: 'document' }
    );

    return () => {
      unsub();
      if (timer) clearTimeout(timer);
    };
  }, [editor, onMaj]);

  const ajouterNote = useCallback(() => {
    if (!editor) return;
    const enfantId = crypto.randomUUID();
    const centre = editor.getViewportPageCenter();
    editor.createShape({
      id: idEnfant(enfantId),
      type: 'noteEnfant',
      x: Math.round(centre.x - 100),
      y: Math.round(centre.y - 60),
      props: { texte: '', enfantId },
    });
  }, [editor]);

  return (
    <div className="canvas-plein">
      <Tldraw
        shapeUtils={shapeUtils}
        onMount={setEditor}
        components={{ DebugMenu: null, DebugPanel: null }}
      />

      <button className="bouton-retour" onClick={onRetour}>
        ← Retour au canvas général
      </button>

      <div className="mini-titre">{carte.titre}</div>

      <button className="bouton-ajout-note" onClick={ajouterNote}>
        + Note liée
      </button>
    </div>
  );
}
