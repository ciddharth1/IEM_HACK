import React from 'react';

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  glow?: boolean;
  hoverable?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className = '',
  glow = false,
  hoverable = true,
  style,
  ...props
}) => {
  const baseClasses = glow ? 'glass-panel-glow' : 'glass-panel';
  const hoverClasses = hoverable ? 'glass-panel-hover' : '';

  return (
    <div
      className={`${baseClasses} ${hoverClasses} ${className}`}
      style={{
        padding: '1.5rem',
        ...style,
      }}
      {...props}
    >
      {children}
    </div>
  );
};
