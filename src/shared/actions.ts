export const ACTIONS = ["slide.next", "slide.back", "slide.black"] as const;
export type Action = (typeof ACTIONS)[number];

export function isAction(value: unknown): value is Action {
  return ACTIONS.some((action) => action === value);
}
