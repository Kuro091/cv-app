import { describe, expect, it } from "vite-plus/test";
import { caseStudies } from "@/content/case-studies";
import { frameYard } from "../architecture-scene";
import { layoutArchitecture } from "../layout-architecture";

// Condensed capitals at 14px with the plates' tracking run about this wide each.
const lettering = { width: (text: string) => text.length * 6.9, lineHeight: 17.5 };
const besideDecisions = { width: 700, height: 736 };
const phone = { width: 354, height: 576 };

describe.each(caseStudies)("framing the $slug yard", ({ architecture }) => {
  const layout = layoutArchitecture(architecture);

  it("turns to show its buildings' sides beside the decisions, plates clear of each other and of other buildings", () => {
    const frame = frameYard(layout, besideDecisions, lettering);

    expect(frame.azimuth).not.toBe(0);
    expect(frame.platesBelow.size).toBe(0);
    expect(frame.clearance.plates).toBeGreaterThanOrEqual(0);
    expect(frame.clearance.buildings).toBeGreaterThanOrEqual(0);
  });

  it("keeps every plate apart on a phone", () => {
    const frame = frameYard(layout, phone, lettering);

    expect(frame.clearance.plates).toBeGreaterThanOrEqual(0);
    expect(frame.clearance.buildings).toBeGreaterThanOrEqual(0);
  });
});
