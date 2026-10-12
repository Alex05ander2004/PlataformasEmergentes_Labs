import { useEffect, useRef } from "react"
import { Animated, StyleSheet, Text, View } from "react-native"
import { fontSize, radius, spacing, useColors } from "@/app/theme/theme"

/** Pantalla mientras se abre la base de datos y se leen los ajustes. */
export function SplashScreen() {
    const colors = useColors()
    const progress = useRef(new Animated.Value(0)).current

    useEffect(() => {
        const animation = Animated.loop(
            Animated.timing(progress, { toValue: 1, duration: 2400, useNativeDriver: true }),
        )
        animation.start()
        return () => animation.stop()
    }, [progress])

    const scale = progress.interpolate({
        inputRange: [0, 0.5, 1],
        outputRange: [0.72, 1, 0.72],
    })
    const opacity = progress.interpolate({
        inputRange: [0, 0.5, 1],
        outputRange: [0.5, 0.9, 0.5],
    })

    return (
        <View
            style={[styles.screen, { backgroundColor: colors.bg }]}
            accessibilityRole="progressbar"
            accessibilityLabel="Preparando tus datos"
        >
            <Animated.View
                style={[
                    styles.pulse,
                    { backgroundColor: colors.primary, opacity, transform: [{ scale }] },
                ]}
            />
            <Text style={[styles.text, { color: colors.textMuted }]}>Preparando tus datos…</Text>
        </View>
    )
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: spacing.xl,
    },
    pulse: {
        width: 64,
        height: 64,
        borderRadius: radius.full,
    },
    text: {
        fontSize: fontSize.sm,
    },
})
