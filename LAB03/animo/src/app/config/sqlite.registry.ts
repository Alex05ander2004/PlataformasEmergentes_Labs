import { MoodEntry } from "@/entities/mood-entry.entity";
import { BreathingSession } from "@/entities/breathing-session.entity";
import { AppSetting } from "@/entities/app-setting.entity";

// Remove or add entities here as needed
export const SQLITE_ENTITIES = [
    MoodEntry,
    BreathingSession,
    AppSetting
];
