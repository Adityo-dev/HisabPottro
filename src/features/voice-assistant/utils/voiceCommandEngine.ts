import { customerRepository } from '@/features/customers/repository/customerRepository';
import { dashboardRepository } from '@/features/dashboard/repository/dashboardRepository';
import { expenseRepository } from '@/features/expenses/repository/expenseRepository';
import { inventoryRepository } from '@/features/inventory/repository/inventoryRepository';
import { salesRepository } from '@/features/sales/repository/salesRepository';
import { supplierRepository } from '@/features/suppliers/repository/supplierRepository';
import { tokenStorage } from '@/lib/api/tokenStorage';
import { type AppLocale, useSessionStore } from '@/lib/stores/session.store';
import { formatPaisa, parseInputToPaisa } from '@/lib/utils/currency';
import {
  normalizeDigitsToEnglish,
  parseBilingualNumber,
  toLocaleDigits,
} from '@/lib/utils/digits';
import { formatQuantity } from '@/lib/utils/number';

import { voiceRepository } from '../repository/voiceRepository';
import type {
  PendingVoiceAction,
  VoiceConversationTurn,
  VoicePresetCommand,
  VoiceResolutionResult,
} from '../types/voice.types';

export const VOICE_PRESET_COMMANDS: readonly VoicePresetCommand[] = [
  {
    id: 'today-sales',
    label: 'আজকের বিক্রি ও লাভ',
    commandText: 'আজকের মোট বিক্রি, ক্যাশ ও লাভ কত?',
    hint: 'দৈনিক বিক্রি এবং ক্যাশ ব্যালেন্স দেখবে',
  },
  {
    id: 'top-selling',
    label: 'বেশি বিক্রিত পণ্য',
    commandText: 'কোন প্রোডাক্টটা এখন পর্যন্ত বেশি সেল হয়েছে?',
    hint: 'সর্বোচ্চ বিক্রিত পণ্যের তালিকা',
  },
  {
    id: 'custom-least-expense',
    label: 'কম বিক্রি ও খরচ',
    commandText: 'গত মাসের ১ তারিখ থেকে ১৫ তারিখের মধ্যে সবচেয়ে কম বিক্রি হওয়া ৩টা পণ্য আর ওই ১৫ দিনের মোট খরচ একসাথে বলো',
    hint: 'কাস্টম তারিখ ও যৌথ বিশ্লেষণ',
  },
  {
    id: 'low-stock',
    label: 'কম স্টক পণ্য',
    commandText: 'কম স্টকের পণ্যের তালিকা দেখাও',
    hint: 'যেসব পণ্য দ্রুত কিনতে হবে',
  },
  {
    id: 'top-due',
    label: 'সর্বোচ্চ বাকি',
    commandText: 'কোন কাস্টমারের কাছে বাকি বেশি?',
    hint: 'বাকি-খাতার শীর্ষ তালিকা',
  },
  {
    id: 'rice-stock',
    label: 'মিনিকেট চালের স্টক',
    commandText: 'মিনিকেট চালের দাম ও স্টক কত?',
    hint: 'নির্দিষ্ট পণ্যের দর ও পরিমাণ',
  },
  {
    id: 'cash-balance',
    label: 'মোট নগদ টাকা',
    commandText: 'দোকানের মোট ক্যাশ ও অ্যাকাউন্ট ব্যালেন্স কত?',
    hint: 'নগদ, বিকাশ ও ব্যাংকের মোট স্থিতি',
  },
  {
    id: 'add-expense',
    label: 'খরচ যোগ করুন',
    commandText: 'দোকানের চা নাস্তা খরচ ২৫০ টাকা লিখ',
    hint: 'নিশ্চিত করে সরাসরি খরচে যুক্ত হবে',
  },
] as const;

export const VOICE_PRESET_COMMANDS_EN: readonly VoicePresetCommand[] = [
  {
    id: 'today-sales',
    label: "Today's Sales & Profit",
    commandText: "What are today's total sales, cash, and profit?",
    hint: 'Shows daily sales and cash balance',
  },
  {
    id: 'top-selling',
    label: 'Top Selling Item',
    commandText: 'Which product sold the most so far?',
    hint: 'Best selling products by quantity & revenue',
  },
  {
    id: 'custom-least-expense',
    label: 'Slow Items & Expense',
    commandText: 'From the 1st to 15th of last month, tell me the 3 least sold products and total expenses together',
    hint: 'Custom dates & multi-part analytics',
  },
  {
    id: 'low-stock',
    label: 'Low Stock Items',
    commandText: 'Show low stock products list',
    hint: 'Items that need urgent restocking',
  },
  {
    id: 'top-due',
    label: 'Customer Dues',
    commandText: 'Which customer has pending due?',
    hint: 'Summary of credit receivables',
  },
  {
    id: 'rice-stock',
    label: 'Check Product Stock',
    commandText: 'Check price and stock for Miniket Rice',
    hint: 'Specific product rate and quantity',
  },
  {
    id: 'cash-balance',
    label: 'Cash Balance',
    commandText: 'What is the total cash and account balance?',
    hint: 'Cash, bKash, Nagad & bank summary',
  },
  {
    id: 'add-expense',
    label: 'Record Expense',
    commandText: 'Record tea snacks expense 250 taka',
    hint: 'Confirm to save directly to Expenses',
  },
] as const;

