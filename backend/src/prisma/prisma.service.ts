import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit() {
    await this.connectWithRetry();
    try {
      await this.$executeRawUnsafe(`ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "avatarUrl" TEXT;`);
    } catch {
      // Bỏ qua nếu cột đã tồn tại
    }
  }

  /** Retry kết nối — Neon free tier tự suspend sau ~5 phút không dùng */
  private async connectWithRetry(retries = 5, delayMs = 2000) {
    for (let i = 1; i <= retries; i++) {
      try {
        await this.$connect();
        return;
      } catch (err) {
        this.logger.warn(`Kết nối database thất bại (lần ${i}/${retries}), thử lại sau ${delayMs}ms...`);
        if (i === retries) throw err;
        await new Promise((r) => setTimeout(r, delayMs));
      }
    }
  }
}
