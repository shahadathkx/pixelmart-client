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
  auth?: boolean;
};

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

async function getBearerToken(): Promise<string | undefined> {
  const { data, error } = await authClient.token();

  if (error) {
    if (error.status === 401) return undefined;
    throw new ApiError(
      error.message || "Unable to retrieve an access token.",
      error.status,
      "AUTH_TOKEN_ERROR",
    );
  }

  return data.token;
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
  init: RequestInit = {},
  options: ApiFetchOptions = {},
): Promise<ApiEnvelope<T>> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!baseUrl) {
    throw new Error("NEXT_PUBLIC_API_URL must be configured.");
  }

  const token = options.auth === false ? undefined : await getBearerToken();
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  if (
    init.body &&
    typeof FormData !== "undefined" &&
    !(init.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const response = await fetch(
    `${baseUrl.replace(/\/+$/, "")}${normalizedPath}`,
    {
      ...init,
      cache: init.cache ?? "no-store",
      credentials: "omit",
      headers,
    },
  );
  const payload = await readJson(response);

  if (response.status === 401 || response.status === 403) {
    handleAuthorizationFailure(response.status);
  }

  if (!response.ok) {
    const message = isApiFailure(payload)
      ? payload.message
      : `The request failed with status ${response.status}.`;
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
