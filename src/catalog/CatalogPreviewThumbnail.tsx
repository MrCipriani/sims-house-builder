import React from 'react';
import { CatalogItemDef } from '../types/lot';
import { getCatalogItem } from '../data/catalog';

export interface CatalogPreviewThumbnailProps {
  catalogId?: string;
  item?: CatalogItemDef;
  swatchId?: string;
  size?: number;
  className?: string;
}

export const CatalogPreviewThumbnail: React.FC<CatalogPreviewThumbnailProps> = ({
  catalogId,
  item,
  swatchId,
  size = 56,
  className = '',
}) => {
  const def = item ?? (catalogId ? getCatalogItem(catalogId) : undefined);
  const resolvedId = def?.id ?? catalogId ?? '';
  const swatch =
    def?.swatches.find((s) => s.id === swatchId) ?? def?.swatches[0];
  const p = swatch?.primary ?? '#c8b8a2';
  const s = swatch?.secondary ?? '#7d6e5e';
  const a = swatch?.accent ?? '#c8a65a';

  const renderGlyph = (): React.ReactNode => {
    // Specific iconic artwork thumbnails
    if (resolvedId.startsWith('art_')) {
      return (
        <g>
          <rect x="10" y="8" width="44" height="48" rx="2" fill={p} />
          <rect x="14" y="12" width="36" height="40" fill={s} />
          {resolvedId === 'art_coastal_horizon' && (
            <>
              <rect x="16" y="14" width="32" height="18" fill="#8bbcd1" />
              <circle cx="37" cy="21" r="4" fill="#fff3d1" />
              <rect x="16" y="32" width="32" height="12" fill={a} />
              <rect x="16" y="44" width="32" height="6" fill="#dfd0b6" />
            </>
          )}
          {resolvedId === 'art_botanical_monstera' && (
            <>
              <circle cx="32" cy="30" r="11" fill="#e5d9c6" />
              <path d="M32 45 C32 34 32 24 32 18" stroke={a} strokeWidth="2.5" />
              <ellipse cx="32" cy="29" rx="9" ry="11" fill={a} />
            </>
          )}
          {resolvedId === 'art_bauhaus_grid' && (
            <>
              <polygon points="16,14 32,14 16,32" fill="#c94032" />
              <circle cx="40" cy="22" r="7" fill="#245896" />
              <rect x="32" y="32" width="16" height="18" fill="#e6b22e" />
              <circle cx="40" cy="41" r="5" fill="#c94032" />
            </>
          )}
          {resolvedId === 'art_sunset_diptych' && (
            <>
              <rect x="16" y="14" width="32" height="36" fill="#eb9f67" />
              <circle cx="32" cy="27" r="7" fill="#fff0cc" />
              <path d="M16 36 Q32 30 48 36 L48 50 L16 50 Z" fill="#a8503a" />
              <rect x="30.5" y="12" width="3" height="40" fill={s} />
            </>
          )}
          {resolvedId === 'art_gallery_triptych' && (
            <>
              <rect x="16" y="16" width="9" height="32" fill={s} stroke={p} strokeWidth="1.2" />
              <rect x="27.5" y="16" width="9" height="32" fill={s} stroke={p} strokeWidth="1.2" />
              <rect x="39" y="16" width="9" height="32" fill={s} stroke={p} strokeWidth="1.2" />
              <circle cx="20.5" cy="28" r="3" fill={a} />
              <circle cx="32" cy="34" r="3" fill="#c9724e" />
              <circle cx="43.5" cy="26" r="3" fill="#3b5a73" />
            </>
          )}
          {resolvedId === 'art_minimal_line' && (
            <>
              <ellipse cx="29" cy="31" rx="8" ry="10" fill="#e2beb6" />
              <path d="M24 44 C20 32 24 19 33 20 C40 21 38 32 33 36" fill="none" stroke="#26231f" strokeWidth="2" />
            </>
          )}
          {resolvedId === 'art_pop_poster' && (
            <>
              <path d="M18 36 A14 14 0 0 1 46 36 Z" fill="#e04c38" />
              <path d="M23 36 A9 9 0 0 1 41 36 Z" fill="#f0a630" />
              <rect x="18" y="36" width="28" height="12" fill="#222428" />
            </>
          )}
          {resolvedId === 'art_abstract_geo' && (
            <>
              <path d="M18 48 L18 30 A9 9 0 0 1 36 30 L36 48 Z" fill={a} />
              <rect x="30" y="16" width="16" height="18" fill="#253c59" />
              <circle cx="36" cy="28" r="6" fill="#e0a938" />
            </>
          )}
        </g>
      );
    }

    if (resolvedId.startsWith('tree_')) {
      return resolvedId === 'tree_pine' ? (
        <g>
          <rect x="29" y="42" width="6" height="14" fill={s} />
          <polygon points="32,8 14,34 50,34" fill={p} />
          <polygon points="32,18 16,44 48,44" fill={a} />
        </g>
      ) : resolvedId === 'tree_palm' ? (
        <g>
          <path d="M30 56 Q34 38 32 22" stroke={s} strokeWidth="5" fill="none" strokeLinecap="round" />
          <ellipse cx="20" cy="20" rx="12" ry="4" transform="rotate(-22 20 20)" fill={p} />
          <ellipse cx="44" cy="20" rx="12" ry="4" transform="rotate(22 44 20)" fill={p} />
          <ellipse cx="22" cy="14" rx="10" ry="3.5" transform="rotate(-48 22 14)" fill={a} />
          <ellipse cx="42" cy="14" rx="10" ry="3.5" transform="rotate(48 42 14)" fill={a} />
        </g>
      ) : (
        <g>
          <rect x="28" y="34" width="8" height="22" rx="2" fill={s} />
          <circle cx="32" cy="24" r="14" fill={p} />
          <circle cx="22" cy="28" r="9" fill={a} />
          <circle cx="42" cy="27" r="9" fill={p} />
        </g>
      );
    }

    if (resolvedId.startsWith('sofa_') || resolvedId === 'armchair_accent') {
      return (
        <g>
          <rect x="10" y="20" width="44" height="20" rx="6" fill={p} />
          <rect x="8" y="30" width="48" height="16" rx="4" fill={p} stroke="rgba(0,0,0,0.12)" strokeWidth="1" />
          <rect x="14" y="46" width="4" height="8" rx="1" fill={s} />
          <rect x="46" y="46" width="4" height="8" rx="1" fill={s} />
          <rect x="14" y="26" width="10" height="10" rx="2" fill={a} transform="rotate(-10 19 31)" />
        </g>
      );
    }

    if (resolvedId.startsWith('bed_')) {
      return (
        <g>
          <rect x="10" y="14" width="44" height="20" rx="3" fill={p} />
          <rect x="12" y="28" width="40" height="22" rx="3" fill={s} stroke="rgba(0,0,0,0.1)" />
          <rect x="12" y="36" width="40" height="14" rx="2" fill={a} />
          <rect x="16" y="22" width="14" height="8" rx="2" fill="#ffffff" />
          <rect x="34" y="22" width="14" height="8" rx="2" fill="#ffffff" />
        </g>
      );
    }

    if (resolvedId === 'pool_underwater_light' || def?.isLight) {
      return (
        <g>
          <circle cx="32" cy="24" r="16" fill={def?.lightColor ?? '#ffdca8'} opacity="0.28" />
          <rect x="29" y="28" width="6" height="24" rx="2" fill={p} />
          <rect x="20" y="50" width="24" height="4" rx="2" fill={a} />
          <polygon points="22,12 42,12 48,30 16,30" fill={s} stroke="rgba(0,0,0,0.15)" />
        </g>
      );
    }

    if (resolvedId.startsWith('pool_')) {
      return (
        <g>
          <rect x="6" y="38" width="52" height="16" rx="4" fill="#38bdf8" opacity="0.7" />
          <rect x="16" y="20" width="32" height="18" rx="3" fill={p} />
          <rect x="20" y="24" width="24" height="6" rx="1" fill={s} />
        </g>
      );
    }

    // Category-based crisp stylized SVG silhouettes
    switch (def?.category) {
      case 'seating':
        return (
          <g>
            <rect x="16" y="16" width="32" height="18" rx="5" fill={p} />
            <rect x="14" y="32" width="36" height="10" rx="3" fill={s} />
            <rect x="18" y="42" width="4" height="14" fill={p} />
            <rect x="42" y="42" width="4" height="14" fill={p} />
          </g>
        );
      case 'tables':
        return (
          <g>
            <rect x="8" y="24" width="48" height="8" rx="2" fill={p} />
            <rect x="14" y="32" width="4" height="22" fill={s} />
            <rect x="46" y="32" width="4" height="22" fill={s} />
          </g>
        );
      case 'kitchen':
        return (
          <g>
            <rect x="10" y="16" width="44" height="38" rx="2" fill={p} />
            <rect x="8" y="14" width="48" height="6" rx="1" fill={s} />
            <line x1="32" y1="20" x2="32" y2="54" stroke="rgba(0,0,0,0.16)" strokeWidth="2" />
            <circle cx="27" cy="34" r="2.2" fill={a} />
            <circle cx="37" cy="34" r="2.2" fill={a} />
          </g>
        );
      case 'bathroom':
        return (
          <g>
            <path d="M10 30 L54 30 L50 48 Q48 52 42 52 L22 52 Q16 52 14 48 Z" fill={p} stroke="rgba(0,0,0,0.12)" />
            <rect x="16" y="18" width="4" height="12" fill={s} />
            <ellipse cx="32" cy="30" rx="18" ry="3.5" fill={a} opacity="0.65" />
          </g>
        );
      case 'storage':
        return (
          <g>
            <rect x="14" y="10" width="36" height="44" rx="2" fill={p} />
            <rect x="18" y="16" width="28" height="8" rx="1" fill={s} opacity="0.4" />
            <rect x="18" y="28" width="28" height="8" rx="1" fill={s} opacity="0.4" />
            <rect x="18" y="40" width="28" height="8" rx="1" fill={s} opacity="0.4" />
            <circle cx="32" cy="20" r="1.8" fill={a} />
            <circle cx="32" cy="32" r="1.8" fill={a} />
            <circle cx="32" cy="44" r="1.8" fill={a} />
          </g>
        );
      case 'electronics':
        return (
          <g>
            <rect x="10" y="14" width="44" height="28" rx="3" fill={p} />
            <rect x="14" y="18" width="36" height="20" rx="1" fill={s} />
            <rect x="24" y="46" width="16" height="4" rx="1" fill={a} />
          </g>
        );
      case 'plants':
        return (
          <g>
            <polygon points="22,38 42,38 38,54 26,54" fill={p} />
            <circle cx="32" cy="26" r="12" fill={s} />
            <circle cx="23" cy="29" r="7" fill={a} />
            <circle cx="41" cy="28" r="7" fill={s} />
          </g>
        );
      case 'outdoor':
        return (
          <g>
            <rect x="12" y="26" width="40" height="8" rx="2" fill={p} />
            <rect x="16" y="34" width="5" height="20" fill={s} />
            <rect x="43" y="34" width="5" height="20" fill={s} />
            <circle cx="32" cy="18" r="8" fill={a} opacity="0.85" />
          </g>
        );
      default:
        return (
          <g>
            <rect x="14" y="14" width="36" height="36" rx="8" fill={p} />
            <circle cx="32" cy="32" r="10" fill={s} />
          </g>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-label={def?.name ?? resolvedId}
    >
      <rect width="64" height="64" rx="12" fill="rgba(255,255,255,0.06)" />
      {renderGlyph()}
    </svg>
  );
};

export default CatalogPreviewThumbnail;
