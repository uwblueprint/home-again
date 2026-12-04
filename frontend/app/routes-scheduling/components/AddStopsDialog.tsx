"use client";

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

import {
  AddStopsList,
  addStopsLabel,
  useAddStopsSelection,
} from "./AddStopsList";
import type { StopCardStop, StopType } from "./StopCard";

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

/**
 * Adds stops from the To Schedule queue to one day: search, Pickups /
 * Dropoffs tabs, a scrollable list of Add / Unadd rows and an "Add N stops"
 * button. Picks are kept when switching tabs or searching. AddStopsPanel is
 * the side-panel version and shares the same list and selection.
 */
export function AddStopsDialog({
  open,
  onOpenChange,
  date,
  stops,
  onAdd,
}: AddStopsDialogProps) {
  const picker = useAddStopsSelection(stops, open, date);
  const count = picker.selected.length;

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
            value={picker.search}
            onChange={picker.setSearch}
            placeholder="Search Request"
            className="w-full"
          />
          <Tabs
            value={picker.type}
            onValueChange={(value) => picker.setType(value as StopType)}
          >
            <TabsList variant="segmented" aria-label="Stop type">
              <TabsTrigger value="pickup">Pickups</TabsTrigger>
              <TabsTrigger value="dropoff">Dropoffs</TabsTrigger>
            </TabsList>
          </Tabs>

          <AddStopsList
            stops={picker.visible}
            type={picker.type}
            search={picker.search}
            selected={picker.selected}
            onToggle={picker.toggle}
            variant="row"
            className="-mr-xs max-h-84 min-h-0 pr-xs"
          />
        </DialogBody>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            Cancel
          </DialogClose>
          <DialogClose
            render={
              <Button
                disabled={count === 0}
                onClick={() => count > 0 && onAdd(picker.selected)}
              />
            }
          >
            {addStopsLabel(count)}
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
