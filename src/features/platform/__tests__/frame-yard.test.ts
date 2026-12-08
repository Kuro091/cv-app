import { describe, expect, test } from "vite-plus/test";
import { caseStudies } from "@/content/case-studies";
import { corgiRest, corgiStart, corgiTrackOf, frameYard } from "../architecture-scene";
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

// No start on these tracks is clear of the plates at the trotting corgi's least size, so it sets off partly covered.
const coveredStarts = new Set([
  "driver-tablet-app 354",
  "faceless-studio 522",
  "faceless-studio 678",
  "preschool-learning-platform 354",
  "preschool-learning-platform 522",
  "preschool-learning-platform 582",
  "compensation-planning-tool 354",
  "compensation-planning-tool 522",
  "compensation-planning-tool 678",
]);

describe.each(caseStudies)("framing the $slug yard", ({ slug, architecture }) => {
  const layout = layoutArchitecture(architecture);

  test.each(turnedSizes)(
    "turns to show its buildings' sides in a $width by $height canvas, plates clear of each other and of other buildings",
    (size) => {
      const frame = frameYard(layout, size, lettering);

      expect(frame.azimuth).not.toBe(0);
      expect(frame.platesBelow.size).toBe(0);
      expect(frame.clearance.plates).toBeGreaterThanOrEqual(0);
      expect(frame.clearance.buildings).toBeGreaterThanOrEqual(0);
    },
  );

  test.each(besideDecisions)(
    "rests the corgi on its track clear of every plate in a $width by $height canvas",
    (size) => {
      const frame = frameYard(layout, size, lettering);
      const curve = trackCurve(frame.yard.edges[corgiTrackOf(layout)].points);

      expect(corgiRest(frame, curve).room).toBe(0);
    },
  );

  test("rests the corgi clear of every plate on a phone, smaller there only if it must", () => {
    const frame = frameYard(layout, phone, lettering);
    const curve = trackCurve(frame.yard.edges[corgiTrackOf(layout)].points);

    expect(corgiRest(frame, curve).room).toBe(0);
  });

  test.each([...besideDecisions, phone])(
    "sets the trotting corgi off at its least size or more, clear of every plate where that size allows, in a $width by $height canvas",
    (size) => {
      const frame = frameYard(layout, size, lettering);
      const curve = trackCurve(frame.yard.edges[corgiTrackOf(layout)].points);
      const start = corgiStart(frame, curve);

      expect(start.scale * frame.zoom).toBeGreaterThanOrEqual(18);
      expect(start.room < 0).toBe(coveredStarts.has(`${slug} ${size.width}`));
    },
  );

  test("keeps every plate apart on a phone", () => {
    const frame = frameYard(layout, phone, lettering);

    expect(frame.clearance.plates).toBeGreaterThanOrEqual(0);
  });
});

test("on a phone the corgi keeps its usual size where a start at that size is clear of the plates", () => {
  const helpdesk = caseStudies.find((study) => study.slug === "ai-helpdesk-automation");
  if (!helpdesk) throw new Error("AI helpdesk automation is a case study");
  const layout = layoutArchitecture(helpdesk.architecture);
  const frame = frameYard(layout, phone, lettering);
  const curve = trackCurve(frame.yard.edges[corgiTrackOf(layout)].points);

  expect(corgiStart(frame, curve).scale * frame.zoom).toBeCloseTo(18);
});
