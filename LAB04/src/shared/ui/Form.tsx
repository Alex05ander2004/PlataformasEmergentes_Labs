import type { ReactNode } from "react"
import {
    StyleSheet,
    Switch as RNSwitch,
    Text,
    TextInput,
    View,
    type TextInputProps,
} from "react-native"
import { AlertCircle } from "lucide-react-native"
import { fontSize, radius, spacing, TOUCH_TARGET, useColors } from "@/app/theme/theme"

interface FieldShellProps {
    label: string
    hint?: string
    /** Contador u otro dato alineado a la derecha del texto de ayuda. */
    meta?: string
    error?: string
    children: ReactNode
}

/** Envoltorio de campo: etiqueta, control, ayuda y error. */
function FieldShell({ label, hint, meta, error, children }: FieldShellProps) {
    const colors = useColors()

    return (
        <View style={styles.field}>
            <Text style={[styles.label, { color: colors.textStrong }]}>{label}</Text>
            {children}
            {(hint || meta) && (
                <View style={styles.hintRow}>
                    {hint && (
                        <Text style={[styles.hint, { color: colors.textMuted }]}>{hint}</Text>
                    )}
                    {meta && <Text style={[styles.hint, { color: colors.textMuted }]}>{meta}</Text>}
                </View>
            )}
            {error && (
                <View style={styles.errorRow} accessibilityLiveRegion="polite">
                    <AlertCircle size={16} color={colors.danger} />
                    <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
                </View>
            )}
        </View>
    )
}

export type TextFieldProps = Omit<TextInputProps, "style"> & {
    label: string
    hint?: string
    meta?: string
    error?: string
}

export function TextField({ label, hint, meta, error, ...rest }: TextFieldProps) {
    const colors = useColors()

    return (
        <FieldShell label={label} hint={hint} meta={meta} error={error}>
            <TextInput
                {...rest}
                style={[
                    styles.control,
                    {
                        backgroundColor: colors.bgElevated,
                        borderColor: error ? colors.danger : colors.borderStrong,
                        color: colors.text,
                    },
                ]}
                placeholderTextColor={colors.textMuted}
            />
        </FieldShell>
    )
}

export function TextAreaField({ label, hint, meta, error, ...rest }: TextFieldProps) {
    const colors = useColors()

    return (
        <FieldShell label={label} hint={hint} meta={meta} error={error}>
            <TextInput
                {...rest}
                multiline
                textAlignVertical="top"
                style={[
                    styles.control,
                    styles.textarea,
                    {
                        backgroundColor: colors.bgElevated,
                        borderColor: error ? colors.danger : colors.borderStrong,
                        color: colors.text,
                    },
                ]}
                placeholderTextColor={colors.textMuted}
            />
        </FieldShell>
    )
}

interface SwitchFieldProps {
    label: string
    description?: string
    value: boolean
    disabled?: boolean
    onValueChange: (value: boolean) => void
}

export function SwitchField({ label, description, value, disabled, onValueChange }: SwitchFieldProps) {
    const colors = useColors()

    return (
        <View style={styles.switchRow}>
            <View style={styles.switchText}>
                <Text style={[styles.label, { color: colors.textStrong }]}>{label}</Text>
                {description && (
                    <Text style={[styles.switchDescription, { color: colors.textMuted }]}>
                        {description}
                    </Text>
                )}
            </View>
            <RNSwitch
                value={value}
                disabled={disabled}
                onValueChange={onValueChange}
                trackColor={{ false: colors.borderStrong, true: colors.primary }}
                thumbColor="#ffffff"
            />
        </View>
    )
}

const styles = StyleSheet.create({
    field: {
        gap: spacing.sm,
    },
    label: {
        fontSize: fontSize.sm,
        fontWeight: "600",
    },
    control: {
        minHeight: TOUCH_TARGET,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderWidth: 1,
        borderRadius: radius.sm,
        fontSize: fontSize.base,
    },
    textarea: {
        minHeight: 104,
        lineHeight: 24,
    },
    hintRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        gap: spacing.md,
    },
    hint: {
        fontSize: fontSize.sm,
    },
    errorRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.sm,
    },
    errorText: {
        fontSize: fontSize.sm,
        fontWeight: "600",
    },
    switchRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: spacing.lg,
        minHeight: TOUCH_TARGET,
    },
    switchText: {
        flex: 1,
        gap: 2,
    },
    switchDescription: {
        fontSize: fontSize.sm,
    },
})
