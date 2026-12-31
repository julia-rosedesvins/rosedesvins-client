"use client"

import { useState, useEffect, useCallback } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
    Users,
    UserCheck,
    UserX,
    Calendar,
    CalendarX,
    MessageSquare,
    Wine,
    CreditCard,
    Loader2,
    Clock,
    Phone,
    Mail,
} from "lucide-react"
import DashboardLayout from "@/components/admin/DashboardLayout"
import BookingsByMonthChart from "@/components/userDashboard/BookingsByMonthChart"
import { BookingSourceFilterProvider, useBookingSourceFilter } from "@/components/userDashboard/BookingSourceFilterContext"
import { BookingSourceFilterDropdown } from "@/components/userDashboard/BookingSourceFilterDropdown"
import { useAdmin } from '@/contexts/AdminContext'
import {
    adminService,
    AdminAnalyticsData,
    DashboardAnalytics,
    DashboardPeriod,
} from '@/services/admin.service'
import toast from 'react-hot-toast'

type UiPeriod = "cette-semaine" | "ce-mois" | "cette-annee"

const UI_TO_API_PERIOD: Record<UiPeriod, DashboardPeriod> = {
    "cette-semaine": "week",
    "ce-mois": "month",
    "cette-annee": "year",
}

const PERIOD_LABELS: Record<UiPeriod, { reservationsTitle: string; periodLabel: string }> = {
    "cette-semaine": {
        reservationsTitle: "Réservations cette semaine",
        periodLabel: "Cette semaine",
    },
    "ce-mois": {
        reservationsTitle: "Réservations ce mois",
        periodLabel: "Ce mois-ci",
    },
    "cette-annee": {
        reservationsTitle: "Réservations cette année",
        periodLabel: "Cette année",
    },
}

export default function AdminDashboard() {
    return (
        <BookingSourceFilterProvider>
            <AdminDashboardContent />
        </BookingSourceFilterProvider>
    )
}

