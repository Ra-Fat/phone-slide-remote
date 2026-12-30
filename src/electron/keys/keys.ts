import robot from "robotjs";
import type { Action } from "../../shared/actions.ts";

const KEYS: Record<Action, string> = {
  "slide.next": "right",
  "slide.back": "left",
  "slide.black": "b",
};

export function pressKeyFor(action: Action): void {
  try {
    robot.keyTap(KEYS[action]);
  } catch (error) {
    console.error(`Could not press the key for ${action}:`, error);
  }
}
