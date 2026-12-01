import { UserXIcon } from "lucide-react";
import { StatusCard } from "./StatusCard";

type AdminDeletedCardProps = {
  firstName: string;
  lastName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function AdminDeletedCard({
  firstName,
  lastName,
  open,
  onOpenChange,
}: AdminDeletedCardProps) {
  return (
    <StatusCard
      icon={<UserXIcon className="size-8 text-destructive" />}
      title="Admin deleted"
      message={`${firstName} ${lastName} has been successfully removed`}
      open={open}
      onOpenChange={onOpenChange}
    />
  );
}
