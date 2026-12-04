"use client";

import { useEffect, useState } from "react";

import { cn } from "@/common/lib/utils";

import { StopCard, type StopCardStop, type StopType } from "./StopCard";

const matches = (stop: StopCardStop, query: string) =>
  stop.donorName.toLowerCase().includes(query) ||
  stop.requestId.toLowerCase().includes(query);

const TYPE_LABEL: Record<StopType, string> = {
  pickup: "pickups",
  dropoff: "dropoffs",
};

/**
 * The search, Pickups / Dropoffs tab and picked stops shared by the Add
 * Stops dialog and side panel. Starts fresh whenever `open` turns on or the
 * `date` changes. Picks are kept when switching tabs or searching, and the
 * tab counts follow the search.
 */
export function useAddStopsSelection(
  stops: StopCardStop[],
  open: boolean,
  date: string
) {
  const [search, setSearch] = useState("");
  const [type, setType] = useState<StopType>("dropoff");
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    setSearch("");
    setType("dropoff");
    setSelected([]);
  }, [open, date]);

  const query = search.trim().toLowerCase();
  const found = query ? stops.filter((stop) => matches(stop, query)) : stops;
  const counts: Record<StopType, number> = {
    dropoff: found.filter((stop) => stop.type === "dropoff").length,
    pickup: found.filter((stop) => stop.type === "pickup").length,
  };

  return {
    search,
    setSearch,
    type,
    setType,
    selected,
    counts,
    visible: found.filter((stop) => stop.type === type),
    toggle: (stopId: string, pick: boolean) =>
      setSelected((current) =>
        pick ? [...current, stopId] : current.filter((id) => id !== stopId)
      ),
    clear: () => setSelected([]),
  };
}

type AddStopsListProps = {
  /** The stops on the current tab, already filtered by the search. */
  stops: StopCardStop[];
  type: StopType;
  search: string;
  selected: string[];
  onToggle: (stopId: string, pick: boolean) => void;
  /** `row` in the dialog, `stacked` (items on their own lines) in the panel. */
  variant: "row" | "stacked";
  className?: string;
};

/** The list of Add / Unadd stop rows, or a message when it's empty. */
export function AddStopsList({
  stops,
  type,
  search,
  selected,
  onToggle,
  variant,
  className,
}: AddStopsListProps) {
  if (stops.length === 0) {
    const query = search.trim();
    return (
      <p className="py-xl text-center text-paragraph-small text-muted-foreground">
        {query
          ? `No ${TYPE_LABEL[type]} match “${query}”.`
          : `No ${TYPE_LABEL[type]} to schedule.`}
      </p>
    );
  }

  return (
    <ul
      aria-label={type === "pickup" ? "Pickups" : "Dropoffs"}
      className={cn("flex flex-col gap-xs overflow-y-auto", className)}
    >
      {stops.map((stop) => (
        <li key={stop.id}>
          <StopCard
            stop={stop}
            variant={variant}
            selected={selected.includes(stop.id)}
            onSelectedChange={(pick) => onToggle(stop.id, pick)}
          />
        </li>
      ))}
    </ul>
  );
}

/** "Add 1 stop" / "Add 3 stops". */
export const addStopsLabel = (count: number) =>
  `Add ${count} ${count === 1 ? "stop" : "stops"}`;
