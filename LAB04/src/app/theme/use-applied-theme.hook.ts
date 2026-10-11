import { useEffect } from "react"
import type { ThemePreference } from "@/app/providers/settings.types"
 
export function useAppliedTheme(preference: ThemePreference) {
    useEffect(() => {
        const root = document.documentElement
 
        const apply = () => {
            const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches
            root.dataset.theme = preference === "system" ? (prefersDark ? "dark" : "light") : preference
 
            const color = getComputedStyle(root).getPropertyValue("--bg").trim()
            document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color)
        }
 
        apply()
 
        if (preference !== "system") return
 
        const media = window.matchMedia("(prefers-color-scheme: dark)")
        media.addEventListener("change", apply)
        return () => media.removeEventListener("change", apply)
    }, [preference])
}