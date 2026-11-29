import { ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  Button,
} from "@/common/components/ui";

type StatusCardProps = {
  icon: ReactNode;
  title: string;
  message: ReactNode;
  buttonLabel?: string;
  /** Replaces the default close button, e.g. Cancel + Confirm for a confirmation. */
  actions?: ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function StatusCard({
  icon,
  title,
  message,
  buttonLabel = "Close",
  actions,
  open,
  onOpenChange,
}: StatusCardProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="items-center text-center sm:max-w-120">
        {icon}
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription className="text-muted-foreground">
          {message}
        </AlertDialogDescription>
        {actions ? (
          <AlertDialogFooter className="justify-center">
            {actions}
          </AlertDialogFooter>
        ) : (
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            {buttonLabel}
          </Button>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}
