import type { ComponentProps } from "react";

type ButtonProps = ComponentProps<"button"> & {
  variant?: "quiet" | "secondary";
};

const variants = {
  // Master UI quiet small button: Copy, Clear, Try again.
  quiet: "btn-sm btn-quiet",
  // Raised small button for form actions in Settings.
  secondary:
    "btn-sm raised text-strong enabled:hover:shadow-raised-hover disabled:shadow-none",
};

/** Layout belongs to the caller; shared interaction styles belong here. */
export const Button = ({
  variant = "quiet",
  className = "",
  type = "button",
  children,
  ...props
}: ButtonProps) => (
  <button
    {...props}
    type={type}
    className={`${variants[variant]} ${className}`}
  >
    {children}
  </button>
);
