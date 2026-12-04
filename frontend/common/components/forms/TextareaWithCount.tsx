"use client";

import { useId, useState, type ComponentProps } from "react";

import { Textarea } from "@/common/components/ui/textarea";
import { cn } from "@/common/lib/utils";

type TextareaWithCountProps = Omit<
  ComponentProps<typeof Textarea>,
  "maxLength"
> & {
  /** Caps the input and drives the "N/max Characters" counter. */
  maxLength: number;
  /** Extra classes for the counter, e.g. a larger text size. */
  counterClassName?: string;
};

/**
 * A `Textarea` with an "N/max Characters" counter underneath. Works controlled
 * (`value`) or uncontrolled (`defaultValue`); the browser stops input at
 * `maxLength`.
 */
function TextareaWithCount({
  maxLength,
  counterClassName,
  className,
  id,
  value,
  defaultValue,
  onChange,
  "aria-describedby": ariaDescribedBy,
  ...props
}: TextareaWithCountProps) {
  const generatedId = useId();
  const counterId = `${id ?? generatedId}-count`;
  const [uncontrolledLength, setUncontrolledLength] = useState(
    String(defaultValue ?? "").length
  );
  const length =
    value !== undefined ? String(value).length : uncontrolledLength;

  return (
    <div
      data-slot="textarea-with-count"
      className="flex w-full flex-col gap-1.5"
    >
      <Textarea
        id={id}
        value={value}
        defaultValue={defaultValue}
        maxLength={maxLength}
        aria-describedby={cn(ariaDescribedBy, counterId)}
        onChange={(event) => {
          if (value === undefined) {
            setUncontrolledLength(event.target.value.length);
          }
          onChange?.(event);
        }}
        className={className}
        {...props}
      />
      <p
        id={counterId}
        className={cn(
          "self-end text-paragraph-mini text-muted-foreground",
          counterClassName
        )}
      >
        {length}/{maxLength} Characters
      </p>
    </div>
  );
}

export { TextareaWithCount };
export type { TextareaWithCountProps };
