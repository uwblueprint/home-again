import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import { BanIcon } from "lucide-react";

import { cn } from "@/common/lib/utils";

const badgeVariants = cva(
  "group/badge inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-lg border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-all focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground [a]:hover:bg-primary/80",
        secondary:
          "bg-secondary text-secondary-foreground [a]:hover:bg-secondary/80",
        destructive:
          "bg-destructive/10 text-destructive focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:focus-visible:ring-destructive/40 [a]:hover:bg-destructive/20",
        outline:
          "border-border text-foreground [a]:hover:bg-accent [a]:hover:text-muted-foreground",
        ghost:
          "hover:bg-accent hover:text-muted-foreground dark:hover:bg-accent/50",
        link: "text-primary underline-offset-4 hover:underline",
        tag: "h-auto bg-muted px-sm py-1 text-paragraph-small font-medium text-secondary-foreground",
        // Fixed circle so 1- and 2-digit counts are the same size.
        count:
          "size-6 rounded-full px-0 py-0 text-paragraph-micro tabular-nums bg-(--raw-colors-pink-100) text-primary",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

function Badge({
  className,
  variant = "default",
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant }), className),
      },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  });
}

const MAX_COUNT = 99;

type CountBadgeProps = Omit<
  useRender.ComponentProps<"span">,
  "children" | "render"
> & {
  count: number;
  /**
   * Filled circle with a white number, e.g. the selected day: plum, or
   * solid grey when the count is zero.
   */
  selected?: boolean;
  /** Replaces the count with a ban icon, e.g. a blocked day. */
  blocked?: boolean;
};

/**
 * The small circle showing how many stops a day has. Grey at zero (solid
 * grey when selected), plum when selected, and a ban icon when the day is
 * blocked. Counts above 99 show as "99+".
 */
function CountBadge({
  count,
  selected = false,
  blocked = false,
  className,
  ...props
}: CountBadgeProps) {
  if (blocked) {
    // Same 24px footprint as a count so a blocked day doesn't shift the row.
    return (
      <span
        data-slot="count-badge"
        role="img"
        aria-label="Blocked"
        className={cn(
          "inline-flex size-6 shrink-0 items-center justify-center text-muted-foreground",
          className
        )}
        {...props}
      >
        <BanIcon aria-hidden className="size-4" />
      </span>
    );
  }

  return (
    <Badge
      data-slot="count-badge"
      variant="count"
      className={cn(
        count === 0 && "bg-secondary text-muted-foreground",
        // A zero always reads grey: selected zero is solid grey, not plum
        // (Figma "Day pill experiment", 8247:41551).
        selected &&
          (count === 0
            ? "bg-muted-foreground text-primary-foreground"
            : "bg-primary text-primary-foreground"),
        className
      )}
      {...props}
    >
      {count > MAX_COUNT ? `${MAX_COUNT}+` : count}
    </Badge>
  );
}

export { Badge, badgeVariants, CountBadge };
export type { CountBadgeProps };