export function getVoicePresetCommands(
  locale?: AppLocale
): readonly VoicePresetCommand[] {
  const active = locale ?? useSessionStore.getState().locale;
  return active === 'en' ? VOICE_PRESET_COMMANDS_EN : VOICE_PRESET_COMMANDS;
}

async function hasAuthenticatedSession(): Promise<boolean> {
  if (tokenStorage.getAccessToken()) {
    return true;
  }
  const refresh = await tokenStorage.getRefreshToken();
  return Boolean(refresh);
}

async function processCommandLocally(
  rawCommand: string,
  shopId: string,
  activeLocale: AppLocale
): Promise<VoiceResolutionResult> {
  const isBn = activeLocale === 'bn';
  const recognizedText = rawCommand.trim();
  const normalized = normalizeDigitsToEnglish(recognizedText).toLowerCase();

  if (!recognizedText) {
    return {
      intent: 'unknown',
      recognizedText: '',
      replyText: isBn
        ? 'কোনো কথা শোনা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন বা প্রশ্ন লিখুন।'
        : 'No speech detected. Please try again or type your question.',
      pendingAction: null,
    };
  }

  if (
    (normalized.includes('খরচ') ||
      normalized.includes('expense') ||
      normalized.includes('spend') ||
      normalized.includes('cost')) &&
    /\d/.test(normalized) &&
    (normalized.includes('টাকা') ||
      normalized.includes('লিখ') ||
      normalized.includes('যোগ') ||
      normalized.includes('tk') ||
      normalized.includes('taka') ||
      normalized.includes('add') ||
      normalized.includes('record'))
  ) {
    const numMatch = normalized.match(/\d+(?:\.\d+)?/);
    const parsedAmount = numMatch ? parseBilingualNumber(numMatch[0]) : null;
    if (parsedAmount && parsedAmount > 0) {
      const amountPaisa = parseInputToPaisa(String(parsedAmount));
      const cleanedTitle =
        recognizedText
          .replace(/[০-৯0-9.,]+/g, '')
          .replace(
            /(টাকা|লিখুন|লিখ|যোগ করুন|হিসাব করুন|দোকানের|taka|tk|add|record|expense|cost|of|for)/gi,
            ''
          )
          .trim() ||
        (isBn ? 'দৈনিক খরচ (ভয়েস এন্ট্রি)' : 'Daily Expense (Voice Entry)');

      const amountText = formatPaisa(amountPaisa, { bengaliDigits: isBn });
      return {
        intent: 'add_expense',
        recognizedText,
        replyText: isBn
          ? `"${cleanedTitle}" বাবদ ${amountText} খরচ হিসেবে সংরক্ষণ করতে চান?`
          : `Save "${cleanedTitle}" for ${amountText} as an expense?`,
        pendingAction: {
          kind: 'create_expense',
          title: cleanedTitle,
          amountPaisa,
          paymentMethod: 'cash',
          summaryText: isBn
            ? `${cleanedTitle} — ${amountText} (নগদ ক্যাশ)`
            : `${cleanedTitle} — ${amountText} (Cash)`,
        },
      };
    }
  }

  if (
    normalized.includes('কম স্টক') ||
    normalized.includes('স্টক শেষ') ||
    normalized.includes('শর্ট') ||
    normalized.includes('low stock') ||
    normalized.includes('out of stock') ||
    normalized.includes('shortage')
  ) {
    const overview = await inventoryRepository.getInventoryOverview(shopId);
    const outCount = overview.valuation.outOfStockCount;
    const lowCount = overview.valuation.lowStockCount;
    const topNames = overview.items
      .filter((item) => item.currentStock <= item.minStock)
      .slice(0, 3)
      .map(
        (item) =>
          `${item.name} (${formatQuantity(item.currentStock, item.baseUnit, isBn)})`
      )
      .join(', ');

    const replyText =
      overview.items.length === 0
        ? isBn
          ? 'এই মুহূর্তে কোনো পণ্যের স্টক কম বা শেষ নেই।'
          : 'No products are currently low or out of stock.'
        : isBn
          ? `মোট ${toLocaleDigits(lowCount, activeLocale)} টি পণ্য কম স্টকে এবং ${toLocaleDigits(outCount, activeLocale)} টি স্টক শেষে আছে। জরুরি পণ্য: ${topNames}।`
          : `${toLocaleDigits(lowCount, activeLocale)} products are low stock and ${toLocaleDigits(outCount, activeLocale)} are out of stock. Priority items: ${topNames}.`;

    return {
      intent: 'low_stock',
      recognizedText,
      replyText,
      pendingAction: null,
    };
  }

  if (
    normalized.includes('বাকি') ||
    normalized.includes('পাওনা') ||
    normalized.includes('কাস্টমার') ||
    normalized.includes('due') ||
    normalized.includes('receivable') ||
    normalized.includes('customer')
  ) {
    const customers = await customerRepository.getCustomers(shopId, {
      dueOnly: true,
    });
    const totalDue = customers.reduce((sum, c) => sum + c.currentDuePaisa, 0);
    const top = customers.slice(0, 3);
    const topText = top
      .map(
        (c) =>
          `${c.name} (${formatPaisa(c.currentDuePaisa, { bengaliDigits: isBn })})`
      )
      .join(', ');

    const replyText =
      customers.length === 0
        ? isBn
          ? 'কোনো কাস্টমারের কাছে বর্তমানে বাকি পাওনা নেই।'
          : 'No customers currently have pending due.'
        : isBn
          ? `${toLocaleDigits(customers.length, activeLocale)} জন কাস্টমারের কাছে মোট ${formatPaisa(totalDue, { bengaliDigits: isBn })} বাকি পাওনা রয়েছে। শীর্ষ বাকি: ${topText}।`
          : `${toLocaleDigits(customers.length, activeLocale)} customers owe a total of ${formatPaisa(totalDue, { bengaliDigits: isBn })}. Top dues: ${topText}.`;

    return {
      intent: 'customer_due',
      recognizedText,
      replyText,
      pendingAction: null,
    };
  }

  if (
    normalized.includes('আজকের') ||
    normalized.includes('বিক্রি') ||
    normalized.includes('লাভ') ||
    normalized.includes('ক্যাশ') ||
    normalized.includes('ব্যালেন্স') ||
    normalized.includes('today') ||
    normalized.includes('sale') ||
    normalized.includes('profit') ||
    normalized.includes('cash') ||
    normalized.includes('balance')
  ) {
    const summary = await dashboardRepository.getSummary(shopId, 'today');
    return {
      intent: 'today_summary',
      recognizedText,
      replyText: isBn
        ? `আজ ${toLocaleDigits(summary.periodSalesCount, activeLocale)} টি চালানে মোট বিক্রি ${formatPaisa(summary.periodSalesPaisa, { bengaliDigits: true })} এবং নিট লাভ ${formatPaisa(summary.periodNetProfitPaisa, { bengaliDigits: true })}। হাতে ও অ্যাকাউন্টে মোট ক্যাশ রয়েছে ${formatPaisa(summary.totalCashPaisa, { bengaliDigits: true })}।`
        : `Today across ${toLocaleDigits(summary.periodSalesCount, activeLocale)} invoices: total sales ${formatPaisa(summary.periodSalesPaisa, { bengaliDigits: false })}, net profit ${formatPaisa(summary.periodNetProfitPaisa, { bengaliDigits: false })}. Total cash & accounts balance: ${formatPaisa(summary.totalCashPaisa, { bengaliDigits: false })}.`,
      pendingAction: null,
    };
  }

  const cleanedProductTerm = recognizedText
    .replace(
      /(দাম|স্টক|কত|আছে|কি|এর|পণ্য|দেখাও|বলো|price|stock|check|how|much|and|for|of|\?)/gi,
      ''
    )
    .trim();

  if (cleanedProductTerm.length >= 2) {
    const products = await salesRepository.getPosProducts(shopId, {
      search: cleanedProductTerm,
    });
    if (products.length > 0) {
      const top = products[0]!;
      return {
        intent: 'product_check',
        recognizedText,
        replyText: isBn
          ? `"${top.name}" এর বর্তমান স্টক ${formatQuantity(top.currentStock, top.baseUnit, true)} এবং খুচরা বিক্রয়মূল্য প্রতি ${top.baseUnit} ${formatPaisa(top.sellingPricePaisa, { bengaliDigits: true })}।`
          : `"${top.name}" has ${formatQuantity(top.currentStock, top.baseUnit, false)} in stock, priced at ${formatPaisa(top.sellingPricePaisa, { bengaliDigits: false })}.`,
        pendingAction: null,
      };
    }
  }

  return {
    intent: 'unknown',
    recognizedText,
    replyText: isBn
      ? 'আপনার কথা বুঝতে পেরেছি, তবে সঠিক তথ্য খুঁজে পেতে "আজকের বিক্রি", "কম স্টক", "বাকি পাওনা" বা কোনো পণ্যের নাম উল্লেখ করে জিজ্ঞাসা করুন।'
      : 'Please ask about "today\'s sales", "low stock", "customer due", or mention a specific product name.',
    pendingAction: null,
  };
}

