import type { ReactNode } from "react"
import { ScrollView, StyleSheet, Text, View, Pressable } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { BarChart3, CalendarDays, Settings, Sparkles, Wind } from "lucide-react-native"
import { fontSize, spacing, useColors } from "@/app/theme/theme"
import type { RouteId } from "./routing/router"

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
    const colors = useColors()
    const insets = useSafeAreaInsets()

    return (
        <View style={[styles.shell, { backgroundColor: colors.bg }]}>
            <View
                style={[
                    styles.header,
                    {
                        backgroundColor: colors.bg,
                        borderBottomColor: colors.border,
                        paddingTop: Math.max(spacing.lg, insets.top),
                    },
                ]}
            >
                <View style={styles.headerText}>
                    <Text style={[styles.title, { color: colors.textStrong }]} accessibilityRole="header">
                        {title}
                    </Text>
                    {subtitle && (
                        <Text style={[styles.subtitle, { color: colors.textMuted }]}>{subtitle}</Text>
                    )}
                </View>
                {headerAction}
            </View>

            <ScrollView
                style={styles.scroll}
                contentContainerStyle={[
                    styles.content,
                    { paddingBottom: spacing.xxl + 68 + insets.bottom },
                ]}
                keyboardShouldPersistTaps="handled"
            >
                {children}
            </ScrollView>

            <View
                style={[
                    styles.nav,
                    {
                        backgroundColor: colors.bgElevated,
                        borderTopColor: colors.border,
                        paddingBottom: insets.bottom,
                    },
                ]}
            >
                {NAV_ITEMS.map(item => {
                    const active = item.id === route
                    const Icon = item.icon
                    const tint = active ? colors.primary : colors.textMuted
                    return (
                        <Pressable
                            key={item.id}
                            accessibilityRole="tab"
                            accessibilityState={{ selected: active }}
                            accessibilityLabel={item.label}
                            style={({ pressed }) => [
                                styles.navItem,
                                pressed && { backgroundColor: colors.surfaceHover },
                            ]}
                            onPress={() => onNavigate(item.id)}
                        >
                            {active && (
                                <View style={[styles.navMarker, { backgroundColor: colors.primary }]} />
                            )}
                            <Icon size={22} color={tint} />
                            <Text style={[styles.navLabel, { color: tint }]}>{item.label}</Text>
                        </Pressable>
                    )
                })}
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    shell: {
        flex: 1,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: spacing.md,
        padding: spacing.lg,
        borderBottomWidth: 1,
        zIndex: 20,
    },
    headerText: {
        flex: 1,
        minWidth: 0,
        gap: 2,
    },
    title: {
        fontSize: 22,
        fontWeight: "600",
    },
    subtitle: {
        fontSize: fontSize.sm,
    },
    scroll: {
        flex: 1,
    },
    content: {
        padding: spacing.lg,
        gap: spacing.xl,
        flexGrow: 1,
    },
    nav: {
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        flexDirection: "row",
        borderTopWidth: 1,
        zIndex: 10,
    },
    navItem: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: 2,
        minHeight: 60,
        paddingVertical: spacing.sm,
    },
    navMarker: {
        position: "absolute",
        top: 0,
        width: 28,
        height: 3,
        borderBottomLeftRadius: 999,
        borderBottomRightRadius: 999,
    },
    navLabel: {
        fontSize: fontSize.xs,
        fontWeight: "600",
    },
})
