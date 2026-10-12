import type { ReactNode } from "react"
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native"
import { fontSize, radius, spacing, useColors } from "@/app/theme/theme"

interface CardProps {
    title?: string
    subtitle?: string
    /** Contenido alineado a la derecha de la cabecera. */
    action?: ReactNode
    /** Quita el relleno, para tarjetas que contienen una lista a sangre. */
    flush?: boolean
    style?: StyleProp<ViewStyle>
    children: ReactNode
}

export function Card({ title, subtitle, action, flush, style, children }: CardProps) {
    const colors = useColors()

    return (
        <View
            style={[
                styles.card,
                {
                    backgroundColor: colors.bgElevated,
                    borderColor: colors.border,
                },
                flush && styles.flush,
                style,
            ]}
        >
            {(title || action) && (
                <View style={[styles.header, flush && styles.headerPadded]}>
                    <View style={styles.headerText}>
                        {title && (
                            <Text style={[styles.title, { color: colors.textStrong }]}>{title}</Text>
                        )}
                        {subtitle && (
                            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                                {subtitle}
                            </Text>
                        )}
                    </View>
                    {action}
                </View>
            )}
            {children}
        </View>
    )
}

const styles = StyleSheet.create({
    card: {
        borderWidth: 1,
        borderRadius: radius.md,
        padding: spacing.xl,
    },
    flush: {
        padding: 0,
        overflow: "hidden",
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: spacing.md,
        marginBottom: spacing.lg,
    },
    headerPadded: {
        padding: spacing.xl,
        paddingBottom: 0,
    },
    headerText: {
        flex: 1,
        minWidth: 0,
        gap: 2,
    },
    title: {
        fontSize: fontSize.lg,
        fontWeight: "600",
    },
    subtitle: {
        fontSize: fontSize.sm,
    },
})
