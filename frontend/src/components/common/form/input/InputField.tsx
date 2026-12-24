import { EyeCloseIcon, EyeIcon } from "@/public/icons";
import type { FC } from "react";
import { forwardRef, useState } from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  type?: "text" | "number" | "email" | "password" | "date" | "time" | string;
  id?: string;
  name?: string;
  placeholder?: string;
  value?: string | number | readonly string[] | undefined;
  onChange?: (...event: any[]) => void;
  className?: string;
  min?: string | number;
  max?: string | number;
  step?: number;
  disabled?: boolean;
  success?: boolean;
  error?: boolean;
  hint?: string;
  /** For ID fields: whatever is typed or pasted becomes capital letters. */
  upperCase?: boolean;
}

/** Rewrites the input itself, so the form stores exactly what is on screen. */
const toUpperCaseInPlace = (input: HTMLInputElement) => {
  const upper = input.value.toUpperCase();
  if (upper === input.value) return;
  const { selectionStart, selectionEnd } = input;
  input.value = upper;
  input.setSelectionRange(selectionStart, selectionEnd);
};

const Input: FC<InputProps> = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      type = "text",
      id,
      name,
      placeholder,
      value,
      onChange,
      className = "",
      min,
      max,
      step,
      disabled = false,
      success = false,
      error = false,
      hint,
      upperCase = false,
      ...props
    },
    ref
  ) => {
    let inputClasses = ` h-11 w-full rounded-lg border appearance-none px-4 py-2.5 text-sm shadow-theme-xs placeholder:text-gray-400 focus:outline-hidden focus:ring-3  dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 ${className}`;

    if (disabled) {
      // `opacity-40` faded real saved text as much as an empty placeholder,
      // so a populated read-only field (e.g. Results' Value/Unit) was
      // indistinguishable from an empty one at a glance. The muted background
      // and cursor already communicate "disabled" without also washing out
      // the text itself.
      inputClasses += ` text-gray-700 border-gray-300 bg-gray-100 cursor-not-allowed dark:bg-gray-800 dark:text-gray-200 dark:border-gray-700`;
    } else if (error) {
      inputClasses += `  border-error-500 focus:border-error-300 focus:ring-error-500/20 dark:text-error-400 dark:border-error-500 dark:focus:border-error-800`;
    } else if (success) {
      inputClasses += `  border-success-500 focus:border-success-300 focus:ring-success-500/20 dark:text-success-400 dark:border-success-500 dark:focus:border-success-800`;
    } else {
      inputClasses += ` bg-transparent text-gray-800 border-gray-300 focus:border-brand-300 focus:ring-brand-500/20 dark:border-gray-700 dark:text-white/90  dark:focus:border-brand-800`;
    }

    const [showPassword, setShowPassword] = useState(false);

    return (
      <div className="relative">
        <input
          type={
            type == "password" ? (showPassword ? "text" : "password") : type
          }
          id={id}
          name={name}
          placeholder={placeholder}
          value={value}
          onChange={
            upperCase
              ? (event) => {
                  toUpperCaseInPlace(event.target);
                  onChange?.(event);
                }
              : onChange
          }
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          className={inputClasses}
          ref={ref}
          {...props}
        />
        <span className="absolute right-3 top-3">
          {type === "password" &&
            (showPassword ? (
              <EyeIcon
                className="size-5 cursor-pointer"
                onClick={() => setShowPassword(!showPassword)}
              />
            ) : (
              <EyeCloseIcon
                className="size-5 cursor-pointer"
                onClick={() => setShowPassword(!showPassword)}
              />
            ))}
        </span>

        {hint && (
          <p
            className={`mt-1.5 text-xs ${
              error
                ? "text-error-500"
                : success
                  ? "text-success-500"
                  : "text-gray-500"
            }`}
          >
            {hint}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
export default Input;
