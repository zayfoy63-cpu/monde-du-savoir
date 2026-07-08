// Vue immersive plein écran d'une carte (Phase 2), affichée par-dessus le
// canvas une fois le zoom tldraw terminé.
//  - type "document" : notes réécrites par l'IA (Markdown), + PDF original.
//  - type "note"      : contenu Tiptap en lecture, avec édition possible.

import React, { useEffect, useState } from 'react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { api } from './api.js';
import EditeurTiptap from './EditeurTiptap.jsx';

export default function CarteImmersive({ carte, onRetour, onMaj, onMajLocale }) {
  const [notes, setNotes] = useState(carte.notesStructurees || null);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState(null);
  const [pdfOuvert, setPdfOuvert] = useState(false);

  const [edition, setEdition] = useState(false);
  const [contenuEdite, setContenuEdite] = useState(carte.contenu || '');
  const [enregistrement, setEnregistrement] = useState(false);

  useEffect(() => {
    console.log('affichage contenu : CarteImmersive monté pour', carte.id, carte.titre);
    return () => console.log('CarteImmersive démonté pour', carte.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carte.id]);

  // Génère les notes structurées à la première ouverture, puis les met en
  // cache côté serveur (et localement pour éviter un aller-retour réseau).
  useEffect(() => {
    if (carte.type !== 'document') return;
    if (carte.notesStructurees) {
      setNotes(carte.notesStructurees);
      return;
    }
    let annule = false;
    setChargement(true);
    setErreur(null);
    api
      .structurerCarte(carte.id)
      .then((res) => {
        if (annule) return;
        setNotes(res.notesStructurees);
        onMajLocale?.(carte.id, { notesStructurees: res.notesStructurees });
      })
      .catch((err) => {
        if (!annule) setErreur(err.message);
      })
      .finally(() => {
        if (!annule) setChargement(false);
      });
    return () => {
      annule = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carte.id, carte.type]);

  async function sauverNote() {
    setEnregistrement(true);
    try {
      await onMaj(carte.id, { contenu: contenuEdite });
      setEdition(false);
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnregistrement(false);
    }
  }

  const htmlNotes = notes ? DOMPurify.sanitize(marked.parse(notes)) : '';

  return (
    <div className="immersion">
      <button className="bouton-retour" onClick={onRetour}>
        ← Retour
      </button>

      <div className="immersion-scroll">
        <div className="immersion-corps">
          <h1 className="immersion-titre">{carte.titre}</h1>

          {erreur && <div className="alerte">{erreur}</div>}

          {carte.type === 'document' ? (
            <>
              {chargement && (
                <div className="immersion-loader">
                  <div className="spinner" />
                  <p>L'IA structure le cours…</p>
                </div>
              )}

              {!chargement && notes && (
                <div
                  className="markdown-rendu"
                  dangerouslySetInnerHTML={{ __html: htmlNotes }}
                />
              )}

              {!chargement && !notes && !erreur && (
                <p className="immersion-vide">Aucun contenu à afficher.</p>
              )}

              {carte.fichierOriginal && (
                <button className="btn-secondaire bouton-pdf" onClick={() => setPdfOuvert(true)}>
                  📄 Ouvrir le PDF original
                </button>
              )}
            </>
          ) : !edition ? (
            <>
              <div
                className="mini-html"
                dangerouslySetInnerHTML={{ __html: carte.contenu || '<em>(vide)</em>' }}
              />
              <button
                className="btn-secondaire bouton-modifier"
                onClick={() => {
                  setContenuEdite(carte.contenu || '');
                  setEdition(true);
                }}
              >
                ✏️ Modifier
              </button>
            </>
          ) : (
            <>
              <EditeurTiptap contenu={contenuEdite} onChange={setContenuEdite} />
              <div className="modal-actions">
                <button className="btn-secondaire" onClick={() => setEdition(false)}>
                  Annuler
                </button>
                <button className="btn-primaire" onClick={sauverNote} disabled={enregistrement}>
                  {enregistrement ? 'Enregistrement…' : 'Enregistrer'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {pdfOuvert && carte.fichierOriginal && (
        <div className="panneau-pdf">
          <div className="panneau-pdf-entete">
            <span>Document original</span>
            <button className="fermer" onClick={() => setPdfOuvert(false)}>
              ×
            </button>
          </div>
          <iframe
            title="Document original"
            src={carte.fichierOriginal}
            className="panneau-pdf-frame"
          />
        </div>
      )}
    </div>
  );
}
