import type { ReactNode } from "react"
import { BarChart3, CalendarDays, Settings, Sparkles, Wind } from "lucide-react"
import type { RouteId } from "./routing/router"
import styles from "./AppShell.module.css"
 
const NAV_ITEMS: { id: RouteId; label: string; icon: typeof Sparkles }[] = [
    { id: "today", label: "Hoy", icon: Sparkles },
    { id: "history", label: "Historial", icon: CalendarDays },
    { id: "stats", label: "Resumen", icon: BarChart3 },
    { id: "breathe", label: "Respirar", icon: Wind },
    { id: "settings", label: "Ajustes", icon: Settings },
]
 
interface AppShellProps {
    route: RouteId
    onNavigate: (route: RouteId) => void
    title: string
    subtitle?: string
    headerAction?: ReactNode
    children: ReactNode
}
 
export function AppShell({ route, onNavigate, title, subtitle, headerAction, children }: AppShellProps) {
    return (
        <div className={styles.shell}>
            <a className="skip-link" href="#contenido">
                Saltar al contenido
            </a>
 
            <header className={styles.header}>
                <div className={styles.headerInner}>
                    <div className={styles.headerText}>
                        <h1 className={styles.title}>{title}</h1>
                        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
                    </div>
                    {headerAction}
                </div>
            </header>
 
            <main className={styles.main} id="contenido" tabIndex={-1}>
                {children}
            </main>
 
            <nav className={styles.nav} aria-label="Secciones de la aplicación">
                <ul className={styles.navInner}>
                    {NAV_ITEMS.map(item => {
                        const active = item.id === route
                        const Icon = item.icon
                        return (
                            <li key={item.id} style={{ flex: 1, display: "flex" }}>
                                <button
                                    type="button"
                                    className={[styles.navItem, active && styles.navItemActive]
                                        .filter(Boolean)
                                        .join(" ")}
                                    aria-current={active ? "page" : undefined}
                                    onClick={() => onNavigate(item.id)}
                                >
                                    <Icon size={22} aria-hidden="true" />
                                    <span className={styles.navLabel}>{item.label}</span>
                                </button>
                            </li>
                        )
                    })}
                </ul>
            </nav>
        </div>
    )
}