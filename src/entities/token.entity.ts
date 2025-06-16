import {
  Column,
  Entity,
  PrimaryGeneratedColumn
} from 'typeorm';

export enum TokenStatus {
  ACTIVATED = 'activated',
  DISABLED = 'disabled',
}

@Entity()
export class Token {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  chainId: number;

  @Column({ default: 18 })
  decimal: number;

  @Column()
  minPrice: number;

  @Column()
  maxPrice: number;

  @Column()
  symbol: string;

  @Column()
  tokenAddress: string;

  @Column()
  rpc: string;

  @Column()
  minBuy: number;

  @Column({ type: 'enum', enum: TokenStatus, default: TokenStatus.ACTIVATED })
  status: TokenStatus;

  @Column({ default: true })
  buyOnChain: boolean;

  @Column({ default: true })
  buyOffChain: boolean;

  @Column({ default: true })
  sellOnChain: boolean;

  @Column({ default: true })
  sellOffChain: boolean;

  @Column({ default: true })
  payOnChain: boolean;

  @Column({ default: true })
  payOffChain: boolean;

  @Column({ default: '' })
  paymentContract: string;

  @Column()
  rpcScan: string;

  @Column()
  startBlock: number;

  @Column({ default: 0 })
  lastScannedBlock: number;
}
