import { Module } from '@nestjs/common';
import { AppService } from './app.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { join } from 'path';
import { BullModule } from '@nestjs/bullmq';
import { Token } from './entities/token.entity';
import { RedisClientOptions } from 'redis';
import { CacheModule } from '@nestjs/cache-manager';
import { redisStore } from 'cache-manager-redis-yet';
import { ScheduleModule } from '@nestjs/schedule';
import { DepositTransaction } from './entities/deposit-onchain.entity';
import { UserWallet } from './entities/user-wallet.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      useFactory: (configService: ConfigService) => ({
        type: 'mysql',
        host: configService.get('MYSQL_HOST'),
        port: configService.get('MYSQL_PORT'),
        username: configService.get('MYSQL_USERNAME'),
        password: configService.get('MYSQL_PASSWORD'),
        database: configService.get('MYSQL_DATABASE'),
        entities: [join(__dirname, '**/**/**', '*.entity.{ts,js}')],
        migrations: [join(__dirname, '**/**/**', '/migrations/*.{ts,js}')],
        synchronize: false,
      }),
      inject: [ConfigService],
    }),
    BullModule.forRootAsync({
      useFactory: (configService: ConfigService) => ({
        connection: {
          host: configService.get('REDIS_BULLMQ_HOST'),
          port: configService.get('REDIS_BULLMQ_PORT'),
          db: configService.get('REDIS_BULLMQ_DB'),
        },
      }),
      inject: [ConfigService],
    }),
    BullModule.registerQueue({ name: 'depositQueue' }),
    CacheModule.registerAsync<RedisClientOptions>({
      isGlobal: true,
      useFactory: async (configService: ConfigService) => {
        return {
          store: redisStore,
          url: configService.get<string>('REDIS_URL'),
        };
      },
      inject: [ConfigService],
    }),
    ScheduleModule.forRoot(),
    TypeOrmModule.forFeature([Token, DepositTransaction, UserWallet])
  ],
  providers: [AppService],
})
export class AppModule {}
