"use client";

import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { resolveImageUrl } from '@/lib/media-url';
import { createDomainMarkerElement } from '@/lib/map-markers';

interface DomainMapProps {
  latitude: number;
  longitude: number;
  domainName: string;
  address?: string;
  city?: string;
  codePostal?: string;
  domainImage?: string;
  /** Client domain profile vs static listing without a profile */
  producer?: string | null;
  /** Active plateforme/outil subscription → colored pin */
  hasActiveSubscription?: boolean;
}

export default function DomainMap({
  latitude,
  longitude,
  domainName,
  address,
  city,
  codePostal,
  domainImage,
  producer,
  hasActiveSubscription = false,
}: DomainMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const safeDomainImage = resolveImageUrl(domainImage);

  useEffect(() => {
    if (!mapContainer.current) return;

    // Tear down any previous instance so marker variant (size/grey) always refreshes
    if (map.current) {
      map.current.remove();
      map.current = null;
    }

    // Initialize map — Carto vector Voyager (same style as the old rasters,
    // which now watermark every PNG with "API KEY REQUIRED").
    map.current = new maplibregl.Map({
      container: mapContainer.current,
      attributionControl: false,
      style: 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json',
      center: [longitude, latitude],
      zoom: 13,
      scrollZoom: false
    });

    // Add zoom controls (without compass)
    map.current.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

    const { element: el, popupOffset } = createDomainMarkerElement({
      producer,
      hasActiveSubscription,
    });

    // Create popup HTML
    const popupHTML = `
      <div class="bg-white" style="width: 350px; max-width: 85vw;">
        ${safeDomainImage ? `
          <div class="relative w-full" style="height: 160px; overflow: hidden;">
            <img
              src="${safeDomainImage}"
              alt="${domainName}"
              style="width: 100%; height: 100%; object-fit: cover;"
            />
          </div>
        ` : ''}
        
        <div style="padding: 16px 20px; display: flex; flex-direction: column; gap: 12px;">
          <h3 style="font-size: 18px; font-weight: 700; color: #111827; line-height: 1.25; margin: 0;">
            ${domainName}
          </h3>
          
          <div style="border-top: 1px solid #E5E7EB;"></div>
          
          <a
            href="https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}"
            target="_blank"
            rel="noopener noreferrer"
            style="display: block; width: 100%; padding: 12px 20px; font-size: 14px; font-weight: 600; color: white; background: #3A7E53; border-radius: 8px; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1); text-align: center; text-decoration: none; transition: background-color 0.2s;"
            onmouseover="this.style.background='#2d6340'"
            onmouseout="this.style.background='#3A7E53'"
          >
            Voir sur Google Maps
          </a>
        </div>
      </div>
    `;

    // Create popup with custom styling
    const popup = new maplibregl.Popup({
      maxWidth: '350px',
      className: 'custom-maplibre-popup',
      closeButton: true,
      closeOnClick: false,
      offset: popupOffset
    }).setHTML(popupHTML);

    // Create and add marker
    new maplibregl.Marker({ element: el, anchor: 'bottom' })
      .setLngLat([longitude, latitude])
      .setPopup(popup)
      .addTo(map.current);

    return () => {
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, [latitude, longitude, domainName, safeDomainImage, producer, hasActiveSubscription]);

  return (
    <>
      <div ref={mapContainer} className="w-full h-[420px] rounded-xl overflow-hidden" />
      <style jsx global>{`
        .custom-maplibre-popup .maplibregl-popup-content {
          padding: 0;
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
        }
        .custom-maplibre-popup .maplibregl-popup-close-button {
          font-size: 20px;
          padding: 4px 8px;
          color: #6B7280;
          right: 4px;
          top: 4px;
          z-index: 10;
          background: rgba(255, 255, 255, 0.9);
          border-radius: 4px;
          width: 28px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          line-height: 1;
        }
        .custom-maplibre-popup .maplibregl-popup-close-button:hover {
          background: white;
          color: #111827;
        }
        .custom-maplibre-popup .maplibregl-popup-tip {
          border-top-color: white;
        }
      `}</style>
    </>
  );
}
