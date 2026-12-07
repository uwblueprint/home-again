"use client";

import { Suspense, useCallback, useMemo, useState } from "react";
import { addDays, format, parseISO, startOfWeek } from "date-fns";

import { AdminHeader } from "@/common/components/layout";
import { Alert } from "@/common/components/ui";

import { apiErrorMessage, type BlockedDate } from "./api";
import {
  AddStopsDialog,
  BlockAvailabilityDialog,
  MonthCalendar,
  ScheduleDndProvider,
  ScheduleHeader,
  ToScheduleSidebar,
  WeekBoard,
  WeekStrip,
  blockFor,
  type BlockAvailabilityValues,
  type WeekBoardDay,
} from "./components";
import type { StopMove } from "./dnd";
import {
  useBlockedDates,
  useCreateBlockedDate,
  useDeleteBlockedDate,
  useMonthSummary,
  useMoveStop,
  useScheduleParams,
  useScheduleStop,
  useStopCountBetween,
  useUnscheduledStops,
  useUpdateBlockedDate,
  useWeekSchedule,
} from "./hooks";

const WEEK = { weekStartsOn: 1 } as const;
const toIso = (date: Date) => format(date, "yyyy-MM-dd");

/** The Block Availability dialog: closed, creating, or editing a block. */
type BlockDialogState = { block?: BlockedDate } | null;

