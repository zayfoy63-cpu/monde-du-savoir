// Formes du mini-canvas (intérieur d'une carte) :
//  - contenuCarte : le contenu principal de la carte (note Tiptap ou document)
//  - noteEnfant   : de petites notes liées, ajoutées librement

import React from 'react';
import { BaseBoxShapeUtil, HTMLContainer, T } from 'tldraw';

// Contenu principal de la carte (lecture seule ici).
export class ContenuCarteShapeUtil extends BaseBoxShapeUtil {
  static type = 'contenuCarte';

  static props = {
    w: T.number,
    h: T.number,
    titre: T.string,
    html: T.string,
    typeCarte: T.string,
    fichier: T.string,
  };

  getDefaultProps() {
    return {
      w: 360,
      h: 300,
      titre: '',
      html: '',
      typeCarte: 'note',
      fichier: '',
    };
  }

  canResize() {
    return true;
  }

  component(shape) {
    const { titre, html, typeCarte, fichier } = shape.props;
    return (
      <HTMLContainer style={{ width: shape.props.w, height: shape.props.h }}>
        <div className="mini-contenu">
          <div className="mini-contenu-entete">
            <span>{typeCarte === 'document' ? '📄' : '💡'}</span>
            <strong>{titre}</strong>
          </div>
          {typeCarte === 'document' ? (
            <pre className="mini-doc-texte">{html}</pre>
          ) : (
            <div
              className="mini-html"
              dangerouslySetInnerHTML={{ __html: html || '<em>(vide)</em>' }}
            />
          )}
          {fichier && (
            <a
              className="mini-lien"
              href={fichier}
              target="_blank"
              rel="noreferrer"
              onPointerDown={(e) => e.stopPropagation()}
            >
              Ouvrir le document original ↗
            </a>
          )}
        </div>
      </HTMLContainer>
    );
  }

  indicator(shape) {
    return <rect width={shape.props.w} height={shape.props.h} rx={10} />;
  }
}

// Petite note liée, éditable au double-clic.
export class NoteEnfantShapeUtil extends BaseBoxShapeUtil {
  static type = 'noteEnfant';

  static props = {
    w: T.number,
    h: T.number,
    texte: T.string,
    enfantId: T.string,
  };

  getDefaultProps() {
    return { w: 200, h: 120, texte: '', enfantId: '' };
  }

  canResize() {
    return true;
  }

  canEdit() {
    return true;
  }

  component(shape) {
    const editor = this.editor;
    const enEdition = editor.getEditingShapeId() === shape.id;
    return (
      <HTMLContainer
        style={{
          width: shape.props.w,
          height: shape.props.h,
          pointerEvents: enEdition ? 'all' : 'none',
        }}
      >
        <div className="note-enfant">
          {enEdition ? (
            <textarea
              autoFocus
              value={shape.props.texte}
              onChange={(e) =>
                editor.updateShape({
                  id: shape.id,
                  type: 'noteEnfant',
                  props: { texte: e.target.value },
                })
              }
              onPointerDown={(e) => e.stopPropagation()}
            />
          ) : (
            <div className="note-enfant-texte">
              {shape.props.texte || 'Double-cliquez pour écrire…'}
            </div>
          )}
        </div>
      </HTMLContainer>
    );
  }

  indicator(shape) {
    return <rect width={shape.props.w} height={shape.props.h} rx={8} />;
  }
}
