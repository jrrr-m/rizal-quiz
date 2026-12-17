// Shared button styling helpers and Button primitive with 44px minimum touch targets.
import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'md' | 'sm';

const BASE_CLASSES =
  'inline-flex items-center justify-center gap-2 rounded-sm border font-medium no-underline transition-[background-color,border-color,color,transform,opacity,box-shadow] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:active:scale-100 select-none';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-btn-primary-bg text-btn-primary-text border-btn-primary-bg font-semibold btn-primary-highlight hover:bg-btn-primary-hover hover:border-btn-primary-hover',
  secondary:
    'bg-surface-raised text-ink border-line-strong hover:bg-surface hover:border-line-strong',
  ghost:
    'bg-transparent text-ink-secondary border-transparent hover:bg-surface-raised hover:text-ink',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: 'min-h-[44px] px-4 py-2 text-[14px]',
  sm: 'min-h-[44px] sm:min-h-[38px] px-3 py-2 text-[13px]',
};

export function getButtonClasses(
  variant: ButtonVariant = 'secondary',
  size: ButtonSize = 'md',
  extra = ''
): string {
  return `${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${extra}`.trim();
}

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = 'secondary',
      size = 'md',
      className = '',
      type = 'button',
      children,
      ...props
    },
    ref
  ) {
    return (
      <button
        ref={ref}
        type={type}
        className={getButtonClasses(variant, size, className)}
        {...props}
      >
        {children}
      </button>
    );
  }
);
