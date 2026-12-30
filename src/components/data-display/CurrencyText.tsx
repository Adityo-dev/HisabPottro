import React from 'react';

import { AppText, type AppTextProps } from '@/components/ui/AppText';
import { useSessionStore } from '@/lib/stores/session.store';
import { formatPaisa, type CurrencyFormatOptions } from '@/lib/utils/currency';

export interface CurrencyTextProps
  extends Omit<AppTextProps, 'children' | 'tabular'> {
  readonly paisa: number;
  readonly formatOptions?: CurrencyFormatOptions;
}

export function CurrencyText({
  paisa,
  formatOptions,
  variant = 'body',
  color = 'primary',
  ...rest
}: CurrencyTextProps) {
  const locale = useSessionStore((s) => s.locale);
  const resolvedOptions: CurrencyFormatOptions = {
    bengaliDigits: locale === 'bn',
    ...formatOptions,
  };

  return (
    <AppText variant={variant} color={color} tabular {...rest}>
      {formatPaisa(paisa, resolvedOptions)}
    </AppText>
  );
}
