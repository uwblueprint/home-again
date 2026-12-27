"use client";

import { type ReactNode, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Plus,
  RefreshCw,
  Search,
  SquarePen,
  Trash2,
} from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { FormBreadcrumb } from "@/common/components/forms";
import {
  BigToggleButton,
  SearchBar,
  DataTable,
  DataTableColumnHeader,
  PhotoStrip,
  PhotoLightboxDialog,
  DonationCountBadge,
  StockItemChip,
  ReferralCard,
  ReferralCardAgent,
  ReferralCardItem,
  RequestedItemCard,
  RowActionsMenu,
} from "@/common/components/data-display";
import {
  Alert,
  Avatar,
  AvatarFallback,
  AvatarImage,
  Badge,
  CountBadge,
  BreadcrumbItem,
  BreadcrumbNumber,
  BreadcrumbLabel,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
  CopyButton,
  DropZone,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  FurnitureCategoryTabs,
  FurnitureCategoryTabsContent,
  FurnitureCategoryTabsList,
  FurnitureCategoryTabsTrigger,
  FurnitureCategoryIcon,
  Input,
  InputError,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  AdminSidebar,
  AgentSidebar,
  SidebarInset,
  SidebarProvider,
  StepIndicator,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  ToggleGroup,
  ToggleGroupItem,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  SortMenu,
} from "@/common/components/ui";
import {
  SelectAndCombo,
  FurnitureItemCard,
  Header,
  Footer,
  DatePicker,
  NewPasswordFields,
  PasswordField,
  TextareaWithCount,
} from "@/common/components/forms";
import { Toast } from "@/common/components/feedback";
import { useNewPassword } from "@/common/hooks/useNewPassword";
import { AgentHover } from "@/common/components/agents";
import {
  MultiStepLayout,
  type Step,
} from "@/common/components/multi-step-layout";
import {
  ReviewedBadge,
  PendingReviewBadge,
  PartiallyReviewedBadge,
  ScheduledBadge,
  ApprovalsLabel,
  ApprovedBadge,
  RejectedBadge,
  UnconfirmedBadge,
  ConfirmedBadge,
  PickedUpBadge,
  CancelledBadge,
  PriorityBadge,
  InvitePendingBadge,
  SuperadminBadge,
  AdminBadge,
  InviteExpiredBadge,
} from "@/common/components/status-labels";
import {
  ApproveItemDialog,
  DonationItemPreview,
  RejectItemDialog,
  type DonationItem,
} from "@/app/donation-request/components";
import {
  DonorProfileCard,
  DonorsTable,
  type DonorListRow,
} from "@/app/admin-donors/components";
import {
  AdminsTable,
  InviteActionsMenu,
  MOCK_ACTIVE_ADMINS,
  MOCK_INVITED_ADMINS,
} from "@/app/manage-admins/components";
import {
  ReviewPendingItemsDialog,
  type HeldByReferral,
  type ReviewItem,
} from "@/app/client-referrals/[id]/components";
import type { Donor, UpdateDonorInput } from "@/common/types";
import { AdminHeader } from "@/common/components/layout";
import { cn } from "@/common/lib/utils";

// ─── section / row helpers ────────────────────────────────────────────────────

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-md">
      <h2 className="text-heading-4 font-semibold border-b border-border pb-sm">
        {title}
      </h2>
      {children}
    </section>
  );
}

function ComponentRow({
  name,
  fullWidth = false,
  children,
}: {
  name: string;
  /** Let the demo use the full row width instead of shrinking to its content — for demos (like DataTable) that are meant to be full-bleed. */
  fullWidth?: boolean;
  children: ReactNode;
}) {
  const alignTop = name === "Admin sidebar" || name === "Agent sidebar";
  const label = (
    <code className="w-fit shrink-0 rounded-sm border border-border bg-muted px-xs py-[2px] text-caption font-medium text-muted-foreground md:ml-auto">
      {name}
    </code>
  );

  if (fullWidth) {
    // The label chip competing for row width with the content is exactly
    // what made this demo look narrower than it should — stack it above
    // instead so the content can use the full card width.
    return (
      <div className="flex flex-col gap-sm rounded-md border border-border bg-card p-md">
        {label}
        <div className="w-full">{children}</div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-sm rounded-md border border-border bg-card p-md md:flex-row md:justify-between md:gap-md",
        alignTop ? "md:items-start" : "md:items-center"
      )}
    >
      <div className="w-full md:w-auto">{children}</div>
      {label}
    </div>
  );
}

// ─── base component demos ─────────────────────────────────────────────────────

function AvatarDemo() {
  return (
    <div className="flex flex-wrap items-center gap-md">
      <Avatar>
        <AvatarImage src="https://github.com/shadcn.png" alt="User" />
        <AvatarFallback>CN</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback>HA</AvatarFallback>
      </Avatar>
      <Avatar size="sm">
        <AvatarFallback>SM</AvatarFallback>
      </Avatar>
      <Avatar size="lg">
        <AvatarFallback>LG</AvatarFallback>
      </Avatar>
    </div>
  );
}

function BadgeDemo() {
  return <Badge variant="outline">Sample badge</Badge>;
}

function CountBadgeDemo() {
  return (
    <div className="flex items-center gap-md">
      <CountBadge count={4} />
      <CountBadge count={12} />
      <CountBadge count={0} />
      <CountBadge count={4} selected />
      <CountBadge count={0} blocked />
    </div>
  );
}

function StockItemChipDemo() {
  return (
    <div className="flex flex-wrap items-center gap-sm">
      <StockItemChip name="Bed frame" quantity={3} stock={8} />
      <StockItemChip name="Nightstand" quantity={2} stock={1} />
      <StockItemChip name="Dining table" quantity={1} stock={0} />
      <StockItemChip stock={8} />
      <StockItemChip stock={1} variant="partial" />
      <StockItemChip stock={0} />
      <StockItemChip stock={2} variant="held" />
    </div>
  );
}

function BigToggleButtonDemo() {
  const [selected, setSelected] = useState("pending");

  const options = [
    { value: "pending", count: 15, label: "Pending" },
    { value: "delivered", count: 8, label: "Delivered" },
  ];

  return (
    <div className="flex w-full flex-wrap gap-lg">
      {options.map((option) => (
        <BigToggleButton
          key={option.value}
          count={option.count}
          label={option.label}
          selected={option.value === selected}
          className="max-w-65"
          onClick={() => setSelected(option.value)}
        />
      ))}
    </div>
  );
}

