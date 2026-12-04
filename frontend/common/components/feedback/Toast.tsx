"use client";

import type { ComponentType, ReactNode } from "react";
import { useEffect } from "react";
import { CircleCheck } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/common/lib/utils";

const toastVariants = cva(
  "pointer-events-auto fixed inset-x-lg z-50 flex items-start sm:left-auto sm:w-full rounded-lg border px-md py-sm text-paragraph-small",
  {
    variants: {
      variant: {
        success:
          "gap-xs border-[var(--unofficial-success-border)] bg-[var(--unofficial-success-subtle)] text-[var(--unofficial-success-text)] shadow-[var(--shadow-xs)] sm:max-w-md",
        /** White card with a title and description (Figma 8067:42619). */
        default:
          "gap-sm border-border bg-card text-foreground shadow-(--unofficial-shadow-toast) sm:max-w-110",
      },
      position: {
        "top-right": "top-lg",
        "bottom-right": "bottom-lg",
      },
    },
    defaultVariants: {
      variant: "success",
      position: "top-right",
    },
  }
);

type ToastVariant = NonNullable<VariantProps<typeof toastVariants>["variant"]>;

const DEFAULT_ICONS: Record<
  ToastVariant,
  ComponentType<{ className?: string }>
> = {
  success: CircleCheck,
  default: CircleCheck,
};

interface ToastProps extends VariantProps<typeof toastVariants> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Bold first line. When set, `children` shows underneath as muted text. */
  title?: ReactNode;
  children: ReactNode;
  /** Auto-dismiss delay in ms. Pass `null` to keep it open. */
  duration?: number | null;
  className?: string;
}

/**
 * Transient notice pinned to a corner, e.g. "Password successfully reset"
 * (success, top right) or "Stop moved to Wed, Mar 25" with a description
 * (default, bottom right). Controlled: the parent owns `open`; it closes
 * itself after `duration` via `onOpenChange(false)`, so pass a stable
 * `onOpenChange` or the timer restarts on every render.
 */
function Toast({
  open,
  onOpenChange,
  title,
  children,
  variant = "success",
  position = "top-right",
  duration = 5000,
  className,
}: ToastProps) {
  useEffect(() => {
    if (!open || duration === null) return;
    const timer = setTimeout(() => onOpenChange(false), duration);
    return () => clearTimeout(timer);
  }, [open, duration, onOpenChange]);

  if (!open) return null;

  const Icon = DEFAULT_ICONS[variant ?? "success"];

  return (
    <div
      data-slot="toast"
      role="status"
      aria-live="polite"
      className={cn(toastVariants({ variant, position }), className)}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      {title ? (
        <div className="flex min-w-0 flex-1 flex-col gap-3xs">
          <p className="font-medium text-foreground">{title}</p>
          <p className="font-normal text-muted-foreground">{children}</p>
        </div>
      ) : (
        <span className="font-normal">{children}</span>
      )}
    </div>
  );
}

export { Toast, toastVariants };
