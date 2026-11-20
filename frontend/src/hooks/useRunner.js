import { useState } from 'react';
import { errorMessage } from '../services/inventoryApi';
import { useToast } from './useToast';

// Runs one admin action, shows a toast, and refreshes the list when it works.
// run() returns true on success, false on failure.
export function useRunner(onDone) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const run = async (action, successMessage) => {
    setBusy(true);
    try {
      await action();
      toast.success(successMessage);
      if (onDone) onDone();
      return true;
    } catch (err) {
      toast.error(errorMessage(err));
      if (onDone) onDone(); // the list may be out of date, so refresh it anyway
      return false;
    } finally {
      setBusy(false);
    }
  };

  return { busy, run };
}