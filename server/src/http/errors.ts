import type { ContentfulStatusCode } from 'hono/utils/http-status'

/** Expected failure with a message safe to show to the user. Anything else becomes a generic 500. */
export class AppError extends Error {
  constructor(
    message: string,
    readonly status: ContentfulStatusCode,
  ) {
    super(message)
    this.name = new.target.name
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400)
  }
}

export class NotFoundError extends AppError {
  constructor(message: string) {
    super(message, 404)
  }
}

/** Pluggy refused or could not serve the request. */
export class UpstreamError extends AppError {
  constructor(
    message: string,
    readonly cause: unknown,
    status: ContentfulStatusCode = 502,
  ) {
    super(message, status)
  }
}
