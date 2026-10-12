import type { ReactNode } from "react"
import { Children, isValidElement } from "react"
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    type StyleProp,
    type ViewStyle,
} from "react-native"
import { fontSize, radius, spacing, TOUCH_TARGET, useColors } from "@/app/theme/theme"

type Variant = "primary" | "accent" | "secondary" | "ghost" | "danger"
type Size = "sm" | "md" | "lg"

export interface ButtonProps {
    variant?: Variant
    size?: Size
    block?: boolean
    /** Muestra un indicador y desactiva el botón mientras dura la acción. */
    loading?: boolean
    /** Botón sin texto visible: exige `accessibilityLabel`. */
    iconOnly?: boolean
    disabled?: boolean
    accessibilityLabel?: string
    onPress?: () => void
    style?: StyleProp<ViewStyle>
    children?: ReactNode
}

export function Button({
    variant = "primary",
    size = "md",
    block = false,
    loading = false,
    iconOnly = false,
    disabled,
    accessibilityLabel,
    onPress,
    style,
    children,
}: ButtonProps) {
    const colors = useColors()

    const palette: Record<Variant, { bg: string; fg: string; border: string }> = {
        primary: { bg: colors.primary, fg: colors.primaryInk, border: "transparent" },
        accent: { bg: colors.accent, fg: colors.primaryInk, border: "transparent" },
        secondary: { bg: colors.bgElevated, fg: colors.textStrong, border: colors.borderStrong },
        ghost: { bg: "transparent", fg: colors.text, border: "transparent" },
        danger: { bg: colors.danger, fg: colors.dangerInk, border: "transparent" },
    }
    const { bg, fg, border } = palette[variant]

    // Los iconos se pintan con el color del texto del botón; las cadenas se
    // envuelven en <Text> porque React Native no renderiza texto suelto.
    const content = Children.map(children, child =>
        typeof child === "string" || typeof child === "number" ? (
            <Text style={[styles.text, { color: fg }]} numberOfLines={1}>
                {child}
            </Text>
        ) : isValidElement(child) ? (
            child
        ) : null,
    )

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{ disabled: Boolean(disabled || loading), busy: loading || undefined }}
            disabled={disabled || loading}
            onPress={onPress}
            style={({ pressed }) => [
                styles.base,
                {
                    backgroundColor: bg,
                    borderColor: border,
                    opacity: disabled || loading ? 0.55 : pressed ? 0.85 : 1,
                },
                size === "sm" && styles.sm,
                size === "lg" && styles.lg,
                block && styles.block,
                iconOnly ? styles.iconOnly : null,
                style,
            ]}
        >
            {loading && <ActivityIndicator size="small" color={fg} />}
            {content}
        </Pressable>
    )
}

const styles = StyleSheet.create({
    base: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: spacing.sm,
        minHeight: TOUCH_TARGET,
        paddingVertical: spacing.sm + 4,
        paddingHorizontal: spacing.xl,
        borderRadius: radius.full,
        borderWidth: 1,
        borderColor: "transparent",
    },
    text: {
        fontSize: fontSize.base,
        fontWeight: "600",
        includeFontPadding: false,
    },
    sm: {
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.lg,
    },
    lg: {
        paddingVertical: spacing.lg,
        paddingHorizontal: spacing.xxl,
    },
    block: {
        alignSelf: "stretch",
    },
    iconOnly: {
        width: TOUCH_TARGET,
        minWidth: TOUCH_TARGET,
        paddingHorizontal: 0,
    },
})
