import { Inject, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Token, TokenStatus } from './entities/token.entity';
import { Repository } from 'typeorm';
import * as erc20abi from './abis/erc-20.abi.json';
import { ethers } from 'ethers';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { RedisClientType } from 'redis';
import { DepositTransaction } from './entities/deposit-onchain.entity';
import { UserWallet } from './entities/user-wallet.entity';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class AppService {
  private redisClient: RedisClientType;
  private readonly logger = new Logger(AppService.name);
  constructor(
    @InjectRepository(Token) private readonly tokenRepo: Repository<Token>,
    @InjectQueue("depositQueue") private readonly depositQueue: Queue,
    @InjectRepository(DepositTransaction)
    private readonly depositRepo: Repository<DepositTransaction>,
    @InjectRepository(UserWallet)
    private readonly walletRepo: Repository<UserWallet>,
    @Inject(CACHE_MANAGER) private cacheManager: Cache
  ) {
    const store = this.cacheManager.store as any;
    this.redisClient = store.client;
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async handleScanTransferEvent() {
    try {
      const tokens = await this.tokenRepo.find({
        where: {
          status: TokenStatus.ACTIVATED,
        },
      });

      for (let index = 0; index < tokens.length; index++) {
        const {
          id,
          chainId,
          tokenAddress,
          decimal,
          rpcScan,
          lastScannedBlock,
          symbol,
        } = tokens[index];
        const provider = new ethers.providers.JsonRpcProvider(rpcScan);
        const batchSize = 2000;
        const lastBlock = await provider.getBlockNumber();
        const fromBlock = lastScannedBlock + 1;
        const toBlock =
          fromBlock + batchSize > lastBlock ? lastBlock : fromBlock + batchSize;
        const contract = new ethers.Contract(tokenAddress, erc20abi, provider);
        const logs = await contract.queryFilter(
          contract.filters.Transfer(),
          fromBlock,
          toBlock,
        );

        for (const log of logs) {
          const { args, transactionHash, blockNumber } = log;
          const to = args?.to?.toLowerCase();
          const from = args?.from?.toLowerCase();
          const value = parseFloat(
            ethers.utils.formatUnits(args?.value, decimal),
          ).toFixed(6);

          if (!(await this.redisClient.sIsMember('known_user_wallets', to.toLowerCase()))) continue;

          const exists = await this.depositRepo.findOneBy({
            txHash: transactionHash,
          });
          if (exists) continue;

          const user = await this.walletRepo.findOneBy({ wallet: to });
           if (!user) continue;
          const deposit = await this.depositRepo.create({
            userId: user.id,
            chainId: chainId,
            tokenSymbol: symbol,
            tokenAddress: tokenAddress,
            txHash: transactionHash,
            amount: parseFloat(value),
            blockNumber,
          });

          const depositSaved = await this.depositRepo.save(deposit);

          this.depositQueue.add(
            'credit-cyclos-payment',
            {
              tokenSymbol: symbol,
              amount: parseFloat(value),
              userEmail: user.email,
              txHash: transactionHash,
              chainId: chainId,
              from: from,
              to: to,
              orderId: depositSaved.id,
            },
            {
              attempts: 5,
              backoff: { type: 'exponential', delay: 5000 },
            },
          );
        }
        await this.tokenRepo.update({ id: id }, { lastScannedBlock: toBlock });
      }
    } catch (error) {
      throw error;
    }
  }
}