function StatusLabelsDemo() {
  return (
    <div className="flex flex-col gap-md">
      <div className="flex flex-wrap gap-sm">
        <ReviewedBadge />
        <PendingReviewBadge />
        <PartiallyReviewedBadge />
        <ScheduledBadge date="Mar 14" />
      </div>
      <div className="flex flex-wrap gap-sm">
        <ApprovalsLabel approved={0} total={4} />
        <ApprovalsLabel approved={1} total={4} />
      </div>
      <div className="flex flex-wrap gap-sm">
        <DonationCountBadge count={6} />
      </div>
      <div className="flex flex-wrap gap-sm">
        <ApprovedBadge />
        <RejectedBadge />
      </div>
      <div className="flex flex-wrap gap-sm">
        <UnconfirmedBadge />
        <ConfirmedBadge />
        <PickedUpBadge />
        <CancelledBadge />
        <div className="flex flex-wrap gap-sm">
          <PriorityBadge />
        </div>
      </div>
      <div className="flex flex-wrap gap-sm">
        <SuperadminBadge />
        <AdminBadge />
        <InvitePendingBadge />
        <InviteExpiredBadge />
      </div>
    </div>
  );
}

function BreadcrumbDemo() {
  return (
    <ul className="list-none p-0">
      <BreadcrumbItem>
        <BreadcrumbNumber>1</BreadcrumbNumber>
        <BreadcrumbLabel>Label</BreadcrumbLabel>
      </BreadcrumbItem>
    </ul>
  );
}

function FormBreadcrumbDemo() {
  const steps = [
    { label: "Client info" },
    { label: "Referral details" },
    { label: "Review" },
  ];

  return <FormBreadcrumb steps={steps} />;
}

type DemoButtonSize = "default" | "sm" | "xs";

const BUTTON_DEMO_COLUMNS: {
  title: string;
  size: DemoButtonSize;
  rounded?: boolean;
  editLabel: string;
}[] = [
  { title: "Regular Size", size: "default", editLabel: "Edit" },
  { title: "Small Size", size: "sm", editLabel: "Edit" },
  { title: "Mini Size", size: "xs", editLabel: "Label" },
  { title: "Round", size: "default", rounded: true, editLabel: "Edit" },
];

