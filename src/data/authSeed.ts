import type { UserRole } from '@/lib/constants/app';

export interface SeedShop {
  readonly id: string;
  readonly name: string;
  readonly businessType: string;
  readonly phone: string;
  readonly address: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface SeedUser {
  readonly id: string;
  readonly shopId: string;
  readonly fullName: string;
  readonly phone: string;
  readonly role: UserRole;
  readonly demoPassword: string;
  readonly demoPin: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

const SEED_TIMESTAMP = '2026-12-01T08:00:00.000Z';

export const SEED_SHOPS: readonly SeedShop[] = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    name: 'মা-বাবা এন্টারপ্রাইজ',
    businessType: 'মুদি ও জেনারেল স্টোর',
    phone: '01711112233',
    address: 'চকবাজার রোড, ঢাকা',
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    name: 'করিম কসমেটিকস ও ভ্যারাইটিজ',
    businessType: 'কসমেটিকস ও পার্সোনাল কেয়ার',
    phone: '01819223344',
    address: 'নিউ মার্কেট, চট্টগ্রাম',
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
];

export const SEED_USERS: readonly SeedUser[] = [
  {
    id: '22222222-2222-4222-8222-222222222201',
    shopId: '11111111-1111-4111-8111-111111111101',
    fullName: 'মোঃ করিম উদ্দিন',
    phone: '01711112233',
    role: 'owner',
    demoPassword: 'demo1234',
    demoPin: '1234',
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    shopId: '11111111-1111-4111-8111-111111111101',
    fullName: 'রাশেদ করিম',
    phone: '01819223344',
    role: 'manager',
    demoPassword: 'demo2345',
    demoPin: '2345',
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: '22222222-2222-4222-8222-222222222203',
    shopId: '11111111-1111-4111-8111-111111111102',
    fullName: 'সুমাইয়া আক্তার',
    phone: '01912334455',
    role: 'cashier',
    demoPassword: 'demo3456',
    demoPin: '3456',
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
];
