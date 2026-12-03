const variantClasses = {
  purple: 'bg-purple text-white',
  'purple-light': 'bg-purple-light text-purple',
  success: 'bg-success-subtle text-success',
  warning: 'bg-warning-subtle text-warning-emphasis',
  info: 'bg-info-subtle text-info-emphasis',
  secondary: 'bg-secondary-subtle text-secondary-emphasis',
  danger: 'bg-danger-subtle text-danger-emphasis',
  dark: 'bg-dark text-white',
};

export const Badge = ({ children, variant = 'purple-light', className = '', ...props }) => (
  <span className={`badge ${variantClasses[variant] || variantClasses['purple-light']} ${className}`.trim()} {...props}>
    {children}
  </span>
);
