// Création de carte selon 3 méthodes : note rapide, import de document, extraction IA.

import React, { useState } from 'react';
import { api } from './api.js';
import EditeurTiptap from './EditeurTiptap.jsx';

// Sélecteur de domaine avec possibilité d'en créer un nouveau (fonctionnalité 4).
function SelecteurDomaine({ domaines, valeur, onChange, nouveau, setNouveau }) {
  return (
    <div className="champ">
      <label>Domaine</label>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <select
          value={valeur}
          onChange={(e) => onChange(e.target.value)}
          style={{ flex: 1 }}
        >
          {domaines.map((d) => (
            <option key={d.id} value={d.id}>
              {d.nom}
            </option>
          ))}
          <option value="__nouveau__">➕ Nouveau domaine…</option>
        </select>
        {valeur !== '__nouveau__' && (
          <span
            style={{
              width: 20,
              height: 20,
              borderRadius: '50%',
              background: domaines.find((d) => d.id === valeur)?.couleur || '#6b7280',
            }}
          />
        )}
      </div>
      {valeur === '__nouveau__' && (
        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <input
            type="text"
            placeholder="Nom du domaine"
            value={nouveau.nom}
            onChange={(e) => setNouveau({ ...nouveau, nom: e.target.value })}
            style={{ flex: 1 }}
          />
          <input
            type="color"
            value={nouveau.couleur}
            onChange={(e) => setNouveau({ ...nouveau, couleur: e.target.value })}
            title="Couleur du domaine"
          />
        </div>
      )}
    </div>
  );
}

