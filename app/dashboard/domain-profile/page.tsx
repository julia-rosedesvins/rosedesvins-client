'use client'

import UserDashboardLayout from "@/components/userDashboard/UserDashboardLayout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Upload, Image, Camera, Plus, Edit, Trash2, Loader2, Code, CalendarIcon, X, ChevronDown } from "lucide-react";
import Link from "next/link";
import { AddServiceModal } from "@/components/AddServiceModal";
import { EditServiceModal } from "@/components/EditServiceModal";
import { PrestationScheduleConfig } from "@/components/PrestationScheduleConfig";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState, useEffect, useMemo } from "react";
import { userService, DomainProfile, DomainService } from "@/services/user.service";
import { paymentMethodsService } from "@/services/payment-methods.service";
import { useUser } from "@/contexts/UserContext";
import toast from "react-hot-toast";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { assertImageMinSide, getUploadErrorMessage } from "@/lib/image-upload";
import {
    CEPAGES_OPTIONS,
    COULEURS_OPTIONS,
    INFORMATIONS_PRATIQUES_OPTIONS,
    CLASSIFICATIONS_OPTIONS,
    CLASSIFICATION_LOGOS,
    COULEUR_DROP_IMAGES,
} from "@/lib/domain-profile-options";

// Safe date parsing helper - prevents crashes from invalid dates
const safeParseDate = (dateValue: any): Date | null => {
    try {
        if (!dateValue) return null;
        const date = new Date(dateValue);
        return isNaN(date.getTime()) ? null : date;
    } catch (error) {
        console.warn('Failed to parse date:', dateValue, error);
        return null;
    }
};

// Safe date string formatter - prevents crashes from invalid dates
const formatDateKey = (date: Date | null): string | null => {
    try {
        if (!date || !(date instanceof Date) || isNaN(date.getTime())) {
            return null;
        }
        return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
    } catch (error) {
        console.warn('Failed to format date:', date, error);
        return null;
    }
};

// Extended interface for enhanced booking features
interface EnhancedDomainService extends DomainService {
    id?: number;
    active?: boolean;
    periodActive?: boolean;
    stripeEnabled?: boolean;
    depositEnabled?: boolean;
    depositPercent?: number | null;
    selectedDates?: Date[];
    hasChanges?: boolean;
    originalBookingSettings?: {
        bookingRestrictionActive: boolean;
        bookingRestrictionTime: string;
        multipleBookings: boolean;
        bloqueCreneau: boolean;
        hasCustomAvailability: boolean;
        stripeEnabled: boolean;
        depositEnabled: boolean;
        depositPercent: number | null;
        dateAvailability: any[];
    };
}

