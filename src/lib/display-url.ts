// An address as people read it: no scheme, no "www.", no trailing slash.
export function displayUrl(url: string): string {
  const { host, pathname } = new URL(url);
  return `${host.replace(/^www\./, "")}${pathname}`.replace(/\/$/, "");
}
