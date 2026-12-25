import React from 'react';
import {
  Controller,
  type Control,
  type FieldValues,
  type Path,
} from 'react-hook-form';

import { AppInput, type AppInputProps } from '@/components/ui/AppInput';

export interface FormFieldProps<T extends FieldValues>
  extends Omit<AppInputProps, 'value' | 'onChangeText' | 'errorText'> {
  readonly control: Control<T>;
  readonly name: Path<T>;
}

export function FormField<T extends FieldValues>({
  control,
  name,
  ...inputProps
}: FormFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
        <AppInput
          {...inputProps}
          value={value === undefined || value === null ? '' : String(value)}
          onChangeText={onChange}
          onBlur={onBlur}
          errorText={error?.message}
        />
      )}
    />
  );
}
