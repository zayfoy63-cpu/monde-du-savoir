import React, { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import CanvasAccueil from './CanvasAccueil.jsx';
import MiniCanvas from './MiniCanvas.jsx';

export default function App() {
  const [cartes, setCartes] = useState([]);
  const [domaines, setDomaines] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);

  // Vue courante : null = accueil, sinon l'id de la carte ouverte (mini-canvas).
  const [carteOuverte, setCarteOuverte] = useState(null);

  const rechargerCartes = useCallback(async () => {
    setCartes(await api.listCartes());
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const [c, d] = await Promise.all([api.listCartes(), api.listDomaines()]);
        setCartes(c);
        setDomaines(d);
      } catch (e) {
        setErreur(e.message);
      } finally {
        setChargement(false);
      }
    })();
  }, []);

  // --- Actions cartes ---

  const ajouterCarte = useCallback(async (data) => {
    const carte = await api.createCarte(data);
    setCartes((prev) => [...prev, carte]);
    return carte;
  }, []);

  const majCarte = useCallback(async (id, patch) => {
    const carte = await api.updateCarte(id, patch);
    setCartes((prev) => prev.map((c) => (c.id === id ? carte : c)));
    return carte;
  }, []);

  const supprimerCarte = useCallback(async (id) => {
    await api.deleteCarte(id);
    setCartes((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const ajouterDomaine = useCallback(async (data) => {
    const domaine = await api.createDomaine(data);
    setDomaines((prev) =>
      prev.some((d) => d.id === domaine.id) ? prev : [...prev, domaine]
    );
    return domaine;
  }, []);

  if (chargement) {
    return <div className="plein-centre">Chargement…</div>;
  }
  if (erreur) {
    return (
      <div className="plein-centre">
        <p>Impossible de contacter le serveur.</p>
        <p style={{ color: '#ef4444' }}>{erreur}</p>
      </div>
    );
  }

  const carte = carteOuverte
    ? cartes.find((c) => c.id === carteOuverte)
    : null;

  if (carte) {
    return (
      <MiniCanvas
        carte={carte}
        onRetour={() => setCarteOuverte(null)}
        onMaj={majCarte}
      />
    );
  }

  return (
    <CanvasAccueil
      cartes={cartes}
      domaines={domaines}
      onOuvrirCarte={setCarteOuverte}
      onAjouterCarte={ajouterCarte}
      onMajCarte={majCarte}
      onSupprimerCarte={supprimerCarte}
      onAjouterDomaine={ajouterDomaine}
    />
  );
}
