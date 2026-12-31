import { MAP_MARKER_ICON, WINE_GLASS_MAP_ICON } from '@/lib/domain-profile-options';

/** 20% smaller than the previous 80px active-profile pin. */
export const ACTIVE_PROFILE_MARKER_SIZE = 64;
export const PROFILE_MARKER_SIZE = 40;
export const ACTIVE_PROFILE_POPUP_OFFSET = 36;
export const DEFAULT_POPUP_OFFSET = 25;

export function hasClientProfile(domain: { producer?: string | null }): boolean {
  return domain.producer === 'client';
}

export function createDomainMarkerElement(options: {
  producer?: string | null;
  hasActiveSubscription?: boolean;
}): { element: HTMLDivElement; popupOffset: number } {
  const subscribed = !!options.hasActiveSubscription;
  const clientProfile = hasClientProfile(options) || subscribed;

  if (!clientProfile) {
    const element = document.createElement('div');
    element.className = 'wine-marker';
    element.style.cssText = `
      width:40px;height:40px;background:#ffffff;border:2px solid #3A7E53;
      border-radius:50%;box-shadow:0 4px 10px rgba(0,0,0,0.15);
      display:flex;align-items:center;justify-content:center;
      overflow:hidden;cursor:pointer;`;

    const img = document.createElement('img');
    img.src = WINE_GLASS_MAP_ICON;
    img.alt = 'wine glass';
    img.style.cssText = 'width:22px;height:22px;object-fit:contain;pointer-events:none;';
    element.appendChild(img);

    return { element, popupOffset: DEFAULT_POPUP_OFFSET };
  }

  const markerSize = subscribed ? ACTIVE_PROFILE_MARKER_SIZE : PROFILE_MARKER_SIZE;
  const element = document.createElement('div');
  element.className = 'wine-marker';
  element.style.cssText = `
    width:${markerSize}px;height:${markerSize}px;
    background:transparent;border:none;
    display:flex;align-items:center;justify-content:center;
    cursor:pointer;`;

  const img = document.createElement('img');
  img.src = MAP_MARKER_ICON;
  img.alt = 'Marqueur domaine';
  img.style.cssText = [
    `width:${markerSize}px`,
    `height:${markerSize}px`,
    'object-fit:contain',
    'display:block',
    'pointer-events:none',
    subscribed ? '' : 'filter:grayscale(1);opacity:0.85',
  ].filter(Boolean).join(';');
  element.appendChild(img);

  return {
    element,
    popupOffset: subscribed ? ACTIVE_PROFILE_POPUP_OFFSET : DEFAULT_POPUP_OFFSET,
  };
}
