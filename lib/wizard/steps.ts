/**
 * The five wizard steps. Kept in one place so the stepper, the review "Edit"
 * actions and the route guards all agree on the order.
 */
export const WIZARD_STEPS = [
  {
    id: "goal",
    index: 1,
    label: "Your goal",
    shortLabel: "Goal",
    href: "/create/goal",
  },
  {
    id: "details",
    index: 2,
    label: "Details",
    shortLabel: "Details",
    href: "/create/details",
  },
  {
    id: "style",
    index: 3,
    label: "Style",
    shortLabel: "Style",
    href: "/create/style",
  },
  {
    id: "review",
    index: 4,
    label: "Review",
    shortLabel: "Review",
    href: "/create/review",
  },
  {
    id: "generate",
    index: 5,
    label: "Generate",
    shortLabel: "Generate",
    href: "/create/generate",
  },
] as const;

export type WizardStepId = (typeof WIZARD_STEPS)[number]["id"];

export function stepIndexFromPath(pathname: string): number {
  const match = WIZARD_STEPS.find((step) => pathname.startsWith(step.href));
  return match ? match.index : 1;
}
