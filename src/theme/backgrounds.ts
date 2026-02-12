// Background definitions and helpers for day phases.
// Uses CSS-ready gradient strings for smooth transitions on the body element.

export type DayPhaseId = "morning" | "day" | "evening" | "night";

// Array of possible backgrounds for each phase (can be expanded/rotated later).
export const PHASE_BACKGROUNDS: Record<DayPhaseId, string[]> = {
  morning: [
    // Soft sunrise sky with warm light
    'var(--cloud), linear-gradient(to top, #ffe1b0 5%, #ffc973 30%, #87cffc 70%, #3f8fdc 100%)',
  ],
  day: [
    // Bright daytime sky
    'var(--cloud), linear-gradient(to top, #9addff 10%, #5dc3f6 45%, #1f71dd 100%)',
  ],
  evening: [
    // Warm sunset with orange/purple
    'var(--cloud), linear-gradient(to top, #3c2a4d 0%, #ff9966 30%, #ff5e62 60%, #2b5876 100%)',
  ],
  night: [
    // Deep night sky with subtle glow
    'var(--cloud), radial-gradient(circle at 10% 20%, rgba(255,255,255,0.2) 0, rgba(255,255,255,0) 25%), linear-gradient(to top, #050816 0%, #0b1026 40%, #141937 100%)',
  ],
};

export function getBackgroundForPhase(
  id: DayPhaseId,
  variantIndex = 0,
): string {
  const variants = PHASE_BACKGROUNDS[id];
  if (!variants || variants.length === 0) {
    // Fallback: clear sky blue
    return "linear-gradient(to top, #9addff 10%, #5dc3f6 45%, #1f71dd 100%)";
  }

  const index = Math.min(Math.max(0, variantIndex), variants.length - 1);
  return variants[index];
}

export function applyBodyBackgroundForPhase(
  id: DayPhaseId,
  variantIndex = 0,
): void {
  if (typeof document === "undefined") return;

  const bg = getBackgroundForPhase(id, variantIndex);
  const body = document.body;

  // Ensure we have a smooth transition between backgrounds
  const existingTransition = body.style.transition;
  if (!existingTransition) {
    body.style.transition = "background 1200ms ease-in-out, background-color 1200ms ease-in-out";
  }

  body.style.background = bg;
}






