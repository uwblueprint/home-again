"use client";

import { format, parseISO } from "date-fns";

import { SearchBar } from "@/common/components/data-display";
import { Button, Tabs, TabsList, TabsTrigger } from "@/common/components/ui";
import { cn } from "@/common/lib/utils";

import {
  AddStopsList,
  addStopsLabel,
  useAddStopsSelection,
} from "./AddStopsList";
import type { StopCardStop, StopType } from "./StopCard";

type AddStopsPanelProps = {
  /** ISO date the stops will be added to. */
  date: string;
  /** The To Schedule queue: unscheduled pickups and dropoffs. */
  stops: StopCardStop[];
  /** Called with the picked stop IDs when "Add N stops" is pressed. */
  onAdd: (stopIds: string[]) => void;
  /** Closes the panel without adding anything. */
  onCancel: () => void;
  className?: string;
};

/**
 * The side-panel version of Add Stops (Figma 8057:39459): docked on the
 * right of the week view, in place of the To Schedule panel, so the board
 * stays visible. Same search, tabs and picks as the dialog, with stacked
 * rows and tab counts. Render it while open; it starts fresh when `date`
 * changes.
 */
export function AddStopsPanel({
  date,
  stops,
  onAdd,
  onCancel,
  className,
}: AddStopsPanelProps) {
  const picker = useAddStopsSelection(stops, true, date);
  const count = picker.selected.length;
  const title = `Add stops to ${format(parseISO(date), "EEEE MMMM d, yyyy")}`;

  return (
    <aside
      aria-label={title}
      className={cn(
        "flex min-h-0 w-135.5 shrink-0 flex-col gap-xl border-l border-border bg-background px-sm pt-2xl pb-xl",
        className
      )}
    >
      <div className="flex flex-col gap-sm">
        <h2 className="text-heading-4 font-semibold text-foreground">
          {title}
        </h2>
        <p className="text-paragraph-mini text-foreground">
          Search or scroll to find stops
        </p>
      </div>

      <SearchBar
        value={picker.search}
        onChange={picker.setSearch}
        placeholder="Search Request"
        className="w-full"
      />

      <Tabs
        value={picker.type}
        onValueChange={(value) => picker.setType(value as StopType)}
      >
        <TabsList variant="segmented" aria-label="Stop type" className="w-full">
          <TabsTrigger value="dropoff" className="flex-1 px-sm">
            Dropoffs ({picker.counts.dropoff})
          </TabsTrigger>
          <TabsTrigger value="pickup" className="flex-1 px-sm">
            Pickups ({picker.counts.pickup})
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <AddStopsList
        stops={picker.visible}
        type={picker.type}
        search={picker.search}
        selected={picker.selected}
        onToggle={picker.toggle}
        variant="stacked"
        className="-mr-xs min-h-0 flex-1 pr-xs"
      />

      <div className="mt-auto flex justify-end gap-xs">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          disabled={count === 0}
          onClick={() => {
            if (count === 0) return;
            onAdd(picker.selected);
            picker.clear();
          }}
        >
          {addStopsLabel(count)}
        </Button>
      </div>
    </aside>
  );
}
