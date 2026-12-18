import { Inject, Injectable } from '@nestjs/common';
import type { IndicadorSalud } from '../../domain/index.js';
import { REDIS_CLIENT, type RedisCine } from './redis.provider.js';

@Injectable()
export class RedisHealthIndicator implements IndicadorSalud {
  readonly nombre = 'redis';

  constructor(@Inject(REDIS_CLIENT) private readonly redis: RedisCine) {}

  async verificar(): Promise<boolean> {
    if (this.redis.status !== 'ready') return false;
    try {
      return (await this.redis.ping()) === 'PONG';
    } catch {
      return false;
    }
  }
}
