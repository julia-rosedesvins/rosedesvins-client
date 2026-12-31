"use client";

import React, { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { MapPin, Home, Euro, Clock, Users, ChevronDown, Grape, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import LandingPageLayout from "@/components/LandingPageLayout";
import { domainProfileService, DomainProfile, DomainLocation } from "@/services/domain-profile.service";
import { regionService, type Domain as NearbyDomain } from "@/services/region.service";
import { decodeRouteParam, slugify } from "@/lib/seo/site";
import { toCssImageUrl, resolveImageUrl } from "@/lib/media-url";
import { bookingPath, getServiceSlug } from "@/lib/booking-slugs";
import {
    CLASSIFICATION_LOGOS,
    PAYMENT_METHOD_LABELS,
    OPENING_DAYS,
    OPENING_DAYS_FR,
    languageFlagEmoji,
    languageFlagImageSrc,
    couleurDropImageSrc,
} from "@/lib/domain-profile-options";
import dynamic from "next/dynamic";

const DomainMap = dynamic(() => import('@/components/DomainMap'), {
    ssr: false,
    loading: () => (
        <div className="w-full h-[420px] bg-gray-200 flex items-center justify-center rounded-xl">
            Chargement de la carte...
        </div>
    ),
});

const DAY_FR: Record<string, string> = { ...OPENING_DAYS_FR };
const WINE_GLASS_ICON = 'https://api.rosedesvins.co/v1/web/image/type-of-experience';
const BRAND_GREEN = '#3A7B59';

function formatLanguageLabel(language: string): string {
    const lang = language.trim().toLowerCase();
    if (lang === 'francais' || lang === 'français' || lang === 'french') return 'Français';
    if (lang === 'english' || lang === 'anglais') return 'English';
    if (lang === 'deutsch' || lang === 'german' || lang === 'allemand') return 'Deutsch';
    if (lang === 'italiano' || lang === 'italien' || lang === 'italian') return 'Italiano';
    if (lang === 'russe' || lang === 'russian') return 'Russe';
    return language.trim();
}

function CircularLanguageFlag({ language, size = 32 }: { language: string; size?: number }) {
    const imageSrc = languageFlagImageSrc(language);
    return (
        <span
            className="inline-flex items-center justify-center rounded-full overflow-hidden bg-white shrink-0 shadow-sm"
            style={{ width: size, height: size }}
            title={language}
            aria-label={language}
        >
            {imageSrc ? (
                <img src={imageSrc} alt={language} className="h-full w-full object-cover" />
            ) : (
                <span className="text-sm leading-none">{languageFlagEmoji(language)}</span>
            )}
        </span>
    );
}

function buildGoogleMapsUrl(location: DomainLocation, domainName?: string): string {
    if (location.domainLatitude != null && location.domainLongitude != null) {
        return `https://www.google.com/maps/search/?api=1&query=${location.domainLatitude},${location.domainLongitude}`;
    }
    const query = [domainName, location.address, location.codePostal, location.city]
        .filter(Boolean)
        .join(' ');
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function formatPaymentMethod(method: string): string {
    return PAYMENT_METHOD_LABELS[method] || method;
}

function ExpandableText({
    text,
    className,
    buttonClassName,
    wrapperClassName,
    collapsedClassName = 'line-clamp-2',
}: {
    text: string;
    className?: string;
    buttonClassName?: string;
    wrapperClassName?: string;
    collapsedClassName?: string;
}) {
    const textRef = useRef<HTMLParagraphElement>(null);
    const [expanded, setExpanded] = useState(false);
    const [isOverflowing, setIsOverflowing] = useState(false);

    useEffect(() => {
        const el = textRef.current;
        if (!el) return;
        const collapsedClasses = collapsedClassName.split(/\s+/).filter(Boolean);

        const measure = () => {
            collapsedClasses.forEach((cls) => el.classList.add(cls));
            setIsOverflowing(el.scrollHeight > el.clientHeight + 1);
            if (expanded) {
                collapsedClasses.forEach((cls) => el.classList.remove(cls));
            }
        };

        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(el);
        window.addEventListener('resize', measure);
        return () => {
            observer.disconnect();
            window.removeEventListener('resize', measure);
        };
    }, [text, expanded, collapsedClassName]);

    if (!text) return null;

    return (
        <div className={wrapperClassName}>
            <p
                ref={textRef}
                className={`${className ?? ''} ${expanded ? '' : collapsedClassName}`}
            >
                {text}
            </p>
            {isOverflowing && (
                <button
                    type="button"
                    onClick={() => setExpanded((prev) => !prev)}
                    className={buttonClassName}
                >
                    {expanded ? 'Lire moins' : 'Lire plus'}
                    <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${expanded ? 'rotate-180' : ''}`}
                    />
                </button>
            )}
        </div>
    );
}

function formatFrenchTime(timeStr: string): string {
    const trimmed = timeStr.trim();
    const m24 = trimmed.match(/^(\d{1,2}):(\d{2})$/);
    if (m24) {
        return `${parseInt(m24[1], 10)}h${m24[2]}`;
    }
    const m = trimmed.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i);
    if (!m) return trimmed;
    let h = parseInt(m[1], 10);
    const min = m[2] ?? '00';
    const period = m[3]?.toUpperCase() as 'AM' | 'PM' | undefined;
    if (period === 'PM' && h < 12) h += 12;
    if (period === 'AM' && h === 12) h = 0;
    return `${h}h${min}`;
}

const HOURS_FR: Record<string, string> = {
    'open 24 hours': 'Ouvert 24h/24',
    closed: 'Fermé',
};

function convertTimeRange(range: string): string {
    const lower = range.trim().toLowerCase();
    if (HOURS_FR[lower]) return HOURS_FR[lower];

    const hyphenParts = range.split(/\s*[–-]\s*/);
    if (hyphenParts.length === 2) {
        const endPeriodMatch = hyphenParts[1].match(/(AM|PM)$/i);
        const endPeriod = endPeriodMatch
            ? (endPeriodMatch[1].toUpperCase() as 'AM' | 'PM')
            : undefined;
        const startRaw = hyphenParts[0].trim();
        const endRaw = hyphenParts[1].replace(/\s*(AM|PM)$/i, '').trim();

        if (/^\d{1,2}:\d{2}/.test(startRaw) && /^\d{1,2}:\d{2}/.test(endRaw)) {
            return `${formatFrenchTime(startRaw)}–${formatFrenchTime(endRaw)}`;
        }

        const startWithPeriod = endPeriod && !/(AM|PM)$/i.test(startRaw)
            ? `${startRaw} ${endPeriod}`
            : startRaw;
        return `${formatFrenchTime(startWithPeriod)}–${formatFrenchTime(hyphenParts[1].trim())}`;
    }

    return formatFrenchTime(range.trim());
}

interface ExperienceDomainClientProps {
    regionName: string;
    domainId: string;
    initialDomainProfile?: DomainProfile | null;
    initialLocation?: DomainLocation | null;
}

export default function ExperienceDomainClient({
    regionName,
    domainId,
    initialDomainProfile = null,
    initialLocation = null,
}: ExperienceDomainClientProps) {
    const router = useRouter();
    const displayRegionName = decodeRouteParam(regionName);
    const regionSlug = slugify(displayRegionName) || regionName;
    const [domainProfile, setDomainProfile] = useState<DomainProfile | null>(initialDomainProfile);
    const [location, setLocation] = useState<DomainLocation | null>(initialLocation);
    const [loading, setLoading] = useState(!initialDomainProfile);
    const [nearbyDomains, setNearbyDomains] = useState<NearbyDomain[]>([]);

    const isLegacyObjectId = /^[0-9a-fA-F]{24}$/.test(domainId);

    useEffect(() => {
        const fetchDomainProfile = async () => {
            try {
                if (!initialDomainProfile) setLoading(true);
                try {
                    if (isLegacyObjectId) throw new Error('legacy id, skip slug lookup');
                    const response = await domainProfileService.getPublicDomainProfileBySlug(domainId);
                    setDomainProfile(response.data.domainProfile);
                    setLocation(response.data.location);
                } catch {
                    try {
                        const response = await domainProfileService.getPublicDomainProfile(domainId);
                        setDomainProfile(response.data.domainProfile);
                        setLocation(response.data.location);
                    } catch {
                        const staticResponse = await domainProfileService.getPublicStaticExperience(domainId);
                        setDomainProfile(staticResponse.data.domainProfile);
                        setLocation(staticResponse.data.location);
                    }
                }
            } catch (error: any) {
                console.error('Error fetching domain profile:', error);
            } finally {
                setLoading(false);
            }
        };

        if (domainId) {
            fetchDomainProfile();
        }
    }, [domainId, initialDomainProfile, isLegacyObjectId]);

    useEffect(() => {
        if (!displayRegionName || !domainProfile) return;

        let cancelled = false;
        const currentSlug = domainProfile.slug || domainId;
        const currentId = domainProfile._id || domainId;
        const coords =
            location?.domainLatitude != null && location?.domainLongitude != null
                ? { lat: location.domainLatitude, lon: location.domainLongitude }
                : undefined;

        const fetchNearby = async () => {
            try {
                const response = await regionService.getRegionByName(
                    displayRegionName,
                    1,
                    40,
                    undefined,
                    undefined,
                    coords,
                );
                if (cancelled) return;
                const others = (response.domains || [])
                    .filter((d) => {
                        const slug = d.slug || '';
                        const id = d.domainId || '';
                        if (currentSlug && (slug === currentSlug || id === currentSlug)) return false;
                        if (currentId && (id === currentId || slug === currentId)) return false;
                        return true;
                    })
                    .sort((a, b) => {
                        const aClient = a.producer === 'client' ? 0 : 1;
                        const bClient = b.producer === 'client' ? 0 : 1;
                        return aClient - bClient;
                    });
                setNearbyDomains(others.slice(0, 3));
            } catch (error) {
                console.error('Error fetching nearby domains:', error);
                if (!cancelled) setNearbyDomains([]);
            }
        };

        fetchNearby();
        return () => {
            cancelled = true;
        };
    }, [displayRegionName, domainProfile, domainId, location]);

    if (loading) {
        return (
            <LandingPageLayout>
                <div className="max-w-6xl mx-auto px-4 py-8">
                    <Skeleton className="h-12 w-3/4 mb-4" />
                    <Skeleton className="h-6 w-1/2 mb-8" />
                    <Skeleton className="h-[400px] w-full mb-8" />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {[1, 2].map((i) => (
                            <Skeleton key={i} className="h-96 w-full" />
                        ))}
                    </div>
                </div>
            </LandingPageLayout>
        );
    }

    if (!domainProfile) {
        return (
            <LandingPageLayout>
                <div className="max-w-6xl mx-auto px-4 py-8 text-center">
                    <h1 className="text-2xl font-bold text-gray-800 mb-4">Domaine non trouvé</h1>
                    <Button onClick={() => router.back()}>Retour</Button>
                </div>
            </LandingPageLayout>
        );
    }

    const heroImageUrl = toCssImageUrl(domainProfile.domainProfilePictureUrl)
        || 'url(/assets/bourillon-orleans-entrance.webp)';

    const activeServices = (domainProfile.services || []).filter(
        (service) => service.isActive && service.visibleOnPlatform !== false,
    );

    const servicePrices = activeServices
        .map((s) => s.pricePerPerson)
        .filter((p) => typeof p === 'number');
    const priceLabel = servicePrices.length
        ? (() => {
            const min = Math.min(...servicePrices);
            const max = Math.max(...servicePrices);
            return min === max ? `${min}€` : `${min} - ${max}€`;
        })()
        : (() => {
            const mini = domainProfile.prixMini;
            const maxi = domainProfile.prixMaxi;
            if (typeof mini === 'number' && typeof maxi === 'number') {
                return mini === maxi ? `${mini}€` : `${mini} - ${maxi}€`;
            }
            if (typeof mini === 'number') return `${mini}€`;
            if (typeof maxi === 'number') return `${maxi}€`;
            return null;
        })();

    const filterLang = (lang: string) => {
        const value = lang.trim().toLowerCase();
        return value && value !== 'autre' && value !== 'other';
    };
    // Clients: languages come from experiences; static profiles keep DB languages
    const profileLanguages =
        domainProfile.producer === 'non-client'
            ? (domainProfile.languages || []).filter(filterLang)
            : Array.from(
                new Set(
                    activeServices.flatMap((s) => s.languagesOffered || []).filter(filterLang),
                ),
            );

    const classifications = (domainProfile.classifications || []).filter(
        (c): c is keyof typeof CLASSIFICATION_LOGOS => c in CLASSIFICATION_LOGOS,
    );

    const hours = domainProfile.openingHours;
    let openingHoursEntries: Array<readonly [string, string[] | string]> = [];
    if (hours && typeof hours === 'object') {
        const ordered = OPENING_DAYS.filter((day) => {
            const value = hours[day];
            return Array.isArray(value) ? value.length > 0 : !!value;
        }).map((day) => [day, hours[day]] as const);
        openingHoursEntries = ordered.length
            ? ordered
            : Object.entries(hours).filter(([, value]) =>
                Array.isArray(value) ? value.length > 0 : !!value,
            );
    }

    const googleMapsUrl = location ? buildGoogleMapsUrl(location, domainProfile.domainName) : null;
    const websiteUrl = domainProfile.siteWeb?.trim() || null;
    const nonempty = (values?: string[] | null) =>
        (values || []).map((v) => String(v).trim()).filter(Boolean);
    const cepages = nonempty(domainProfile.cepages);
    const couleurs = nonempty(domainProfile.couleurs);
    const informationsPratiques = nonempty(domainProfile.informationsPratiques);
    const paymentMethods = nonempty(
        Array.isArray(domainProfile.paymentMethods) ? domainProfile.paymentMethods : [],
    );
    // Prefer domain logo; fall back to profile picture only when other info-bar data exists
    const logoUrl = domainProfile.domainLogoUrl || domainProfile.domainProfilePictureUrl || null;
    // Green bar only when there is real bar content (not logo/photo alone)
    const showInfoBar =
        profileLanguages.length > 0 ||
        couleurs.length > 0 ||
        !!priceLabel ||
        classifications.length > 0;
    const showDetailRows =
        cepages.length > 0 || informationsPratiques.length > 0 || paymentMethods.length > 0;

    return (
        <LandingPageLayout>
            {/* Hero */}
            <section
                className="relative flex min-h-[380px] md:min-h-[420px] items-end md:items-center bg-cover bg-center text-white"
                style={{
                    backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.42), rgba(0, 0, 0, 0.42)), ${heroImageUrl}`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center center',
                    backgroundRepeat: 'no-repeat',
                }}
            >
                <div className="relative z-10 w-full max-w-6xl mx-auto px-4 py-8 md:py-10">
                    <div className="flex flex-wrap items-center text-white/95 text-sm mb-5">
                        <Home className="w-4 h-4 mr-2 shrink-0" />
                        <Link href="/regions" className="hover:text-white transition-colors">
                            France
                        </Link>
                        <span className="mx-2">&gt;</span>
                        <Link href={`/region/${regionSlug}`} className="hover:text-white transition-colors">
                            {displayRegionName}
                        </Link>
                        {location?.city && (
                            <>
                                <span className="mx-2">&gt;</span>
                                <span>{location.city}</span>
                            </>
                        )}
                    </div>

                    <h1 className="text-3xl md:text-4xl lg:text-[2.75rem] font-bold text-white mb-4 max-w-3xl leading-tight">
                        {domainProfile.domainName}
                    </h1>

                    {domainProfile.domainDescription && (
                        <ExpandableText
                            text={domainProfile.domainDescription}
                            wrapperClassName="max-w-3xl"
                            className="text-white/95 text-base md:text-lg leading-relaxed"
                            collapsedClassName="line-clamp-3 md:line-clamp-4"
                            buttonClassName="mt-2 inline-flex items-center gap-1 text-white/90 hover:text-white font-medium text-sm"
                        />
                    )}
                </div>
            </section>

            {/* Green info bar — logo | Langues | Couleur | Prix | classifications */}
            {showInfoBar && (
                <section className="text-white" style={{ backgroundColor: BRAND_GREEN }}>
                    <div className="max-w-6xl mx-auto px-4 py-3.5 flex flex-wrap items-center gap-x-8 gap-y-4">
                        {logoUrl && (
                            <img
                                src={logoUrl}
                                alt={`Logo ${domainProfile.domainName || 'domaine'}`}
                                className="h-28 w-28 rounded-full object-cover bg-white ring-2 ring-white/50 shadow-sm shrink-0"
                            />
                        )}

                        {profileLanguages.length > 0 && (
                            <div className="flex items-center gap-3 flex-wrap">
                                <span className="text-sm font-semibold whitespace-nowrap">Langues :</span>
                                <div className="flex items-center gap-2">
                                    {profileLanguages.map((lang) => (
                                        <CircularLanguageFlag key={lang} language={lang} size={34} />
                                    ))}
                                </div>
                            </div>
                        )}

                        {couleurs.length > 0 && (
                            <div className="flex items-center gap-3 flex-wrap">
                                <span className="text-sm font-semibold whitespace-nowrap">Couleur :</span>
                                <div className="flex items-center gap-1.5">
                                    {couleurs.map((couleur) => {
                                        const dropSrc = couleurDropImageSrc(couleur);
                                        return dropSrc ? (
                                            <img
                                                key={couleur}
                                                src={dropSrc}
                                                alt={couleur}
                                                title={couleur}
                                                className="h-8 w-8 object-contain"
                                            />
                                        ) : (
                                            <span key={couleur} className="text-sm">{couleur}</span>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {priceLabel && (
                            <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold whitespace-nowrap">Prix :</span>
                                <span className="text-base font-medium">{priceLabel}</span>
                            </div>
                        )}

                        {classifications.length > 0 && (
                            <div className="flex items-center gap-2.5 ml-auto flex-wrap">
                                {classifications.map((name) => {
                                    const logo = CLASSIFICATION_LOGOS[name];
                                    return (
                                        <img
                                            key={name}
                                            src={logo.src}
                                            alt={logo.alt}
                                            title={name}
                                            className="h-12 w-12 rounded-full object-contain bg-white shadow-sm"
                                        />
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </section>
            )}

            <div className="max-w-6xl mx-auto px-4 py-10">
                {/* Non-client static card */}
                {domainProfile.producer === 'non-client' && (
                    <section className="mb-12">
                        <h2 className="text-2xl font-bold text-[#101828] mb-6">Visiter le domaine</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="bg-white rounded-xl shadow-sm border overflow-hidden flex flex-col">
                                {domainProfile.mainImage && (
                                    <img
                                        src={domainProfile.mainImage}
                                        alt={domainProfile.domainName || 'Domaine'}
                                        className="w-full h-48 object-cover"
                                    />
                                )}
                                <div className="p-5 flex flex-col flex-1">
                                    {domainProfile.domainName && (
                                        <h3 className="text-lg font-bold mb-3" style={{ color: BRAND_GREEN }}>
                                            {domainProfile.domainName}
                                        </h3>
                                    )}
                                    {location?.city && (
                                        <div className="flex items-center text-sm text-gray-600 mb-4">
                                            <MapPin className="w-4 h-4 mr-1" style={{ color: BRAND_GREEN }} />
                                            <span>{location.city}</span>
                                        </div>
                                    )}
                                    {websiteUrl && (
                                        <Button
                                            className="w-full mt-auto text-white hover:opacity-90"
                                            style={{ backgroundColor: BRAND_GREEN }}
                                            asChild
                                        >
                                            <a href={websiteUrl} target="_blank" rel="noopener noreferrer">
                                                Visiter le site web
                                            </a>
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </section>
                )}

                {/* Experiences */}
                {activeServices.length > 0 && (
                    <section className="mb-14">
                        <h2 className="text-2xl md:text-[1.65rem] font-bold text-[#101828] mb-7">
                            {domainProfile.domainName} : Réserver dégustations et expériences
                        </h2>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {activeServices.map((service) => {
                                const serviceLangs = (service.languagesOffered || []).filter((lang) => {
                                    const value = lang.trim().toLowerCase();
                                    return value && value !== 'autre' && value !== 'other';
                                });

                                return (
                                    <div
                                        key={service._id}
                                        className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col"
                                    >
                                        {service.serviceBannerUrl && (
                                            <img
                                                src={service.serviceBannerUrl}
                                                alt={service.name}
                                                className="w-full h-48 object-cover"
                                            />
                                        )}
                                        <div className="p-5 flex flex-col flex-1">
                                            <h3
                                                className="text-lg font-bold mb-3"
                                                style={{ color: BRAND_GREEN }}
                                            >
                                                {service.name}
                                            </h3>

                                            <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 mb-3 text-sm text-gray-600">
                                                <div className="flex items-center gap-1.5">
                                                    <Euro className="w-4 h-4 shrink-0" style={{ color: BRAND_GREEN }} />
                                                    <span>{service.pricePerPerson} €</span>
                                                </div>
                                                <div className="flex items-center gap-1.5">
                                                    <img
                                                        src={WINE_GLASS_ICON}
                                                        alt=""
                                                        className="w-4 h-4 object-contain shrink-0"
                                                        aria-hidden
                                                    />
                                                    <span>{service.numberOfWinesTasted} vins</span>
                                                </div>
                                                <div className="flex items-center gap-1.5">
                                                    <Clock className="w-4 h-4 shrink-0" style={{ color: BRAND_GREEN }} />
                                                    <span>{service.timeOfServiceInMinutes} minutes</span>
                                                </div>
                                                <div className="flex items-center gap-1.5">
                                                    <Users className="w-4 h-4 shrink-0" style={{ color: BRAND_GREEN }} />
                                                    <span>{service.numberOfPeople}</span>
                                                </div>
                                            </div>

                                            {serviceLangs.length > 0 && (
                                                <div className="flex items-center gap-3 mb-3 flex-wrap">
                                                    {serviceLangs.map((lang, idx) => (
                                                        <div
                                                            key={`${lang}-${idx}`}
                                                            className="flex items-center gap-1.5 text-xs text-gray-600"
                                                        >
                                                            <CircularLanguageFlag language={lang} size={22} />
                                                            <span>{formatLanguageLabel(lang)}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}

                                            {service.description && (
                                                <ExpandableText
                                                    text={service.description}
                                                    className="text-gray-700 text-sm leading-relaxed"
                                                    wrapperClassName="mb-4 flex-1"
                                                    buttonClassName="mt-1 inline-flex items-center gap-1 text-sm font-medium hover:opacity-80"
                                                    collapsedClassName="line-clamp-2"
                                                />
                                            )}

                                            <Button
                                                onClick={() =>
                                                    router.push(
                                                        domainProfile.slug
                                                            ? bookingPath(
                                                                domainProfile.slug,
                                                                getServiceSlug(service, domainProfile.services ?? []),
                                                                'booking',
                                                            )
                                                            : `/if/booking-widget/${domainProfile.userId}/${service._id}/booking?withLayout=true`,
                                                    )
                                                }
                                                className="w-full text-white hover:opacity-90 rounded-md h-11 font-semibold mt-auto"
                                                style={{ backgroundColor: BRAND_GREEN }}
                                            >
                                                Réserver
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                )}

                {/* Detail rows — only when populated */}
                {showDetailRows && (
                    <section className="mb-12 space-y-4">
                        {cepages.length > 0 && (
                            <div className="flex items-start gap-2.5 text-gray-900">
                                <Grape
                                    className="w-5 h-5 mt-0.5 shrink-0"
                                    style={{ color: BRAND_GREEN }}
                                    aria-hidden
                                />
                                <p>
                                    <span className="font-bold">Cépages :</span>
                                    <span className="text-gray-700"> {cepages.join(', ')}</span>
                                </p>
                            </div>
                        )}
                        {informationsPratiques.length > 0 && (
                            <div className="flex items-start gap-2.5 text-gray-900">
                                <Info
                                    className="w-5 h-5 mt-0.5 shrink-0"
                                    style={{ color: BRAND_GREEN }}
                                    aria-hidden
                                />
                                <p>
                                    <span className="font-bold">Informations pratiques :</span>
                                    <span className="text-gray-700"> {informationsPratiques.join(', ')}</span>
                                </p>
                            </div>
                        )}
                        {paymentMethods.length > 0 && (
                            <div className="flex items-start gap-2.5 text-gray-900">
                                <Euro
                                    className="w-5 h-5 mt-0.5 shrink-0"
                                    style={{ color: BRAND_GREEN }}
                                    aria-hidden
                                />
                                <p>
                                    <span className="font-bold">Moyens de paiement :</span>
                                    <span className="text-gray-700">
                                        {' '}
                                        {paymentMethods.map(formatPaymentMethod).join(', ')}
                                    </span>
                                </p>
                            </div>
                        )}
                    </section>
                )}

                {/* Localisation */}
                {location && (location.domainLatitude || location.domainLongitude || location.address) && (
                    <section className="mb-12">
                        <h2 className="text-2xl font-bold text-[#101828] mb-5">Localisation</h2>
                        {location.domainLatitude != null && location.domainLongitude != null && (
                            <div className="overflow-hidden rounded-xl border border-gray-100 shadow-sm relative z-0 mb-4">
                                <DomainMap
                                    key={`domain-map-${domainProfile._id}-${domainProfile.producer || 'unknown'}-${domainProfile.hasActiveSubscription ? 'sub' : 'plain'}`}
                                    latitude={location.domainLatitude}
                                    longitude={location.domainLongitude}
                                    domainName={domainProfile.domainName}
                                    address={location.address || undefined}
                                    city={location.city || undefined}
                                    codePostal={location.codePostal || undefined}
                                    domainImage={domainProfile.domainProfilePictureUrl || undefined}
                                    producer={domainProfile.producer}
                                    hasActiveSubscription={!!domainProfile.hasActiveSubscription}
                                />
                            </div>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {googleMapsUrl && (
                                <a
                                    href={googleMapsUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center justify-center h-12 rounded-md border-2 text-base font-semibold transition-colors hover:bg-[#3A7B59]/08"
                                    style={{ borderColor: BRAND_GREEN, color: BRAND_GREEN }}
                                >
                                    Ouvrir avec Google Maps
                                </a>
                            )}
                            {websiteUrl && (
                                <a
                                    href={websiteUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center justify-center h-12 rounded-md text-base font-semibold text-white transition-opacity hover:opacity-90"
                                    style={{ backgroundColor: BRAND_GREEN }}
                                >
                                    Visiter le site web
                                </a>
                            )}
                        </div>
                    </section>
                )}

                {/* Opening hours */}
                {openingHoursEntries.length > 0 && (
                    <section className="mb-8 flex flex-col items-center">
                        <h2 className="text-2xl font-bold text-[#101828] mb-5 text-center">
                            Horaires d&apos;ouverture
                        </h2>
                        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 w-full max-w-lg">
                            <div className="space-y-3 text-[15px] text-gray-700">
                                {openingHoursEntries.map(([day, dayHours]) => (
                                    <div key={day} className="flex justify-between gap-6">
                                        <span className="font-semibold text-gray-900 min-w-[5.5rem]">
                                            {DAY_FR[day] ?? day}
                                        </span>
                                        <span className="text-right text-gray-700">
                                            {Array.isArray(dayHours)
                                                ? dayHours.map(convertTimeRange).join(', ')
                                                : convertTimeRange(String(dayHours))}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>
                )}

                {/* Nearby tastings */}
                {nearbyDomains.length > 0 && (
                    <section className="mb-4 pt-4">
                        <h2 className="text-2xl font-bold text-[#101828] mb-8 text-center">
                            Autres dégustations aux alentours de {displayRegionName}
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {nearbyDomains.map((nearby) => {
                                const imageSrc =
                                    resolveImageUrl(nearby.domainProfilePictureUrl) ||
                                    resolveImageUrl(nearby.mainImage) ||
                                    '';
                                const profileHref = `/experience/${regionSlug}/${nearby.slug || nearby.domainId}`;
                                return (
                                    <div
                                        key={nearby.domainId || nearby.slug || nearby.domainName}
                                        className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden flex flex-col"
                                    >
                                        {imageSrc ? (
                                            <img
                                                src={imageSrc}
                                                alt={nearby.domainName}
                                                className="w-full h-44 object-cover"
                                            />
                                        ) : (
                                            <div className="w-full h-44 bg-gray-100" />
                                        )}
                                        <div className="p-4 flex flex-col flex-1">
                                            <div className="flex items-start justify-between gap-3 mb-2">
                                                <h3
                                                    className="text-base font-bold leading-snug"
                                                    style={{ color: BRAND_GREEN }}
                                                >
                                                    {nearby.domainName}
                                                </h3>
                                                <Button
                                                    asChild
                                                    size="sm"
                                                    className="shrink-0 text-white hover:opacity-90 rounded-md h-8 px-3 text-xs font-semibold"
                                                    style={{ backgroundColor: BRAND_GREEN }}
                                                >
                                                    <Link href={profileHref}>Voir le profil</Link>
                                                </Button>
                                            </div>
                                            <p className="text-xs text-gray-500 mb-1">
                                                {nearby.category || 'Dégustations'}
                                            </p>
                                            {typeof nearby.domainPrice === 'number' && (
                                                <p className="text-sm text-gray-900 mb-2">
                                                    € {nearby.domainPrice}
                                                </p>
                                            )}
                                            {nearby.domainDescription && (
                                                <ExpandableText
                                                    text={nearby.domainDescription}
                                                    className="text-gray-600 text-sm leading-relaxed"
                                                    wrapperClassName="mt-auto"
                                                    buttonClassName="mt-1 inline-flex items-center gap-1 text-sm font-medium hover:opacity-80 text-[#3A7B59]"
                                                    collapsedClassName="line-clamp-3"
                                                />
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                )}
            </div>
        </LandingPageLayout>
    );
}
