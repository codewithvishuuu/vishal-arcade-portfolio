// Analytics only needs the page path; auth callbacks and tracking params carry sensitive query data.
export function sanitizeAnalyticsEvent(event) {
  try {
    const url = new URL(event.url);
    return { ...event, url: `${url.origin}${url.pathname}` };
  } catch {
    return { ...event, url: "/" };
  }
}
