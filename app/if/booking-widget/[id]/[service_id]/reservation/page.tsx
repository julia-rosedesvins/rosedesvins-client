'use client';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Clock, Wine, Euro, Users, MapPin } from "lucide-react";
import Link from "next/link";
import { useState, useEffect } from "react";
import { WidgetProvider, useWidget } from "@/contexts/WidgetContext";
import { useBookingRoute, useResolvedBookingIds } from "@/contexts/BookingRouteContext";
import { useIsTranslatedToEnglish } from "@/app/if/google-translate/AutoGoogleTranslate";
import { useTranslatedText } from "@/app/if/google-translate/useTranslatedText";

function ReservationContent({ id, serviceId }: { id: string, serviceId: string }) {
    const { widgetData, loading, error, colorCode } = useWidget();
    const [showFullText, setShowFullText] = useState(false);
    const isEnglish = useIsTranslatedToEnglish();
    const { href: stepHref } = useBookingRoute(id, serviceId);
    const serviceName = useTranslatedText(widgetData?.service?.name);

    const fullText = useTranslatedText(widgetData?.service?.description) || "";
    const truncatedText = fullText.length > 200 ? fullText.substring(0, 200) + "..." : fullText;

    // Function to convert language to a display name in the current UI language
    const getLanguageInFrench = (language: string) => {
        const lang = language.toLowerCase();
        if (isEnglish) {
            if (lang === 'français' || lang === 'french') return 'French';
            if (lang === 'anglais' || lang === 'english') return 'English';
            if (lang === 'español' || lang === 'spanish') return 'Spanish';
            if (lang === 'deutsch' || lang === 'german') return 'German';
            if (lang === 'italien' || lang === 'italian') return 'Italian';
            if (lang === 'russe' || lang === 'russian') return 'Russian';
            return language;
        }
        if (lang === 'français' || lang === 'french') return 'Français';
        if (lang === 'anglais' || lang === 'english') return 'Anglais';
        if (lang === 'español' || lang === 'spanish') return 'Espagnol';
        if (lang === 'deutsch' || lang === 'german') return 'Allemand';
        if (lang === 'italien' || lang === 'italian') return 'Italien';
        if (lang === 'russe' || lang === 'russian') return 'Russe';
        return language; // Return original if no match
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-white flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 mx-auto mb-4" style={{ borderColor: colorCode }}></div>
                    <p className="text-lg">{isEnglish ? "Loading..." : "Chargement..."}</p>
                </div>
            </div>
        );
    }

    // Don't show error screen - continue with normal flow but calendar will be disabled

    return (
        <div className="min-h-screen bg-white">
            <div className="container mx-auto px-3 md:px-4 py-4 md:py-8 max-w-4xl">
                {/* Main Content Card */}
                <Card className="overflow-hidden shadow-none bg-card border-0">
                    {/* Hero Image */}
                    {widgetData?.domainProfile?.domainProfilePictureUrl && (
                        <div className="relative h-48 md:h-80 overflow-hidden">
                            <img
                                src={`${process.env.NEXT_PUBLIC_API_BASE_URL}${widgetData.domainProfile.domainProfilePictureUrl}`}
                                alt="Cave troglodyte avec dégustation de vins"
                                className="w-full h-full object-cover"
                                loading="eager"
                            />
                            {/* <div className="absolute inset-0 bg-black bg-opacity-20 z-10"></div> */}
                        </div>
                    )}

                    {/* Content */}
                    <div className="p-4 md:p-8">
                        <h2 className="text-xl md:text-3xl font-bold mb-3 md:mb-4" style={{ color: colorCode }}>
                            {serviceName || 'Visite libre & dégustation des cuvées Tradition'}
                        </h2>

                        <p className="text-muted-foreground text-base md:text-lg mb-4 md:mb-6 leading-relaxed">
                            {showFullText ? fullText : truncatedText}
                        </p>

                        {fullText.length > 150 && (
                            <div className="mb-4 md:mb-6">
                                <button
                                    onClick={() => setShowFullText(!showFullText)}
                                    className="hover:opacity-75 font-medium text-sm md:text-base"
                                    style={{ color: colorCode }}
                                >
                                    {showFullText ? (isEnglish ? "See less ▲" : "Voir moins ▲") : (isEnglish ? "Learn more ▼" : "En savoir plus ▼")}
                                </button>
                            </div>
                        )}

                        {/* Details Grid */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-6 md:mb-8">
                            <div className="flex items-center gap-2 text-muted-foreground min-w-0">
                                <Clock className="w-5 h-5 md:w-6 md:h-6 flex-shrink-0" style={{ color: colorCode }} />
                                <span className="font-medium text-xs md:text-base whitespace-nowrap overflow-hidden text-ellipsis">
                                    {widgetData?.service?.timeOfServiceInMinutes ?? 60} min
                                </span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground min-w-0">
                                <Wine className="w-5 h-5 md:w-6 md:h-6 flex-shrink-0" style={{ color: colorCode }} />
                                <span className="font-medium text-xs md:text-base whitespace-nowrap overflow-hidden text-ellipsis">
                                    {widgetData?.service?.numberOfWinesTasted ?? '-'} {isEnglish ? (widgetData?.service?.numberOfWinesTasted === 1 ? 'wine' : 'wines') : (widgetData?.service?.numberOfWinesTasted === 1 ? 'vin' : 'vins')}
                                </span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground min-w-0">
                                <Euro className="w-5 h-5 md:w-6 md:h-6 flex-shrink-0" style={{ color: colorCode }} />
                                <span className="font-medium text-xs md:text-base whitespace-nowrap overflow-hidden text-ellipsis">
                                    {widgetData?.service?.priceTiersEnabled
                                      ? `${isEnglish ? 'from' : 'à partir de'} ${widgetData?.service?.pricePerPerson ?? '-'} € / ${isEnglish ? "person" : "personne"}`
                                      : `${widgetData?.service?.pricePerPerson ?? '-'} € / ${isEnglish ? "person" : "personne"}`}
                                </span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground min-w-0">
                                <Users className="w-5 h-5 md:w-6 md:h-6 flex-shrink-0" style={{ color: colorCode }} />
                                <span className="font-medium text-xs md:text-base whitespace-nowrap overflow-hidden text-ellipsis">
                                    {widgetData?.service?.numberOfPeople ?? '2-10'} {isEnglish ? "people" : "personnes"}
                                </span>
                            </div>
                        </div>

                        {/* Languages */}
                        <div className="flex flex-wrap items-center justify-center gap-4 md:gap-8 mb-8 md:mb-10">
                            {widgetData?.service?.languagesOffered?.filter((language) => 
                                language.toLowerCase() !== 'autre' && language.toLowerCase() !== 'other'
                            ).map((language, index) => (
                                <div key={index} className="flex items-center gap-2 md:gap-3">
                                    {language.toLowerCase() === 'russe' || language.toLowerCase() === 'russian' ? (
                                        <span className="text-2xl md:text-4xl flex items-center justify-center w-8 h-8 md:w-12 md:h-12 rounded-sm overflow-hidden leading-none" style={{ background: 'linear-gradient(to bottom, #fff 33.3%, #0039a6 33.3%, #0039a6 66.6%, #d52b1e 66.6%)', fontSize: '0', minWidth: '2rem' }}>
                                            <span className="sr-only">{isEnglish ? "Russia" : "Russie"}</span>
                                        </span>
                                    ) : (
                                        <span className="text-2xl md:text-4xl">
                                            {language.toLowerCase() === 'français' || language.toLowerCase() === 'french' ? '🇫🇷' :
                                             language.toLowerCase() === 'anglais' || language.toLowerCase() === 'english' ? '🇬🇧' :
                                             language.toLowerCase() === 'español' || language.toLowerCase() === 'spanish' ? '🇪🇸' :
                                             language.toLowerCase() === 'deutsch' || language.toLowerCase() === 'german' ? '🇩🇪' :
                                             language.toLowerCase() === 'italien' || language.toLowerCase() === 'italian' ? '🇮🇹' : '🌐'}
                                        </span>
                                    )}
                                    <span className="text-muted-foreground text-base md:text-xl font-medium">{getLanguageInFrench(language)}</span>
                                </div>
                            )) || (
                                <>
                                    <div className="flex items-center gap-2 md:gap-3">
                                        <span className="text-2xl md:text-4xl">🇫🇷</span>
                                        <span className="text-muted-foreground text-base md:text-xl font-medium">{isEnglish ? "French" : "Français"}</span>
                                    </div>
                                    <div className="flex items-center gap-2 md:gap-3">
                                        <span className="text-2xl md:text-4xl">🇬🇧</span>
                                        <span className="text-muted-foreground text-base md:text-xl font-medium">{isEnglish ? "English" : "Anglais"}</span>
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Reserve Button */}
                        <div className="text-center">
                            <Link href={stepHref('booking')}>
                                <Button
                                    size="lg"
                                    className="notranslate hover:opacity-90 text-white px-8 md:px-12 py-3 text-base md:text-lg font-semibold rounded-md transition-colors w-full md:w-auto"
                                    style={{ backgroundColor: colorCode }}
                                    translate="no"
                                >
                                    {isEnglish ? "Book Now" : "Réserver"}
                                </Button>
                            </Link>
                        </div>
                    </div>
                </Card>
            </div>
        </div>
    );
}

export default function ReservationPage({ params }: { params?: Promise<{ id: string, service_id: string }> }) {
    const resolvedParams = useResolvedBookingIds(params);

    if (!resolvedParams) {
        return (
            <div className="min-h-screen bg-white flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#3A7E53] mx-auto mb-4"></div>
                    <p className="text-lg">Chargement...</p>
                </div>
            </div>
        );
    }

    const { id, service_id } = resolvedParams;

    return (
        <WidgetProvider userId={id} serviceId={service_id}>
            <ReservationContent id={id} serviceId={service_id} />
        </WidgetProvider>
    );
}
