import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { Response } from 'express';

/** Envelope loi thong nhat { error: { code, message, details? } }. Khong lo stack trace. */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse() as string | Record<string, unknown>;
      const message =
        typeof body === 'string' ? body : ((body['message'] as string) ?? exception.message);
      const details =
        typeof body === 'object' && body['message'] instanceof Array ? body['message'] : undefined;
      res
        .status(status)
        .json({ error: { code: HttpStatus[status] ?? 'ERROR', message, ...(details ? { details } : {}) } });
      return;
    }
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: 'Loi he thong, vui long thu lai.' },
    });
  }
}
