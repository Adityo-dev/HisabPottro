import { customerRepository } from '@/features/customers/repository/customerRepository';
import { dashboardRepository } from '@/features/dashboard/repository/dashboardRepository';
import { expenseRepository } from '@/features/expenses/repository/expenseRepository';
import { inventoryRepository } from '@/features/inventory/repository/inventoryRepository';
import { salesRepository } from '@/features/sales/repository/salesRepository';
import { formatPaisa, parseInputToPaisa } from '@/lib/utils/currency';
import { normalizeDigitsToEnglish, parseBilingualNumber, toBengaliDigits } from '@/lib/utils/digits';
import { formatQuantity } from '@/lib/utils/number';

import type {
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

export async function processBanglaVoiceCommand(
  rawCommand: string,
  shopId: string
): Promise<VoiceResolutionResult> {
  const recognizedText = rawCommand.trim();
  const normalized = normalizeDigitsToEnglish(recognizedText).toLowerCase();

  if (!recognizedText) {
    return {
      intent: 'unknown',
      recognizedText: '',
      replyText: 'কোনো কথা শোনা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন বা প্রশ্ন লিখুন।',
      pendingAction: null,
    };
  }

  if (
    normalized.includes('খরচ') &&
    /\d/.test(normalized) &&
    (normalized.includes('টাকা') || normalized.includes('লিখ') || normalized.includes('যোগ'))
  ) {
    const numMatch = normalized.match(/\d+(?:\.\d+)?/);
    const parsedAmount = numMatch ? parseBilingualNumber(numMatch[0]) : null;
    if (parsedAmount && parsedAmount > 0) {
      const amountPaisa = parseInputToPaisa(String(parsedAmount));
      const cleanedTitle =
        recognizedText
          .replace(/[০-৯0-9.,]+/g, '')
          .replace(/(টাকা|লিখুন|লিখ|যোগ করুন|হিসাব করুন|দোকানের)/g, '')
          .trim() || 'দৈনিক খরচ (ভয়েস এন্ট্রি)';

      return {
        intent: 'add_expense',
        recognizedText,
        replyText: `"${cleanedTitle}" বাবদ ${formatPaisa(amountPaisa)} খরচ হিসেবে সংরক্ষণ করতে চান?`,
        pendingAction: {
          kind: 'create_expense',
          title: cleanedTitle,
          amountPaisa,
          summaryText: `${cleanedTitle} — ${formatPaisa(amountPaisa)} (নগদ ক্যাশ)`,
        },
      };
    }
  }

  if (
    normalized.includes('কম স্টক') ||
    normalized.includes('স্টক শেষ') ||
    normalized.includes('শর্ট')
  ) {
    const overview = await inventoryRepository.getInventoryOverview(shopId);
    const outCount = overview.valuation.outOfStockCount;
    const lowCount = overview.valuation.lowStockCount;
    const topNames = overview.items
      .filter((item) => item.currentStock <= item.minStock)
      .slice(0, 3)
      .map(
        (item) =>
          `${item.name} (${formatQuantity(item.currentStock, item.baseUnit)})`
      )
      .join(', ');

    const replyText =
      overview.items.length === 0
        ? 'এই মুহূর্তে কোনো পণ্যের স্টক কম বা শেষ নেই।'
        : `মোট ${toBengaliDigits(lowCount)} টি পণ্য কম স্টকে এবং ${toBengaliDigits(outCount)} টি স্টক শেষে আছে। জরুরি পণ্য: ${topNames}।`;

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
    normalized.includes('কাস্টমার')
  ) {
    const customers = await customerRepository.getCustomers(shopId, {
      dueOnly: true,
    });
    const totalDue = customers.reduce((sum, c) => sum + c.currentDuePaisa, 0);
    const top = customers.slice(0, 3);
    const topText = top
      .map((c) => `${c.name} (${formatPaisa(c.currentDuePaisa)})`)
      .join(', ');

    const replyText =
      customers.length === 0
        ? 'কোনো কাস্টমারের কাছে বর্তমানে বাকি পাওনা নেই।'
        : `${toBengaliDigits(customers.length)} জন কাস্টমারের কাছে মোট ${formatPaisa(totalDue)} বাকি পাওনা রয়েছে। শীর্ষ বাকি: ${topText}।`;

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
    normalized.includes('ব্যালেন্স')
  ) {
    const summary = await dashboardRepository.getSummary(shopId, 'today');
    return {
      intent: 'today_summary',
      recognizedText,
      replyText: `আজ ${toBengaliDigits(summary.periodSalesCount)} টি চালানে মোট বিক্রি ${formatPaisa(summary.periodSalesPaisa)} এবং নিট লাভ ${formatPaisa(summary.periodNetProfitPaisa)}। হাতে ও অ্যাকাউন্টে মোট ক্যাশ রয়েছে ${formatPaisa(summary.totalCashPaisa)}।`,
      pendingAction: null,
    };
  }

  const cleanedProductTerm = recognizedText
    .replace(/(দাম|স্টক|কত|আছে|কি|এর|পণ্য|দেখাও|বলো|\?)/g, '')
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
        replyText: `"${top.name}" এর বর্তমান স্টক ${formatQuantity(top.currentStock, top.baseUnit)} এবং খুচরা বিক্রয়মূল্য প্রতি ${top.baseUnit} ${formatPaisa(top.sellingPricePaisa)}।`,
        pendingAction: null,
      };
    }
  }

  return {
    intent: 'unknown',
    recognizedText,
    replyText:
      'আপনার কথা বুঝতে পেরেছি, তবে সঠিক তথ্য খুঁজে পেতে "আজকের বিক্রি", "কম স্টক", "বাকি পাওনা" বা কোনো পণ্যের নাম উল্লেখ করে জিজ্ঞাসা করুন।',
    pendingAction: null,
  };
}

export async function commitVoiceExpenseAction(
  shopId: string,
  userId: string,
  title: string,
  amountPaisa: number
): Promise<string> {
  const categories = await expenseRepository.getExpenseCategories(shopId);
  const categoryId = categories[0]?.id;
  if (!categoryId) {
    throw new Error('খরচের কোনো খাত পাওয়া যায়নি');
  }
  return expenseRepository.createExpense(shopId, userId, {
    categoryId,
    title,
    amountPaisa,
    paymentMethod: 'cash',
    note: 'বাংলা ভয়েস অ্যাসিস্ট্যান্ট থেকে সংরক্ষিত',
  });
}