function AdminDashboardContent() {
    const { admin, isLoading } = useAdmin()
    const [analyticsData, setAnalyticsData] = useState<AdminAnalyticsData | null>(null)
    const [loading, setLoading] = useState(true)
    const [selectedPeriod, setSelectedPeriod] = useState<UiPeriod>("cette-annee")
    const [bookingAnalytics, setBookingAnalytics] = useState<DashboardAnalytics | null>(null)
    const [bookingLoading, setBookingLoading] = useState(true)
    const { selectedSources } = useBookingSourceFilter()

    const fetchAnalytics = async () => {
        try {
            setLoading(true)
            const response = await adminService.getAdminAnalytics()
            if (response.success) {
                setAnalyticsData(response.data)
            } else {
                toast.error('Erreur lors du chargement des données analytiques')
            }
        } catch (error: unknown) {
            console.error('Error fetching admin analytics:', error)
            toast.error('Erreur lors du chargement des données analytiques')
        } finally {
            setLoading(false)
        }
    }

    const loadBookingAnalytics = useCallback(async (uiPeriod: UiPeriod, bookingSources: string[]) => {
        const apiPeriod = UI_TO_API_PERIOD[uiPeriod]
        try {
            setBookingLoading(true)
            const response = await adminService.getAdminBookingAnalytics(apiPeriod, bookingSources)
            setBookingAnalytics(response.data)
        } catch (error: unknown) {
            console.error('Error loading platform booking analytics:', error)
            toast.error('Erreur lors du chargement des statistiques de réservations')
        } finally {
            setBookingLoading(false)
        }
    }, [])

    useEffect(() => {
        if (admin) {
            fetchAnalytics()
        }
    }, [admin])

    useEffect(() => {
        if (admin) {
            loadBookingAnalytics(selectedPeriod, selectedSources)
        }
    }, [admin, selectedPeriod, selectedSources, loadBookingAnalytics])

    const formatParticipants = (adults: number, children: number) => {
        const total = adults + children
        if (children > 0) {
            return `${total} personnes (${adults} adultes, ${children} enfants)`
        }
        return `${adults} personnes (adultes)`
    }

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="w-8 h-8 border-2 border-[#3A7B59] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-gray-600">Chargement...</p>
                </div>
            </div>
        )
    }

    if (!admin) {
        return null
    }

    const dashboardCards = [
        {
            title: "Utilisateurs Actifs",
            value: analyticsData?.totalActiveUsers?.toString() || "0",
            icon: UserCheck,
            description: "Utilisateurs approuvés",
            color: "text-green-600",
            bgColor: "bg-green-50",
        },
        {
            title: "Utilisateurs en Attente",
            value: analyticsData?.totalPendingUsers?.toString() || "0",
            icon: Users,
            description: "En attente d'approbation",
            color: "text-yellow-600",
            bgColor: "bg-yellow-50",
        },
        {
            title: "Utilisateurs Rejetés",
            value: analyticsData?.totalRejectedUsers?.toString() || "0",
            icon: UserX,
            description: "Demandes rejetées",
            color: "text-red-600",
            bgColor: "bg-red-50",
        },
        {
            title: "Abonnements Plateforme",
            value: analyticsData?.totalActivePlateformeSubscriptions?.toString() || "0",
            icon: Calendar,
            description: "Abonnements Plateforme en cours",
            color: "text-blue-600",
            bgColor: "bg-blue-50",
        },
        {
            title: "Abonnements Outil",
            value: analyticsData?.totalActiveOutilSubscriptions?.toString() || "0",
            icon: Calendar,
            description: "Abonnements Outil en cours",
            color: "text-[#3A7B59]",
            bgColor: "bg-green-50",
        },
        {
            title: "Plateforme expirés",
            value: analyticsData?.totalExpiredPlateformeSubscriptions?.toString() || "0",
            icon: CalendarX,
            description: "Abonnements Plateforme expirés",
            color: "text-orange-600",
            bgColor: "bg-orange-50",
        },
        {
            title: "Outil expirés",
            value: analyticsData?.totalExpiredOutilSubscriptions?.toString() || "0",
            icon: CalendarX,
            description: "Abonnements Outil expirés",
            color: "text-orange-600",
            bgColor: "bg-orange-50",
        },
        {
            title: "Tickets de Support",
            value: analyticsData?.totalOpenSupportTickets?.toString() || "0",
            icon: MessageSquare,
            description: "Tickets ouverts",
            color: "text-purple-600",
            bgColor: "bg-purple-50",
        },
    ]

    const periodLabels = PERIOD_LABELS[selectedPeriod]
    const reservationsCount =
        bookingAnalytics?.reservations ?? bookingAnalytics?.reservationsThisMonth ?? 0

    return (
        <DashboardLayout title="Tableau de bord">
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-foreground mb-2">
                    Bienvenue {admin.firstName} {admin.lastName}
                </h1>
                <p className="text-muted-foreground">Aperçu des statistiques administratives</p>
            </div>

            {loading ? (
                <div className="flex items-center justify-center py-12">
                    <div className="w-8 h-8 border-2 border-[#3A7B59] border-t-transparent rounded-full animate-spin"></div>
                    <span className="ml-3 text-gray-600">Chargement des données...</span>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
                    {dashboardCards.map((card, index) => (
                        <Card key={index} className="hover:shadow-md transition-shadow duration-200">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium text-card-foreground">{card.title}</CardTitle>
                                <div className={`p-2 rounded-full ${card.bgColor}`}>
                                    <card.icon className={`h-4 w-4 ${card.color}`} />
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-primary mb-1">{card.value}</div>
                                <p className="text-xs text-muted-foreground">{card.description}</p>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}

            {/* Platform-wide booking overview */}
            <div className="mb-6 lg:mb-8">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div>
                        <h2 className="text-xl lg:text-2xl font-bold text-[#101828] mb-1">
                            Réservations plateforme
                        </h2>
                        <p className="text-sm lg:text-base text-muted-foreground">
                            Vue d&apos;ensemble de toutes les réservations clients.
                        </p>
                    </div>

                    <div className="flex flex-row flex-wrap items-center gap-2">
                        <span className="text-sm text-gray-600 shrink-0">Période :</span>
                        <Select
                            value={selectedPeriod}
                            onValueChange={(value) => setSelectedPeriod(value as UiPeriod)}
                        >
                            <SelectTrigger className="w-40 h-9 bg-white">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="cette-semaine">Cette semaine</SelectItem>
                                <SelectItem value="ce-mois">Ce mois</SelectItem>
                                <SelectItem value="cette-annee">Cette année</SelectItem>
                            </SelectContent>
                        </Select>
                        <BookingSourceFilterDropdown />
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 mb-6 lg:mb-8">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs sm:text-sm font-medium">
                            {periodLabels.reservationsTitle}
                        </CardTitle>
                        <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-xl sm:text-2xl font-bold">
                            {bookingLoading ? (
                                <Loader2 className="h-6 w-6 animate-spin" />
                            ) : (
                                reservationsCount.toString()
                            )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{periodLabels.periodLabel}</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs sm:text-sm font-medium">Nombre de visiteurs</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground shrink-0" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-xl sm:text-2xl font-bold">
                            {bookingLoading ? (
                                <Loader2 className="h-6 w-6 animate-spin" />
                            ) : (
                                bookingAnalytics?.visitors?.toString() || "0"
                            )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{periodLabels.periodLabel}</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs sm:text-sm font-medium">Taux de conversion</CardTitle>
                        <Wine className="h-4 w-4 text-muted-foreground shrink-0" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-xl sm:text-2xl font-bold">
                            {bookingLoading ? (
                                <Loader2 className="h-6 w-6 animate-spin" />
                            ) : (
                                `${bookingAnalytics?.conversionRate?.toFixed(1) || '0'}%`
                            )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">Visiteurs → Réservations</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs sm:text-sm font-medium">Chiffre d&apos;affaires</CardTitle>
                        <CreditCard className="h-4 w-4 text-muted-foreground shrink-0" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-xl sm:text-2xl font-bold">
                            {bookingLoading ? (
                                <Loader2 className="h-6 w-6 animate-spin" />
                            ) : bookingAnalytics ? (
                                `${bookingAnalytics.turnover.toFixed(2)}€`
                            ) : (
                                "0€"
                            )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{periodLabels.periodLabel}</p>
                    </CardContent>
                </Card>
            </div>

            <BookingsByMonthChart
                data={bookingAnalytics?.bookingChart ?? bookingAnalytics?.bookingsByMonth ?? []}
                period={UI_TO_API_PERIOD[selectedPeriod]}
                isLoading={bookingLoading}
            />

            <div className="mt-6 lg:mt-8">
                <Card className="w-full overflow-hidden">
                    <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b bg-[#318160]/[0.04]">
                        <div className="flex items-start gap-3">
                            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#318160]/10 text-[#318160]">
                                <Calendar className="h-5 w-5" />
                            </div>
                            <div>
                                <CardTitle className="text-lg lg:text-xl">Prochaines réservations</CardTitle>
                                <CardDescription className="text-sm">
                                    Toutes les prochaines réservations plateforme
                                    {!bookingLoading && bookingAnalytics?.nextReservations?.length
                                        ? ` · ${bookingAnalytics.nextReservations.length} à venir`
                                        : ''}
                                </CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        {bookingLoading ? (
                            <div className="flex items-center justify-center py-12">
                                <Loader2 className="h-6 w-6 animate-spin text-[#318160]" />
                            </div>
                        ) : bookingAnalytics?.nextReservations &&
                          bookingAnalytics.nextReservations.length > 0 ? (
                            <ul className="divide-y divide-gray-100">
                                {bookingAnalytics.nextReservations.map((reservation, index) => (
                                    <li
                                        key={`${reservation.bookingDate}-${reservation.bookingTime}-${index}`}
                                        className="flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-gray-50/80 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6"
                                    >
                                        <div className="flex min-w-0 flex-1 items-start gap-3">
                                            <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg bg-[#318160] text-white">
                                                <span className="text-[10px] font-medium uppercase leading-none opacity-90">
                                                    {new Date(reservation.bookingDate).toLocaleDateString('fr-FR', {
                                                        month: 'short',
                                                    })}
                                                </span>
                                                <span className="text-lg font-bold leading-none">
                                                    {new Date(reservation.bookingDate).getDate()}
                                                </span>
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate font-semibold text-gray-900">
                                                    {reservation.eventName}
                                                </p>
                                                {reservation.domainName && (
                                                    <p className="mt-0.5 truncate text-sm font-medium text-[#3A7B59]">
                                                        {reservation.domainName}
                                                    </p>
                                                )}
                                                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground sm:text-sm">
                                                    <span className="inline-flex items-center gap-1">
                                                        <Users className="h-3.5 w-3.5" />
                                                        {formatParticipants(
                                                            reservation.participantsAdults,
                                                            reservation.participantsEnfants,
                                                        )}
                                                    </span>
                                                    <span className="inline-flex items-center gap-1 truncate">
                                                        <Mail className="h-3.5 w-3.5 shrink-0" />
                                                        {reservation.customerEmail}
                                                    </span>
                                                    {reservation.phoneNo && (
                                                        <span className="inline-flex items-center gap-1">
                                                            <Phone className="h-3.5 w-3.5" />
                                                            {reservation.phoneNo}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
                                            <Badge className="bg-[#318160]/10 text-[#318160] hover:bg-[#318160]/15 border-0">
                                                <Clock className="mr-1 h-3 w-3" />
                                                {reservation.bookingTime}
                                            </Badge>
                                            <span className="text-xs text-muted-foreground sm:text-right">
                                                {new Date(reservation.bookingDate).toLocaleDateString('fr-FR', {
                                                    weekday: 'long',
                                                    day: 'numeric',
                                                    month: 'long',
                                                })}
                                            </span>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <div className="flex flex-col items-center justify-center px-4 py-12 text-center text-muted-foreground">
                                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100">
                                    <Calendar className="h-7 w-7 opacity-50" />
                                </div>
                                <p className="font-medium text-gray-700">Aucune réservation à venir</p>
                                <p className="mt-1 max-w-sm text-sm">
                                    Les prochaines réservations de tous les domaines apparaîtront ici.
                                </p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </DashboardLayout>
    )
}
