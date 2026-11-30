import { ExceptionFilter, Catch, ArgumentsHost, HttpStatus, Logger } from '@nestjs/common';
import { Response } from 'express';

/** Bắt lỗi Prisma P1001 — database Neon đang thức dậy (free tier tự suspend) */
@Catch()
export class PrismaExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    // P1001: Can't reach database server
    if (exception?.code === 'P1001') {
      this.logger.warn('Database đang thức dậy (Neon suspend), vui lòng thử lại...');
      return response.status(HttpStatus.SERVICE_UNAVAILABLE).json({
        statusCode: 503,
        message: 'Server đang khởi động lại, vui lòng thử lại sau vài giây.',
        error: 'Service Unavailable',
      });
    }

    // Các lỗi khác — giữ nguyên hành vi mặc định của NestJS
    const status = exception?.getStatus?.() ?? HttpStatus.INTERNAL_SERVER_ERROR;
    const message = exception?.getResponse?.() ?? exception?.message ?? 'Internal server error';
    response.status(status).json(
      typeof message === 'object' ? message : { statusCode: status, message },
    );
  }
}
