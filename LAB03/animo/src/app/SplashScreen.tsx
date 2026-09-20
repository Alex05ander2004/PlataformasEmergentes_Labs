import styles from "./SplashScreen.module.css"

/** Pantalla mientras se abre la base de datos y se leen los ajustes. */
export function SplashScreen() {
    return (
        <div className={styles.screen} role="status" aria-live="polite">
            <span className={styles.pulse} aria-hidden="true" />
            <p className={styles.text}>Preparando tus datos…</p>
        </div>
    )
}
