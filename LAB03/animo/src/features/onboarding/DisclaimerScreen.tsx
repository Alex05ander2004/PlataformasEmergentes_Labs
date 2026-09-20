import { useState } from "react"
import { HeartHandshake, Lock, ShieldCheck, TriangleAlert } from "lucide-react"
import { Button } from "@/shared/ui/Button"
import styles from "./DisclaimerScreen.module.css"

const POINTS = [
    {
        icon: HeartHandshake,
        title: "Es una herramienta de autoseguimiento",
        text: "Sirve para registrar cómo te sientes y practicar ejercicios de respiración.",
    },
    {
        icon: TriangleAlert,
        title: "No diagnostica ni orienta",
        text: "No emite diagnósticos, no da orientación psicológica y no sustituye la atención de un profesional.",
    },
    {
        icon: ShieldCheck,
        title: "No es un servicio de emergencia",
        text: "Si estás en una situación de crisis, busca ayuda profesional o contacta con un servicio de emergencia.",
    },
    {
        icon: Lock,
        title: "Tus datos se quedan aquí",
        text: "Todo se guarda en este dispositivo. No hay cuentas, ni servidor, ni servicios de analítica.",
    },
]

interface DisclaimerScreenProps {
    onAccept: () => Promise<void>
}

/** RF15: aviso inicial que debe aceptarse para continuar. */
export function DisclaimerScreen({ onAccept }: DisclaimerScreenProps) {
    const [accepting, setAccepting] = useState(false)

    return (
        <div className={styles.screen}>
            <div className={styles.content}>
                <header className={styles.header}>
                    <p className={styles.eyebrow}>Antes de empezar</p>
                    <h1 className={styles.title}>Ánimo</h1>
                    <p className={styles.lead}>
                        Un diario de estado de ánimo y ejercicios de respiración que funcionan
                        íntegramente en tu dispositivo.
                    </p>
                </header>

                <ul className={styles.points}>
                    {POINTS.map(point => {
                        const Icon = point.icon
                        return (
                            <li key={point.title} className={styles.point}>
                                <span className={styles.pointIcon}>
                                    <Icon size={20} aria-hidden="true" />
                                </span>
                                <span>
                                    <strong className={styles.pointTitle}>{point.title}</strong>
                                    <span className={styles.pointText}>{point.text}</span>
                                </span>
                            </li>
                        )
                    })}
                </ul>

                <Button
                    block
                    size="lg"
                    loading={accepting}
                    onClick={async () => {
                        setAccepting(true)
                        try {
                            await onAccept()
                        } finally {
                            setAccepting(false)
                        }
                    }}
                >
                    Entiendo y quiero continuar
                </Button>
            </div>
        </div>
    )
}
