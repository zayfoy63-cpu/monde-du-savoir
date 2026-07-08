// Petit client HTTP pour l'API du serveur.

async function req(url, options = {}) {
  const res = await fetch(url, options);
  if (!res.ok) {
    let msg = `Erreur ${res.status}`;
    try {
      const data = await res.json();
      if (data.erreur) msg = data.erreur;
    } catch {
      /* réponse non-JSON */
    }
    throw new Error(msg);
  }
  if (res.status === 204) return null;
  return res.json();
}

const json = (body) => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const api = {
  // Cartes
  listCartes: () => req('/api/cartes'),
  createCarte: (data) => req('/api/cartes', json(data)),
  updateCarte: (id, patch) =>
    req(`/api/cartes/${id}`, { ...json(patch), method: 'PUT' }),
  deleteCarte: (id) => req(`/api/cartes/${id}`, { method: 'DELETE' }),
  structurerCarte: (id) => req(`/api/cartes/${id}/structurer`, { method: 'POST' }),

  // Domaines
  listDomaines: () => req('/api/domaines'),
  createDomaine: (data) => req('/api/domaines', json(data)),

  // Import & IA
  importDocument: (formData) =>
    req('/api/import', { method: 'POST', body: formData }),
  analyserIA: (texte) => req('/api/ia/analyser', json({ texte })),
};
