import { describe, expect, it } from "vite-plus/test";
import { caseStudies } from "@/content/case-studies";
import { corgiRest, corgiTrackOf, frameYard } from "../architecture-scene";
import { layoutArchitecture } from "../layout-architecture";
import { trackCurve } from "../scene-parts";

// Condensed capitals at 14px, with the plates' tracking, measure at most about this wide each.
const lettering = { width: (text: string) => text.length * 6.5, lineHeight: 17.5 };

// Canvas sizes beside the decisions in 1180, 1280 and 1440 windows.
const besideDecisions = [
  { width: 522, height: 736 },
  { width: 582, height: 736 },
  { width: 678, height: 736 },
];
// Those and the full-width column on a tablet.
const turnedSizes = [...besideDecisions, { width: 750, height: 576 }, { width: 850, height: 576 }];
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

  it.each(besideDecisions)(
    "rests the corgi on its track clear of every plate in a $width by $height canvas",
    (size) => {
      const frame = frameYard(layout, size, lettering);
      const curve = trackCurve(frame.yard.edges[corgiTrackOf(layout)].points);

      expect(corgiRest(frame, curve).room).toBe(0);
    },
  );

  it("rests the corgi clear of every plate on a phone, smaller there only if it must", () => {
    const frame = frameYard(layout, phone, lettering);
    const curve = trackCurve(frame.yard.edges[corgiTrackOf(layout)].points);

    expect(corgiRest(frame, curve).room).toBe(0);
  });

  it("keeps every plate apart on a phone", () => {
    const frame = frameYard(layout, phone, lettering);

    expect(frame.clearance.plates).toBeGreaterThanOrEqual(0);
  });
});
