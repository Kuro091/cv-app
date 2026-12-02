import { describe, expect, it } from "vite-plus/test";
import { caseStudies } from "@/content/case-studies";
import { frameYard } from "../architecture-scene";
import { layoutArchitecture } from "../layout-architecture";

// Condensed capitals at 14px, with the plates' tracking, measure at most about this wide each.
const lettering = { width: (text: string) => text.length * 6.5, lineHeight: 17.5 };

// Canvas sizes beside the decisions in 1180, 1280 and 1440 windows, and in the full-width column on a tablet.
const turnedSizes = [
  { width: 522, height: 736 },
  { width: 582, height: 736 },
  { width: 678, height: 736 },
  { width: 750, height: 576 },
  { width: 850, height: 576 },
];
const phone = { width: 354, height: 576 };

describe.each(caseStudies)("framing the $slug yard", ({ architecture }) => {
  const layout = layoutArchitecture(architecture);

  it.each(turnedSizes)(
    "turns to show its buildings' sides in a $width by $height canvas, plates clear of each other and of other buildings",
    (size) => {
      const frame = frameYard(layout, size, lettering);

      expect(frame.azimuth).not.toBe(0);
      expect(frame.platesBelow.size).toBe(0);
      expect(frame.clearance.plates).toBeGreaterThanOrEqual(0);
      expect(frame.clearance.buildings).toBeGreaterThanOrEqual(0);
    },
  );

  it("keeps every plate apart on a phone", () => {
    const frame = frameYard(layout, phone, lettering);

    expect(frame.clearance.plates).toBeGreaterThanOrEqual(0);
  });
});
