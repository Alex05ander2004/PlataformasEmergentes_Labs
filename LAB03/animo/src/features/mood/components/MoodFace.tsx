import type { MoodLevel } from "@/entities/mood-entry.entity"

/**
 * Rostro del nivel de ánimo.
 *
 * Cada nivel tiene una boca distinta y los extremos añaden cejas o párpados,
 * de modo que el nivel se reconoce por la forma y no solo por el color
 * (WCAG 1.4.1). Se dibuja en SVG en lugar de usar un emoji porque el emoji
 * cambia de aspecto en cada plataforma y su nombre accesible es impreciso.
 */

const MOUTHS: Record<MoodLevel, string> = {
    1: "M8 17.2 Q12 13 16 17.2",
    2: "M8.4 16.4 Q12 14.2 15.6 16.4",
    3: "M8.2 15.6 H15.8",
    4: "M8.4 14.8 Q12 17.2 15.6 14.8",
    5: "M7.9 14.2 Q12 18.6 16.1 14.2",
}

interface MoodFaceProps {
    level: MoodLevel
    /** Tamaño en píxeles del lado del cuadro. */
    size?: number
    /** Texto accesible; si se omite, el rostro es decorativo. */
    title?: string
    className?: string
}

export function MoodFace({ level, size = 32, title, className }: MoodFaceProps) {
    return (
        <svg
            className={className}
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.7}
            strokeLinecap="round"
            strokeLinejoin="round"
            role={title ? "img" : "presentation"}
            aria-hidden={title ? undefined : true}
        >
            {title && <title>{title}</title>}
            <circle cx="12" cy="12" r="9.2" />

            {level === 1 && (
                <>
                    <path d="M6.9 7.9 10.1 9.2" />
                    <path d="M17.1 7.9 13.9 9.2" />
                </>
            )}

            {level === 5 ? (
                <>
                    <path d="M7.1 10.2 Q8.8 8.4 10.5 10.2" />
                    <path d="M13.5 10.2 Q15.2 8.4 16.9 10.2" />
                </>
            ) : (
                <>
                    <circle cx="8.8" cy="10.3" r="1.05" fill="currentColor" stroke="none" />
                    <circle cx="15.2" cy="10.3" r="1.05" fill="currentColor" stroke="none" />
                </>
            )}

            <path d={MOUTHS[level]} />
        </svg>
    )
}
