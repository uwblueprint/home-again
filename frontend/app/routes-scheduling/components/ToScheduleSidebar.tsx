"use client";

import { useState } from "react";

import { SearchBar } from "@/common/components/data-display";
import { Tabs, TabsList, TabsTrigger } from "@/common/components/ui";
import { cn } from "@/common/lib/utils";

import { DraggableStopCard } from "./DraggableStopCard";
import { StopCard, type StopCardStop, type StopType } from "./StopCard";

type ToScheduleSidebarProps = {
  /** Every unscheduled stop, pickups and dropoffs. */
  stops: StopCardStop[];
  /**
   * Week view: cards drag onto a day (needs a SchedulingDndContext above).
   * Month view: cards aren't draggable and the subtitle says to switch.
   */
  draggable: boolean;
  className?: string;
};

const matches = (stop: StopCardStop, query: string) =>
  stop.donorName.toLowerCase().includes(query) ||
  stop.requestId.toLowerCase().includes(query);

/**
 * The right-hand list of unscheduled stops: the title, "N stops to
 * schedule", search, Dropoffs / Pickups tabs with counts and the stop cards.
 * Search filters both tabs as you type, and the counts follow it.
 */
export function ToScheduleSidebar({
  stops,
  draggable,
  className,
}: ToScheduleSidebarProps) {
  const [search, setSearch] = useState("");
  const [type, setType] = useState<StopType>("dropoff");

  const query = search.trim().toLowerCase();
  const found = query ? stops.filter((stop) => matches(stop, query)) : stops;
  const dropoffs = found.filter((stop) => stop.type === "dropoff");
  const pickups = found.filter((stop) => stop.type === "pickup");
  const visible = type === "dropoff" ? dropoffs : pickups;
  const typeLabel = type === "dropoff" ? "dropoffs" : "pickups";

  return (
    <aside
      aria-label="To Schedule"
      className={cn(
        "flex min-h-0 w-66.5 shrink-0 flex-col gap-xl border-l border-border bg-background px-sm pt-2xl",
        className
      )}
    >
      <div className="flex flex-col gap-sm">
        <h2 className="text-heading-4 font-semibold text-foreground">
          To Schedule
        </h2>
        <p className="text-paragraph-mini text-foreground">
          {draggable
            ? `${stops.length} ${stops.length === 1 ? "stop" : "stops"} to schedule`
            : "Please enter weekly schedule view to schedule stops"}
        </p>
      </div>

      <SearchBar
        value={search}
        onChange={setSearch}
        placeholder="Search Request"
        className="w-full"
      />

      <Tabs value={type} onValueChange={(value) => setType(value as StopType)}>
        <TabsList variant="segmented" aria-label="Stop type">
          <TabsTrigger value="dropoff" className="px-sm">
            Dropoffs ({dropoffs.length})
          </TabsTrigger>
          <TabsTrigger value="pickup" className="px-sm">
            Pickups ({pickups.length})
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {visible.length > 0 ? (
        <ul
          aria-label={type === "dropoff" ? "Dropoffs" : "Pickups"}
          className="-mx-1 flex min-h-0 flex-1 flex-col gap-sm overflow-y-auto px-1 pb-xl"
        >
          {visible.map((stop) => (
            <li key={stop.id}>
              {draggable ? (
                <DraggableStopCard stop={stop} from={null} />
              ) : (
                <StopCard stop={stop} />
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-xl text-center text-paragraph-small text-muted-foreground">
          {query
            ? `No ${typeLabel} match “${search.trim()}”.`
            : `No ${typeLabel} to schedule.`}
        </p>
      )}
    </aside>
  );
}
