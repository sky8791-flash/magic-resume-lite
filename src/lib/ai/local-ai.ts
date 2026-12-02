import { handleTextRequest } from "./handle-text";
import { handleModelsRequest } from "./handle-models";
import { handleResumeImport } from "./handle-import";

/**
 * Browser-side stand-in for the removed `/api/*` routes.
 *
 * The original app posted to Node handlers that existed only to work around
 * CORS and to keep API keys off the client. Keys were always stored in
 * localStorage anyway, so the handlers are now executed in the page: each
 * call builds a real `Request`, runs the ported handler, and returns its
 * `Response`. Callers keep using ordinary `fetch`-shaped code.
 */
const ENDPOINTS = {
  "/api/polish": (request: Request) => handleTextRequest(request, "polish"),
  "/api/grammar": (request: Request) => handleTextRequest(request, "grammar"),
  "/api/ai-test": (request: Request) => handleTextRequest(request, "test"),
  "/api/models": (request: Request) => handleModelsRequest(request),
  "/api/resume-import": (request: Request) => handleResumeImport(request)
} as const;

export type LocalAIEndpoint = keyof typeof ENDPOINTS;

export async function localAI(
  input: string | URL,
  init?: RequestInit
): Promise<Response> {
  const path = String(input);
  const handler = ENDPOINTS[path as LocalAIEndpoint];

  if (!handler) {
    // Anything else keeps using the network (third-party PDF export, fonts).
    return fetch(input as RequestInfo, init);
  }

  const request = new Request(new URL(path, window.location.origin), {
    method: init?.method ?? "POST",
    headers: init?.headers as HeadersInit | undefined,
    body: init?.body as BodyInit | undefined,
    signal: init?.signal ?? undefined
  });

  return handler(request);
}

/** Type-compatible with `typeof fetch`, so it can be passed to fetchAIClient. */
export const localAIFetch: typeof fetch = (input, init) =>
  localAI(input as string | URL, init);
