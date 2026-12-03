import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common'
import type { Request, Response } from 'express'

/**
 * The one place that shapes error bodies. The Loop web app shows `message` in a toast
 * (see loop/src/lib/http.ts), so every error answers with:
 *   { statusCode, error, message, path, timestamp }
 * Unexpected errors are logged once here and answered with a generic 500.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name)

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp()
    const request = ctx.getRequest<Request>()
    const response = ctx.getResponse<Response>()

    const isHttp = exception instanceof HttpException
    const statusCode = isHttp ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR

    let message: string | string[] = 'Something went wrong. Please try again.'
    let error = 'Internal Server Error'

    if (isHttp) {
      const body = exception.getResponse()
      if (typeof body === 'string') {
        message = body
        error = exception.name
      } else {
        const { message: bodyMessage, error: bodyError } = body as {
          message?: string | string[]
          error?: string
        }
        message = bodyMessage ?? exception.message
        error = bodyError ?? exception.name
      }
    } else {
      this.logger.error(
        `Unhandled error on ${request.method} ${request.originalUrl}`,
        exception instanceof Error ? exception.stack : String(exception),
      )
    }

    response.status(statusCode).json({
      statusCode,
      error,
      // The web app toasts a single string; validation errors arrive as an array.
      message: Array.isArray(message) ? message.join('; ') : message,
      path: request.originalUrl,
      timestamp: new Date().toISOString(),
    })
  }
}
