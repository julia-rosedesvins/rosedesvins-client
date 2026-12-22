import { Button } from "@/components/ui/button"
import { LogOut, Home, Calendar, Users, Wine, BarChart3, Settings, CreditCard, MessageSquare, MapPin, GlassWater, Tag, Award } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAdmin } from "@/contexts/AdminContext"
import { useEffect, useState } from "react"
import { adminService } from "@/services/admin.service"

interface SidebarItem {
  icon: any
  label: string
  active?: boolean
  href?: string
}

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
  currentPath?: string
}

const sidebarItems: SidebarItem[] = [
  { icon: Home, label: "Tableau de bord", href: "/admin/dashboard" },
  { icon: MapPin, label: "Régions", href: "/admin/regions" },
  { icon: GlassWater, label: "Expériences Scrapées", href: "/admin/scraped-experiences" },
  { icon: Tag, label: "Catégories d'Expériences", href: "/admin/experience-categories" },
  { icon: Award, label: "Vigneron du mois", href: "/admin/vigneron-du-mois" },
  // { icon: Calendar, label: "Réservations", href: "/admin/reservations" },
  { icon: Users, label: "Clients", href: "/admin/clients" },
  { icon: MessageSquare, label: "Support", href: "/admin/support-tickets" },
  { icon: CreditCard, label: "Abonnements", href: "/admin/subscriptions" },
  // { icon: Wine, label: "Dégustations", href: "/admin/degustations" },
  // { icon: BarChart3, label: "Statistiques", href: "/admin/statistiques" },
  { icon: Settings, label: "Paramètres", href: "/admin/settings" },
]

export default function DashboardSidebar({ isOpen, onClose, currentPath = "/admin/dashboard" }: SidebarProps) {
  const router = useRouter();
  const { logout } = useAdmin();
  const [unreadSupportCount, setUnreadSupportCount] = useState(0);

  useEffect(() => {
    const fetchUnread = async () => {
      const count = await adminService.getUnreadSupportCount();
      setUnreadSupportCount(count);
    };
    fetchUnread();
    // Refresh every 60 seconds
    const interval = setInterval(fetchUnread, 60_000);
    return () => clearInterval(interval);
  }, []);

  const handleNavigation = (href: string) => {
    router.push(href);
    onClose();
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };
  return (
    <>
      {/* Sidebar */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-64 border-r border-gray-200 transform ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0 shadow-lg`}
        style={{ backgroundColor: "#3A7B59" }}
      >
        <Link href="/" className="flex items-center px-6 py-4 border-b border-white/20 hover:bg-white/5 transition-colors duration-200">
          <img
            src="/assets/logo.png"
            alt="Rose des Vins Logo"
            className="h-10 w-auto mr-3"
          />
          <div>
            <h1 className="text-lg font-bold text-white">Rose des Vins</h1>
            <p className="text-xs text-white/80">Administration</p>
          </div>
        </Link>

        <nav className="mt-6">
          <div className="px-3 space-y-1">
            {sidebarItems.map((item, index) => {
              const isActive = currentPath === item.href;
              const isSupport = item.href === "/admin/support-tickets";
              return (
                <Button
                  key={index}
                  variant="ghost"
                  className={`w-full justify-start text-left px-4 py-3 transition-colors duration-200 ${
                    isActive
                      ? "bg-white text-gray-900 hover:bg-white/90"
                      : "text-white/80 hover:bg-white/10 hover:text-white"
                  }`}
                  onClick={() => handleNavigation(item.href!)}
                >
                  <item.icon className="mr-3 h-5 w-5 flex-shrink-0" />
                  <span className="font-medium flex-1">{item.label}</span>
                  {isSupport && unreadSupportCount > 0 && (
                    <span className="ml-auto flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-xs font-bold bg-red-500 text-white">
                      {unreadSupportCount > 99 ? '99+' : unreadSupportCount}
                    </span>
                  )}
                </Button>
              )
            })}
          </div>
        </nav>

        <div className="absolute bottom-6 left-3 right-3">
          <Button
            variant="ghost"
            className="w-full justify-start px-4 py-3 text-white/80 hover:bg-red-500/20 hover:text-white transition-colors duration-200"
            onClick={handleLogout}
          >
            <LogOut className="mr-3 h-5 w-5" />
            <span className="font-medium">Déconnexion</span>
          </Button>
        </div>
      </div>

      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden" 
          onClick={onClose} 
        />
      )}
    </>
  )
}
