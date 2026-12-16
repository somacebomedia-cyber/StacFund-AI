// components/ui/DitherButton.tsx
import React from 'react';
import { Loader2 } from 'lucide-react';

export type DitherButtonVariant =
  | 'primary'
  | 'secondary'
  | 'glass'
  | 'success'
  | 'upgrade'
  | 'danger';

export type DitherButtonSize = 'sm' | 'md' | 'lg';

export interface DitherButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: DitherButtonVariant;
  size?: DitherButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  icon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<DitherButtonVariant, string> = {
  primary: 'sf-dither-primary',
  secondary: 'sf-dither-secondary',
  glass: 'sf-dither-glass',
  success: 'sf-dither-success',
  upgrade: 'sf-dither-upgrade',
  danger: 'sf-dither-danger',
};

const SIZE_CLASSES: Record<DitherButtonSize, string> = {
  sm: 'min-h-[36px] px-3.5 py-2 text-xs',
  md: 'min-h-[42px] px-5 py-2.5 text-sm',
  lg: 'min-h-[48px] px-6 py-3 text-sm sm:text-base',
};

export const DitherButton = React.forwardRef<HTMLButtonElement, DitherButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      fullWidth = false,
      icon,
      trailingIcon,
      className = '',
      disabled,
      children,
      type = 'button',
      ...rest
    },
    ref
  ) => {
    const isDisabled = Boolean(disabled || loading);

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        className={`sf-dither-btn ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${
          fullWidth ? 'w-full' : ''
        } ${className}`.trim()}
        {...rest}
      >
        {loading ? (
          <Loader2 size={16} className="animate-spin shrink-0" aria-hidden="true" />
        ) : (
          icon && <span className="shrink-0 inline-flex items-center">{icon}</span>
        )}
        <span>{children}</span>
        {!loading && trailingIcon && (
          <span className="sf-dither-arrow shrink-0 inline-flex items-center">
            {trailingIcon}
          </span>
        )}
      </button>
    );
  }
);

DitherButton.displayName = 'DitherButton';

export default DitherButton;
