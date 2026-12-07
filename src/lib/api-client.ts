import { z } from 'zod';

export interface ApiError {
  code: string;
  message: string;
  fields?: Record<string, string>;
}

const errorSchema = z.object({
  code: z.string(),
  message: z.string(),
  fields: z.record(z.string(), z.string()).optional(),
});

export class ApiRequestError extends Error {
  constructor(
    public readonly details: ApiError,
    public readonly status: number,
    public readonly data?: unknown,
  ) {
    super(details.message);
  }
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  // The development proxy keeps cookie-authenticated requests on the frontend origin.
  const base = import.meta.env.VITE_API_BASE_URL || '/api/v1';
  let response: Response;

  try {
    response = await fetch(`${base}${path}`, {
      ...options,
      credentials: 'include',
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });
  } catch (error) {
    // Route/filter changes deliberately abort requests; preserve that cancellation.
    if (options.signal?.aborted) {
      throw error;
    }

    throw new ApiRequestError(
      {
        code: 'NETWORK_ERROR',
        message: 'We could not reach the server. Please try again.',
      },
      0,
    );
  }

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    const parsed = errorSchema.safeParse(body?.error);
    throw new ApiRequestError(
      parsed.success
        ? parsed.data
        : {
            code: 'REQUEST_FAILED',
            message: 'Something went wrong. Please try again.',
          },
      response.status,
      body?.data,
    );
  }

  if (!body || !('data' in body)) {
    throw new ApiRequestError(
      {
        code: 'INVALID_RESPONSE',
        message: 'The server returned an unexpected response.',
      },
      502,
    );
  }

  return body.data as T;
}

export const toApiError = (error: unknown): ApiError =>
  error instanceof ApiRequestError
    ? error.details
    : {
        code: 'REQUEST_FAILED',
        message: 'Something went wrong. Please try again.',
      };
