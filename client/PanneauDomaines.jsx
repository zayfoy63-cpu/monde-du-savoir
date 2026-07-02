// Panneau latéral rétractable listant les domaines pour filtrer le canvas.

import React, { useState } from 'react';

export default function PanneauDomaines({ domaines, domainesMasques, onToggle }) {
  const [ouvert, setOuvert] = useState(true);

  return (
    <div className={ouvert ? 'panneau ouvert' : 'panneau'}>
      <button
        className="panneau-poignee"
        onClick={() => setOuvert((v) => !v)}
        title={ouvert ? 'Réduire' : 'Domaines'}
      >
        {ouvert ? '‹' : '›'}
      </button>
      {ouvert && (
        <div className="panneau-corps">
          <h3>Domaines</h3>
          {domaines.map((d) => (
            <label key={d.id} className="domaine-ligne">
              <input
                type="checkbox"
                checked={!domainesMasques.has(d.id)}
                onChange={() => onToggle(d.id)}
              />
              <span
                className="pastille"
                style={{ background: d.couleur }}
              />
              <span>{d.nom}</span>
            </label>
          ))}
          <p className="panneau-aide">
            Décochez pour estomper les cartes d'un domaine.
          </p>
        </div>
      )}
    </div>
  );
}
