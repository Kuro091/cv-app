import { useRef } from "react";
import { useInView } from "motion/react";

// Closed only once scripts run and motion is welcome, so without either the heading simply shows;
// paper always shows it, scrolled into view or not.
export const flapIn =
  "origin-top motion-safe:in-[.js]:data-[flap=closed]:opacity-0 motion-safe:data-[flap=open]:animate-flap-in print:opacity-100!";

export function useFlapIn<Element extends HTMLElement>() {
  const ref = useRef<Element>(null);
  const isInView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  return { ref, "data-flap": isInView ? "open" : "closed" };
}

// A card or row lifts off the board under the pointer or focus.
export const lift = "motion-safe:hover:-translate-y-0.5 motion-safe:focus-visible:-translate-y-0.5";

// An icon inside a hovered or focused control nudges up, as a sign plate does when tapped.
export const iconNudge =
  "transition-transform duration-(--motion-quick) ease-out motion-safe:group-hover:-translate-y-0.5 motion-safe:group-focus-visible:-translate-y-0.5";