export default function UserDomainProfile() {
    const { user } = useUser();
    // Plateforme subscriptions cannot embed the booking widget; missing type treated as outil
    const canEmbedWidget = user?.subscription?.subscriptionType !== 'plateforme';

    const resolveImageUrl = (url?: string | null): string => {
        if (!url) return '';
        if (url.startsWith('http://') || url.startsWith('https://')) return url;
        const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5001';
        return `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
    };

    const [isAddServiceModalOpen, setIsAddServiceModalOpen] = useState(false);
    const [selectedPrestation, setSelectedPrestation] = useState<string | null>(null);
    const [isEditServiceModalOpen, setIsEditServiceModalOpen] = useState(false);
    const [editingPrestation, setEditingPrestation] = useState<any>(null);
    const [domainProfile, setDomainProfile] = useState<DomainProfile | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    
    // New state variables for enhanced functionality
    const [lastClickedDate, setLastClickedDate] = useState<{ [key: string]: Date | null }>({});
    const [isShiftPressed, setIsShiftPressed] = useState(false);
    const [serviceSchedules, setServiceSchedules] = useState<{ [serviceId: string]: any }>({});
    const [savingServices, setSavingServices] = useState<{ [serviceId: string]: boolean }>({});
    const [isStripeConnected, setIsStripeConnected] = useState(false);
    const [showMoreDetails, setShowMoreDetails] = useState(false);

    // Form states
    const [formData, setFormData] = useState({
        domainName: '',
        domainDescription: '',
        domainType: '',
        domainTag: '',
        domainColor: '#3A7B59',
        cepages: [] as string[],
        couleurs: [] as string[],
        informationsPratiques: [] as string[],
        classifications: [] as string[],
    });
    const [domainProfilePicture, setDomainProfilePicture] = useState<File | null>(null);
    const [domainLogo, setDomainLogo] = useState<File | null>(null);
    const [profilePicturePreview, setProfilePicturePreview] = useState<string | null>(null);
    const [logoPreview, setLogoPreview] = useState<string | null>(null);
    const [services, setServices] = useState<EnhancedDomainService[]>([]);
    const [isReloadingServices, setIsReloadingServices] = useState(false);
    const [showAllDates, setShowAllDates] = useState<{ [prestationId: string]: boolean }>({});

    const hydrateServices = (servicesData: DomainService[] | any): EnhancedDomainService[] => {
        if (!Array.isArray(servicesData)) return [];

        return servicesData.map((service: DomainService) => {
            try {
                const availability = service.dateAvailability as any;

                const hasAvailability = Array.isArray(availability)
                    ? availability.length > 0
                    : availability && typeof availability === 'object'
                        ? Object.keys(availability).length > 0
                        : false;

                let selectedDates: Date[] = [];
                if (Array.isArray(availability)) {
                    selectedDates = availability
                        .map((a: any) => safeParseDate(a?.date))
                        .filter((date): date is Date => date !== null);
                } else if (availability && typeof availability === 'object') {
                    selectedDates = Object.keys(availability)
                        .map((d) => safeParseDate(d))
                        .filter((date): date is Date => date !== null);
                }

                const computedHasCustom = (service as any).hasCustomAvailability ?? hasAvailability;

                return {
                    ...service,
                    bookingRestrictionActive: true,
                    selectedDates,
                    hasCustomAvailability: computedHasCustom,
                    hasChanges: false,
                    depositEnabled: (service as any).depositEnabled ?? false,
                    depositPercent: (service as any).depositPercent ?? null,
                    bloqueCreneau: (service as any).bloqueCreneau !== false,
                    originalBookingSettings: {
                        bookingRestrictionActive: true,
                        bookingRestrictionTime: (service as any).bookingRestrictionTime ?? "last_minute",
                        multipleBookings: (service as any).multipleBookings ?? false,
                        bloqueCreneau: (service as any).bloqueCreneau !== false,
                        hasCustomAvailability: computedHasCustom,
                        stripeEnabled: (service as any).stripeEnabled ?? true,
                        depositEnabled: (service as any).depositEnabled ?? false,
                        depositPercent: (service as any).depositPercent ?? null,
                        dateAvailability: (service as any).dateAvailability ?? []
                    }
                } as EnhancedDomainService;
            } catch (serviceError) {
                console.error(`Error processing service "${(service as any)?.serviceName || 'Unknown'}":`, serviceError);
                return {
                    ...service,
                    selectedDates: [],
                    hasCustomAvailability: false,
                    hasChanges: false,
                    depositEnabled: false,
                    depositPercent: null,
                    bloqueCreneau: true,
                    originalBookingSettings: {
                        bookingRestrictionActive: true,
                        bookingRestrictionTime: "last_minute",
                        multipleBookings: false,
                        bloqueCreneau: true,
                        hasCustomAvailability: false,
                        stripeEnabled: true,
                        depositEnabled: false,
                        depositPercent: null,
                        dateAvailability: []
                    }
                } as EnhancedDomainService;
            }
        });
    };

    const reloadServices = async () => {
        try {
            setIsReloadingServices(true);
            const servicesResponse = await userService.getServices();
            setServices(hydrateServices(servicesResponse?.data));
        } catch (err) {
            console.error('Error reloading services:', err);
            toast.error('Échec du rechargement des prestations');
        } finally {
            setIsReloadingServices(false);
        }
    };

    // Load domain profile data on mount
    useEffect(() => {
        loadDomainProfile();
    }, []);

    // Keyboard event handler for Shift key detection
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Shift') setIsShiftPressed(true);
        };
        const handleKeyUp = (e: KeyboardEvent) => {
            if (e.key === 'Shift') setIsShiftPressed(false);
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, []);

    const loadDomainProfile = async () => {
        try {
            setIsLoading(true);
            setError(null);

            // Load domain profile data
            const profileResponse = await userService.getDomainProfile();
            if (profileResponse?.data) {
                setDomainProfile(profileResponse.data);
                
                // Safely access nested properties with fallbacks
                const userId = profileResponse.data.userId;

                setFormData({
                    domainName: userId?.domainName || '',
                    domainDescription: profileResponse.data.domainDescription || '',
                    domainType: profileResponse.data.domainType || '',
                    domainTag: profileResponse.data.domainTag || '',
                    domainColor: profileResponse.data.colorCode || '#3A7B59',
                    cepages: profileResponse.data.cepages || [],
                    couleurs: profileResponse.data.couleurs || [],
                    informationsPratiques: profileResponse.data.informationsPratiques || [],
                    classifications: profileResponse.data.classifications || [],
                });

                // Set existing image previews if available
                if (profileResponse.data.domainProfilePictureUrl) {
                    setProfilePicturePreview(resolveImageUrl(profileResponse.data.domainProfilePictureUrl));
                }
                if (profileResponse.data.domainLogoUrl) {
                    setLogoPreview(resolveImageUrl(profileResponse.data.domainLogoUrl));
                }
            }

            // Load services separately and initialize original settings
            const servicesResponse = await userService.getServices();
            setServices(hydrateServices(servicesResponse?.data));

            // Show Stripe/acompte settings when a Stripe account is linked (even if verification pending)
            try {
                const stripeStatus = await paymentMethodsService.getStripeStatus();
                setIsStripeConnected(!!(stripeStatus?.data?.stripeAccountId));
            } catch {
                setIsStripeConnected(false);
            }

        } catch (error: any) {
            console.error('Error loading domain profile:', error);
            const errorMessage = error?.message || error?.statusCode !== 404 ? 'Failed to load domain profile' : null;
            if (errorMessage) {
                setError(errorMessage);
                toast.error(errorMessage);
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleInputChange = (field: string, value: string) => {
        setFormData(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const toggleMultiSelect = (
        field: 'cepages' | 'couleurs' | 'informationsPratiques' | 'classifications',
        value: string,
    ) => {
        setFormData((prev) => {
            const current = prev[field] || [];
            const next = current.includes(value)
                ? current.filter((item) => item !== value)
                : [...current, value];
            return { ...prev, [field]: next };
        });
    };

    const handleFileChange = async (field: 'domainProfilePicture' | 'domainLogo', file: File | null) => {
        if (!file) {
            if (field === 'domainProfilePicture') {
                setDomainProfilePicture(null);
                setProfilePicturePreview(null);
            } else {
                setDomainLogo(null);
                setLogoPreview(null);
            }
            return;
        }

        // Validate file size - 800KB limit
        const maxSizeKB = 800;
        const maxSizeBytes = maxSizeKB * 1024;
        const fileSizeKB = Math.round(file.size / 1024);

        if (file.size > maxSizeBytes) {
            toast.error(
                `L'image est trop volumineuse (${fileSizeKB} Ko). \n` +
                `La taille maximale autorisée est de ${maxSizeKB} Ko. \n` +
                `Veuillez compresser votre image ou en choisir une plus légère.`,
                { duration: 6000 }
            );
            return;
        }

        // Validate file type
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif'];
        if (!allowedTypes.includes(file.type)) {
            toast.error('Format de fichier non supporté. Utilisez JPG, PNG, WebP, GIF ou HEIC.');
            return;
        }

        try {
            await assertImageMinSide(file);
        } catch (err: any) {
            toast.error(err?.message || 'Image trop petite');
            return;
        }

        if (field === 'domainProfilePicture') {
            setDomainProfilePicture(file);
            const reader = new FileReader();
            reader.onload = (e) => {
                setProfilePicturePreview(e.target?.result as string);
            };
            reader.onerror = () => {
                toast.error('Erreur lors de la lecture du fichier');
                setProfilePicturePreview(null);
            };
            reader.readAsDataURL(file);
            toast.success(`Nouvelle photo sélectionnée: ${file.name} (${fileSizeKB} Ko)`);
        } else {
            setDomainLogo(file);
            const reader = new FileReader();
            reader.onload = (e) => {
                setLogoPreview(e.target?.result as string);
            };
            reader.onerror = () => {
                toast.error('Erreur lors de la lecture du fichier');
                setLogoPreview(null);
            };
            reader.readAsDataURL(file);
            toast.success(`Nouveau logo sélectionné: ${file.name} (${fileSizeKB} Ko)`);
        }
    };

    const handleSubmit = async () => {
        try {
            setIsSaving(true);
            setError(null);

            const files = {
                ...(domainProfilePicture && { domainProfilePicture }),
                ...(domainLogo && { domainLogo })
            };

            const response = await userService.createOrUpdateDomainProfile(
                { ...formData },
                Object.keys(files).length > 0 ? files : undefined
            );

            if (response?.data?.domainProfile) {
                setDomainProfile(response.data.domainProfile);

                // Clear file inputs but keep previews updated with new URLs
                setDomainProfilePicture(null);
                setDomainLogo(null);

                // Update previews with new URLs if uploaded
                if (response.data.domainProfile.domainProfilePictureUrl) {
                    setProfilePicturePreview(resolveImageUrl(response.data.domainProfile.domainProfilePictureUrl));
                }
                if (response.data.domainProfile.domainLogoUrl) {
                    setLogoPreview(resolveImageUrl(response.data.domainProfile.domainLogoUrl));
                }

                // Clear HTML file inputs
                const profileInput = document.getElementById('photo-profil') as HTMLInputElement;
                const logoInput = document.getElementById('logo-domaine') as HTMLInputElement;
                if (profileInput) profileInput.value = '';
                if (logoInput) logoInput.value = '';

                // Show success message
                toast.success(response.message || 'Profil sauvegardé avec succès');
            }
        } catch (error: any) {
            console.error('Error saving domain profile:', error);
            const errorMessage = getUploadErrorMessage(error, 'Échec de la sauvegarde du profil du domaine');
            setError(errorMessage);
            toast.error(errorMessage);
        } finally {
            setIsSaving(false);
        }
    };

    // Track changes in booking settings
    const updateServiceBookingSettings = (serviceId: string, field: keyof EnhancedDomainService, value: any) => {
        // Skip change detection for selectedDates as it's not a booking setting
        if (field === 'selectedDates') {
            updateSelectedDates(serviceId, value);
            return;
        }

        setServices(prevServices => 
            prevServices.map(service => {
                if (service._id === serviceId) {
                    const originalSettings = service.originalBookingSettings || {
                        bookingRestrictionActive: true,
                        bookingRestrictionTime: service.bookingRestrictionTime ?? "last_minute",
                        multipleBookings: service.multipleBookings ?? false,
                        bloqueCreneau: service.bloqueCreneau !== false,
                        hasCustomAvailability: service.hasCustomAvailability ?? false,
                        stripeEnabled: service.stripeEnabled ?? true,
                        depositEnabled: service.depositEnabled ?? false,
                        depositPercent: service.depositPercent ?? null,
                        dateAvailability: service.dateAvailability ?? []
                    };

                    const updatedService = {
                        ...service,
                        [field]: value,
                        originalBookingSettings: originalSettings
                    };

                    // Check if any changes were made
                    const currentDateAvailability = updatedService.dateAvailability || {};
                    const originalDateAvailability = originalSettings.dateAvailability || {};
                    
                    const hasChanges = (
                        updatedService.bookingRestrictionActive !== originalSettings.bookingRestrictionActive ||
                        updatedService.bookingRestrictionTime !== originalSettings.bookingRestrictionTime ||
                        updatedService.multipleBookings !== originalSettings.multipleBookings ||
                        (updatedService.bloqueCreneau !== false) !== (originalSettings.bloqueCreneau !== false) ||
                        updatedService.hasCustomAvailability !== originalSettings.hasCustomAvailability ||
                        (updatedService.stripeEnabled ?? true) !== (originalSettings.stripeEnabled ?? true) ||
                        (updatedService.depositEnabled ?? false) !== (originalSettings.depositEnabled ?? false) ||
                        (updatedService.depositPercent ?? null) !== (originalSettings.depositPercent ?? null) ||
                        JSON.stringify(currentDateAvailability) !== JSON.stringify(originalDateAvailability)
                    );

                    updatedService.hasChanges = hasChanges;
                    return updatedService;
                }
                return service;
            })
        );
    };

    // Update selected dates without triggering change detection for booking settings
    const updateSelectedDates = (serviceId: string, selectedDates: Date[]) => {
        setServices(prevServices => 
            prevServices.map(service => {
                if (service._id === serviceId) {
                    return {
                        ...service,
                        selectedDates: selectedDates
                    };
                }
                return service;
            })
        );
    };

    // Save service booking settings
    const saveServiceBookingSettings = async (service: EnhancedDomainService) => {
        console.log('=== saveServiceBookingSettings ===');
        console.log('service._id:', service._id);
        console.log('service.hasChanges:', service.hasChanges);
        console.log('service.selectedDates count:', service.selectedDates?.length);
        console.log('service.selectedDates:', service.selectedDates?.map((d: Date) => d?.toISOString?.() ?? d));
        console.log('service.dateAvailability count:', Array.isArray(service.dateAvailability) ? service.dateAvailability.length : 'not array');
        console.log('serviceSchedules for this service:', serviceSchedules[service._id!]);
        if (!service.hasChanges || savingServices[service._id!]) {
            console.warn('Skipping save: hasChanges=', service.hasChanges, 'savingServices=', savingServices[service._id!]);
            return;
        }

        setSavingServices(prev => ({ ...prev, [service._id!]: true }));

        try {
            // Build dateAvailability using service.selectedDates as the MASTER LIST of dates.
            // This ensures newly added (or removed) dates are always reflected correctly.
            // Schedule configs come from: pending changes (serviceSchedules) → saved API data → defaults.
            let dateAvailability: any[] = [];
            if (service.selectedDates && service.selectedDates.length > 0) {
                const pendingSchedules: any[] = serviceSchedules[service._id!] || [];
                const savedSchedules: any[] = Array.isArray(service.dateAvailability) ? service.dateAvailability : [];

                // Build fast lookup maps: dateString → schedule config
                const pendingByDate = new Map<string, any>();
                pendingSchedules.forEach((item: any) => {
                    const key = item.date instanceof Date
                        ? `${item.date.getFullYear()}-${(item.date.getMonth() + 1).toString().padStart(2, '0')}-${item.date.getDate().toString().padStart(2, '0')}`
                        : item.date;
                    if (key) pendingByDate.set(key, item);
                });

                const savedByDate = new Map<string, any>();
                savedSchedules.forEach((item: any) => {
                    const key = item.date instanceof Date
                        ? `${item.date.getFullYear()}-${(item.date.getMonth() + 1).toString().padStart(2, '0')}-${item.date.getDate().toString().padStart(2, '0')}`
                        : item.date;
                    if (key) savedByDate.set(key, item);
                });

                // For every selected date, find its schedule config or use defaults
                dateAvailability = service.selectedDates.map((date: Date) => {
                    const dateKey = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
                    const config = pendingByDate.get(dateKey) || savedByDate.get(dateKey);
                    return {
                        date: dateKey,
                        enabled: config?.enabled ?? true,
                        morningEnabled: config?.morningEnabled ?? false,
                        morningFrom: config?.morningFrom ?? '09:00',
                        morningTo: config?.morningTo ?? '12:00',
                        afternoonEnabled: config?.afternoonEnabled ?? false,
                        afternoonFrom: config?.afternoonFrom ?? '14:00',
                        afternoonTo: config?.afternoonTo ?? '18:00',
                    };
                });
                console.log('Built dateAvailability:', dateAvailability.map(d => d.date));
            }

            const depositEnabled = service.depositEnabled ?? false;
            const depositPercent = depositEnabled
                ? Math.min(100, Math.max(10, Number(service.depositPercent) || 20))
                : null;

            const bookingSettings = {
                bookingRestrictionActive: true,
                bookingRestrictionTime: service.bookingRestrictionTime ?? "last_minute",
                multipleBookings: service.multipleBookings ?? false,
                bloqueCreneau: service.bloqueCreneau !== false,
                hasCustomAvailability: service.hasCustomAvailability ?? false,
                stripeEnabled: service.stripeEnabled ?? true,
                depositEnabled,
                depositPercent,
                dateAvailability
            };

            console.log('Sending booking settings to API:', JSON.stringify({ dateCount: dateAvailability.length, dates: dateAvailability.map(d => d.date) }));
            const apiResult = await userService.updateServiceBookingSettings(service._id!, bookingSettings);
            console.log('API response dateAvailability count:', apiResult?.data?.services?.find?.((s: any) => s._id?.toString() === service._id)?.dateAvailability?.length ?? 'N/A');
            
            // Clear pending schedule changes now that they're saved
            setServiceSchedules(prev => {
                const next = { ...prev };
                delete next[service._id!];
                return next;
            });

            // Update the original settings and clear changes flag
            setServices(prevServices =>
                prevServices.map(s => {
                    if (s._id === service._id) {
                        return {
                            ...s,
                            hasChanges: false,
                            dateAvailability: bookingSettings.dateAvailability,
                            depositEnabled: bookingSettings.depositEnabled,
                            depositPercent: bookingSettings.depositPercent,
                            originalBookingSettings: {
                                bookingRestrictionActive: true,
                                bookingRestrictionTime: s.bookingRestrictionTime ?? "last_minute",
                                multipleBookings: s.multipleBookings ?? false,
                                bloqueCreneau: s.bloqueCreneau !== false,
                                hasCustomAvailability: s.hasCustomAvailability ?? false,
                                stripeEnabled: s.stripeEnabled ?? true,
                                depositEnabled: bookingSettings.depositEnabled,
                                depositPercent: bookingSettings.depositPercent,
                                dateAvailability: bookingSettings.dateAvailability
                            }
                        };
                    }
                    return s;
                })
            );

            toast.success(`Paramètres de réservation sauvegardés pour ${service.serviceName}`);
        } catch (error) {
            console.error('Error saving booking settings:', error);
            toast.error(`Échec de la sauvegarde des paramètres pour ${service.serviceName}`);
        } finally {
            setSavingServices(prev => ({ ...prev, [service._id!]: false }));
        }
    };

    // Use useMemo to prevent unnecessary re-computation of prestations
    const prestations = useMemo(() => {
        return services.map((service, index) => {
            // Extract dates from dateAvailability if selectedDates is not set
            let selectedDates: Date[] = service.selectedDates || [];
            
            if ((!selectedDates || selectedDates.length === 0) && service.dateAvailability) {
                try {
                    if (Array.isArray(service.dateAvailability)) {
                        selectedDates = service.dateAvailability
                            .map((avail: any) => safeParseDate(avail?.date))
                            .filter((date): date is Date => date !== null);
                    } else if (service.dateAvailability && typeof service.dateAvailability === 'object') {
                        // Handle object format: convert keys to dates
                        selectedDates = Object.keys(service.dateAvailability)
                            .map(dateKey => safeParseDate(dateKey))
                            .filter((date): date is Date => date !== null);
                    }
                } catch (error) {
                    console.error('Error processing date availability for service:', service._id, error);
                    selectedDates = [];
                }
            }

            return {
                id: service._id,
                name: service.serviceName,
                description: service.serviceDescription,
                price: `${service.pricePerPerson}€`,
                duration: `${Math.floor(service.timeOfServiceInMinutes / 60)}h${service.timeOfServiceInMinutes % 60 > 0 ? (service.timeOfServiceInMinutes % 60) + 'min' : ''}`,
            active: service.visibleOnPlatform !== false,
            serviceBannerUrl: service.serviceBannerUrl,
            // New properties for enhanced functionality
            periodActive: service.hasCustomAvailability || selectedDates.length > 0,
            hasCustomAvailability: service.hasCustomAvailability || false,
            multipleBookings: service.multipleBookings || false,
            bloqueCreneau: service.bloqueCreneau !== false,
            bookingRestrictionActive: true,
            bookingRestrictionTime: service.bookingRestrictionTime || "last_minute",
            stripeEnabled: service.stripeEnabled ?? true,
            depositEnabled: service.depositEnabled ?? false,
            depositPercent: service.depositPercent ?? null,
            selectedDates: selectedDates
        };
    });
    }, [services]);

    const handleEditPrestation = (prestation: any) => {
        // Find the service by _id instead of using index
        const service = services.find(s => s._id === prestation.id);
        
        if (!service) {
            console.error('Service not found for id:', prestation.id);
            toast.error('Service introuvable');
            return;
        }

        // Map languages from service data to UI format
        const languagesState = {
            francais: false,
            anglais: false,
            allemand: false,
            espagnol: false,
            autre: false
        };

        let otherLanguage = "";

        if (service.languagesOffered) {
            service.languagesOffered.forEach((lang: string) => {
                switch (lang.toLowerCase()) {
                    case 'french':
                        languagesState.francais = true;
                        break;
                    case 'english':
                        languagesState.anglais = true;
                        break;
                    case 'german':
                        languagesState.allemand = true;
                        break;
                    case 'spanish':
                        languagesState.espagnol = true;
                        break;
                    default:
                        languagesState.autre = true;
                        otherLanguage = lang;
                        break;
                }
            });
        }

        // Create enhanced prestation object with all needed data
        const enhancedPrestation = {
            ...prestation,
            serviceId: service._id, // Use _id instead of index
            numberOfPeople: service.numberOfPeople,
            winesTasted: service.numberOfWinesTasted.toString(),
            category: service.category,
            languages: languagesState,
            otherLanguage: otherLanguage,
            pricePerChild: service.pricePerChild ?? 0,
            priceTiersEnabled: service.priceTiersEnabled === true,
            priceTiers: service.priceTiers || [],
            visibleOnPlatform: service.visibleOnPlatform !== false,
        };

        setEditingPrestation(enhancedPrestation);
        setIsEditServiceModalOpen(true);
    };

    const handleAddService = async (newService: any, serviceBanner?: File | null) => {
        try {
            // The modal already sends data in the correct format, so use it directly
            const service: DomainService = {
                _id: newService._id || '',
                serviceName: newService.serviceName || '',
                serviceDescription: newService.serviceDescription || '',
                numberOfPeople: newService.numberOfPeople || '1',
                pricePerPerson: newService.pricePerPerson || 0,
                pricePerChild: newService.pricePerChild ?? 0,
                priceTiersEnabled: newService.priceTiersEnabled === true,
                priceTiers: newService.priceTiers || [],
                timeOfServiceInMinutes: newService.timeOfServiceInMinutes || 60,
                numberOfWinesTasted: newService.numberOfWinesTasted || 0,
                languagesOffered: newService.languagesOffered || ['French'],
                category: newService.category || undefined,
                isActive: newService.isActive !== undefined ? newService.isActive : true,
                visibleOnPlatform:
                    newService.visibleOnPlatform !== undefined ? newService.visibleOnPlatform : true,
            };

            const response = await userService.addService(service, serviceBanner || undefined);

            await reloadServices();

            setIsAddServiceModalOpen(false);
            toast.success('Service ajouté avec succès !');
        } catch (error: any) {
            console.error('Error adding service:', error);
            toast.error(getUploadErrorMessage(error, 'Échec de l\'ajout du service'));
        }
    };

    const handleSavePrestation = async (updatedService: any, serviceBanner?: File | null) => {
        try {
            // Find the service by ID to get the correct index
            const serviceIndex = services.findIndex(s => s._id === updatedService.serviceId);
            
            if (serviceIndex === -1) {
                console.error('Service not found for id:', updatedService.serviceId);
                toast.error('Service introuvable');
                return;
            }
            
            const updateData = {
                serviceName: updatedService.serviceName || '',
                serviceDescription: updatedService.serviceDescription || '',
                numberOfPeople: updatedService.numberOfPeople || '1',
                pricePerPerson: updatedService.pricePerPerson || 0,
                pricePerChild: updatedService.pricePerChild ?? 0,
                priceTiersEnabled: updatedService.priceTiersEnabled === true,
                priceTiers: updatedService.priceTiers || [],
                timeOfServiceInMinutes: updatedService.timeOfServiceInMinutes || 60,
                numberOfWinesTasted: updatedService.numberOfWinesTasted || 0,
                languagesOffered: updatedService.languagesOffered || ['French'],
                category: updatedService.category !== undefined ? updatedService.category : undefined,
                isActive: updatedService.isActive !== undefined ? updatedService.isActive : true,
                visibleOnPlatform:
                    updatedService.visibleOnPlatform !== undefined
                        ? updatedService.visibleOnPlatform
                        : services[serviceIndex].visibleOnPlatform !== false,
            };

            console.log('Update service data with category:', updateData);

            await userService.updateService(serviceIndex, updateData, serviceBanner || undefined);

            await reloadServices();

            setIsEditServiceModalOpen(false);
            toast.success('Service mis à jour avec succès !');
        } catch (error: any) {
            console.error('Error updating service:', error);
            toast.error(getUploadErrorMessage(error, 'Échec de la mise à jour du service'));
        }
    };

    const handleToggleActive = async (prestationId: string) => {
        try {
            const serviceIndex = services.findIndex(s => s._id === prestationId);
            if (serviceIndex === -1) return;
            // Activer controls platform visibility; website/widget stay live via isActive
            await userService.toggleServicePlatformVisibility(serviceIndex);

            await reloadServices();
            toast.success('Statut du service mis à jour avec succès !');
        } catch (error: any) {
            console.error('Error toggling service status:', error);
            toast.error(error.message || 'Échec de la mise à jour du statut du service');
        }
    };

    const handleDeleteService = async (serviceIndex: number) => {
        try {
            await userService.deleteService(serviceIndex);

            await reloadServices();

            toast.success('Service supprimé avec succès !');
        } catch (error: any) {
            console.error('Error deleting service:', error);
            toast.error(error.message || 'Échec de la suppression du service');
        }
    };

    const handleCopyIframeCode = async (prestationId: string) => {
        try {
            if (!canEmbedWidget) {
                toast.error('Le code iframe n\'est pas disponible avec un abonnement Plateforme');
                return;
            }

            const service = services.find(s => s._id === prestationId);

            if (!service || !domainProfile?.userId?._id) {
                toast.error('Informations du service manquantes');
                return;
            }

            // Get the current hostname or use localhost as fallback
            const hostname = typeof window !== 'undefined' && window.location.hostname === 'localhost'
                ? 'http://localhost:3000'
                : typeof window !== 'undefined' 
                    ? `${window.location.protocol}//${window.location.host}`
                    : 'https://rosedesvins.co';

            const userId = domainProfile.userId._id;
            const serviceId = service._id; // Use service._id if available, otherwise fallback to index

            const iframeCode = `
            <div style="width: 100%; margin: 0 auto; position: relative; overflow: hidden; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
            <iframe src="${hostname}/if/booking-widget/${userId}/${serviceId}/reservation"
            style="width: 100%; height: 800px; border: none; display: block; background: white;"
            frameborder="0"
            scrolling="auto"
            allowfullscreen
            ></iframe>
            </div>
            `;

            await navigator.clipboard.writeText(iframeCode);
            toast.success('Code iframe copié dans le presse-papiers !');
        } catch (error) {
            console.error('Error copying iframe code:', error);
            toast.error('Erreur lors de la copie du code iframe');
        }
    };

    // New handlers for enhanced functionality
    const handleTogglePeriod = (prestationId: string) => {
        const service = services.find(s => s._id === prestationId);
        if (service) {
            updateServiceBookingSettings(prestationId, 'hasCustomAvailability', !service.hasCustomAvailability);
        }
    };

    const handleToggleMultipleBookings = (prestationId: string) => {
        const service = services.find(s => s._id === prestationId);
        if (service) {
            updateServiceBookingSettings(prestationId, 'multipleBookings', !service.multipleBookings);
        }
    };

    const handleToggleBloqueCreneau = (prestationId: string) => {
        const service = services.find(s => s._id === prestationId);
        if (service) {
            updateServiceBookingSettings(prestationId, 'bloqueCreneau', !(service.bloqueCreneau !== false));
        }
    };

    const handleToggleServiceStripe = (prestationId: string) => {
        const service = services.find(s => s._id === prestationId);
        if (service) {
            updateServiceBookingSettings(prestationId, 'stripeEnabled', !(service.stripeEnabled ?? true));
        }
    };

    const handleBookingRestrictionTimeChange = (prestationId: string, time: string) => {
        updateServiceBookingSettings(prestationId, 'bookingRestrictionTime', time);
    };

    const handleDateSelect = (prestationId: string, date: Date, e: React.MouseEvent) => {
        const service = services.find(s => s._id === prestationId);
        if (!service) return;

        const existingDates = service.selectedDates || [];
        let newDates: Date[];

        if (e.shiftKey && lastClickedDate[prestationId]) {
            // Range selection
            const startDate = lastClickedDate[prestationId]!;
            const endDate = date;
            const range: Date[] = [];
            for (let d = new Date(Math.min(startDate.getTime(), endDate.getTime()));
                d <= new Date(Math.max(startDate.getTime(), endDate.getTime()));
                d.setDate(d.getDate() + 1)) {
                range.push(new Date(d));
            }

            // Check if we're removing (if all dates in range are selected) or adding
            const isRemoving = existingDates.some((d: Date) =>
                range.some(rangeDate => rangeDate.toDateString() === d.toDateString())
            );

            if (isRemoving) {
                // Remove all dates in range
                newDates = existingDates.filter((d: Date) =>
                    !range.some(rangeDate => rangeDate.toDateString() === d.toDateString())
                );
            } else {
                // Add all dates in range that aren't already selected
                newDates = [...existingDates, ...range.filter(rangeDate =>
                    !existingDates.some((d: Date) => d.toDateString() === rangeDate.toDateString())
                )];
            }

            setServices(prevServices =>
                prevServices.map(s =>
                    s._id === prestationId
                        ? { ...s, selectedDates: newDates, hasChanges: true }
                        : s
                )
            );
        } else {
            // Single date selection
            const dateExists = existingDates.some((d: Date) => d.toDateString() === date.toDateString());
            newDates = dateExists
                ? existingDates.filter((d: Date) => d.toDateString() !== date.toDateString())
                : [...existingDates, date];

            setServices(prevServices =>
                prevServices.map(s =>
                    s._id === prestationId
                        ? { ...s, selectedDates: newDates, hasChanges: true }
                        : s
                )
            );
        }

        setLastClickedDate(prev => ({ ...prev, [prestationId]: date }));
    };

    const handleRemoveDate = (prestationId: string, dateToRemove: Date) => {
        const dateKeyToRemove = formatDateKey(dateToRemove);
        if (!dateKeyToRemove) {
            toast.error('Date invalide');
            return;
        }
        
        setServices(prevServices =>
            prevServices.map(service => {
                if (service._id === prestationId) {
                    // Remove from selectedDates
                    const newSelectedDates = service.selectedDates?.filter(
                        date => date.getTime() !== dateToRemove.getTime()
                    ) || [];

                    // Also clean up the schedule data for the removed date
                    let newDateAvailability = service.dateAvailability;
                    if (newDateAvailability && typeof newDateAvailability === 'object' && !Array.isArray(newDateAvailability)) {
                        // Remove the schedule entry for this date and convert to array format
                        const schedulesCopy = { ...(newDateAvailability as Record<string, any>) };
                        delete schedulesCopy[dateKeyToRemove];
                        // Convert object to array format
                        newDateAvailability = Object.entries(schedulesCopy).map(([date, config]) => {
                            const parsedDate = safeParseDate(date);
                            return {
                                date: parsedDate || new Date(),
                                enabled: Boolean(config.enabled),
                                morningEnabled: Boolean(config.morningEnabled),
                                morningFrom: String(config.morningFrom || ''),
                                morningTo: String(config.morningTo || ''),
                                afternoonEnabled: Boolean(config.afternoonEnabled),
                                afternoonFrom: String(config.afternoonFrom || ''),
                                afternoonTo: String(config.afternoonTo || '')
                            };
                        });
                    } else if (Array.isArray(newDateAvailability)) {
                        // Filter out the schedule entry for this date
                        newDateAvailability = newDateAvailability.filter((item: any) => {
                            const itemDate = item.date instanceof Date ? item.date : safeParseDate(item.date);
                            const itemDateString = formatDateKey(itemDate);
                            return itemDateString !== dateKeyToRemove;
                        });
                    }

                    return {
                        ...service,
                        selectedDates: newSelectedDates,
                        dateAvailability: newDateAvailability,
                        hasChanges: true // Mark as having changes so save button becomes active
                    };
                }
                return service;
            })
        );
        toast.success('Date retirée (cliquez sur "Enregistrer" pour confirmer)');
    };
    return (
        <UserDashboardLayout title="Profil Domaine">
            <div className="mx-auto space-y-4 lg:space-y-6">
                <div>
                    <h1 className="text-2xl lg:text-3xl font-bold text-foreground mb-2">Profil du domaine</h1>
                    <p className="text-sm lg:text-base text-muted-foreground">Gérez les informations liées à votre profil.</p>
                </div>

                {isLoading ? (
                    <div className="flex justify-center items-center py-12">
                        <Loader2 className="h-8 w-8 animate-spin" />
                        <span className="ml-2">Chargement du profil...</span>
                    </div>
                ) : (
                    <>
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg lg:text-xl">Informations générales</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {error && (
                                    <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded">
                                        {error}
                                    </div>
                                )}

                                <div>
                                    <Label htmlFor="nom-domaine" className="text-sm font-medium">Nom du domaine</Label>
                                    <Input
                                        id="nom-domaine"
                                        placeholder="Ex: Château de la Rose"
                                        value={formData.domainName}
                                        onChange={(e) => handleInputChange('domainName', e.target.value)}
                                        className="mt-1"
                                        disabled={isLoading}
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="description" className="text-sm font-medium">Description</Label>
                                    <Textarea
                                        id="description"
                                        placeholder="Décrivez votre domaine viticole..."
                                        value={formData.domainDescription}
                                        onChange={(e) => handleInputChange('domainDescription', e.target.value)}
                                        rows={4}
                                        className="mt-1"
                                        disabled={isLoading}
                                    />
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setShowMoreDetails((prev) => !prev)}
                                    className="flex items-center gap-2 text-sm font-medium text-[#3A7B59] hover:opacity-80 transition-opacity"
                                    aria-expanded={showMoreDetails}
                                >
                                    <ChevronDown
                                        className={`h-4 w-4 transition-transform ${showMoreDetails ? 'rotate-180' : ''}`}
                                    />
                                    voir plus de details
                                </button>

                                {showMoreDetails && (
                                    <div className="space-y-4 lg:space-y-6">
                                        <div>
                                            <Label className="text-sm font-medium">Cépages</Label>
                                            <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-y-auto border rounded-lg p-3">
                                                {CEPAGES_OPTIONS.map((option) => (
                                                    <label key={option} className="flex items-center gap-2 text-sm cursor-pointer">
                                                        <Checkbox
                                                            checked={formData.cepages.includes(option)}
                                                            onCheckedChange={() => toggleMultiSelect('cepages', option)}
                                                            disabled={isLoading}
                                                        />
                                                        <span>{option}</span>
                                                    </label>
                                                ))}
                                            </div>
                                        </div>

                                        <div>
                                            <Label className="text-sm font-medium">Couleur</Label>
                                            <div className="mt-2 flex flex-wrap gap-3">
                                                {COULEURS_OPTIONS.map((option) => (
                                                    <label key={option} className="flex items-center gap-2 text-sm cursor-pointer">
                                                        <Checkbox
                                                            checked={formData.couleurs.includes(option)}
                                                            onCheckedChange={() => toggleMultiSelect('couleurs', option)}
                                                            disabled={isLoading}
                                                        />
                                                        <img
                                                            src={COULEUR_DROP_IMAGES[option]}
                                                            alt={`${option} drop`}
                                                            className="h-7 w-7 object-contain"
                                                        />
                                                        <span>{option}</span>
                                                    </label>
                                                ))}
                                            </div>
                                        </div>

                                        <div>
                                            <Label className="text-sm font-medium">Informations pratiques</Label>
                                            <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 border rounded-lg p-3">
                                                {INFORMATIONS_PRATIQUES_OPTIONS.map((option) => (
                                                    <label key={option} className="flex items-center gap-2 text-sm cursor-pointer">
                                                        <Checkbox
                                                            checked={formData.informationsPratiques.includes(option)}
                                                            onCheckedChange={() => toggleMultiSelect('informationsPratiques', option)}
                                                            disabled={isLoading}
                                                        />
                                                        <span>{option}</span>
                                                    </label>
                                                ))}
                                            </div>
                                        </div>

                                        <div>
                                            <Label className="text-sm font-medium">Classification</Label>
                                            <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                {CLASSIFICATIONS_OPTIONS.map((option) => {
                                                    const logo = CLASSIFICATION_LOGOS[option];
                                                    return (
                                                        <label key={option} className="flex items-center gap-3 text-sm cursor-pointer border rounded-lg p-2">
                                                            <Checkbox
                                                                checked={formData.classifications.includes(option)}
                                                                onCheckedChange={() => toggleMultiSelect('classifications', option)}
                                                                disabled={isLoading}
                                                            />
                                                            <img
                                                                src={logo.src}
                                                                alt={logo.alt}
                                                                className="h-8 w-8 object-contain rounded-full bg-white"
                                                            />
                                                            <span>{option}</span>
                                                        </label>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        <div className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
                                            <p className="font-medium text-foreground mb-1">Horaires d&apos;ouverture</p>
                                            <p>
                                                Les horaires affichés sur votre page publique sont configurés dans{' '}
                                                <Link href="/dashboard/settings" className="text-primary underline underline-offset-2">
                                                    Paramètres → Disponibilités
                                                </Link>
                                                .
                                            </p>
                                        </div>

                                        <div className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
                                            <p className="font-medium text-foreground mb-1">Langues</p>
                                            <p>
                                                Les langues affichées sur votre page publique proviennent des langues proposées sur vos expériences.
                                            </p>
                                        </div>

                                        <div className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
                                            <p className="font-medium text-foreground mb-1">Moyens de paiement</p>
                                            <p>
                                                Les moyens de paiement affichés sur votre page publique sont configurés dans{' '}
                                                <Link href="/dashboard/settings" className="text-primary underline underline-offset-2">
                                                    Paramètres → Moyens de paiement
                                                </Link>
                                                .
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg lg:text-xl">Personnalisation du profil</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4 lg:space-y-6">
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
                                    {/* Photo de profil */}
                                    <div className="space-y-4">
                                        <Label htmlFor="photo-profil" className="text-sm font-medium">Photo de profil du domaine</Label>
                                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 lg:p-6 text-center hover:border-gray-400 transition-colors">
                                            {(profilePicturePreview || (domainProfile?.domainProfilePictureUrl && !domainProfilePicture)) ? (
                                                <div className="relative">
                                                    <img
                                                        src={profilePicturePreview || resolveImageUrl(domainProfile?.domainProfilePictureUrl)}
                                                        alt="Profile preview"
                                                        className="w-32 h-32 object-cover rounded-lg mx-auto mb-2"
                                                    />
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => {
                                                            // Trigger file input to select new image
                                                            const input = document.getElementById('photo-profil') as HTMLInputElement;
                                                            if (input) input.click();
                                                        }}
                                                        className="mt-2"
                                                    >
                                                        <Camera className="h-4 w-4 mr-2" />
                                                        Changer la photo
                                                    </Button>
                                                    <p className="text-xs text-gray-600 mt-2">
                                                        {domainProfilePicture ? (
                                                            <span className="text-orange-600 font-medium">
                                                                ⚠️ Nouveau: {domainProfilePicture.name} (non sauvegardé)
                                                            </span>
                                                        ) : 'Photo actuelle'}
                                                    </p>
                                                </div>
                                            ) : (
                                                <div className="flex flex-col items-center space-y-2">
                                                    <Camera className="h-10 w-10 lg:h-12 lg:w-12 text-gray-400" />
                                                    <div className="text-sm text-gray-600">
                                                        <label htmlFor="photo-profil" className="cursor-pointer hover:opacity-80" style={{ color: '#3A7B59' }}>
                                                            Cliquez pour uploader
                                                        </label>
                                                        <p className="text-xs mt-1">ou glissez-déposez votre image ici</p>
                                                    </div>
                                                    <p className="text-xs text-gray-500">PNG, JPG jusqu'à 800 Ko</p>
                                                </div>
                                            )}
                                            <input
                                                id="photo-profil"
                                                type="file"
                                                accept="image/*"
                                                className="hidden"
                                                onChange={(e) => {
                                                    const file = e.target.files?.[0] || null;
                                                    handleFileChange('domainProfilePicture', file);
                                                }}
                                                disabled={isLoading}
                                            />
                                        </div>
                                    </div>

                                    {/* Logo du domaine */}
                                    <div className="space-y-4">
                                        <Label htmlFor="logo-domaine" className="text-sm font-medium">Logo du domaine</Label>
                                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 lg:p-6 text-center hover:border-gray-400 transition-colors">
                                            {(logoPreview || (domainProfile?.domainLogoUrl && !domainLogo)) ? (
                                                <div className="relative">
                                                    <img
                                                        src={logoPreview || resolveImageUrl(domainProfile?.domainLogoUrl)}
                                                        alt="Logo preview"
                                                        className="w-32 h-32 object-cover rounded-lg mx-auto mb-2"
                                                    />
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => {
                                                            // Trigger file input to select new logo
                                                            const input = document.getElementById('logo-domaine') as HTMLInputElement;
                                                            if (input) input.click();
                                                        }}
                                                        className="mt-2"
                                                    >
                                                        <Image className="h-4 w-4 mr-2" />
                                                        Changer le logo
                                                    </Button>
                                                    <p className="text-xs text-gray-600 mt-2">
                                                        {domainLogo ? (
                                                            <span className="text-orange-600 font-medium">
                                                                ⚠️ Nouveau: {domainLogo.name} (non sauvegardé)
                                                            </span>
                                                        ) : 'Logo actuel'}
                                                    </p>
                                                </div>
                                            ) : (
                                                <div className="flex flex-col items-center space-y-2">
                                                    <Image className="h-10 w-10 lg:h-12 lg:w-12 text-gray-400" />
                                                    <div className="text-sm text-gray-600">
                                                        <label htmlFor="logo-domaine" className="cursor-pointer hover:opacity-80" style={{ color: '#3A7B59' }}>
                                                            Cliquez pour uploader
                                                        </label>
                                                        <p className="text-xs mt-1">ou glissez-déposez votre logo ici</p>
                                                    </div>
                                                    <p className="text-xs text-gray-500">PNG, JPG, SVG jusqu'à 800 Ko</p>
                                                </div>
                                            )}
                                            <input
                                                id="logo-domaine"
                                                type="file"
                                                accept="image/*"
                                                className="hidden"
                                                onChange={(e) => {
                                                    const file = e.target.files?.[0] || null;
                                                    handleFileChange('domainLogo', file);
                                                }}
                                                disabled={isLoading}
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Section Couleurs */}
                                <div className="border-t pt-4 lg:pt-6">
                                    <div className="space-y-4">
                                        <h3 className="text-base lg:text-lg font-semibold">Couleurs</h3>
                                        <div className="flex flex-col sm:flex-row sm:items-center space-y-4 sm:space-y-0 sm:space-x-4">
                                            {/* <div className="flex-shrink-0 mx-auto sm:mx-0">
                                        <div 
                                            className="w-16 h-16 lg:w-20 lg:h-20 rounded-full border-4 border-gray-200 relative overflow-hidden"
                                            style={{ backgroundColor: formData.domainColor }}
                                        >
                                            <div className="absolute inset-2 bg-white rounded-full border-2 border-gray-300 opacity-20"></div>
                                        </div>
                                    </div> */}
                                            <div className="flex-1 relative">
                                                <Label htmlFor="color-picker" className="text-sm font-medium">Code couleur</Label>
                                                <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-2 mt-1">
                                                    <div className="relative shrink-0 order-2 sm:order-1">
                                                        <input
                                                            type="color"
                                                            value={formData.domainColor}
                                                            onChange={(e) => handleInputChange('domainColor', e.target.value)}
                                                            className="w-10 h-10 border-0 rounded cursor-pointer absolute inset-0 opacity-0"
                                                            disabled={isLoading}
                                                            style={{
                                                                zIndex: 10
                                                            }}
                                                        />
                                                        <div
                                                            className="w-10 h-10 border border-gray-300 rounded cursor-pointer flex items-center justify-center shadow-sm hover:shadow-md transition-shadow"
                                                            style={{ backgroundColor: formData.domainColor }}
                                                            onClick={() => {
                                                                const colorInput = document.querySelector('input[type="color"]') as HTMLInputElement;
                                                                if (colorInput) {
                                                                    colorInput.click();
                                                                }
                                                            }}
                                                        >
                                                            <div className="w-6 h-6 rounded border border-white/20 bg-white/10"></div>
                                                        </div>
                                                    </div>
                                                    <Input
                                                        id="color-picker"
                                                        type="text"
                                                        value={formData.domainColor}
                                                        onChange={(e) => handleInputChange('domainColor', e.target.value)}
                                                        className="font-mono flex-1 order-1 sm:order-2"
                                                        placeholder="#3A7B59"
                                                        disabled={isLoading}
                                                    />
                                                </div>
                                                <p className="text-xs text-gray-500 mt-1">Cliquez sur le carré coloré ou tapez directement le code hexadécimal</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Section Prestations œnotouristiques */}
                                <div className="border-t pt-4 lg:pt-6">
                                    <div className="flex items-center justify-between mb-4">
                                        <h3 className="text-base lg:text-lg font-semibold">Mes expériences œnotouristiques</h3>
                                        {isReloadingServices && (
                                            <div className="flex items-center text-sm text-muted-foreground">
                                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                                Rechargement...
                                            </div>
                                        )}
                                    </div>
                                    <div className="grid gap-4 lg:gap-6 grid-cols-1">
                                        {/* Liste des prestations */}
                                        <div className="space-y-3">
                                            {prestations.map((prestation) => (
                                                <div key={prestation.id} className="border rounded-lg bg-white">
                                                    <div
                                                        className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 transition-colors hover:bg-gray-50"
                                                    >
                                                        <span className="text-gray-700 font-medium mb-3 sm:mb-0">{prestation.name}</span>
                                                        <div className="flex flex-wrap items-center gap-2 sm:gap-1">
                                                            {/* Save Button - Show when changes are detected */}
                                                            {services.find(s => s._id === prestation.id)?.hasChanges && (
                                                                <Button 
                                                                    size="sm" 
                                                                    className="text-white text-xs px-2 py-1 sm:px-3 sm:py-2"
                                                                    style={{ backgroundColor: '#3A7B59' }}
                                                                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#2d5f43'}
                                                                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#3A7B59'}
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        console.log('Save button clicked for prestation:', prestation.id, prestation.name);
                                                                        const service = services.find(s => s._id === prestation.id);
                                                                        console.log('Found service:', service?._id, service?.serviceName);
                                                                        if (service) {
                                                                            saveServiceBookingSettings(service);
                                                                        }
                                                                    }}
                                                                    disabled={savingServices[prestation.id]}
                                                                >
                                                                    {savingServices[prestation.id] ? (
                                                                        <Loader2 className="h-3 w-3 animate-spin" />
                                                                    ) : (
                                                                        <>
                                                                            <span className="sm:hidden">Enreg.</span>
                                                                            <span className="hidden sm:inline">Enregistrer</span>
                                                                        </>
                                                                    )}
                                                                </Button>
                                                            )}
                                                            <Button variant="ghost" size="sm" className="text-gray-600 hover:text-gray-800 text-xs px-2 py-1 sm:px-3 sm:py-2" onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleEditPrestation(prestation);
                                                            }}>
                                                                <Edit className="h-3 w-3 sm:mr-1" />
                                                                <span className="hidden sm:inline">Editer</span>
                                                            </Button>
                                                            {canEmbedWidget && (
                                                                <Button variant="ghost" size="sm" className="text-gray-600 hover:text-gray-800 text-xs px-2 py-1 sm:px-3 sm:py-2" onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleCopyIframeCode(prestation.id);
                                                                }}>
                                                                    <Code className="h-3 w-3 sm:mr-1" />
                                                                    <span className="hidden sm:inline">Code</span>
                                                                </Button>
                                                            )}
                                                            <div className="flex items-center space-x-1 sm:space-x-2" onClick={(e) => e.stopPropagation()} title="Visible sur Rose des Vins. Désactivé : reste disponible sur le site / widget.">
                                                                <Switch
                                                                    checked={prestation.active}
                                                                    onCheckedChange={() => handleToggleActive(prestation.id)}
                                                                />
                                                                <span className="text-xs text-gray-600 sm:text-sm">
                                                                    <span className="sm:hidden">Act.</span>
                                                                    <span className="hidden sm:inline">Activer</span>
                                                                </span>
                                                            </div>
                                                            <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-800 text-xs px-2 py-1 sm:px-3 sm:py-2" onClick={(e) => {
                                                                e.stopPropagation();
                                                                if (confirm('Are you sure you want to delete this service?')) {
                                                                    const serviceIndex = services.findIndex(s => s._id === prestation.id);
                                                                    if (serviceIndex !== -1) {
                                                                        handleDeleteService(serviceIndex);
                                                                    }
                                                                }
                                                            }}>
                                                                <Trash2 className="h-3 w-3 sm:mr-1" />
                                                                <span className="hidden sm:inline">Supprimer</span>
                                                            </Button>
                                                        </div>
                                                    </div>
                                                    
                                                    {/* NEW: Enhanced Settings Section */}
                                                    <div className="p-3 border-t border-gray-100" onClick={(e) => e.stopPropagation()}>
                                                        <div className="space-y-4 mb-3">
                                                            {/* Platform visibility */}
                                                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                                                <div>
                                                                    <span className="text-sm font-medium text-gray-700">Visible sur la plateforme</span>
                                                                    <p className="text-xs text-gray-500 mt-0.5">
                                                                        Désactivé : l&apos;expérience reste réservable sur votre site, mais n&apos;apparaît plus sur Rose des Vins.
                                                                    </p>
                                                                </div>
                                                                <div className="flex items-center space-x-2">
                                                                    <Switch
                                                                        checked={prestation.active}
                                                                        onCheckedChange={() => handleToggleActive(prestation.id)}
                                                                    />
                                                                    <span className="text-sm text-gray-600">
                                                                        {prestation.active ? 'Visible' : 'Masquée'}
                                                                    </span>
                                                                </div>
                                                            </div>

                                                            {/* Booking Restrictions */}
                                                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                                                <span className="text-sm font-medium text-gray-700">Restriction de réservation</span>
                                                                <Select
                                                                    value={prestation.bookingRestrictionTime}
                                                                    onValueChange={(value) => handleBookingRestrictionTimeChange(prestation.id, value)}
                                                                >
                                                                    <SelectTrigger className="w-45">
                                                                        <SelectValue placeholder="Sélectionner" />
                                                                    </SelectTrigger>
                                                                    <SelectContent>
                                                                        <SelectItem value="last_minute">Dernière minute</SelectItem>
                                                                        <SelectItem value="1h">1h</SelectItem>
                                                                        <SelectItem value="2h">2h</SelectItem>
                                                                        <SelectItem value="4h">4h</SelectItem>
                                                                        <SelectItem value="24h">24h</SelectItem>
                                                                        <SelectItem value="48h">48h</SelectItem>
                                                                        <SelectItem value="72h">72h</SelectItem>
                                                                        <SelectItem value="7d">7 jours</SelectItem>
                                                                        <SelectItem value="10d">10 jours</SelectItem>
                                                                    </SelectContent>
                                                                </Select>
                                                            </div>
                                                            
                                                            {/* Multiple Bookings */}
                                                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                                                <span className="text-sm font-medium text-gray-700">Réservations multiples par créneau</span>
                                                                <div className="flex items-center space-x-2">
                                                                    <Switch
                                                                        checked={prestation.multipleBookings}
                                                                        onCheckedChange={() => handleToggleMultipleBookings(prestation.id)}
                                                                    />
                                                                    <span className="text-sm text-gray-600">Activer</span>
                                                                </div>
                                                            </div>

                                                            {/* Bloqué créneau */}
                                                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                                                <span className="text-sm font-medium text-gray-700">Bloqué créneau</span>
                                                                <div className="flex items-center space-x-2">
                                                                    <Switch
                                                                        checked={prestation.bloqueCreneau !== false}
                                                                        onCheckedChange={() => handleToggleBloqueCreneau(prestation.id)}
                                                                    />
                                                                    <span className="text-sm text-gray-600">Activer</span>
                                                                </div>
                                                            </div>

                                                            {/* Stripe Payment Toggle (per-service) — only shown when Stripe is globally connected */}
                                                            {isStripeConnected && (
                                                                <div className="space-y-3">
                                                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                                                        <span className="text-sm font-medium text-gray-700">Paiement en ligne (Stripe)</span>
                                                                        <div className="flex items-center space-x-2">
                                                                            <Switch
                                                                                checked={prestation.stripeEnabled ?? true}
                                                                                onCheckedChange={() => handleToggleServiceStripe(prestation.id)}
                                                                            />
                                                                            <span className="text-sm text-gray-600">Activer</span>
                                                                        </div>
                                                                    </div>
                                                                    {(prestation.stripeEnabled ?? true) && (
                                                                        <div className="space-y-2 pl-0 sm:pl-1">
                                                                            <div className="flex items-center space-x-2">
                                                                                <Checkbox
                                                                                    id={`deposit-${prestation.id}`}
                                                                                    checked={!!prestation.depositEnabled}
                                                                                    onCheckedChange={(checked) => {
                                                                                        const enabled = checked === true;
                                                                                        setServices((prev) =>
                                                                                            prev.map((service) => {
                                                                                                if (service._id !== prestation.id) return service;
                                                                                                const originalSettings = service.originalBookingSettings || {
                                                                                                    bookingRestrictionActive: true,
                                                                                                    bookingRestrictionTime: service.bookingRestrictionTime ?? 'last_minute',
                                                                                                    multipleBookings: service.multipleBookings ?? false,
                                                                                                    bloqueCreneau: service.bloqueCreneau !== false,
                                                                                                    hasCustomAvailability: service.hasCustomAvailability ?? false,
                                                                                                    stripeEnabled: service.stripeEnabled ?? true,
                                                                                                    depositEnabled: service.depositEnabled ?? false,
                                                                                                    depositPercent: service.depositPercent ?? null,
                                                                                                    dateAvailability: service.dateAvailability ?? [],
                                                                                                };
                                                                                                const depositPercent = enabled
                                                                                                    ? (service.depositPercent ?? 20)
                                                                                                    : service.depositPercent ?? null;
                                                                                                const updated = {
                                                                                                    ...service,
                                                                                                    depositEnabled: enabled,
                                                                                                    depositPercent,
                                                                                                    originalBookingSettings: originalSettings,
                                                                                                };
                                                                                                updated.hasChanges =
                                                                                                    (updated.depositEnabled ?? false) !== (originalSettings.depositEnabled ?? false) ||
                                                                                                    (updated.depositPercent ?? null) !== (originalSettings.depositPercent ?? null) ||
                                                                                                    (updated.stripeEnabled ?? true) !== (originalSettings.stripeEnabled ?? true) ||
                                                                                                    updated.bookingRestrictionTime !== originalSettings.bookingRestrictionTime ||
                                                                                                    updated.multipleBookings !== originalSettings.multipleBookings ||
                                                                                                    (updated.bloqueCreneau !== false) !== (originalSettings.bloqueCreneau !== false) ||
                                                                                                    updated.hasCustomAvailability !== originalSettings.hasCustomAvailability ||
                                                                                                    JSON.stringify(updated.dateAvailability || {}) !== JSON.stringify(originalSettings.dateAvailability || {});
                                                                                                return updated;
                                                                                            }),
                                                                                        );
                                                                                    }}
                                                                                />
                                                                                <Label
                                                                                    htmlFor={`deposit-${prestation.id}`}
                                                                                    className="text-sm font-medium text-gray-700 cursor-pointer"
                                                                                >
                                                                                    Préciser un acompte
                                                                                </Label>
                                                                            </div>
                                                                            {prestation.depositEnabled && (
                                                                                <div className="flex items-center gap-2 max-w-xs">
                                                                                    <Input
                                                                                        type="number"
                                                                                        min={10}
                                                                                        max={100}
                                                                                        value={prestation.depositPercent ?? 20}
                                                                                        onChange={(e) => {
                                                                                            const raw = parseInt(e.target.value, 10);
                                                                                            const pct = Number.isNaN(raw)
                                                                                                ? 20
                                                                                                : Math.min(100, Math.max(10, raw));
                                                                                            updateServiceBookingSettings(
                                                                                                prestation.id,
                                                                                                'depositPercent',
                                                                                                pct,
                                                                                            );
                                                                                        }}
                                                                                        className="w-24 h-9"
                                                                                    />
                                                                                    <span className="text-sm text-gray-600">% du total (10–100)</span>
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            )}
                                                            
                                                            {/* Period Availability */}
                                                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                                                <span className="text-sm font-medium text-gray-700">Période de disponibilité</span>
                                                                <div className="flex items-center space-x-2">
                                                                    <Switch
                                                                        checked={services.find(s => s._id === prestation.id)?.hasCustomAvailability || false}
                                                                        onCheckedChange={() => handleTogglePeriod(prestation.id)}
                                                                    />
                                                                    <span className="text-sm text-gray-600">Activer</span>
                                                                </div>
                                                            </div>
                                                        </div>


                                                        
                                                        {/* NEW: Date Selection Section */}
                                                        {services.find(s => s._id === prestation.id)?.hasCustomAvailability && (
                                                            <div className="space-y-3">
                                                                <div className="space-y-2">
                                                                    <Label className="text-xs text-gray-600">
                                                                        Sélectionnez les dates disponibles
                                                                    </Label>
                                                                    <p className="text-xs text-muted-foreground">
                                                                        Cliquez pour sélectionner des dates individuelles. Maintenez Shift et cliquez pour sélectionner une plage.
                                                                    </p>
                                                                    <Popover>
                                                                        <PopoverTrigger asChild>
                                                                            <Button
                                                                                variant="outline"
                                                                                className={cn(
                                                                                    "w-full justify-start text-left font-normal",
                                                                                    !prestation.selectedDates.length && "text-muted-foreground"
                                                                                )}
                                                                            >
                                                                                <CalendarIcon className="mr-2 h-4 w-4" />
                                                                                {prestation.selectedDates.length > 0 
                                                                                    ? `${prestation.selectedDates.length} date${prestation.selectedDates.length > 1 ? 's' : ''} sélectionnée${prestation.selectedDates.length > 1 ? 's' : ''}`
                                                                                    : <span>Sélectionner des dates</span>
                                                                                }
                                                                            </Button>
                                                                        </PopoverTrigger>
                                                                        <PopoverContent className="w-auto p-0" align="start">
                                                                            <Calendar
                                                                                mode="multiple"
                                                                                selected={prestation.selectedDates}
                                                                                onSelect={(dates, selectedDay, activeModifiers, e) => {
                                                                                    // If Shift is pressed, we handle it in onDayClick to support range selection
                                                                                    if (e?.shiftKey) return;

                                                                                    const selectedDates = dates || [];
                                                                                    updateSelectedDates(prestation.id, selectedDates);
                                                                                }}
                                                                                onDayClick={(day, modifiers, e) => {
                                                                                    // Update last clicked date for range selection
                                                                                    if (!e.shiftKey) {
                                                                                        setLastClickedDate(prev => ({ ...prev, [prestation.id]: day }));
                                                                                    }
                                                                                    
                                                                                    // Handle range selection with Shift key
                                                                                    if (e.shiftKey && lastClickedDate[prestation.id]) {
                                                                                        const start = lastClickedDate[prestation.id]!;
                                                                                        const end = day;
                                                                                        
                                                                                        // Calculate range
                                                                                        const range: Date[] = [];
                                                                                        const startDate = new Date(Math.min(start.getTime(), end.getTime()));
                                                                                        const endDate = new Date(Math.max(start.getTime(), end.getTime()));
                                                                                        
                                                                                        const current = new Date(startDate);
                                                                                        current.setHours(0,0,0,0);
                                                                                        endDate.setHours(0,0,0,0);
                                                                                        
                                                                                        while (current <= endDate) {
                                                                                            range.push(new Date(current));
                                                                                            current.setDate(current.getDate() + 1);
                                                                                        }
                                                                                        
                                                                                        // Merge with existing selected dates
                                                                                        const existingDates = prestation.selectedDates || [];
                                                                                        const existingDateStrings = new Set(existingDates.map(d => d.toDateString()));
                                                                                        
                                                                                        const newDates = [...existingDates];
                                                                                        range.forEach(d => {
                                                                                            if (!existingDateStrings.has(d.toDateString())) {
                                                                                                newDates.push(d);
                                                                                            }
                                                                                        });
                                                                                        
                                                                                        // Wrap in setTimeout to avoid "removeChild" errors during event bubbling
                                                                                        setTimeout(() => {
                                                                                            updateSelectedDates(prestation.id, newDates);
                                                                                            setLastClickedDate(prev => ({ ...prev, [prestation.id]: day }));
                                                                                        }, 0);
                                                                                    }
                                                                                }}
                                                                                initialFocus
                                                                                className="pointer-events-auto"
                                                                            />
                                                                        </PopoverContent>
                                                                    </Popover>
                                                                </div>
                                                                {prestation.selectedDates.length > 0 && (
                                                                    <div className="flex flex-wrap gap-1 max-h-32 sm:max-h-20 overflow-y-auto">
                                                                        {prestation.selectedDates
                                                                            .sort((a, b) => a.getTime() - b.getTime())
                                                                            .slice(0, showAllDates[prestation.id] ? undefined : 10)
                                                                            .map((date, idx) => (
                                                                                <span 
                                                                                    key={idx} 
                                                                                    className="inline-flex items-center gap-1 text-xs bg-green-100 text-green-800 px-2 py-1 rounded group hover:bg-green-200 transition-colors"
                                                                                >
                                                                                    <span className="text-xs">
                                                                                        {format(date, "dd/MM", { locale: fr })}
                                                                                    </span>
                                                                                    <button
                                                                                        onClick={(e) => {
                                                                                            e.stopPropagation();
                                                                                            handleRemoveDate(prestation.id, date);
                                                                                        }}
                                                                                        className="hover:bg-green-300 rounded-full p-0.5 transition-colors"
                                                                                        aria-label="Supprimer cette date"
                                                                                    >
                                                                                        <X className="h-3 w-3" />
                                                                                    </button>
                                                                                </span>
                                                                            ))}
                                                                        {prestation.selectedDates.length > 10 && (
                                                                            <button
                                                                                onClick={() => setShowAllDates(prev => ({ ...prev, [prestation.id]: !prev[prestation.id] }))}
                                                                                className="text-xs text-[#3A7B59] font-medium px-2 py-1 rounded hover:bg-green-50 transition-colors underline-offset-2 hover:underline"
                                                                            >
                                                                                {showAllDates[prestation.id]
                                                                                    ? 'Voir moins ▲'
                                                                                    : `+${prestation.selectedDates.length - 10} autres ▼`}
                                                                            </button>
                                                                        )}
                                                                    </div>
                                                                )}
                                                                
                                                                {prestation.selectedDates.length > 0 && (
                                                                    <div className="border-t pt-4 mt-4">
                                                                        <PrestationScheduleConfig 
                                                                            selectedDates={prestation.selectedDates}
                                                                            existingAvailability={(() => {
                                                                                // Use originalBookingSettings.dateAvailability (last saved state),
                                                                                // NOT service.dateAvailability which gets mutated by onChange and
                                                                                // would cause a circular re-initialization loop.
                                                                                const service = services.find(s => s._id === prestation.id);
                                                                                const availability = service?.originalBookingSettings?.dateAvailability || [];

                                                                                if (Array.isArray(availability)) {
                                                                                    return availability.filter((item: any) => 
                                                                                        item && item.date && !isNaN(new Date(item.date).getTime())
                                                                                    );
                                                                                }
                                                                                if (availability && typeof availability === 'object') {
                                                                                    return Object.entries(availability)
                                                                                        .filter(([date]) => date && !isNaN(new Date(date).getTime()))
                                                                                        .map(([date, config]) => ({ 
                                                                                            date, 
                                                                                            ...(config && typeof config === 'object' ? config as any : {})
                                                                                        }));
                                                                                }
                                                                                return [];
                                                                            })()}
                                                                            onChange={(schedules) => {
                                                                                // Store pending schedule changes in serviceSchedules state,
                                                                                // NOT in services.dateAvailability — that would change existingAvailability
                                                                                // and trigger a re-initialization loop inside PrestationScheduleConfig.
                                                                                const scheduleArray = Object.entries(schedules).map(([dateKey, config]) => ({
                                                                                    date: dateKey,
                                                                                    enabled: config.enabled,
                                                                                    morningEnabled: config.morningEnabled,
                                                                                    morningFrom: config.morningFrom,
                                                                                    morningTo: config.morningTo,
                                                                                    afternoonEnabled: config.afternoonEnabled,
                                                                                    afternoonFrom: config.afternoonFrom,
                                                                                    afternoonTo: config.afternoonTo
                                                                                }));
                                                                                
                                                                                // Save pending changes to serviceSchedules
                                                                                setServiceSchedules(prev => ({ ...prev, [prestation.id]: scheduleArray }));

                                                                                // Mark service as having changes (without touching dateAvailability)
                                                                                const hasEnabledSchedules = Object.values(schedules).some((schedule: any) => 
                                                                                    schedule.enabled && (schedule.morningEnabled || schedule.afternoonEnabled)
                                                                                );
                                                                                setServices(prevServices =>
                                                                                    prevServices.map(s =>
                                                                                        s._id === prestation.id
                                                                                            ? { ...s, hasChanges: true, ...(hasEnabledSchedules ? { hasCustomAvailability: true } : {}) }
                                                                                            : s
                                                                                    )
                                                                                );
                                                                            }}
                                                                        />
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}

                                            {/* Bouton Ajouter */}
                                            <div className="flex justify-end mt-4">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => setIsAddServiceModalOpen(true)}
                                                    className="text-sm hover:bg-green-50"
                                                    style={{ color: '#3A7B59', borderColor: '#3A7B59' }}
                                                >
                                                    <Plus className="h-4 w-4 mr-2" />
                                                    <span className="hidden sm:inline">Ajouter une expérience</span>
                                                    <span className="sm:hidden">Ajouter</span>
                                                </Button>
                                            </div>
                                        </div>

                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <div className="flex justify-end">
                            <Button
                                className="w-full sm:w-auto px-6 lg:px-8 text-white hover:opacity-90"
                                style={{ backgroundColor: '#3A7B59' }}
                                onClick={handleSubmit}
                                disabled={isLoading || isSaving}
                            >
                                {isSaving ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Enregistrement...
                                    </>
                                ) : (
                                    'Enregistrer les modifications'
                                )}
                            </Button>
                        </div>
                    </>
                )}
            </div>

            <AddServiceModal
                isOpen={isAddServiceModalOpen}
                onClose={() => setIsAddServiceModalOpen(false)}
                onSave={handleAddService}
            />

            <EditServiceModal
                isOpen={isEditServiceModalOpen}
                onClose={() => setIsEditServiceModalOpen(false)}
                prestation={editingPrestation}
                onSave={handleSavePrestation}
            />
        </UserDashboardLayout>
    )
}