function SchedulingPage() {
  const { view, date, selectedDate, update } = useScheduleParams();
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  // A string, so it's stable across renders as a memo dependency.
  const weekStart = toIso(startOfWeek(date, WEEK));
  const week = useWeekSchedule(weekStart);
  const month = useMonthSummary(date);
  const queue = useUnscheduledStops();
  const blocked = useBlockedDates();

  const scheduleStop = useScheduleStop();
  const moveStop = useMoveStop();

  const blocks = useMemo(() => blocked.data ?? [], [blocked.data]);
  const queuedStops = useMemo(() => queue.data ?? [], [queue.data]);

  const days: WeekBoardDay[] = useMemo(() => {
    const stops = week.data ?? [];
    return Array.from({ length: 7 }, (_, index) => {
      const day = toIso(addDays(parseISO(weekStart), index));
      return {
        date: day,
        blocked: Boolean(blockFor(day, blocks)),
        stops: stops.filter((stop) => stop.date === day),
      };
    });
  }, [week.data, blocks, weekStart]);

  const draggableStops = useMemo(
    () => [...days.flatMap((day) => day.stops), ...queuedStops],
    [days, queuedStops]
  );

  // mutateAsync, not mutate with callbacks: TanStack Query only runs the
  // callbacks of the latest mutate() call, so a quick second drag would
  // swallow the first one's error.
  const handleMoveStop = ({ stopId, from, to }: StopMove) => {
    setError(null);
    // From the queue it's scheduled; from another day it's moved (which
    // clears its route). Both are the same request today.
    const mutation = from ? moveStop : scheduleStop;
    const request = mutation.mutateAsync({ stopId, date: to });
    request.catch((failure) =>
      setError(apiErrorMessage(failure, "Couldn't move that stop. Try again."))
    );
    return request;
  };

  // Add Stops dialog: open for the day whose "Add a stop" was clicked.
  const [addStopsDate, setAddStopsDate] = useState<string | null>(null);

  const addStops = (stopIds: string[]) => {
    if (!addStopsDate) return;
    const day = addStopsDate;
    setAddStopsDate(null);
    setError(null);
    Promise.allSettled(
      stopIds.map((stopId) => scheduleStop.mutateAsync({ stopId, date: day }))
    ).then((results) => {
      const failures = results.filter(
        (result): result is PromiseRejectedResult =>
          result.status === "rejected"
      );
      if (failures.length === 0) return;
      const reason = apiErrorMessage(failures[0].reason, "Try again.");
      setError(
        failures.length === results.length
          ? `Couldn't add ${results.length === 1 ? "that stop" : "those stops"}. ${reason}`
          : `Couldn't add ${failures.length} of ${results.length} stops. ${reason}`
      );
    });
  };

  // Block Availability dialog.
  const [blockDialog, setBlockDialog] = useState<BlockDialogState>(null);
  const [blockRange, setBlockRange] = useState({ startDate: "", endDate: "" });
  const [blockError, setBlockError] = useState<string | null>(null);
  const stopsToMove = useStopCountBetween(
    blockRange.startDate,
    blockRange.endDate
  );
  const createBlock = useCreateBlockedDate();
  const updateBlock = useUpdateBlockedDate();
  const deleteBlock = useDeleteBlockedDate();
  const blockSaving = createBlock.isPending || updateBlock.isPending;

  const openBlockDialog = (block?: BlockedDate) => {
    setBlockError(null);
    // Don't flash the last dialog's stop warning before the new dates load.
    setBlockRange({ startDate: "", endDate: "" });
    setBlockDialog({ block });
  };

  const changeBlockDates = useCallback((startDate: string, endDate: string) => {
    setBlockError(null);
    setBlockRange({ startDate, endDate });
  }, []);

  const saveBlock = (values: BlockAvailabilityValues) => {
    const editing = blockDialog?.block;
    const options = {
      onSuccess: () => setBlockDialog(null),
      onError: (failure: unknown) =>
        setBlockError(
          apiErrorMessage(failure, "Couldn't save the block. Try again.")
        ),
    };
    if (editing) updateBlock.mutate({ id: editing.id, ...values }, options);
    else createBlock.mutate(values, options);
  };

  const removeBlock = () => {
    const editing = blockDialog?.block;
    if (!editing) return;
    setError(null);
    deleteBlock
      .mutateAsync(editing.id)
      .catch((failure) =>
        setError(
          apiErrorMessage(failure, "Couldn't delete the block. Try again.")
        )
      );
  };

  const loadError = week.error ?? month.error ?? queue.error ?? blocked.error;

  return (
    <ScheduleDndProvider stops={draggableStops} onMoveStop={handleMoveStop}>
      <div className="flex min-h-0 flex-1">
        <div className="flex w-0 min-w-0 flex-1 flex-col">
          <AdminHeader search={search} onSearchChange={setSearch} />

          <div className="flex min-h-0 flex-1 flex-col gap-xl px-3xl pb-xl">
            <ScheduleHeader
              view={view}
              onViewChange={(next) => update({ view: next })}
              date={date}
              onDateChange={(next) => update({ date: next })}
              onBlockAvailability={() => openBlockDialog()}
            />

            {loadError ? (
              <Alert variant="destructive">
                Couldn&apos;t load the schedule. Refresh to try again.
              </Alert>
            ) : null}
            {error ? <Alert variant="destructive">{error}</Alert> : null}

            {view === "week" ? (
              <>
                <WeekStrip
                  days={days.map((day) => ({
                    date: day.date,
                    count: day.stops.length,
                    blocked: day.blocked,
                  }))}
                  selectedDate={selectedDate}
                  onSelect={(day) => update({ selectedDate: day })}
                />
                <WeekBoard
                  className="flex-1"
                  days={days}
                  selectedDate={selectedDate}
                  onAddStops={setAddStopsDate}
                />
              </>
            ) : (
              <div className="min-h-0 flex-1 overflow-y-auto">
                <MonthCalendar
                  month={date}
                  summaries={month.data ?? []}
                  blocks={blocks}
                  onSelectDay={(day) =>
                    update({ view: "week", selectedDate: day })
                  }
                  onSelectBlock={(block) =>
                    openBlockDialog(blocks.find(({ id }) => id === block.id))
                  }
                />
              </div>
            )}
          </div>
        </div>

        <ToScheduleSidebar stops={queuedStops} draggable={view === "week"} />
      </div>

      <AddStopsDialog
        open={addStopsDate !== null}
        onOpenChange={(open) => {
          if (!open) setAddStopsDate(null);
        }}
        date={addStopsDate ?? toIso(date)}
        stops={queuedStops}
        onAdd={addStops}
      />

      <BlockAvailabilityDialog
        open={blockDialog !== null}
        onOpenChange={(open) => {
          // Stay open while saving, so the save's result lands on this
          // dialog and not on one opened after it.
          if (!open && !blockSaving) setBlockDialog(null);
        }}
        block={blockDialog?.block}
        onSave={saveBlock}
        onDelete={blockDialog?.block ? removeBlock : undefined}
        onDatesChange={changeBlockDates}
        stopsToMove={stopsToMove}
        error={blockError}
        saving={blockSaving}
      />
    </ScheduleDndProvider>
  );
}

/** Admin Scheduling: plan stops by week or month and block availability. */
export default function RoutesSchedulingPage() {
  // useSearchParams needs a Suspense boundary for the static build.
  return (
    <Suspense fallback={null}>
      <SchedulingPage />
    </Suspense>
  );
}
