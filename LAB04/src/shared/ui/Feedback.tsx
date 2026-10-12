import { useEffect, useRef, type ReactNode } from "react"
import { Animated, Pressable, StyleSheet, Text, View } from "react-native"
import { AlertTriangle, Info, ShieldAlert } from "lucide-react-native"
import { fontSize, radius, spacing, TOUCH_TARGET, useColors } from "@/app/theme/theme"

/* ── Control segmentado ────────────────────────────────────────────────── */

interface SegmentedProps<T extends string> {
    /** Nombre del grupo, para accesibilidad. */
    label: string
    options: { value: T; label: string }[]
    value: T
    onChange: (value: T) => void
}

export function Segmented<T extends string>({ label, options, value, onChange }: SegmentedProps<T>) {
    const colors = useColors()

    return (
        <View
            style={[styles.segmented, { backgroundColor: colors.bgSunken }]}
            accessibilityLabel={label}
            accessibilityRole="tablist"
        >
            {options.map(option => {
                const active = option.value === value
                return (
                    <Pressable
                        key={option.value}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active }}
                        onPress={() => onChange(option.value)}
                        style={[
                            styles.segment,
                            active && { backgroundColor: colors.bgElevated },
                        ]}
                    >
                        <Text
                            style={[
                                styles.segmentText,
                                { color: active ? colors.textStrong : colors.textMuted },
                            ]}
                        >
                            {option.label}
                        </Text>
                    </Pressable>
                )
            })}
        </View>
    )
}

/* ── Aviso ─────────────────────────────────────────────────────────────── */

type BannerTone = "info" | "warning" | "danger"

interface BannerProps {
    tone?: BannerTone
    title?: string
    children: ReactNode
}

export function Banner({ tone = "info", title, children }: BannerProps) {
    const colors = useColors()

    const theme = {
        info: { bg: colors.primarySoft, fg: colors.primaryStrong, Icon: Info },
        warning: { bg: colors.accentSoft, fg: colors.accent, Icon: AlertTriangle },
        danger: { bg: colors.dangerSoft, fg: colors.danger, Icon: ShieldAlert },
    }[tone]

    return (
        <View style={[styles.banner, { backgroundColor: theme.bg }]} accessibilityLiveRegion="polite">
            <theme.Icon size={18} color={theme.fg} style={styles.bannerIcon} />
            <View style={styles.bannerBody}>
                {title && (
                    <Text style={[styles.bannerTitle, { color: colors.textStrong }]}>{title}</Text>
                )}
                {typeof children === "string" ? (
                    <Text style={[styles.bannerText, { color: colors.text }]}>{children}</Text>
                ) : (
                    children
                )}
            </View>
        </View>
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
    const colors = useColors()

    return (
        <View style={styles.empty}>
            <View style={{ opacity: 0.5 }}>{icon}</View>
            <Text style={[styles.emptyTitle, { color: colors.textStrong }]}>{title}</Text>
            {description && (
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>{description}</Text>
            )}
            {action}
        </View>
    )
}

/* ── Esqueleto ─────────────────────────────────────────────────────────── */

interface SkeletonProps {
    height?: number
    width?: number | `${number}%`
    radius?: number
}

/** Reserva el espacio del contenido para que la pantalla no salte al cargar. */
export function Skeleton({ height = 16, width = "100%", radius: r = radius.sm }: SkeletonProps) {
    const colors = useColors()
    const opacity = useRef(new Animated.Value(0.35)).current

    useEffect(() => {
        const animation = Animated.loop(
            Animated.sequence([
                Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
                Animated.timing(opacity, { toValue: 0.35, duration: 700, useNativeDriver: true }),
            ]),
        )
        animation.start()
        return () => animation.stop()
    }, [opacity])

    return (
        <Animated.View
            style={{ height, width, borderRadius: r, backgroundColor: colors.bgSunken, opacity }}
        />
    )
}

const styles = StyleSheet.create({
    segmented: {
        flexDirection: "row",
        gap: 4,
        padding: 4,
        borderRadius: radius.full,
    },
    segment: {
        flex: 1,
        minHeight: TOUCH_TARGET,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: radius.full,
        paddingVertical: spacing.sm,
    },
    segmentText: {
        fontSize: fontSize.sm,
        fontWeight: "600",
    },
    banner: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: spacing.md,
        padding: spacing.lg,
        borderRadius: radius.md,
    },
    bannerIcon: {
        marginTop: 2,
    },
    bannerBody: {
        flex: 1,
        gap: spacing.sm,
    },
    bannerTitle: {
        fontWeight: "700",
        fontSize: fontSize.sm,
    },
    bannerText: {
        fontSize: fontSize.sm,
        lineHeight: 20,
    },
    empty: {
        alignItems: "center",
        gap: spacing.md,
        paddingVertical: spacing.xxxl,
        paddingHorizontal: spacing.lg,
    },
    emptyTitle: {
        fontSize: fontSize.lg,
        fontWeight: "600",
        textAlign: "center",
    },
    emptyText: {
        fontSize: fontSize.sm,
        textAlign: "center",
    },
})
