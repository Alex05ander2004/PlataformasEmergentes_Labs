import type { ReactNode } from "react"
import styles from "./Card.module.css"

interface CardProps {
    title?: string
    subtitle?: string
    /** Contenido alineado a la derecha de la cabecera. */
    action?: ReactNode
    /** Quita el relleno, para tarjetas que contienen una lista a sangre. */
    flush?: boolean
    className?: string
    children: ReactNode
}

export function Card({ title, subtitle, action, flush, className, children }: CardProps) {
    const classes = [styles.card, flush && styles.flush, className].filter(Boolean).join(" ")

    return (
        <section className={classes}>
            {(title || action) && (
                <header className={styles.header}>
                    <div>
                        {title && <h2 className={styles.title}>{title}</h2>}
                        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
                    </div>
                    {action}
                </header>
            )}
            {children}
        </section>
    )
}
