import React from 'react';

interface GlassInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  unit?: string;
  hint?: string;
  icon?: React.ReactNode;
  fontMono?: boolean;
}

export const GlassInput: React.FC<GlassInputProps> = ({
  label,
  unit,
  hint,
  icon,
  fontMono = false,
  className = '',
  style,
  ...props
}) => {
  return (
    <div style={{ marginBottom: '1rem', width: '100%' }}>
      {label && <label className="form-label">{label}</label>}
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
        {icon && (
          <div
            style={{
              position: 'absolute',
              left: '12px',
              color: 'var(--text-muted)',
              display: 'flex',
              alignItems: 'center',
              pointerEvents: 'none',
            }}
          >
            {icon}
          </div>
        )}
        <input
          className={`form-input ${fontMono ? 'font-mono' : ''} ${className}`}
          style={{
            paddingLeft: icon ? '40px' : '12px',
            paddingRight: unit ? '50px' : '12px',
            ...style,
          }}
          {...props}
        />
        {unit && (
          <span
            style={{
              position: 'absolute',
              right: '12px',
              color: 'var(--text-subtle)',
              fontSize: '0.8125rem',
              fontWeight: 600,
              fontFamily: 'var(--font-mono)',
              pointerEvents: 'none',
            }}
          >
            {unit}
          </span>
        )}
      </div>
      {hint && (
        <span
          style={{
            fontSize: '0.75rem',
            color: 'var(--text-subtle)',
            marginTop: '4px',
            display: 'block',
          }}
        >
          {hint}
        </span>
      )}
    </div>
  );
};
