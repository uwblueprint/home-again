import type { ComponentProps, ReactNode, Ref } from "react";
import { cva } from "class-variance-authority";

import { cn } from "@/common/lib/utils";

const dropZoneVariants = cva(
  "flex w-full min-h-30 flex-col items-center justify-center rounded-xl border border-dashed border-(--unofficial-border-3) px-6 py-3 text-center text-paragraph-small text-muted-foreground transition-colors data-active:border-primary data-active:bg-primary/5",
  {
    variants: {
      clickable: {
        true: "cursor-pointer outline-none hover:border-primary hover:bg-primary/5 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
        false: "",
      },
    },
    defaultVariants: { clickable: false },
  }
);

type DropZoneProps = Omit<
  ComponentProps<"div">,
  "onClick" | "children" | "ref"
> & {
  /** Register the box as a droppable node (works for both div and button). */
  ref?: Ref<HTMLElement>;
  /** Text or content shown in the box, e.g. "Drag and drop to schedule". */
  children: ReactNode;
  /** Highlights the box while something is dragged over it. */
  isActive?: boolean;
  /** Makes the box a button, e.g. "Add a stop" opening the Add Stops dialog. */
  onClick?: () => void;
};

/**
 * The dashed box that marks where something can be dropped. Presentational
 * only: the caller owns the drag events (native file drops or a
 * drag-and-drop library's droppable) and passes `isActive` while hovering.
 * Pass `ref` to register the box as a droppable node.
 */
function DropZone({
  children,
  isActive = false,
  onClick,
  className,
  ref,
  ...props
}: DropZoneProps) {
  const shared = {
    "data-slot": "drop-zone",
    "data-active": isActive || undefined,
  };

  if (onClick) {
    return (
      <button
        ref={ref as Ref<HTMLButtonElement>}
        type="button"
        onClick={onClick}
        className={cn(dropZoneVariants({ clickable: true }), className)}
        {...shared}
        {...(props as ComponentProps<"button">)}
      >
        {children}
      </button>
    );
  }

  return (
    <div
      ref={ref as Ref<HTMLDivElement>}
      className={cn(dropZoneVariants({ clickable: false }), className)}
      {...shared}
      {...props}
    >
      {children}
    </div>
  );
}

export { DropZone, dropZoneVariants };
export type { DropZoneProps };
