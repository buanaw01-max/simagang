import { useCallback, useEffect, useState } from 'react';

export interface ServerTimeSnapshot {
  epochMs: number;
  iso: string;
  timeZone: string;
  tanggal: string; // YYYY-MM-DD (WIB)
  jamPendek: string; // HH:mm (WIB)
  jamLengkap: string; // HH:mm:ss (WIB)
  hariTanggalLabel: string; // e.g., Sel, 15 Des 2026
}

const JAKARTA_TZ = 'Asia/Jakarta';

function formatEpochWIB(epochMs: number): ServerTimeSnapshot {
  const date = new Date(epochMs);
  const dateParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: JAKARTA_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const timeParts = new Intl.DateTimeFormat('en-GB', {
    timeZone: JAKARTA_TZ,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const getVal = (parts: Intl.DateTimeFormatPart[], type: string) =>
    parts.find((p) => p.type === type)?.value || '00';

  const year = getVal(dateParts, 'year');
  const month = getVal(dateParts, 'month');
  const day = getVal(dateParts, 'day');
  const hour = getVal(timeParts, 'hour');
  const minute = getVal(timeParts, 'minute');
  const second = getVal(timeParts, 'second');

  const shortDate = new Intl.DateTimeFormat('id-ID', {
    timeZone: JAKARTA_TZ,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);

  return {
    epochMs,
    iso: date.toISOString(),
    timeZone: JAKARTA_TZ,
    tanggal: `${year}-${month}-${day}`,
    jamPendek: `${hour}:${minute}`,
    jamLengkap: `${hour}:${minute}:${second}`,
    hariTanggalLabel: shortDate,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export function useServerClock() {
  const [offsetMs, setOffsetMs] = useState<number>(0);
  const [serverSynced, setServerSynced] = useState<boolean>(false);
  const [syncError, setSyncError] = useState<string>('');
  const [snapshot, setSnapshot] = useState<ServerTimeSnapshot>(() =>
    formatEpochWIB(Date.now())
  );

  const fetchFreshServerTime = useCallback(async (): Promise<ServerTimeSnapshot> => {
    const reqStarted = Date.now();
    const response = await fetch('/api/server-time', {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const reqEnded = Date.now();
    const data = (await response.json()) as ServerTimeSnapshot;
    const roundTripMid = (reqStarted + reqEnded) / 2;
    const computedOffset = data.epochMs - roundTripMid;

    setOffsetMs(computedOffset);
    setServerSynced(true);
    setSyncError('');
    setSnapshot(data);
    return data;
  }, []);

  useEffect(() => {
    let active = true;

    const sync = async () => {
      try {
        await fetchFreshServerTime();
      } catch {
        if (!active) return;
        setServerSynced(false);
        setSyncError('Gagal menyinkronkan waktu server.');
      }
    };

    void sync();

    const syncInterval = window.setInterval(() => {
      void sync();
    }, 60000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void sync();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      active = false;
      window.clearInterval(syncInterval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [fetchFreshServerTime]);

  useEffect(() => {
    const tick = window.setInterval(() => {
      setSnapshot(formatEpochWIB(Date.now() + offsetMs));
    }, 1000);
    return () => window.clearInterval(tick);
  }, [offsetMs]);

  return {
    serverTime: snapshot,
    serverSynced,
    syncError,
    fetchFreshServerTime,
  };
}