export function detectVoiceConfirmOrCancel(
  rawText: string
): 'confirm' | 'cancel' | null {
  const cleaned = normalizeDigitsToEnglish(rawText)
    .toLowerCase()
    .replace(/[।.,!?'"`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return null;

  const words = cleaned.split(' ').filter(Boolean);
  if (words.length > 6 || /\d/.test(cleaned)) {
    return null;
  }

  const cancelPatterns = [
    'না',
    'নাহ',
    'না ভাই',
    'বাদ দাও',
    'বাদ',
    'বাতিল',
    'বাতিল করো',
    'বাতিল কর',
    'থাক',
    'লাগবে না',
    'দরকার নেই',
    'ক্যানসেল',
    'no',
    'nope',
    'cancel',
    'stop',
    'discard',
  ];
  if (cancelPatterns.some((p) => cleaned === p || words.includes(p))) {
    return 'cancel';
  }

  const confirmPatterns = [
    'হ্যাঁ',
    'হ্যা',
    'জি',
    'হুম',
    'হবে',
    'ঠিক আছে',
    'লিখো',
    'লিখ',
    'লিখে রাখো',
    'লিখে রাখ',
    'রাখো',
    'দাও',
    'সংরক্ষণ',
    'সংরক্ষণ করো',
    'সেভ',
    'সেভ করো',
    'কনফার্ম',
    'নিশ্চিত',
    'ওকে',
    'yes',
    'yeah',
    'yep',
    'ok',
    'okay',
    'confirm',
    'save',
  ];
  if (confirmPatterns.some((p) => cleaned === p || words.includes(p))) {
    return 'confirm';
  }

  return null;
}

export async function processBanglaVoiceCommand(
  rawCommand: string,
  shopId: string,
  localeOverride?: AppLocale,
  recentTurns?: readonly VoiceConversationTurn[]
): Promise<VoiceResolutionResult> {
  const activeLocale = localeOverride ?? useSessionStore.getState().locale;
  if (await hasAuthenticatedSession()) {
    return voiceRepository.interpretCommand({
      text: rawCommand,
      locale: activeLocale,
      recentTurns,
    });
  }
  return processCommandLocally(rawCommand, shopId, activeLocale);
}

export async function processAudioVoiceCommand(params: {
  readonly audioBase64: string;
  readonly mimeType: string;
  readonly locale?: AppLocale;
  readonly recentTurns?: readonly VoiceConversationTurn[];
}): Promise<VoiceResolutionResult> {
  const activeLocale = params.locale ?? useSessionStore.getState().locale;
  return voiceRepository.interpretCommand({
    audioBase64: params.audioBase64,
    mimeType: params.mimeType,
    locale: activeLocale,
    recentTurns: params.recentTurns,
  });
}

export async function commitVoiceExpenseAction(
  shopId: string,
  userId: string,
  title: string,
  amountPaisa: number
): Promise<string> {
  const isBn = useSessionStore.getState().locale === 'bn';
  const categories = await expenseRepository.getExpenseCategories(shopId);
  const categoryId = categories[0]?.id;
  if (!categoryId) {
    throw new Error(
      isBn ? 'খরচের কোনো খাত পাওয়া যায়নি' : 'No expense category found'
    );
  }
  return expenseRepository.createExpense(shopId, userId, {
    categoryId,
    title,
    amountPaisa,
    paymentMethod: 'cash',
    note: isBn
      ? 'বাংলা ভয়েস অ্যাসিস্ট্যান্ট থেকে সংরক্ষিত'
      : 'Recorded via Voice Assistant',
  });
}

export async function executeVoicePendingAction(
  shopId: string,
  userId: string,
  action: PendingVoiceAction
): Promise<string> {
  if (await hasAuthenticatedSession()) {
    const res = await voiceRepository.executeAction(action);
    return res.entityId;
  }

  switch (action.kind) {
    case 'create_expense':
      return commitVoiceExpenseAction(
        shopId,
        userId,
        action.title,
        action.amountPaisa
      );
    case 'collect_due':
      return customerRepository.collectDue(shopId, userId, {
        customerId: action.customerId,
        method: action.method,
        amountPaisa: action.amountPaisa,
        note: null,
      });
    case 'add_customer_due':
      return customerRepository.addCustomerDue(shopId, {
        customerId: action.customerId,
        amountPaisa: action.amountPaisa,
        note: null,
      });
    case 'pay_supplier':
      return supplierRepository.paySupplier(shopId, userId, {
        supplierId: action.supplierId,
        method: action.method,
        amountPaisa: action.amountPaisa,
        note: null,
      });
  }
}
