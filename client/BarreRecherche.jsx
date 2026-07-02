// Recherche par mots-clés dans le titre et le contenu des cartes.

import React, { useMemo, useState } from 'react';

// Retire les balises HTML pour chercher dans le texte brut.
function sansHtml(html) {
  return (html || '').replace(/<[^>]*>/g, ' ');
}

export default function BarreRecherche({ cartes, onChoisir }) {
  const [q, setQ] = useState('');
  const [focus, setFocus] = useState(false);

  const resultats = useMemo(() => {
    const terme = q.trim().toLowerCase();
    if (!terme) return [];
    return cartes
      .filter((c) => {
        const titre = (c.titre || '').toLowerCase();
        const contenu = sansHtml(c.contenu).toLowerCase();
        return titre.includes(terme) || contenu.includes(terme);
      })
      .slice(0, 12);
  }, [q, cartes]);

  return (
    <div className="recherche">
      <input
        type="text"
        placeholder="🔍 Rechercher une carte…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => setFocus(true)}
        onBlur={() => setTimeout(() => setFocus(false), 150)}
      />
      {focus && q.trim() && (
        <div className="recherche-resultats">
          {resultats.length === 0 && (
            <div className="recherche-vide">Aucun résultat</div>
          )}
          {resultats.map((c) => (
            <button
              key={c.id}
              className="recherche-item"
              onClick={() => {
                onChoisir(c.id);
                setQ('');
              }}
            >
              <span>{c.type === 'document' ? '📄' : '💡'}</span>
              <span className="recherche-titre">{c.titre}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
