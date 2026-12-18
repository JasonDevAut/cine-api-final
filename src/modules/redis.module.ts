import { Global, Inject, Module, type OnApplicationShutdown } from '@nestjs/common';
import { CACHE_PORT } from '../domain/index.js';
import { RedisCacheAdapter } from '../infrastructure/redis/redis-cache.adapter.js';
import { RedisHealthIndicator } from '../infrastructure/redis/redis.health.js';
import {
  REDIS_CLIENT,
  redisClientProvider,
  type RedisCine,
} from '../infrastructure/redis/redis.provider.js';

/** Redis: cliente (factory) y caché expuesta como puerto del dominio. */
@Global()
@Module({
  providers: [
    redisClientProvider,
    { provide: CACHE_PORT, useClass: RedisCacheAdapter },
    RedisHealthIndicator,
  ],
  exports: [REDIS_CLIENT, CACHE_PORT, RedisHealthIndicator],
})
export class RedisModule implements OnApplicationShutdown {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: RedisCine) {}

  async onApplicationShutdown(): Promise<void> {
    this.redis.disconnect();
  }
}