function ButtonDemo() {
  return (
    <div className="w-full p-4 sm:p-6">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
        {BUTTON_DEMO_COLUMNS.map(
          ({ title, size, rounded = false, editLabel }) => {
            const iconSize = size === "xs" ? "size-3" : "size-4";

            return (
              <div key={title} className="space-y-3">
                <h3 className="text-lg font-semibold text-muted-foreground">
                  {title}
                </h3>

                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <Button size={size} rounded={rounded}>
                      Login with Email
                    </Button>
                    <Button size={size} rounded={rounded}>
                      <Plus className={iconSize} data-icon="inline-start" />
                      Add item
                    </Button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size={size} rounded={rounded}>
                      <SquarePen
                        className={iconSize}
                        data-icon="inline-start"
                      />
                      {editLabel}
                    </Button>
                    <Button variant="outline" size={size} rounded={rounded}>
                      <Plus className={iconSize} data-icon="inline-start" />
                      Add
                    </Button>
                    <Button variant="destructive" size={size} rounded={rounded}>
                      <Trash2 className={iconSize} data-icon="inline-start" />
                      Delete
                    </Button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" size={size} rounded={rounded}>
                      Dropdown
                      <ChevronDown
                        className={iconSize}
                        data-icon="inline-end"
                      />
                    </Button>
                    <Button variant="secondary" size={size} rounded={rounded}>
                      Dropup
                      <ChevronUp className={iconSize} data-icon="inline-end" />
                    </Button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" size={size} rounded={rounded}>
                      <ArrowLeft
                        className={iconSize}
                        data-icon="inline-start"
                      />
                      Previous
                    </Button>
                    <Button variant="secondary" size={size} rounded={rounded}>
                      Next
                      <ArrowRight className={iconSize} data-icon="inline-end" />
                    </Button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" size={size} rounded={rounded}>
                      <Search className={iconSize} data-icon="inline-start" />
                      Search
                    </Button>
                    <Button variant="secondary" size={size} rounded={rounded}>
                      Bookmark
                      <Bookmark className={iconSize} data-icon="inline-end" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          }
        )}
      </div>
    </div>
  );
}

function CardDemo() {
  return (
    <Card className="w-64">
      <CardHeader className="pb-sm">
        <CardTitle>Card title</CardTitle>
        <CardDescription>Card description</CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        Card content
      </CardContent>
    </Card>
  );
}

function CheckboxStateDemo() {
  type CheckboxStateColumn = {
    label: string;
    className?: string;
    invalid?: boolean;
    disabled?: boolean;
  };

  type CheckboxStateRow = {
    label: string;
    checked?: boolean;
    indeterminate?: boolean;
  };

  const columns: CheckboxStateColumn[] = [
    { label: "State: Default" },
    { label: "State: Focus", className: "border-ring ring-3 ring-ring/50" },
    { label: "State: Error", invalid: true },
    {
      label: "State: Error Focus",
      invalid: true,
      className: "border-destructive ring-3 ring-destructive/20",
    },
    { label: "State: Disabled", disabled: true },
  ];

  const rows: CheckboxStateRow[] = [
    { label: "Checked?: False" },
    { label: "Checked?: True", checked: true },
    { label: "Checked?: Indeterminate", indeterminate: true },
  ];

  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[44rem] grid-cols-[10rem_repeat(5,minmax(0,1fr))] gap-x-sm gap-y-xs">
        <div />
        {columns.map((column) => (
          <p
            key={column.label}
            className="text-center text-paragraph-mini font-medium text-muted-foreground"
          >
            {column.label}
          </p>
        ))}

        {rows.map((row) => (
          <div key={row.label} className="contents">
            <p className="self-center text-paragraph-mini font-medium text-foreground/80">
              {row.label}
            </p>

            {columns.map((column) => (
              <div
                key={`${row.label}-${column.label}`}
                className="flex items-center justify-center rounded-sm border border-dashed border-border bg-muted/30 py-sm"
              >
                <Checkbox
                  aria-label={`${row.label} ${column.label}`}
                  checked={row.checked}
                  indeterminate={row.indeterminate}
                  readOnly
                  aria-invalid={column.invalid ? "true" : undefined}
                  disabled={column.disabled}
                  className={column.className}
                />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function CheckboxSectionDemo() {
  return (
    <div className="space-y-lg">
      <CheckboxStateDemo />
    </div>
  );
}

function DialogDemo() {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>
        Open dialog
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Title</DialogTitle>
          <DialogDescription>Subtext here</DialogDescription>
        </DialogHeader>
        <DialogBody>
          {["Content goes here", "Content goes here", "Content goes here"].map(
            (label, index) => (
              <div
                key={index}
                className="flex items-center justify-center rounded-xl border border-dashed border-[var(--unofficial-border-3)] px-4 py-7 text-paragraph-small text-muted-foreground"
              >
                {label}
              </div>
            )
          )}
        </DialogBody>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            Button
          </DialogClose>
          <Button>Button</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const SAMPLE_DONATION_ITEM: DonationItem = {
  title: "Dining table & chairs / set",
  condition: "No Stains",
};

function DonationItemPreviewDemo() {
  return (
    <DonationItemPreview
      {...SAMPLE_DONATION_ITEM}
      className="w-full max-w-md"
    />
  );
}

function ApproveItemDialogDemo() {
  return (
    <ApproveItemDialog
      trigger={<Button variant="outline">Approve item</Button>}
      item={SAMPLE_DONATION_ITEM}
    />
  );
}

function RejectItemDialogDemo() {
  return (
    <RejectItemDialog
      trigger={<Button variant="outline">Reject item</Button>}
      item={SAMPLE_DONATION_ITEM}
    />
  );
}

function InviteActionsMenuDemo() {
  const noop = () => {};
  return <InviteActionsMenu onResend={noop} onCancel={noop} />;
}

function RowActionsMenuDemo() {
  const noop = () => {};

  return (
    <RowActionsMenu
      triggerLabel="Admin actions"
      actions={[
        {
          label: (
            <>
              Change to <Badge variant="outline">Superadmin</Badge>
            </>
          ),
          icon: RefreshCw,
          onSelect: noop,
        },
        {
          label: "Delete admin",
          icon: Trash2,
          variant: "destructive",
          onSelect: noop,
        },
      ]}
    />
  );
}

/** Made-up referral item ids, one per unit: units("bed", 2) → ["bed-1", "bed-2"]. */
const units = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, i) => `${prefix}-${i + 1}`);

const HELD_BY = (count: number): HeldByReferral[] =>
  Array.from({ length: count }, (_, i) => ({
    referralId: `REF-10${i + 1}`,
    clientName: "John Doe",
    units: 1,
  }));

/** A demo item: `pending` and `approved` are unit counts. */
const reviewItem = (
  id: string,
  name: string,
  {
    pending = 0,
    approved = 0,
    stock = 0,
    heldBy = 0,
  }: {
    pending?: number;
    approved?: number;
    stock?: number;
    heldBy?: number;
  }
): ReviewItem => ({
  id,
  name,
  pendingUnitIds: units(`${id}-pending`, pending),
  approvedUnitIds: units(`${id}-approved`, approved),
  stock,
  heldBy: heldBy > 0 ? HELD_BY(heldBy) : undefined,
});

// One entry per design state.
const REVIEW_PENDING_DEMOS: { label: string; items: ReviewItem[] }[] = [
  {
    label: "Mixed stock",
    items: [
      reviewItem("bed", "Bed Frame", { pending: 1, stock: 8 }),
      reviewItem("mattress", "Mattress Only / Twin", { pending: 2, stock: 8 }),
      reviewItem("nightstand", "Nightstand", { pending: 2, stock: 1 }),
      reviewItem("table", "Dining Table", { pending: 1, heldBy: 2 }),
    ],
  },
  {
    label: "Many held (scrolls)",
    items: [
      reviewItem("bed", "Bed Frame", { pending: 1, stock: 8 }),
      reviewItem("table", "Dining Table", { pending: 1, heldBy: 6 }),
    ],
  },
  {
    label: "All out of stock",
    items: [
      reviewItem("bed", "Bed Frame", { approved: 1 }),
      reviewItem("mattress", "Mattress Only / Twin", { approved: 2 }),
      reviewItem("nightstand", "Nightstand", { pending: 1, approved: 1 }),
      reviewItem("table", "Dining Table", { pending: 1 }),
    ],
  },
  {
    label: "With approved items",
    items: [
      reviewItem("bed", "Bed Frame", { approved: 1, stock: 8 }),
      reviewItem("mattress", "Mattress Only / Twin", { approved: 2, stock: 8 }),
      reviewItem("nightstand", "Nightstand", {
        pending: 1,
        approved: 1,
        stock: 3,
      }),
      reviewItem("table", "Dining Table", { pending: 1, stock: 1 }),
    ],
  },
];

function ReviewPendingItemsDialogDemo() {
  return (
    <div className="flex flex-wrap gap-sm">
      {REVIEW_PENDING_DEMOS.map((demo) => (
        <ReviewPendingItemsDialog
          key={demo.label}
          trigger={<Button variant="outline">{demo.label}</Button>}
          items={demo.items}
          onConfirm={(result) => console.log("Review confirmed", result)}
        />
      ))}
    </div>
  );
}

function DropZoneDemo() {
  const [isActive, setIsActive] = useState(false);
  return (
    <div className="flex w-full max-w-2xl flex-wrap gap-md">
      <div className="w-60">
        <DropZone
          isActive={isActive}
          onDragEnter={() => setIsActive(true)}
          onDragLeave={() => setIsActive(false)}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            setIsActive(false);
          }}
        >
          Drag and drop to schedule
        </DropZone>
      </div>
      <div className="w-60">
        <DropZone isActive>Drag over (active)</DropZone>
      </div>
      <div className="w-60">
        <DropZone onClick={() => undefined}>Add a stop</DropZone>
      </div>
    </div>
  );
}

function DropdownMenuDemo() {
  const menuItems = ["Option 1", "Option 2", "Option 3", "Option 4"] as const;

  return (
    <div className="w-full max-w-xs rounded-md border border-border bg-card p-sm">
      <DropdownMenu>
        <DropdownMenuTrigger className="inline-flex h-8 items-center rounded-md border border-border bg-background px-3 text-sm text-foreground hover:bg-[var(--unofficial-outline-hover)]">
          Open options
        </DropdownMenuTrigger>
        <DropdownMenuContent
          className="w-48"
          side="bottom"
          sideOffset={4}
          align="start"
        >
          {menuItems.map((item) => (
            <DropdownMenuItem key={item}>{item}</DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function InputDemo() {
  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <Input placeholder="Input field" />
      <div>
        <Input aria-invalid defaultValue="invalid@" placeholder="Input field" />
        <InputError>Please enter a valid email address.</InputError>
      </div>
    </div>
  );
}

function LabelDemo() {
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[42rem] grid-cols-[9rem_minmax(0,1fr)] gap-x-sm gap-y-xs">
        <p className="self-center text-paragraph-mini font-medium text-primary">
          Type: Text Value
        </p>
        <div className="rounded-sm border border-dashed border-primary/60 bg-background p-sm">
          <div className="space-y-1.5">
            <Label htmlFor="label-text-value">Label</Label>
            <Input id="label-text-value" placeholder="Value" />
          </div>
        </div>

        <p className="self-center text-paragraph-mini font-medium text-primary">
          Type: Select
        </p>
        <div className="rounded-sm border border-dashed border-primary/60 bg-background p-sm">
          <div className="space-y-1.5">
            <Label htmlFor="label-select-item">Label</Label>
            <Select>
              <SelectTrigger id="label-select-item">
                <SelectValue placeholder="Select an item" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="item-1">Item 1</SelectItem>
                <SelectItem value="item-2">Item 2</SelectItem>
                <SelectItem value="item-3">Item 3</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <p className="self-center text-paragraph-mini font-medium text-primary">
          Type: Radio
        </p>
        <div className="rounded-sm border border-dashed border-primary/60 bg-background p-sm">
          <div className="space-y-1.5">
            <Label>Label</Label>
            <div className="space-y-1.5">
              <Label
                htmlFor="label-radio-1"
                className="text-paragraph-mini font-normal text-foreground/90"
              >
                <input
                  id="label-radio-1"
                  name="label-radio-group"
                  type="radio"
                  defaultChecked
                  className="size-3.5 accent-primary"
                />
                Option 1
              </Label>
              <Label
                htmlFor="label-radio-2"
                className="text-paragraph-mini font-normal text-foreground/90"
              >
                <input
                  id="label-radio-2"
                  name="label-radio-group"
                  type="radio"
                  className="size-3.5 accent-primary"
                />
                Option 2
              </Label>
            </div>
          </div>
        </div>

        <p className="self-center text-paragraph-mini font-medium text-primary">
          Type: Textarea
        </p>
        <div className="rounded-sm border border-dashed border-primary/60 bg-background p-sm">
          <div className="space-y-1.5">
            <Label htmlFor="label-textarea">Label</Label>
            <Textarea
              id="label-textarea"
              placeholder="Type your message here."
            />
          </div>
        </div>

        <p className="self-center text-paragraph-mini font-medium text-primary">
          Type: Checkbox
        </p>
        <div className="rounded-sm border border-dashed border-primary/60 bg-background p-sm">
          <div className="space-y-1.5">
            <Label>Label</Label>
            <div className="space-y-1.5">
              <Label
                htmlFor="label-checkbox-1"
                className="text-paragraph-mini font-normal text-foreground/90"
              >
                <Checkbox id="label-checkbox-1" defaultChecked />
                Option 1
              </Label>
              <Label
                htmlFor="label-checkbox-2"
                className="text-paragraph-mini font-normal text-foreground/90"
              >
                <Checkbox id="label-checkbox-2" />
                Option 2
              </Label>
              <Label
                htmlFor="label-checkbox-3"
                className="text-paragraph-mini font-normal text-foreground/90"
              >
                <Checkbox id="label-checkbox-3" />
                Option 3
              </Label>
            </div>
          </div>
        </div>

        <p className="self-center text-paragraph-mini font-medium text-primary">
          Type: Slider
        </p>
        <div className="rounded-sm border border-dashed border-primary/60 bg-background p-sm">
          <div className="space-y-1.5">
            <Label htmlFor="label-slider">Label</Label>
            <input
              id="label-slider"
              type="range"
              min={0}
              max={100}
              defaultValue={50}
              className="w-full accent-primary"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function SelectDemo() {
  return (
    <div className="w-full max-w-xs rounded-md border border-border bg-card p-sm">
      <div className="space-y-2">
        <Label htmlFor="select-demo-trigger">Label</Label>
        <Select>
          <SelectTrigger id="select-demo-trigger" className="w-full">
            <SelectValue placeholder="Placeholder" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="option-1">Option 1</SelectItem>
            <SelectItem value="option-2">Option 2</SelectItem>
            <SelectItem value="option-3">Option 3</SelectItem>
            <SelectItem value="option-4">Option 4</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

function SidebarDemoFrame({
  children,
  heightClassName = "h-[1099px]",
}: {
  children: ReactNode;
  heightClassName?: string;
}) {
  return (
    <TooltipProvider>
      <SidebarProvider className="min-h-0">
        <div
          className={cn(
            "relative flex w-full rounded-md border border-border [&_[data-slot=sidebar-container]]:absolute [&_[data-slot=sidebar-container]]:inset-y-0 [&_[data-slot=sidebar-container]]:h-full [&_[data-slot=sidebar]]:h-full",
            heightClassName
          )}
        >
          {children}
          <SidebarInset>
            <div className="flex h-full flex-1 items-center justify-center p-4 text-paragraph-small text-muted-foreground">
              Main content area
            </div>
          </SidebarInset>
        </div>
      </SidebarProvider>
    </TooltipProvider>
  );
}

function SidebarGalleryDemo({
  sidebar,
  heightClassName = "h-[1099px]",
}: {
  sidebar: ReactNode;
  heightClassName?: string;
}) {
  return (
    <SidebarDemoFrame heightClassName={heightClassName}>
      {sidebar}
    </SidebarDemoFrame>
  );
}

function AdminSidebarDemo() {
  return <SidebarGalleryDemo sidebar={<AdminSidebar />} />;
}

function AgentSidebarDemo() {
  return (
    <SidebarGalleryDemo
      sidebar={<AgentSidebar />}
      heightClassName="h-[28rem]"
    />
  );
}

function SearchBarDemo() {
  const [value, setValue] = useState("");

  return (
    <div className="w-full max-w-md rounded-md border border-border bg-card p-sm">
      <SearchBar value={value} onChange={setValue} placeholder="Search" />
    </div>
  );
}

function StepIndicatorDemo() {
  return (
    <div className="w-full max-w-md rounded-md border border-border bg-card p-sm">
      <StepIndicator
        steps={[
          { label: "Account" },
          { label: "Profile" },
          { label: "Review" },
        ]}
        currentStep={1}
      />
    </div>
  );
}

function TextareaDemo() {
  return <Textarea className="w-64" placeholder="Textarea" />;
}

function TextareaWithCountDemo() {
  const [value, setValue] = useState("");
  return (
    <div className="w-80">
      <TextareaWithCount
        aria-label="Reason"
        placeholder="Type your message here."
        maxLength={30}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
    </div>
  );
}

function TabsDemo() {
  return (
    <Tabs defaultValue="tab-1" className="w-full max-w-md">
      <TabsList>
        <TabsTrigger value="tab-1">Tab 1</TabsTrigger>
        <TabsTrigger value="tab-2">Tab 2</TabsTrigger>
        <TabsTrigger value="tab-3">Tab 3</TabsTrigger>
      </TabsList>
      <TabsContent value="tab-1">Content for tab 1</TabsContent>
      <TabsContent value="tab-2">Content for tab 2</TabsContent>
      <TabsContent value="tab-3">Content for tab 3</TabsContent>
    </Tabs>
  );
}

function FurnitureCategoryTabsDemo() {
  return (
    <FurnitureCategoryTabs defaultValue="seating" className="w-full">
      <FurnitureCategoryTabsList>
        <FurnitureCategoryTabsTrigger
          value="seating"
          icon={<FurnitureCategoryIcon />}
        >
          Seating
        </FurnitureCategoryTabsTrigger>
        <FurnitureCategoryTabsTrigger
          value="tables"
          icon={<FurnitureCategoryIcon />}
        >
          Tables
        </FurnitureCategoryTabsTrigger>
        <FurnitureCategoryTabsTrigger
          value="bedroom"
          icon={<FurnitureCategoryIcon />}
        >
          Bedroom
        </FurnitureCategoryTabsTrigger>
        <FurnitureCategoryTabsTrigger
          value="storage"
          icon={<FurnitureCategoryIcon />}
        >
          Storage
        </FurnitureCategoryTabsTrigger>
      </FurnitureCategoryTabsList>
      <FurnitureCategoryTabsContent value="seating">
        Seating category content
      </FurnitureCategoryTabsContent>
      <FurnitureCategoryTabsContent value="tables">
        Tables category content
      </FurnitureCategoryTabsContent>
      <FurnitureCategoryTabsContent value="bedroom">
        Bedroom category content
      </FurnitureCategoryTabsContent>
      <FurnitureCategoryTabsContent value="storage">
        Storage category content
      </FurnitureCategoryTabsContent>
    </FurnitureCategoryTabs>
  );
}

function TooltipDemo() {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger>Hover</TooltipTrigger>
        <TooltipContent>Tooltip content</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

function SortMenuDemo() {
  const options = [
    { value: "date_newest", label: "Date Submitted (Newest)" },
    { value: "date_oldest", label: "Date Submitted (Oldest)" },
    { value: "donor_az", label: "Donor name (A-Z)" },
    { value: "donor_za", label: "Donor name (Z-A)" },
  ];
  const [value, setValue] = useState<string | null>("date_newest");

  return (
    <SortMenu
      options={options}
      value={value}
      onChange={setValue}
      onReset={() => setValue(null)}
    />
  );
}

function FurnitureItemCardDemo() {
  const [simpleSelected, setSimpleSelected] = useState(false);
  const [simpleQty, setSimpleQty] = useState(1);
  const [simpleNotes, setSimpleNotes] = useState("");

  const [subSelected, setSubSelected] = useState(false);
  const [subNotes, setSubNotes] = useState("");
  const [subOptions, setSubOptions] = useState([
    { id: "single", label: "Single", quantity: 0 },
    { id: "double", label: "Double", quantity: 0 },
    { id: "queen", label: "Queen", quantity: 0 },
  ]);

  const handleSubQty = (id: string, next: number) => {
    setSubOptions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, quantity: next } : s))
    );
  };

  return (
    <div className="flex w-full flex-wrap gap-4">
      <FurnitureItemCard
        label="Chair"
        selected={simpleSelected}
        quantity={simpleQty}
        notes={simpleNotes}
        onToggle={setSimpleSelected}
        onQuantityChange={setSimpleQty}
        onNotesChange={setSimpleNotes}
        className="w-full max-w-md"
      />
      <FurnitureItemCard
        label="Bed"
        selected={subSelected}
        quantity={subOptions.reduce((acc, s) => acc + s.quantity, 0)}
        notes={subNotes}
        subOptions={subOptions}
        onToggle={setSubSelected}
        onNotesChange={setSubNotes}
        onSubQuantityChange={handleSubQty}
        className="w-full max-w-md"
      />
    </div>
  );
}

function AgentHoverDemo() {
  return (
    <TooltipProvider delay={0}>
      <div className="flex flex-wrap items-end gap-md py-16">
        <AgentHover firstName="Wanyun" lastName="Xue" role="primary" />
        <AgentHover firstName="Alex" lastName="Morgan" role="secondary" />
      </div>
    </TooltipProvider>
  );
}

function SelectAndComboDemo() {
  const [value, setValue] = useState(2);

  return (
    <SelectAndCombo
      value={value}
      onChange={setValue}
      min={1}
      max={10}
      className="w-full max-w-xs"
    />
  );
}

function DatePickerDemo() {
  const [date, setDate] = useState<Date>();

  return <DatePicker date={date} onDateChange={setDate} />;
}

function HeaderDemo() {
  return (
    <div className="w-[50vw] overflow-hidden rounded-md border border-border bg-card">
      <Header>
        <FormBreadcrumb
          steps={[
            { label: "Find" },
            { label: "Client" },
            { label: "Referral" },
          ]}
          activeIndex={0}
        />
      </Header>
    </div>
  );
}

function FooterDemo() {
  return (
    <div className="w-full overflow-hidden rounded-md border border-border bg-card">
      <Footer
        leftAction={
          <Button type="button" variant="secondary" size="lg">
            <Plus className="size-4" data-icon="inline-start" />
            Label
          </Button>
        }
        onBack={() => {}}
        onNext={() => {}}
        nextLabel="Label"
      />
    </div>
  );
}

function MultiStepLayoutDemo() {
  const [itemSelected, setItemSelected] = useState(true);
  const [itemQty, setItemQty] = useState(1);
  const [itemNotes, setItemNotes] = useState("");

  const [pickupDate, setPickupDate] = useState("");
  const [pickupTime, setPickupTime] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = () => {
    setIsSubmitting(true);
    setTimeout(() => setIsSubmitting(false), 1200);
  };

  const steps: Step[] = [
    {
      label: "Furniture Details",
      substeps: [
        {
          label: "Furniture Details",
          leftAction: (
            <Button type="button" variant="secondary" size="lg">
              <Plus className="size-4" data-icon="inline-start" />
              Add Item
            </Button>
          ),
          content: (
            <FurnitureItemCard
              label="Sofa"
              selected={itemSelected}
              quantity={itemQty}
              notes={itemNotes}
              onToggle={setItemSelected}
              onQuantityChange={setItemQty}
              onNotesChange={setItemNotes}
              className="w-full max-w-md"
            />
          ),
        },
      ],
    },
    {
      label: "Schedule a Pickup",
      substeps: [
        {
          label: "Pickup date",
          content: (
            <div className="w-full max-w-md space-y-2">
              <Label htmlFor="msl-pickup-date">Pickup date</Label>
              <Input
                id="msl-pickup-date"
                type="date"
                value={pickupDate}
                onChange={(e) => setPickupDate(e.target.value)}
              />
            </div>
          ),
        },
        {
          label: "Pickup time",
          content: (
            <div className="w-full max-w-md space-y-2">
              <Label htmlFor="msl-pickup-time">Pickup time</Label>
              <Select
                value={pickupTime}
                onValueChange={(value) => value && setPickupTime(value)}
              >
                <SelectTrigger id="msl-pickup-time">
                  <SelectValue placeholder="Select a time" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="morning">Morning (8am–12pm)</SelectItem>
                  <SelectItem value="afternoon">
                    Afternoon (12pm–4pm)
                  </SelectItem>
                  <SelectItem value="evening">Evening (4pm–8pm)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          ),
        },
      ],
    },
    {
      label: "Review & Submit",
      substeps: [
        {
          label: "Review & Submit",
          content: (
            <dl className="w-full max-w-md space-y-3 text-sm">
              <div className="flex justify-between gap-4 border-b border-border pb-2">
                <dt className="text-muted-foreground">Item</dt>
                <dd className="font-medium text-foreground">
                  {itemSelected ? `Sofa × ${itemQty}` : "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-border pb-2">
                <dt className="text-muted-foreground">Pickup date</dt>
                <dd className="font-medium text-foreground">
                  {pickupDate || "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Pickup time</dt>
                <dd className="font-medium text-foreground">
                  {pickupTime || "—"}
                </dd>
              </div>
            </dl>
          ),
        },
      ],
    },
  ];

  return (
    <div className="w-full overflow-hidden rounded-md border border-border bg-card">
      <MultiStepLayout
        flowTitle="Donation flow"
        steps={steps}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
      />
    </div>
  );
}

interface ReferralRow {
  id: string;
  clientName: string;
  referralId: string;
  caseAgent: string;
  creationDate: string;
  createdAt: number;
  status: "Pending" | "Delivered" | "Scheduled" | "Rejected";
}

const REFERRAL_STATUS_STYLES: Record<ReferralRow["status"], string> = {
  Pending: "bg-amber-100 text-amber-900",
  Delivered: "bg-lime-100 text-lime-900",
  Scheduled: "bg-indigo-100 text-indigo-900",
  Rejected: "bg-red-100 text-red-900",
};

function ReferralStatusBadge({ status }: { status: ReferralRow["status"] }) {
  return (
    <span
      className={`inline-flex items-center rounded-lg px-xs py-[2px] text-paragraph-small font-normal ${REFERRAL_STATUS_STYLES[status]}`}
    >
      {status}
    </span>
  );
}

const REFERRAL_STATUSES: ReferralRow["status"][] = [
  "Pending",
  "Delivered",
  "Scheduled",
  "Rejected",
];

const CASE_AGENTS = ["WX", "AL", "JD"];

const CLIENT_NAMES = [
  "Jane Doe",
  "Maria Garcia",
  "Wei Chen",
  "Amara Okafor",
  "Liam O'Brien",
  "Priya Patel",
  "Noah Kim",
];
const REFERRAL_IDS = [
  "WCYIECNIE",
  "CURNCEUI",
  "CEIUNRICR",
  "PXQTVBNRM",
  "HLMZKFDWA",
];
const CREATION_DATES = [
  { label: "23 March 2026", timestamp: new Date(2026, 2, 23).getTime() },
  { label: "2 April 2026", timestamp: new Date(2026, 3, 2).getTime() },
  { label: "15 April 2026", timestamp: new Date(2026, 3, 15).getTime() },
  { label: "30 April 2026", timestamp: new Date(2026, 3, 30).getTime() },
  { label: "9 May 2026", timestamp: new Date(2026, 4, 9).getTime() },
];

function makeReferralRows(): ReferralRow[] {
  return Array.from({ length: 23 }, (_, i) => ({
    id: String(i),
    clientName: CLIENT_NAMES[i % CLIENT_NAMES.length],
    referralId: REFERRAL_IDS[i % REFERRAL_IDS.length],
    caseAgent: CASE_AGENTS[i % CASE_AGENTS.length],
    creationDate: CREATION_DATES[i % CREATION_DATES.length].label,
    createdAt: CREATION_DATES[i % CREATION_DATES.length].timestamp,
    status: REFERRAL_STATUSES[i % REFERRAL_STATUSES.length],
  }));
}

const referralColumns: ColumnDef<ReferralRow>[] = [
  {
    accessorKey: "clientName",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Client Name" />
    ),
  },
  {
    accessorKey: "referralId",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Referral ID" />
    ),
  },
  {
    accessorKey: "caseAgent",
    header: "Case Agents",
    cell: ({ getValue }) => (
      <div className="flex size-[30px] items-center justify-center rounded-full bg-muted text-paragraph-mini font-semibold text-black">
        {getValue<string>()}
      </div>
    ),
  },
  {
    // Value stays the display string so search matches what's shown;
    // sort on the timestamp so dates order chronologically, newest first.
    accessorKey: "creationDate",
    sortingFn: (a, b) => a.original.createdAt - b.original.createdAt,
    sortDescFirst: true,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Creation Date" />
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    // Both subtabs and the Filter dropdown target this column, so both
    // write/read a string[] — see DataTableToolbar's subtabs handling.
    filterFn: (row, columnId, filterValue: string[]) =>
      filterValue.includes(row.getValue(columnId)),
    cell: ({ getValue }) => (
      <ReferralStatusBadge status={getValue<ReferralRow["status"]>()} />
    ),
  },
];

function DataTableDemo() {
  const [data] = useState(makeReferralRows);
  const [selectedRow, setSelectedRow] = useState<ReferralRow | null>(null);

  return (
    <div className="w-full space-y-md">
      <DataTable
        columns={referralColumns}
        data={data}
        searchPlaceholder="Search"
        subtabs={{
          columnId: "status",
          options: REFERRAL_STATUSES.map((status) => ({
            label: status,
            value: status,
          })),
        }}
        filters={[
          {
            columnId: "status",
            title: "Filter",
            options: REFERRAL_STATUSES.map((status) => ({
              label: status,
              value: status,
            })),
          },
        ]}
        onRowClick={setSelectedRow}
        toolbarActions={
          <Button size="default">
            <Plus className="size-4" data-icon="inline-start" />
            New client referral
          </Button>
        }
      />
      {selectedRow && (
        <p className="text-paragraph-small text-muted-foreground">
          Selected: {selectedRow.clientName} ({selectedRow.referralId})
        </p>
      )}
    </div>
  );
}

const DONOR_FIRST_NAMES = [
  "Jane",
  "Robert",
  "Priya",
  "Émile",
  "Grace",
  "Omar",
  "Mei",
  "Lucas",
  "Fatima",
  "Noah",
];
const DONOR_LAST_NAMES = [
  "Smith",
  "Chen",
  "Patel",
  "Tremblay",
  "Okafor",
  "Haddad",
  "Wong",
  "Martin",
  "Ali",
  "Roy",
];

function makeDonorRows(): DonorListRow[] {
  return Array.from({ length: 25 }, (_, i) => {
    const firstName = DONOR_FIRST_NAMES[i % DONOR_FIRST_NAMES.length];
    const lastName =
      DONOR_LAST_NAMES[(i * 3 + Math.floor(i / 10)) % DONOR_LAST_NAMES.length];
    const donationCount = (i * 7) % 13;
    return {
      id: `donor-${i}`,
      firstName,
      lastName,
      email: `${lastName.toLowerCase()}${i}@example.com`,
      // One donor without a phone, to show the "—" placeholder.
      phone: i === 7 ? null : `647 555 ${String(1000 + i * 37).slice(-4)}`,
      donationCount,
    };
  });
}

function AdminsTableDemo() {
  return (
    <AdminsTable
      activeAdmins={MOCK_ACTIVE_ADMINS}
      invitedAdmins={MOCK_INVITED_ADMINS}
    />
  );
}

function DonorsTableDemo() {
  const [data] = useState(makeDonorRows);
  const [selectedRow, setSelectedRow] = useState<DonorListRow | null>(null);

  return (
    <div className="w-full space-y-md">
      <DonorsTable data={data} onRowClick={setSelectedRow} />
      {selectedRow && (
        <p className="text-paragraph-small text-muted-foreground">
          Selected: {selectedRow.firstName} {selectedRow.lastName}
        </p>
      )}
    </div>
  );
}

function AlertDemo() {
  return (
    <div className="flex w-full max-w-md flex-col gap-sm">
      <Alert variant="info">This is an informational notice.</Alert>
      <Alert variant="warning">
        Selecting a new date will require new confirmation.
      </Alert>
      <Alert variant="destructive">Something went wrong.</Alert>
    </div>
  );
}

function CopyButtonDemo() {
  return (
    <div className="flex items-center gap-sm text-paragraph-small text-muted-foreground">
      katiesun@uwblueprint.org
      <CopyButton value="katiesun@uwblueprint.org" label="Copy email" />
    </div>
  );
}

function CollapsibleDemo() {
  return (
    <Collapsible
      defaultOpen
      className="w-full max-w-md rounded-lg border border-border p-md"
    >
      <CollapsibleTrigger render={<Button variant="ghost" size="sm" />}>
        Toggle details
      </CollapsibleTrigger>
      <CollapsiblePanel>
        <p className="pt-sm text-paragraph-small text-muted-foreground">
          Hidden content revealed by the trigger.
        </p>
      </CollapsiblePanel>
    </Collapsible>
  );
}

function ToggleGroupDemo() {
  const [value, setValue] = useState<string[]>(["no"]);
  return (
    <ToggleGroup value={value} onValueChange={setValue} aria-label="Yes or no">
      <ToggleGroupItem value="yes">Yes</ToggleGroupItem>
      <ToggleGroupItem value="no">No</ToggleGroupItem>
    </ToggleGroup>
  );
}

// The same furniture shot repeated five times, matching the donation-review
// frames — the strip is meant to read as one item's photo set.
const SAMPLE_PHOTOS = Array.from({ length: 5 }, (_, i) => ({
  url: "/sample-furniture.jpg",
  alt: `Sample photo ${i + 1}`,
}));

function PhotoStripDemo() {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  return (
    <div className="w-full max-w-md">
      <PhotoStrip
        photos={SAMPLE_PHOTOS}
        onView={(i) => {
          setIndex(i);
          setOpen(true);
        }}
      />
      <PhotoLightboxDialog
        open={open}
        onOpenChange={setOpen}
        photos={SAMPLE_PHOTOS}
        initialIndex={index}
      />
    </div>
  );
}

function AdminHeaderDemo() {
  const [search, setSearch] = useState("");
  return (
    <div className="w-full rounded-lg border border-border">
      <AdminHeader
        search={search}
        onSearchChange={setSearch}
        userInitials="WX"
      />
    </div>
  );
}

const SAMPLE_DONOR: Donor = {
  id: "donor-demo",
  name: "Katie Sun",
  first_name: "Katie",
  last_name: "Sun",
  email: "katiesun@uwblueprint.org",
  phone: "647-909-9581",
  address: null,
  city: null,
  postal_code: null,
  country: null,
  smoking_household: null,
  donation_type: null,
  is_anonymous: false,
  created_at: "2026-07-02T00:00:00Z",
  updated_at: "2026-07-02T00:00:00Z",
};

function DonorProfileCardDemo() {
  const [donor, setDonor] = useState(SAMPLE_DONOR);
  // Stands in for the PUT round-trip so the saving state is visible.
  const save = async (patch: UpdateDonorInput) => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    setDonor((prev) => ({ ...prev, ...patch }));
  };
  return <DonorProfileCard donor={donor} onSave={save} className="w-full" />;
}

function RequestedItemCardDemo() {
  return (
    <div className="flex flex-wrap gap-md">
      <RequestedItemCard
        className="w-80"
        quantity={1}
        furniture="Bed Frame"
        stock={8}
        description="Specification here"
      />
      <RequestedItemCard
        className="w-80"
        quantity={2}
        furniture="Mattress Only / Twin"
        stock={8}
        approved={2}
        description="Specification here"
      />
      <RequestedItemCard
        className="w-80"
        quantity={2}
        furniture="Nightstand"
        stock={1}
        approved={1}
        description="Specification here"
      />
      <RequestedItemCard
        className="w-80"
        quantity={1}
        furniture="Dining Table"
        stock={0}
        rejected={1}
        description="Specification here"
      />
    </div>
  );
}

function ReferralCardDemoRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-xs">
      <p className="text-paragraph-small font-medium text-muted-foreground">
        {label}
      </p>
      {children}
    </div>
  );
}

function ReferralCardDemo() {
  const noop = () => undefined;

  const DEMO_AGENTS: ReferralCardAgent[] = [
    { firstName: "Winnie", lastName: "Xu", role: "primary" },
    { firstName: "Alex", lastName: "Lee", role: "secondary" },
  ];

  // One chip per stock state: available, available, partial, unavailable.
  const DEMO_ITEMS: ReferralCardItem[] = [
    { id: "bed", inventoryId: "bed", name: "Bed frame", quantity: 1, stock: 8 },
    {
      id: "mattress",
      inventoryId: "mattress",
      name: "Mattress",
      quantity: 2,
      stock: 3,
    },
    {
      id: "nightstand",
      inventoryId: "nightstand",
      name: "Nightstand",
      quantity: 2,
      stock: 1,
    },
    {
      id: "table",
      inventoryId: "table",
      name: "Dining table",
      quantity: 1,
      stock: 0,
    },
  ];
  const shared = {
    clientName: "Jane Doe",
    referralId: "REFERRAL ID",
    submittedAt: "10/24/2026",
    agents: DEMO_AGENTS,
  };

  return (
    <div className="flex w-full flex-col gap-lg">
      <ReferralCardDemoRow label="Pending review — priority, every stock state">
        <ReferralCard
          {...shared}
          status="pending-review"
          isPriority
          items={DEMO_ITEMS}
          onViewDetails={noop}
        />
      </ReferralCardDemoRow>

      <ReferralCardDemoRow label="Partially reviewed — some items already decided">
        <ReferralCard
          {...shared}
          referralId="LK29XPW1A"
          status="partially-reviewed"
          onViewDetails={noop}
        />
      </ReferralCardDemoRow>

      <ReferralCardDemoRow label="Reviewed - 2/4 approved, scheduling incomplete">
        <ReferralCard
          {...shared}
          referralId="ZP03VBN7C"
          status="reviewed"
          approvedCount={2}
          totalCount={4}
          hasIncompleteScheduling
          onViewDetails={noop}
        />
      </ReferralCardDemoRow>

      <ReferralCardDemoRow label="Reviewed - nothing approved (red label)">
        <ReferralCard
          {...shared}
          referralId="BV55ROA9X"
          status="reviewed"
          approvedCount={0}
          totalCount={3}
          onViewDetails={noop}
        />
      </ReferralCardDemoRow>

      <ReferralCardDemoRow label="Pending - Reject / Waitlist actions, previous submission">
        <ReferralCard
          {...shared}
          referralId="CN84TYU2M"
          status="pending"
          previousSubmissionAt="2026-01-02"
          onReject={noop}
          onWaitlist={noop}
          onViewDetails={noop}
        />
      </ReferralCardDemoRow>

      <ReferralCardDemoRow label="Pending - priority with actions and error">
        <ReferralCard
          {...shared}
          referralId="EW16JKS4P"
          status="pending"
          errorMsg="This request has items that can't be fully fulfilled right now."
          isPriority
          onReject={noop}
          onWaitlist={noop}
          onViewDetails={noop}
        />
      </ReferralCardDemoRow>

      <ReferralCardDemoRow label="Rejected - reason and previous submission">
        <ReferralCard
          {...shared}
          referralId="AX90FGH3R"
          status="rejected"
          previousSubmissionAt="2026-01-02"
          rejectionReason="Submitted a referral this year already"
          onViewDetails={noop}
        />
      </ReferralCardDemoRow>
    </div>
  );
}

function PasswordFieldDemo() {
  const [value, setValue] = useState("");
  return (
    <div className="flex w-full max-w-sm flex-col gap-md">
      <PasswordField
        id="gallery-password"
        label="Password"
        placeholder="Create a password"
        hint="Password must be at least 8 characters"
        value={value}
        onChange={setValue}
      />
      <PasswordField
        id="gallery-password-error"
        label="Confirm password"
        placeholder="Re-enter your password"
        error="Passwords do not match, please re-enter"
        value=""
        onChange={() => {}}
      />
    </div>
  );
}

function NewPasswordFieldsDemo() {
  const { values, errors, handleChange, handleBlur, validate } =
    useNewPassword();
  return (
    <div className="flex w-full max-w-sm flex-col gap-md">
      <NewPasswordFields
        values={values}
        errors={errors}
        onChange={handleChange}
        onBlur={handleBlur}
      />
      <Button type="button" size="sm" onClick={validate}>
        Validate
      </Button>
    </div>
  );
}

function ToastDemo() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-center gap-sm">
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        Show success toast
      </Button>
      <Toast open={open} onOpenChange={setOpen}>
        Password successfully reset
      </Toast>
    </div>
  );
}

// ─── registry ─────────────────────────────────────────────────────────────────
// To add a base component: add an entry to BASE_COMPONENTS.
// To add a composed component: add an entry to COMPOSED_COMPONENTS.

const BASE_COMPONENTS: { name: string; Demo: () => ReactNode }[] = [
  { name: "Alert", Demo: AlertDemo },
  { name: "Avatar", Demo: AvatarDemo },
  { name: "Badge", Demo: BadgeDemo },
  { name: "CountBadge", Demo: CountBadgeDemo },
  { name: "StockItemChip", Demo: StockItemChipDemo },
  { name: "StatusLabels", Demo: StatusLabelsDemo },
  { name: "Breadcrumb", Demo: BreadcrumbDemo },
  { name: "Button", Demo: ButtonDemo },
  { name: "Card", Demo: CardDemo },
  { name: "Checkbox", Demo: CheckboxSectionDemo },
  { name: "Collapsible", Demo: CollapsibleDemo },
  { name: "CopyButton", Demo: CopyButtonDemo },
  { name: "Dialog", Demo: DialogDemo },
  { name: "Dropdown", Demo: DropdownMenuDemo },
  { name: "DropZone", Demo: DropZoneDemo },
  { name: "Input", Demo: InputDemo },
  { name: "Label", Demo: LabelDemo },
  { name: "Select", Demo: SelectDemo },
  { name: "SearchBar", Demo: SearchBarDemo },
  { name: "Admin sidebar", Demo: AdminSidebarDemo },
  { name: "Agent sidebar", Demo: AgentSidebarDemo },
  { name: "SortMenu", Demo: SortMenuDemo },
  { name: "StepIndicator", Demo: StepIndicatorDemo },
  { name: "Tabs", Demo: TabsDemo },
  { name: "Furniture category tabs", Demo: FurnitureCategoryTabsDemo },
  { name: "Textarea", Demo: TextareaDemo },
  { name: "TextareaWithCount", Demo: TextareaWithCountDemo },
  { name: "ToggleGroup", Demo: ToggleGroupDemo },
  { name: "Tooltip", Demo: TooltipDemo },
];

const COMPOSED_COMPONENTS: {
  name: string;
  Demo: () => ReactNode;
  fullWidth?: boolean;
}[] = [
  { name: "Agent Hover", Demo: AgentHoverDemo },
  { name: "DonationItemPreview", Demo: DonationItemPreviewDemo },
  { name: "ApproveItemDialog", Demo: ApproveItemDialogDemo },
  { name: "RejectItemDialog", Demo: RejectItemDialogDemo },
  { name: "ReviewPendingItemsDialog", Demo: ReviewPendingItemsDialogDemo },
  { name: "RequestedItemCard", Demo: RequestedItemCardDemo },
  { name: "InviteActionsMenu", Demo: InviteActionsMenuDemo },
  { name: "RowActionsMenu", Demo: RowActionsMenuDemo },
  { name: "SelectAndCombo", Demo: SelectAndComboDemo },
  { name: "DatePicker", Demo: DatePickerDemo },
  { name: "FurnitureItemCard", Demo: FurnitureItemCardDemo },
  { name: "Header", Demo: HeaderDemo },
  { name: "Footer", Demo: FooterDemo },
  { name: "MultiStepLayout", Demo: MultiStepLayoutDemo },
  { name: "Form breadcrumb", Demo: FormBreadcrumbDemo },
  { name: "DataTable", Demo: DataTableDemo, fullWidth: true },
  { name: "DonorsTable", Demo: DonorsTableDemo, fullWidth: true },
  { name: "AdminsTable (temp)", Demo: AdminsTableDemo, fullWidth: true },
  { name: "BigToggleButton", Demo: BigToggleButtonDemo },
  { name: "PhotoStrip + Lightbox", Demo: PhotoStripDemo },
  { name: "AdminHeader", Demo: AdminHeaderDemo },
  { name: "ReferralCard", Demo: ReferralCardDemo, fullWidth: true },
  { name: "DonorProfileCard", Demo: DonorProfileCardDemo, fullWidth: true },
  { name: "PasswordField", Demo: PasswordFieldDemo },
  { name: "NewPasswordFields", Demo: NewPasswordFieldsDemo },
  { name: "Toast", Demo: ToastDemo },
];

// ─── page ─────────────────────────────────────────────────────────────────────

export default function ComponentsPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="w-full bg-primary text-primary-foreground shadow-lg">
        <div className="max-w-6xl mx-auto px-6 py-6 flex justify-between items-center">
          <h1 className="text-heading-3 font-semibold">Component Gallery</h1>
          <Link href="/">
            <Button variant="secondary" size="sm">
              Home
            </Button>
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto px-6 py-12 w-full space-y-xl">
        <Section title="Base components">
          <div className="space-y-sm">
            {BASE_COMPONENTS.map(({ name, Demo }) => (
              <ComponentRow key={name} name={name}>
                <Demo />
              </ComponentRow>
            ))}
          </div>
        </Section>

        <Section title="Composed components">
          {COMPOSED_COMPONENTS.length === 0 ? (
            <p className="text-paragraph-small text-muted-foreground">
              No composed components yet. Add entries to{" "}
              <code>COMPOSED_COMPONENTS</code> in this file.
            </p>
          ) : (
            <div className="space-y-sm">
              {COMPOSED_COMPONENTS.map(({ name, Demo, fullWidth }) => (
                <ComponentRow key={name} name={name} fullWidth={fullWidth}>
                  <Demo />
                </ComponentRow>
              ))}
            </div>
          )}
        </Section>
      </main>
    </div>
  );
}
