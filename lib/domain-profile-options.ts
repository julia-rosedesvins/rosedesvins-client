/** Mirrors server/src/domain-profile/domain-profile-options.ts */

export const S3_ASSETS_BASE = 'https://rosedesvins.s3.us-east-1.amazonaws.com';

export const CEPAGES_OPTIONS = [
  'Chardonnay',
  'Chenin Blanc',
  'Colombard',
  'Gros Manseng',
  'Muscat',
  'Folle Blanche',
  'Sauvignon Gris',
  'Petit Manseng',
  'Sauvignon Blanc',
  'Viognier',
  'Cabernet Franc',
  'Cinsault',
  'Gamay Noir',
  'Grenache Noir',
  'Malbec',
  'Melon Blanc',
  'Merlot',
  'Mourvèdre',
  'Pinot Noir',
  'Syrah',
  'Cabernet-Sauvignon',
  'Marselan',
] as const;

export const COULEURS_OPTIONS = ['Rouge', 'Blanc', 'Rosé'] as const;

export const LANGUAGES_OPTIONS = [
  'English',
  'Francais',
  'Deutsch',
  'Italiano',
  'Russe',
] as const;

export const INFORMATIONS_PRATIQUES_OPTIONS = [
  'Accessible aux fauteuils roulants',
  'Aire de pique-nique',
  'Adapté aux enfants',
  'Animaux de compagnie autorisés',
  'Aire de camping-car',
  'Wi-Fi disponible',
  'Climatisé',
  'Espace exterieur',
  'Parking gratuit',
  'Parking à vélos',
  'Table à langer',
  'Toilettes',
  'Restaurant sur place',
  'Options sans alcool',
] as const;

export const CLASSIFICATIONS_OPTIONS = [
  'Bio',
  'HVE',
  'Terra Vitis',
  'Biodyvin',
  'Biodynamic - Demeter',
  'Vigneron independant',
] as const;

export const OPENING_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export const OPENING_DAYS_FR: Record<(typeof OPENING_DAYS)[number], string> = {
  Monday: 'Lundi',
  Tuesday: 'Mardi',
  Wednesday: 'Mercredi',
  Thursday: 'Jeudi',
  Friday: 'Vendredi',
  Saturday: 'Samedi',
  Sunday: 'Dimanche',
};

export const CLASSIFICATION_LOGOS: Record<
  (typeof CLASSIFICATIONS_OPTIONS)[number],
  { src: string; alt: string }
> = {
  Bio: {
    src: `${S3_ASSETS_BASE}/assets/classifications/bio.png`,
    alt: 'Bio Logo',
  },
  HVE: {
    src: `${S3_ASSETS_BASE}/assets/classifications/hve.png`,
    alt: 'HVE Logo',
  },
  'Terra Vitis': {
    src: `${S3_ASSETS_BASE}/assets/classifications/terra-vitis.png`,
    alt: 'Terra Vitis Logo',
  },
  Biodyvin: {
    src: `${S3_ASSETS_BASE}/assets/classifications/biodyvin.png`,
    alt: 'Biodyvin Logo',
  },
  'Biodynamic - Demeter': {
    src: `${S3_ASSETS_BASE}/assets/classifications/demeter.png`,
    alt: 'Biodynamic - Demeter Logo',
  },
  'Vigneron independant': {
    src: `${S3_ASSETS_BASE}/assets/classifications/vigneron-independant.png`,
    alt: 'Vigneron independant Logo',
  },
};

export const LANGUAGE_FLAG_IMAGES: Record<(typeof LANGUAGES_OPTIONS)[number], string> = {
  English: `${S3_ASSETS_BASE}/assets/flags/british.png`,
  Francais: `${S3_ASSETS_BASE}/assets/flags/france.png`,
  Deutsch: `${S3_ASSETS_BASE}/assets/flags/germany.png`,
  Italiano: `${S3_ASSETS_BASE}/assets/flags/italian.png`,
  Russe: `${S3_ASSETS_BASE}/assets/flags/russian.png`,
};

export const COULEUR_DROP_IMAGES: Record<(typeof COULEURS_OPTIONS)[number], string> = {
  Rouge: `${S3_ASSETS_BASE}/assets/wine-drops/rouge.png`,
  Blanc: `${S3_ASSETS_BASE}/assets/wine-drops/blanc.png`,
  Rosé: `${S3_ASSETS_BASE}/assets/wine-drops/rose.png`,
};

export const MAP_MARKER_ICON = `${S3_ASSETS_BASE}/assets/map/marker.png`;
/** Previous circular map pin used for listings that do not have a client profile. */
export const WINE_GLASS_MAP_ICON = 'https://api.rosedesvins.co/v1/web/image/type-of-experience';

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  'bank card': 'Carte bancaire',
  checks: 'Chèques',
  cash: 'Espèces',
  stripe: 'Paiement en ligne',
};

export function languageFlagEmoji(language: string): string {
  const lang = language.trim().toLowerCase();
  if (lang === 'english' || lang === 'anglais') return '🇬🇧';
  if (lang === 'francais' || lang === 'français' || lang === 'french') return '🇫🇷';
  if (lang === 'deutsch' || lang === 'german' || lang === 'allemand') return '🇩🇪';
  if (lang === 'italiano' || lang === 'italien' || lang === 'italian') return '🇮🇹';
  if (lang === 'russe' || lang === 'russian') return '🇷🇺';
  return '🌐';
}

export function languageFlagImageSrc(language: string): string | null {
  const lang = language.trim().toLowerCase();
  if (lang === 'english' || lang === 'anglais') return LANGUAGE_FLAG_IMAGES.English;
  if (lang === 'francais' || lang === 'français' || lang === 'french') return LANGUAGE_FLAG_IMAGES.Francais;
  if (lang === 'deutsch' || lang === 'german' || lang === 'allemand') return LANGUAGE_FLAG_IMAGES.Deutsch;
  if (lang === 'italiano' || lang === 'italien' || lang === 'italian') return LANGUAGE_FLAG_IMAGES.Italiano;
  if (lang === 'russe' || lang === 'russian') return LANGUAGE_FLAG_IMAGES.Russe;
  return null;
}

export function couleurDropImageSrc(couleur: string): string | null {
  const value = couleur.trim().toLowerCase();
  if (value === 'rouge') return COULEUR_DROP_IMAGES.Rouge;
  if (value === 'blanc') return COULEUR_DROP_IMAGES.Blanc;
  if (value === 'rosé' || value === 'rose') return COULEUR_DROP_IMAGES.Rosé;
  return null;
}
