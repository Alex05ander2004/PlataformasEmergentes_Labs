import type { ReactNode } from "react"
import {
    KeyboardAvoidingView,
    Modal as RNModal,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native"
import { X } from "lucide-react-native"
import { fontSize, radius, spacing, useColors } from "@/app/theme/theme"
import { Button } from "./Button"

interface ModalProps {
    open: boolean
    title: string
    onClose: () => void
    /** Botones de acción fijos al pie. */
    footer?: ReactNode
    /** Oculta la cruz de cierre, para diálogos que exigen una decisión. */
    hideCloseButton?: boolean
    children: ReactNode
}

/**
 * Diálogo modal estilo hoja inferior.
 *
 * El `onRequestClose` del Modal nativo ya responde al botón de retroceso de
 * Android; el cierre por Escape de la web pasa a ser un toque en el fondo.
 */
export function Modal({ open, title, onClose, footer, hideCloseButton, children }: ModalProps) {
    const colors = useColors()

    return (
        <RNModal visible={open} transparent animationType="slide" onRequestClose={onClose}>
            <View style={styles.backdrop}>
                <Pressable style={styles.backdropPress} accessibilityLabel="Cerrar" onPress={onClose} />
                <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
                    <View style={[styles.sheet, { backgroundColor: colors.bgElevated }]}>
                        <View style={[styles.header, hideCloseButton && { justifyContent: "center" }]}>
                            <Text style={[styles.title, { color: colors.textStrong }]}>{title}</Text>
                            {!hideCloseButton && (
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel="Cerrar"
                                    onPress={onClose}
                                    hitSlop={12}
                                >
                                    <X size={22} color={colors.textMuted} />
                                </Pressable>
                            )}
                        </View>
                        <View style={styles.body}>{children}</View>
                        {footer && (
                            <View style={[styles.footer, { borderTopColor: colors.border }]}>
                                {footer}
                            </View>
                        )}
                    </View>
                </KeyboardAvoidingView>
            </View>
        </RNModal>
    )
}

interface ConfirmDialogProps {
    open: boolean
    title: string
    message: string
    confirmLabel?: string
    cancelLabel?: string
    /** Usa el color de peligro cuando la acción es irreversible. */
    destructive?: boolean
    loading?: boolean
    onConfirm: () => void
    onCancel: () => void
}

export function ConfirmDialog({
    open,
    title,
    message,
    confirmLabel = "Confirmar",
    cancelLabel = "Cancelar",
    destructive = false,
    loading = false,
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
    const colors = useColors()

    return (
        <Modal
            open={open}
            title={title}
            onClose={onCancel}
            hideCloseButton
            footer={
                <>
                    <Button variant="secondary" onPress={onCancel} disabled={loading} style={styles.footerButton}>
                        {cancelLabel}
                    </Button>
                    <Button
                        variant={destructive ? "danger" : "primary"}
                        onPress={onConfirm}
                        loading={loading}
                        style={styles.footerButton}
                    >
                        {confirmLabel}
                    </Button>
                </>
            }
        >
            <Text style={[styles.message, { color: colors.textMuted }]}>{message}</Text>
        </Modal>
    )
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: "rgba(15, 23, 42, 0.55)",
        justifyContent: "flex-end",
    },
    backdropPress: {
        flex: 1,
    },
    sheet: {
        borderTopLeftRadius: radius.lg,
        borderTopRightRadius: radius.lg,
        maxHeight: "92%",
    },
    header: {
        flexDirection: "row",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: spacing.md,
        padding: spacing.xl,
        paddingBottom: spacing.md,
    },
    title: {
        fontSize: fontSize.xl,
        fontWeight: "600",
        flex: 1,
    },
    body: {
        paddingHorizontal: spacing.xl,
        paddingBottom: spacing.xl,
        flexShrink: 1,
    },
    footer: {
        flexDirection: "row",
        gap: spacing.md,
        padding: spacing.xl,
        borderTopWidth: 1,
    },
    footerButton: {
        flex: 1,
    },
    message: {
        fontSize: fontSize.base,
        lineHeight: 24,
    },
})
