import { useEffect, useRef, useState } from "react";

/**
 * State for a "confirm, then show what happened" dialog: which action is
 * running, which one finished, and the error if one failed.
 *
 * Resets whenever `open` turns true, and ignores a request that finishes
 * after the dialog was closed, so it can't change what a later opening shows.
 */
export function useConfirmFlow<TAction extends string>(
  open: boolean,
  failureMessage: string
) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<TAction | null>(null);
  const [done, setDone] = useState<TAction | null>(null);

  // Start fresh every time the dialog is opened.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setError(null);
      setPending(null);
      setDone(null);
    }
  }

  // Bumped each time the dialog closes.
  const sessionRef = useRef(0);
  useEffect(() => {
    if (!open) sessionRef.current += 1;
  }, [open]);

  const run = async (action: TAction, perform: () => Promise<void>) => {
    if (pending) return;
    const session = sessionRef.current;
    setError(null);
    setPending(action);
    try {
      await perform();
      if (session !== sessionRef.current) return;
      setDone(action);
    } catch {
      if (session !== sessionRef.current) return;
      setError(failureMessage);
    } finally {
      if (session === sessionRef.current) setPending(null);
    }
  };

  return { error, pending, done, run };
}
