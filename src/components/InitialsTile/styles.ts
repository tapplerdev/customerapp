import { color } from "@tappler/shared/src/ds"

export const INITIALS_TINTS = [
  { surface: color.info.surface, ink: color.info.ink },
  { surface: color.status.successSurface, ink: color.status.successInkStrong },
  { surface: color.status.warningSurface, ink: color.status.warningInk },
  { surface: color.brand.tint, ink: color.brand.primary },
] as const
