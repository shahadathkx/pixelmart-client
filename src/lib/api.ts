"use client";

import { authClient } from "@/lib/auth-client";

export type ApiSuccess<T> = {
  success: true;
  data: T;
  message: string;
};

export type ApiFailure = {
  success: false;
  message: string;
  code: string;
};

export type ApiEnvelope<T> = ApiSuccess<T> | ApiFailure;

export type ApiFetchOptions = {
  auth?: "optional" | "required" | "none";
} & RequestInit;

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export class AuthRequiredError extends Error {
  constructor() {
    super("Please log in to continue.");
    this.name = "AuthRequiredError";
  }
}

class NetworkError extends Error {
  constructor() {
    super("Can't reach the server. Please try again.");
    this.name = "NetworkError";
  }
}

type CachedToken = {
  value: string;
  expiresAt: number;
};

let cachedToken: CachedToken | null = null;
let tokenRequest: Promise<string | undefined> | null = null;

function isApiFailure(value: unknown): value is ApiFailure {
  return (
    typeof value === "object" &&
    value !== null &&
    "success" in value &&
    value.success === false &&
    "message" in value &&
    typeof value.message === "string" &&
    "code" in value &&
    typeof value.code === "string"
  );
}

function isApiSuccess<T>(value: unknown): value is ApiSuccess<T> {
  return (
    typeof value === "object" &&
    value !== null &&
    "success" in value &&
    value.success === true &&
    "data" in value &&
    "message" in value &&
    typeof value.message === "string"
  );
}

function serverMessage(value: unknown): string | undefined {
  if (
    typeof value === "object" &&
    value !== null &&
    "message" in value &&
    typeof value.message === "string" &&
    value.message.trim()
  ) {
    return value.message;
  }
  return undefined;
}

function isNetworkFailure(error: unknown): boolean {
  return (
    error instanceof TypeError ||
    (error instanceof Error && /failed to fetch|network|load failed/i.test(error.message))
  );
}

function tokenExpiry(token: string): number | undefined {
  try {
    const payload = token.split(".")[1];
    if (!payload) return undefined;
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "="));
    const claims: unknown = JSON.parse(decoded);
    if (
      typeof claims === "object" &&
      claims !== null &&
      "exp" in claims &&
      typeof claims.exp === "number"
    ) {
      return claims.exp * 1000;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

async function getBearerToken(forceRefresh = false): Promise<string | undefined> {
  const { data: session, error: sessionError } = await authClient.getSession();
  if (sessionError) {
    if (sessionError.status === 401) return undefined;
    throw new ApiError(
      sessionError.message || "Unable to check your session.",
      sessionError.status,
      "AUTH_SESSION_ERROR",
    );
  }
  if (!session?.session) return undefined;

  if (!forceRefresh && cachedToken && cachedToken.expiresAt - 60_000 > Date.now()) {
    return cachedToken.value;
  }
  if (tokenRequest) return tokenRequest;

  tokenRequest = (async () => {
    const { data, error } = await authClient.token();

    if (error) {
      if (error.status === 401) return undefined;
      throw new ApiError(
        error.message || "Unable to retrieve an access token.",
        error.status,
        "AUTH_TOKEN_ERROR",
      );
    }

    const value = data.token;
    const expiresAt = tokenExpiry(value);
    if (expiresAt && expiresAt - 60_000 > Date.now()) {
      cachedToken = { value, expiresAt };
    } else {
      cachedToken = null;
    }
    return value;
  })();

  try {
    return await tokenRequest;
  } finally {
    tokenRequest = null;
  }
}

function handleAuthorizationFailure(status: number) {
  if (typeof window === "undefined") return;

  if (status === 401 && window.location.pathname.startsWith("/login")) return;
  if (status === 403 && window.location.pathname === "/unauthorized") return;

  window.dispatchEvent(
    new CustomEvent("pixelmart:auth-required", {
      detail: {
        status,
        returnTo: `${window.location.pathname}${window.location.search}`,
      },
    }),
  );
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch (error) {
    if (error instanceof SyntaxError) return undefined;
    throw error;
  }
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<ApiEnvelope<T>> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
  if (!baseUrl) {
    throw new Error("NEXT_PUBLIC_API_URL must be configured with the PixelMart API URL.");
  }

  const { auth = "optional", ...init } = options;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${baseUrl}${normalizedPath}`;
  let token: string | undefined;
  if (auth !== "none") {
    try {
      token = await getBearerToken();
    } catch (error) {
      if (!isNetworkFailure(error)) throw error;
      console.error("[apiFetch] Network/CORS failure", { url, error });
      throw new NetworkError();
    }
    if (!token && auth === "required") throw new AuthRequiredError();
  }

  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  headers.delete("Authorization");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  if (
    init.body &&
    typeof FormData !== "undefined" &&
    !(init.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const request = async (bearer: string | undefined) => {
    const requestHeaders = new Headers(headers);
    if (bearer) requestHeaders.set("Authorization", `Bearer ${bearer}`);
    else requestHeaders.delete("Authorization");
    try {
      return await fetch(url, {
        ...init,
        cache: init.cache ?? "no-store",
        credentials: "omit",
        headers: requestHeaders,
      });
    } catch (error) {
      console.error("[apiFetch] Network/CORS failure", { url, error });
      if (error instanceof TypeError) throw new NetworkError();
      throw error;
    }
  };

  let response = await request(token);
  if (response.status === 401 && token && auth !== "none") {
    cachedToken = null;
    try {
      token = await getBearerToken(true);
    } catch (error) {
      if (!isNetworkFailure(error)) throw error;
      console.error("[apiFetch] Network/CORS failure", { url, error });
      throw new NetworkError();
    }
    if (token) response = await request(token);
  }
  const payload = await readJson(response);

  if (
    auth !== "none" &&
    (response.status === 401 || response.status === 403)
  ) {
    handleAuthorizationFailure(response.status);
  }

  if (!response.ok) {
    console.error("[apiFetch] HTTP error", { status: response.status, url });
    const message =
      serverMessage(payload) ?? `The request failed with status ${response.status}.`;
    const code = isApiFailure(payload) ? payload.code : `HTTP_${response.status}`;
    throw new ApiError(message, response.status, code);
  }

  if (isApiFailure(payload)) {
    throw new ApiError(payload.message, response.status, payload.code);
  }

  if (!isApiSuccess<T>(payload)) {
    throw new ApiError(
      "The server returned an invalid response.",
      response.status,
      "INVALID_API_RESPONSE",
    );
  }

  return payload;
}
