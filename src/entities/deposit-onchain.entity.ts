import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { UserWallet } from './user-wallet.entity';

@Entity()
export class DepositTransaction {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    userId: string; 

    @Column()
    chainId: number;

    @Column()
    tokenAddress: string; 

    @Column()
    tokenSymbol: string; 

    @Column()
    txHash: string;

    @Column({ type: 'decimal', precision: 18, scale: 6, default: 0 })
    amount: number;

    @Column()
    blockNumber: number;

    @ManyToOne(() => UserWallet, (user) => user.depositTransactions)
    user: UserWallet;
}
