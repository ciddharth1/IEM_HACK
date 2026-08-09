import React from 'react';

export type StatusVariant = 'critical' | 'high' | 'warning' | 'monitor' | 'normal' | 'success' | 'info' | 'cyan';

interface StatusBadgeProps {
  variant: StatusVariant;
  label: string;
  showDot?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  variant,
  label,
  showDot = true,
}) => {
  const getDotColor = () => {
    switch (variant) {
      case 'critical':
      case 'high':
        return 'red';
      case 'warning':
      case 'monitor':
        return 'amber';
      case 'normal':
      case 'success':
        return 'green';
      default:
        return 'cyan';
    }
  };

  return (
    <span className={`status-badge ${variant}`}>
      {showDot && <span className={`pulse-dot ${getDotColor()}`} />}
      <span>{label}</span>
    </span>
  );
};
