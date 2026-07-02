// Extraction de texte depuis PDF / docx / txt (fonctionnalité 2B).
// Aucune dépendance native : pdfjs-dist (build legacy) et mammoth sont en JS pur.

import fs from 'fs';
import path from 'path';

async function extractPdf(filePath) {
  // Le build "legacy" fonctionne côté Node sans DOM/canvas.
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const data = new Uint8Array(fs.readFileSync(filePath));
  const doc = await pdfjs.getDocument({
    data,
    // Pas besoin de polices système ni de worker pour extraire le texte.
    useSystemFonts: false,
    isEvalSupported: false,
  }).promise;

  let texte = '';
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const ligne = content.items.map((it) => ('str' in it ? it.str : '')).join(' ');
    texte += ligne + '\n\n';
  }
  await doc.cleanup();
  return texte.trim();
}

async function extractDocx(filePath) {
  const mammoth = (await import('mammoth')).default;
  const result = await mammoth.extractRawText({ path: filePath });
  return (result.value || '').trim();
}

function extractTxt(filePath) {
  return fs.readFileSync(filePath, 'utf-8').trim();
}

// Renvoie le texte extrait d'un fichier selon son extension.
export async function extraireTexte(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case '.pdf':
      return extractPdf(filePath);
    case '.docx':
      return extractDocx(filePath);
    case '.txt':
    case '.md':
      return extractTxt(filePath);
    default:
      throw new Error(`Format non supporté : ${ext}`);
  }
}
