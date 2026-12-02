// Build-time switches; with one off, nothing on the site points at it and its route answers 404.
const switches = {
  informationDesk: false,
};

export type Feature = keyof typeof switches;

export const features: Readonly<Record<Feature, boolean>> = switches;
