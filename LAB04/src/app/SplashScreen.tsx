import styles from "./SplashScreen.module.css"
 
export function SplashScreen() {
    return (
        <div className={styles.screen} role="status" aria-live="polite">
            <span className={styles.pulse} aria-hidden="true" />
            <p className={styles.text}>Preparando tus datos…</p>
        </div>
    )
}