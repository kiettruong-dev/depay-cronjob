import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { DepositTransaction } from './deposit-onchain.entity';

@Entity()
export class UserWallet {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ unique: true })
    email: string;

    @Column()
    wallet: string;

    @CreateDateColumn()
    createdAt: Date;
    
    @UpdateDateColumn()
    updatedAt: Date;

    @OneToMany(() => DepositTransaction, (transaction) => transaction.user, {
        cascade: true,
    })
    depositTransactions: DepositTransaction[];
}