export default function CreationCarte({
  mode,
  position,
  domaines,
  onAjouterCarte,
  onAjouterDomaine,
  onClose,
}) {
  const [titre, setTitre] = useState('');
  const [contenu, setContenu] = useState('');
  const [domaineId, setDomaineId] = useState(domaines[0]?.id || 'general');
  const [nouveauDomaine, setNouveauDomaine] = useState({ nom: '', couleur: '#6b7280' });

  const [fichierOriginal, setFichierOriginal] = useState(null);
  const [nomFichier, setNomFichier] = useState('');

  const [texteIA, setTexteIA] = useState('');
  const [propositions, setPropositions] = useState(null); // [{titre, resume, contenu, coche}]

  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState(null);

  // Résout le domaine sélectionné, en le créant si besoin.
  async function resoudreDomaine() {
    if (domaineId === '__nouveau__') {
      if (!nouveauDomaine.nom.trim()) throw new Error('Nom du domaine requis');
      const d = await onAjouterDomaine(nouveauDomaine);
      return { id: d.id, couleur: d.couleur };
    }
    const d = domaines.find((x) => x.id === domaineId);
    return { id: domaineId, couleur: d?.couleur || '#6b7280' };
  }

  const titreOuFichier = (t) => {
    const point = t.lastIndexOf('.');
    return point > 0 ? t.slice(0, point) : t;
  };

  // ---- 2B : import de document ----
  async function gererFichier(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErreur(null);
    setOccupe(true);
    try {
      const fd = new FormData();
      fd.append('fichier', file);
      const res = await api.importDocument(fd);
      setContenu(res.texte || '');
      setFichierOriginal(res.fichierOriginal);
      setNomFichier(res.nomFichier);
      if (!titre) setTitre(titreOuFichier(res.nomFichier));
    } catch (err) {
      setErreur(err.message);
    } finally {
      setOccupe(false);
    }
  }

  // ---- 2C : analyse IA ----
  async function analyser() {
    setErreur(null);
    setOccupe(true);
    try {
      const res = await api.analyserIA(texteIA);
      setPropositions(
        res.cartes.map((c) => ({ ...c, coche: true }))
      );
    } catch (err) {
      setErreur(err.message);
    } finally {
      setOccupe(false);
    }
  }

  // ---- Enregistrements ----

  async function sauverNote() {
    if (!titre.trim()) return setErreur('Titre requis');
    setOccupe(true);
    try {
      const dom = await resoudreDomaine();
      await onAjouterCarte({
        titre: titre.trim(),
        domaine: dom.id,
        couleur: dom.couleur,
        type: 'note',
        contenu,
        position,
      });
      onClose();
    } catch (err) {
      setErreur(err.message);
      setOccupe(false);
    }
  }

  async function sauverDocument() {
    if (!titre.trim()) return setErreur('Titre requis');
    if (!fichierOriginal) return setErreur('Veuillez importer un fichier');
    setOccupe(true);
    try {
      const dom = await resoudreDomaine();
      await onAjouterCarte({
        titre: titre.trim(),
        domaine: dom.id,
        couleur: dom.couleur,
        type: 'document',
        contenu,
        fichierOriginal,
        position,
      });
      onClose();
    } catch (err) {
      setErreur(err.message);
      setOccupe(false);
    }
  }

  async function creerCartesIA() {
    const choisies = (propositions || []).filter((p) => p.coche);
    if (!choisies.length) return setErreur('Sélectionnez au moins une carte');
    setOccupe(true);
    try {
      const dom = await resoudreDomaine();
      // Placement en grille à partir de la position de départ.
      for (let i = 0; i < choisies.length; i++) {
        const p = choisies[i];
        const col = i % 3;
        const row = Math.floor(i / 3);
        const contenuHtml = p.resume
          ? `<p><em>${p.resume}</em></p><p>${p.contenu}</p>`
          : `<p>${p.contenu}</p>`;
        await onAjouterCarte({
          titre: p.titre || 'Sans titre',
          domaine: dom.id,
          couleur: dom.couleur,
          type: 'note',
          contenu: contenuHtml,
          position: { x: position.x + col * 270, y: position.y + row * 170 },
        });
      }
      onClose();
    } catch (err) {
      setErreur(err.message);
      setOccupe(false);
    }
  }

  const titres = {
    note: '💡 Note rapide',
    document: '📄 Importer un document',
    ia: '✨ Extraction IA',
  };

  return (
    <div className="modal-fond" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-entete">
          <h2>{titres[mode]}</h2>
          <button className="fermer" onClick={onClose}>
            ×
          </button>
        </div>

        {erreur && <div className="alerte">{erreur}</div>}

        {/* ---- Note rapide ---- */}
        {mode === 'note' && (
          <>
            <div className="champ">
              <label>Titre</label>
              <input
                value={titre}
                onChange={(e) => setTitre(e.target.value)}
                placeholder="Titre de la notion"
              />
            </div>
            <SelecteurDomaine
              domaines={domaines}
              valeur={domaineId}
              onChange={setDomaineId}
              nouveau={nouveauDomaine}
              setNouveau={setNouveauDomaine}
            />
            <div className="champ">
              <label>Contenu</label>
              <EditeurTiptap contenu={contenu} onChange={setContenu} />
            </div>
            <div className="modal-actions">
              <button className="btn-secondaire" onClick={onClose}>
                Annuler
              </button>
              <button className="btn-primaire" onClick={sauverNote} disabled={occupe}>
                Sauvegarder
              </button>
            </div>
          </>
        )}

        {/* ---- Import de document ---- */}
        {mode === 'document' && (
          <>
            <div className="champ">
              <label>Fichier (PDF, docx, txt)</label>
              <input type="file" accept=".pdf,.docx,.txt,.md" onChange={gererFichier} />
              {nomFichier && (
                <small style={{ color: '#6b7280' }}>Importé : {nomFichier}</small>
              )}
            </div>
            <div className="champ">
              <label>Titre</label>
              <input
                value={titre}
                onChange={(e) => setTitre(e.target.value)}
                placeholder="Titre de la notion"
              />
            </div>
            <SelecteurDomaine
              domaines={domaines}
              valeur={domaineId}
              onChange={setDomaineId}
              nouveau={nouveauDomaine}
              setNouveau={setNouveauDomaine}
            />
            {contenu && (
              <div className="champ">
                <label>Aperçu du texte extrait</label>
                <textarea readOnly value={contenu.slice(0, 2000)} rows={6} />
              </div>
            )}
            <div className="modal-actions">
              <button className="btn-secondaire" onClick={onClose}>
                Annuler
              </button>
              <button
                className="btn-primaire"
                onClick={sauverDocument}
                disabled={occupe}
              >
                Créer la carte
              </button>
            </div>
          </>
        )}

        {/* ---- Extraction IA ---- */}
        {mode === 'ia' && (
          <>
            {!propositions && (
              <>
                <div className="champ">
                  <label>Collez un texte long à analyser</label>
                  <textarea
                    value={texteIA}
                    onChange={(e) => setTexteIA(e.target.value)}
                    rows={8}
                    placeholder="Collez ici le texte à découper en cartes…"
                  />
                </div>
                <div className="modal-actions">
                  <button className="btn-secondaire" onClick={onClose}>
                    Annuler
                  </button>
                  <button
                    className="btn-primaire"
                    onClick={analyser}
                    disabled={occupe || !texteIA.trim()}
                  >
                    {occupe ? 'Analyse…' : 'Analyser'}
                  </button>
                </div>
              </>
            )}

            {propositions && (
              <>
                <SelecteurDomaine
                  domaines={domaines}
                  valeur={domaineId}
                  onChange={setDomaineId}
                  nouveau={nouveauDomaine}
                  setNouveau={setNouveauDomaine}
                />
                <div className="champ">
                  <label>Cartes proposées ({propositions.length})</label>
                  <div className="liste-propositions">
                    {propositions.map((p, i) => (
                      <div key={i} className="proposition">
                        <input
                          type="checkbox"
                          checked={p.coche}
                          onChange={(e) => {
                            const next = [...propositions];
                            next[i] = { ...p, coche: e.target.checked };
                            setPropositions(next);
                          }}
                        />
                        <div style={{ flex: 1 }}>
                          <input
                            value={p.titre}
                            onChange={(e) => {
                              const next = [...propositions];
                              next[i] = { ...p, titre: e.target.value };
                              setPropositions(next);
                            }}
                            style={{ fontWeight: 600 }}
                          />
                          {p.resume && (
                            <small style={{ color: '#6b7280' }}>{p.resume}</small>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="modal-actions">
                  <button
                    className="btn-secondaire"
                    onClick={() => setPropositions(null)}
                  >
                    ← Retour
                  </button>
                  <button
                    className="btn-primaire"
                    onClick={creerCartesIA}
                    disabled={occupe}
                  >
                    Créer les cartes sélectionnées
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
