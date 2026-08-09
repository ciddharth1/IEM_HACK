import React from 'react';

interface CircularRiskScoreProps {
  score: number; // 0 to 100
  riskLevel: 'HIGH' | 'MODERATE' | 'LOW' | 'CRITICAL';
  size?: number;
  strokeWidth?: number;
}

export const CircularRiskScore: React.FC<CircularRiskScoreProps> = ({
  score,
  riskLevel,
  size = 180,
  strokeWidth = 14,
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const normalizedScore = Math.min(Math.max(score, 0), 100);
  const strokeDashoffset = circumference - (normalizedScore / 100) * circumference;

  const getColor = () => {
    switch (riskLevel) {
      case 'CRITICAL':
      case 'HIGH':
        return '#FFB4AB';
      case 'MODERATE':
        return '#FFB74D';
      case 'LOW':
      default:
        return '#4EDE80';
    }
  };

  const getGlow = () => {
    switch (riskLevel) {
      case 'CRITICAL':
      case 'HIGH':
        return 'rgba(255, 180, 171, 0.4)';
      case 'MODERATE':
        return 'rgba(255, 183, 77, 0.4)';
      case 'LOW':
      default:
        return 'rgba(78, 222, 128, 0.4)';
    }
  };

  const color = getColor();
  const glow = getGlow();

  return (
    <div
      style={{
        position: 'relative',
        width: `${size}px`,
        height: `${size}px`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        margin: '0 auto',
      }}
    >
      {/* SVG Ring */}
      <svg
        width={size}
        height={size}
        style={{ transform: 'rotate(-90deg)', filter: `drop-shadow(0 0 12px ${glow})` }}
      >
        {/* Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgba(255, 255, 255, 0.08)"
          strokeWidth={strokeWidth}
          fill="transparent"
        />
        {/* Animated Fill */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="transparent"
          style={{
            transition: 'stroke-dashoffset 1s ease-out, stroke 0.5s ease',
          }}
        />
      </svg>

      {/* Score Label Content */}
      <div
        style={{
          position: 'absolute',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <span
          className="font-mono"
          style={{
            fontSize: `${size * 0.28}px`,
            fontWeight: 800,
            color: '#FFFFFF',
            lineHeight: 1,
            textShadow: `0 0 16px ${glow}`,
          }}
        >
          {Math.round(normalizedScore)}%
        </span>
        <span
          style={{
            fontSize: `${size * 0.085}px`,
            fontWeight: 700,
            color: color,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            marginTop: '4px',
          }}
        >
          {riskLevel} RISK
        </span>
      </div>
    </div>
  );
};
