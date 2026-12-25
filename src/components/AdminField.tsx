import React from 'react';

interface AdminFieldProps {
  id?: string;
  label: string;
  required?: boolean;
  optional?: boolean;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Consistent accessible field wrapper for Admin forms & modals:
 * renders a clear label, required/optional indicator, and plain-language guidance
 * explaining what to enter and how to format multi-line fields.
 */
export const AdminField: React.FC<AdminFieldProps> = ({
  id,
  label,
  required,
  optional,
  hint,
  children,
  className = '',
}) => {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="block text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7]"
        >
          {label}
          {required && (
            <span className="ml-1 text-[#5C6B8A] dark:text-[#8DA5D1] font-medium">
              (Wajib)
            </span>
          )}
          {optional && !required && (
            <span className="ml-1 text-[#6E6F73] dark:text-[#A6B2C7] font-normal">
              (Opsional)
            </span>
          )}
        </label>
      </div>
      {children}
      {hint && (
        <p className="text-[0.6875rem] leading-relaxed text-[#6E6F73] dark:text-[#A6B2C7]">
          {hint}
        </p>
      )}
    </div>
  );
};
