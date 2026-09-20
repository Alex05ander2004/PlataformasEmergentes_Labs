import type { ComponentType, ReactNode } from "react"
import { AlertTriangle, Info, ShieldAlert } from "lucide-react"
import styles from "./Feedback.module.css"

/* ── Control segmentado ────────────────────────────────────────────────── */

interface SegmentedProps<T extends string> {
    /** Nombre del grupo para lectores de pantalla. */
    label: string
    options: { value: T; label: string }[]
    value: T
    onChange: (value: T) => void
}

export function Segmented<T extends string>({ label, options, value, onChange }: SegmentedProps<T>) {
    return (
        <div className={styles.segmented} role="tablist" aria-label={label}>
            {options.map(option => {
                const active = option.value === value
                return (
                    <button
                        key={option.value}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        className={[styles.segment, active && styles.segmentActive]
                            .filter(Boolean)
                            .join(" ")}
                        onClick={() => onChange(option.value)}
                    >
                        {option.label}
                    </button>
                )
            })}
        </div>
    )
}

/* ── Aviso ─────────────────────────────────────────────────────────────── */

const BANNER_ICONS: Record<BannerTone, ComponentType<{ size?: number; "aria-hidden"?: boolean }>> = {
    info: Info,
    warning: AlertTriangle,
    danger: ShieldAlert,
}

type BannerTone = "info" | "warning" | "danger"

interface BannerProps {
    tone?: BannerTone
    title?: string
    children: ReactNode
}

export function Banner({ tone = "info", title, children }: BannerProps) {
    const Icon = BANNER_ICONS[tone]
    return (
        <div className={[styles.banner, styles[tone]].join(" ")} role={tone === "info" ? undefined : "status"}>
            <Icon size={18} aria-hidden={true} />
            <div className={styles.bannerBody}>
                {title && <span className={styles.bannerTitle}>{title}</span>}
                {children}
            </div>
        </div>
    )
}

/* ── Estado vacío ──────────────────────────────────────────────────────── */

interface EmptyStateProps {
    icon: ReactNode
    title: string
    description?: string
    action?: ReactNode
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
    return (
        <div className={styles.empty}>
            <span className={styles.emptyIcon} aria-hidden="true">
                {icon}
            </span>
            <p className={styles.emptyTitle}>{title}</p>
            {description && <p>{description}</p>}
            {action}
        </div>
    )
}

/* ── Esqueleto ─────────────────────────────────────────────────────────── */

interface SkeletonProps {
    height?: string
    width?: string
    radius?: string
}

/** Reserva el espacio del contenido para que la página no salte al cargar. */
export function Skeleton({ height = "1rem", width = "100%", radius }: SkeletonProps) {
    return (
        <span
            className={styles.skeleton}
            style={{ height, width, display: "block", ...(radius && { borderRadius: radius }) }}
            aria-hidden="true"
        />
    )
}
