import React from 'react';

interface GlowButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'cyan' | 'secondary' | 'danger';
  children: React.ReactNode;
  icon?: React.ReactNode;
  loading?: boolean;
  fullWidth?: boolean;
}

export const GlowButton: React.FC<GlowButtonProps> = ({
  variant = 'cyan',
  children,
  icon,
  loading = false,
  fullWidth = false,
  className = '',
  disabled,
  style,
  ...props
}) => {
  const variantClass =
    variant === 'cyan'
      ? 'btn-cyan'
      : variant === 'danger'
      ? 'btn-danger'
      : 'btn-secondary';

  return (
    <button
      className={`${variantClass} ${className}`}
      disabled={disabled || loading}
      style={{
        width: fullWidth ? '100%' : 'auto',
        opacity: disabled ? 0.6 : 1,
        cursor: disabled ? 'not-allowed' : 'pointer',
        ...style,
      }}
      {...props}
    >
      {loading ? (
        <span
          style={{
            width: '16px',
            height: '16px',
            border: '2px solid currentColor',
            borderTopColor: 'transparent',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
            display: 'inline-block',
          }}
        />
      ) : (
        icon
      )}
      <span>{children}</span>
    </button>
  );
};
