// Appel de l'API Anthropic pour l'extraction de connaissances (fonctionnalité 2C)
// et la structuration de notes (ouverture immersive d'une carte, phase 2).

import Anthropic from '@anthropic-ai/sdk';

const MODELE = 'claude-sonnet-4-20250514';

const SYSTEM_PROMPT = `Tu es un assistant qui aide à organiser des connaissances. Analyse ce texte et propose un découpage en plusieurs notions/cartes distinctes. Retourne UNIQUEMENT un JSON : [{ 'titre': '...', 'resume': '...', 'contenu': '...' }]`;

const SYSTEM_PROMPT_STRUCTURATION = `Tu es un assistant qui structure des cours. Réécris ce contenu en notes claires et organisées : titres, sous-titres, points clés, définitions. Garde les références (versets, hadiths) intactes. Format Markdown.`;

function getClient() {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Clé ANTHROPIC_API_KEY manquante. Copiez .env.example vers .env et renseignez votre clé."
    );
  }
  return new Anthropic({ apiKey });
}

// Tente d'extraire le tableau JSON même si le modèle l'entoure de texte.
function parseCartes(texte) {
  let brut = texte.trim();
  // Retire un éventuel bloc de code Markdown.
  const fence = brut.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) brut = fence[1].trim();

  // Isole le premier tableau JSON présent.
  const debut = brut.indexOf('[');
  const fin = brut.lastIndexOf(']');
  if (debut !== -1 && fin !== -1 && fin > debut) {
    brut = brut.slice(debut, fin + 1);
  }

  const data = JSON.parse(brut);
  if (!Array.isArray(data)) throw new Error('Réponse IA inattendue');
  return data
    .filter((item) => item && (item.titre || item.contenu))
    .map((item) => ({
      titre: String(item.titre || 'Sans titre'),
      resume: String(item.resume || ''),
      contenu: String(item.contenu || ''),
    }));
}

export async function analyserTexte(texte) {
  const client = getClient();
  const message = await client.messages.create({
    model: MODELE,
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: texte }],
  });

  const contenu = message.content
    .filter((bloc) => bloc.type === 'text')
    .map((bloc) => bloc.text)
    .join('\n');

  return parseCartes(contenu);
}

// Réécrit le texte extrait d'un document en notes Markdown structurées
// (ouverture immersive d'une carte de type "document").
export async function structurerNotes(texte) {
  const client = getClient();
  const message = await client.messages.create({
    model: MODELE,
    max_tokens: 4096,
    system: SYSTEM_PROMPT_STRUCTURATION,
    messages: [{ role: 'user', content: texte }],
  });

  return message.content
    .filter((bloc) => bloc.type === 'text')
    .map((bloc) => bloc.text)
    .join('\n')
    .trim();
}
