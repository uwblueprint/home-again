"use client";

import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";

import { SearchBar } from "@/common/components/data-display";
import {
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/common/components/ui";

import { StopCard, type StopCardStop, type StopType } from "./StopCard";

type AddStopsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** ISO date the stops will be added to. */
  date: string;
  /** The To Schedule queue: unscheduled pickups and dropoffs. */
  stops: StopCardStop[];
  /** Called with the picked stop IDs when "Add N stops" is pressed. */
  onAdd: (stopIds: string[]) => void;
};

const matches = (stop: StopCardStop, query: string) =>
  stop.donorName.toLowerCase().includes(query) ||
  stop.requestId.toLowerCase().includes(query);

/**
 * Adds stops from the To Schedule queue to one day: search, Pickups /
 * Dropoffs tabs, a scrollable list of Add / Unadd rows and an "Add N stops"
 * button. Picks are kept when switching tabs or searching.
 */
export function AddStopsDialog({
  open,
  onOpenChange,
  date,
  stops,
  onAdd,
}: AddStopsDialogProps) {
  const [search, setSearch] = useState("");
  const [type, setType] = useState<StopType>("dropoff");
  const [selected, setSelected] = useState<string[]>([]);

  // Start fresh each time the dialog opens.
  useEffect(() => {
    if (!open) return;
    setSearch("");
    setType("dropoff");
    setSelected([]);
  }, [open]);

  const query = search.trim().toLowerCase();
  const visible = stops.filter(
    (stop) => stop.type === type && (!query || matches(stop, query))
  );

  const toggle = (stopId: string, pick: boolean) =>
    setSelected((current) =>
      pick ? [...current, stopId] : current.filter((id) => id !== stopId)
    );

  const count = selected.length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh]">
        <DialogHeader>
          <DialogTitle>
            Add stops to {format(parseISO(date), "EEEE MMMM d, yyyy")}
          </DialogTitle>
          <DialogDescription className="text-foreground">
            Search or scroll to find stops
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="min-h-0">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search Request"
            className="w-full"
          />
          <Tabs
            value={type}
            onValueChange={(value) => setType(value as StopType)}
          >
            <TabsList variant="segmented" aria-label="Stop type">
              <TabsTrigger value="pickup">Pickups</TabsTrigger>
              <TabsTrigger value="dropoff">Dropoffs</TabsTrigger>
            </TabsList>
          </Tabs>

          {visible.length > 0 ? (
            <ul
              aria-label={type === "pickup" ? "Pickups" : "Dropoffs"}
              className="-mr-xs flex max-h-84 min-h-0 flex-col gap-xs overflow-y-auto pr-xs"
            >
              {visible.map((stop) => (
                <li key={stop.id}>
                  <StopCard
                    stop={stop}
                    variant="row"
                    selected={selected.includes(stop.id)}
                    onSelectedChange={(pick) => toggle(stop.id, pick)}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-xl text-center text-paragraph-small text-muted-foreground">
              {query
                ? `No ${type === "pickup" ? "pickups" : "dropoffs"} match “${search.trim()}”.`
                : `No ${type === "pickup" ? "pickups" : "dropoffs"} to schedule.`}
            </p>
          )}
        </DialogBody>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            Cancel
          </DialogClose>
          <DialogClose
            render={
              <Button
                disabled={count === 0}
                onClick={() => count > 0 && onAdd(selected)}
              />
            }
          >
            Add {count} {count === 1 ? "stop" : "stops"}
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
