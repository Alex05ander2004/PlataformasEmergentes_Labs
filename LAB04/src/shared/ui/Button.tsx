import type { ReactNode } from "react"
import styles from "./Button.module.css"
 
type Variant = "primary" | "accent" | "secondary" | "ghost" | "danger"
type Size = "sm" | "md" | "lg"
 
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: Variant
    size?: Size
    block?: boolean
    loading?: boolean
    iconOnly?: boolean
    children?: ReactNode
}
 
export function Button({
    variant = "primary",
    size = "md",
    block = false,
    loading = false,
    iconOnly = false,
    disabled,
    className,
    children,
    ...rest
}: ButtonProps) {
    const classes = [
        styles.button,
        styles[variant],
        size !== "md" && styles[size],
        block && styles.block,
        iconOnly && styles.icon,
        className,
    ]
        .filter(Boolean)
        .join(" ")
 
    return (
        <button
            type="button"
            className={classes}
            disabled={disabled || loading}
            aria-busy={loading || undefined}
            {...rest}
        >
            {loading && <span className={styles.spinner} aria-hidden="true" />}
            {children}
        </button>
    )
}