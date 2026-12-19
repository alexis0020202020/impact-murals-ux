/**
 * Delivery of a finished brief to Netlify Forms.
 *
 * The form is registered by src/components/brief/BriefRegistration.astro (the
 * only place Netlify looks) and the browser posts to the site's own origin,
 * whatever page the brief was opened on. Without attachments the request is the
 * plain urlencoded post the site has used since the form went live; only with
 * attachments does it become multipart.
 *
 * A 2xx answer means the endpoint accepted the request. It does not prove an
 * email was delivered, and nothing here claims it did.
 */
import { FORM_NAME, NETLIFY_FIELDS, NETLIFY_FILE_FIELDS, type BriefPayload } from "./engine";

export type Fetcher = typeof fetch;

export interface SendOptions {
  endpoint?: string;
  fetchImpl?: Fetcher;
  files?: File[];
  timeoutMs?: number;
}

export function encodeUrl(payload: BriefPayload): string {
  const body = new URLSearchParams({ "form-name": FORM_NAME });
  for (const field of NETLIFY_FIELDS) body.set(field, String(payload[field] ?? ""));
  return body.toString();
}

export function encodeMultipart(payload: BriefPayload, files: File[]): FormData {
  const body = new FormData();
  body.set("form-name", FORM_NAME);
  for (const field of NETLIFY_FIELDS) body.set(field, String(payload[field] ?? ""));
  files.slice(0, NETLIFY_FILE_FIELDS.length).forEach((file, index) => body.set(NETLIFY_FILE_FIELDS[index]!, file, file.name));
  return body;
}

async function post(body: BodyInit, headers: HeadersInit, { endpoint = "/", fetchImpl = globalThis.fetch, timeoutMs = 15000 }: SendOptions) {
  // Same-origin paths only: a brief is never sent to a configured or injected host.
  if (typeof endpoint !== "string" || !/^\/[A-Za-z0-9/_.-]*$/.test(endpoint) || endpoint.startsWith("//")) {
    throw new Error("The form endpoint must be a same-origin path.");
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(endpoint, { method: "POST", headers, body, credentials: "same-origin", signal: controller.signal });
    if (!response.ok) throw new Error(`The form service returned HTTP ${response.status}.`);
  } finally {
    clearTimeout(timer);
  }
}

export type SendResult = { status: "accepted"; attachments: "sent" | "none" | "dropped" };

/**
 * Sends the brief. If attachments make the request fail, it is sent once more
 * without them, so a heavy or unsupported file never costs the studio the brief
 * itself; the result says the files were dropped so the visitor can be told.
 */
export async function sendBrief(payload: BriefPayload, options: SendOptions = {}): Promise<SendResult> {
  const files = options.files ?? [];
  if (files.length === 0) {
    await post(encodeUrl(payload), { "Content-Type": "application/x-www-form-urlencoded" }, options);
    return { status: "accepted", attachments: "none" };
  }
  try {
    // No Content-Type header: the browser sets the multipart boundary itself.
    await post(encodeMultipart(payload, files), {}, { ...options, timeoutMs: options.timeoutMs ?? 30000 });
    return { status: "accepted", attachments: "sent" };
  } catch {
    // The summary named the files as attached; say plainly that they did not arrive.
    const summary = payload.summary
      .split("\n")
      .map((line) => (line.startsWith("Files attached:") ? line.replace("Files attached:", "Files the visitor tried to attach, NOT received:") : line))
      .join("\n");
    await post(encodeUrl({ ...payload, summary }), { "Content-Type": "application/x-www-form-urlencoded" }, options);
    return { status: "accepted", attachments: "dropped" };
  }
}
