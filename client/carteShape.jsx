// Forme tldraw personnalisée représentant une "carte de connaissance".
// Rectangle coloré avec titre, badge de domaine et icône de type.

import React from 'react';
import { BaseBoxShapeUtil, HTMLContainer, T } from 'tldraw';

// Bus minimal : permet à la forme (hors React) de prévenir l'application
// qu'une carte doit être ouverte (double-clic).
export const carteBus = {
  ouvrirCarte: null, // (carteId) => void
};

export class CarteShapeUtil extends BaseBoxShapeUtil {
  static type = 'carte';

  static props = {
    w: T.number,
    h: T.number,
    titre: T.string,
    couleur: T.string,
    domaineNom: T.string,
    typeCarte: T.string,
    carteId: T.string,
  };

  getDefaultProps() {
    return {
      w: 240,
      h: 130,
      titre: 'Sans titre',
      couleur: '#6b7280',
      domaineNom: 'Général',
      typeCarte: 'note',
      carteId: '',
    };
  }

  canResize() {
    return false;
  }

  canEditInReadonly() {
    return false;
  }

  component(shape) {
    const { titre, couleur, domaineNom, typeCarte, carteId } = shape.props;
    const icone = typeCarte === 'document' ? '📄' : '💡';

    return (
      <HTMLContainer
        style={{
          width: shape.props.w,
          height: shape.props.h,
          pointerEvents: 'all',
        }}
      >
        <div
          className="carte-noeud"
          onDoubleClick={(e) => {
            console.log('double-clic détecté sur carte', carteId);
            e.stopPropagation();
            if (!carteBus.ouvrirCarte) {
              console.warn('carteBus.ouvrirCarte non défini (CanvasAccueil pas encore monté ?)');
              return;
            }
            carteBus.ouvrirCarte(carteId);
          }}
          style={{
            width: '100%',
            height: '100%',
            borderLeft: `10px solid ${couleur}`,
            background: '#ffffff',
            borderRadius: 12,
            boxShadow: '0 2px 10px rgba(0,0,0,0.12)',
            padding: '12px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            boxSizing: 'border-box',
            overflow: 'hidden',
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 20 }}>{icone}</span>
            <span
              style={{
                fontWeight: 700,
                fontSize: 16,
                color: '#111827',
                lineHeight: 1.2,
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {titre}
            </span>
          </div>
          <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span
              style={{
                width: 12,
                height: 12,
                borderRadius: '50%',
                background: couleur,
                display: 'inline-block',
              }}
            />
            <span style={{ fontSize: 12, color: '#6b7280' }}>{domaineNom}</span>
          </div>
        </div>
      </HTMLContainer>
    );
  }

  indicator(shape) {
    return <rect width={shape.props.w} height={shape.props.h} rx={12} />;
  }
}
