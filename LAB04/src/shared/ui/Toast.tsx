import { useCallback, useMemo, useRef, useState, type ReactNode } from "react"
import { StyleSheet, Text, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { fontSize, radius, spacing, useColors } from "@/app/theme/theme"
import { ToastContext, type ToastApi } from "./toast.context"

interface ToastItem {
    id: number
    message: string
    tone: "default" | "danger"
}

const TOAST_MS = 3500

export function ToastProvider({ children }: { children: ReactNode }) {
    const colors = useColors()
    const insets = useSafeAreaInsets()
    const [toasts, setToasts] = useState<ToastItem[]>([])
    const nextId = useRef(0)

    const push = useCallback((message: string, tone: ToastItem["tone"]) => {
        const id = nextId.current++
        setToasts(current => [...current, { id, message, tone }])
        setTimeout(() => {
            setToasts(current => current.filter(toast => toast.id !== id))
        }, TOAST_MS)
    }, [])

    const api = useMemo<ToastApi>(
        () => ({
            notify: message => push(message, "default"),
            notifyError: message => push(message, "danger"),
        }),
        [push],
    )

    return (
        <ToastContext.Provider value={api}>
            {children}
            <View
                pointerEvents="none"
                style={[styles.layer, { bottom: 76 + insets.bottom }]}
                accessibilityLiveRegion="polite"
            >
                {toasts.map(toast => (
                    <View
                        key={toast.id}
                        style={[
                            styles.toast,
                            { backgroundColor: toast.tone === "danger" ? colors.danger : colors.textStrong },
                        ]}
                    >
                        <Text style={[styles.text, { color: colors.bgElevated }]}>
                            {toast.message}
                        </Text>
                    </View>
                ))}
            </View>
        </ToastContext.Provider>
    )
}

const styles = StyleSheet.create({
    layer: {
        position: "absolute",
        left: spacing.lg,
        right: spacing.lg,
        gap: spacing.sm,
        zIndex: 50,
    },
    toast: {
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.md,
    },
    text: {
        fontSize: fontSize.sm,
    },
})
