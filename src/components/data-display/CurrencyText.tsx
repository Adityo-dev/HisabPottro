import React from 'react';

import { AppText, type AppTextProps } from '@/components/ui/AppText';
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
  return (
    <AppText variant={variant} color={color} tabular {...rest}>
      {formatPaisa(paisa, formatOptions)}
    </AppText>
  );
}
