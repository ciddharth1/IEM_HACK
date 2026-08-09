import React from 'react';

interface Step {
  id: number;
  label: string;
  sublabel?: string;
}

interface StepperProps {
  steps: Step[];
  currentStep: number;
  onStepClick?: (stepId: number) => void;
}

export const Stepper: React.FC<StepperProps> = ({
  steps,
  currentStep,
  onStepClick,
}) => {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        margin: '1.5rem 0',
        gap: '0.5rem',
        overflowX: 'auto',
        paddingBottom: '0.5rem',
      }}
    >
      {steps.map((step, idx) => {
        const isActive = step.id === currentStep;
        const isCompleted = step.id < currentStep;

        return (
          <React.Fragment key={step.id}>
            <div
              onClick={() => onStepClick && onStepClick(step.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                cursor: onStepClick ? 'pointer' : 'default',
                opacity: isActive || isCompleted ? 1 : 0.45,
                transition: 'all 0.25s ease',
                minWidth: 'max-content',
              }}
            >
              {/* Step Circle */}
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '0.875rem',
                  background: isActive
                    ? 'linear-gradient(135deg, #00DCE6 0%, #00F2FE 100%)'
                    : isCompleted
                    ? 'rgba(0, 220, 230, 0.2)'
                    : 'rgba(255, 255, 255, 0.05)',
                  color: isActive ? '#0D1515' : isCompleted ? '#00DCE6' : '#B9CACB',
                  border: isActive
                    ? 'none'
                    : isCompleted
                    ? '1px solid rgba(0, 220, 230, 0.4)'
                    : '1px solid rgba(255, 255, 255, 0.1)',
                  boxShadow: isActive ? '0 0 15px rgba(0, 220, 230, 0.5)' : 'none',
                }}
              >
                {isCompleted ? '✓' : `0${step.id}`}
              </div>

              {/* Step Text */}
              <div>
                <div
                  style={{
                    fontSize: '0.875rem',
                    fontWeight: isActive ? 700 : 600,
                    color: isActive ? '#FFFFFF' : '#B9CACB',
                  }}
                >
                  {step.label}
                </div>
                {step.sublabel && (
                  <div style={{ fontSize: '0.75rem', color: '#798A8B' }}>
                    {step.sublabel}
                  </div>
                )}
              </div>
            </div>

            {/* Connecting Line */}
            {idx < steps.length - 1 && (
              <div
                style={{
                  flex: 1,
                  height: '2px',
                  minWidth: '24px',
                  background: isCompleted
                    ? 'linear-gradient(90deg, #00DCE6, rgba(0, 220, 230, 0.2))'
                    : 'rgba(255, 255, 255, 0.08)',
                  borderRadius: '1px',
                  transition: 'background 0.3s ease',
                }}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};
