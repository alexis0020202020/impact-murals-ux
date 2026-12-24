/**
 * Audience and enquiry measurement. Off unless PUBLIC_UMAMI_WEBSITE_ID is set in
 * the build environment: no script is loaded and the privacy notice says so.
 */
export const measurementId: string = (import.meta.env.PUBLIC_UMAMI_WEBSITE_ID ?? "").trim();
