import { useEffect, useRef, useState } from 'react';
import type { Soundtrack } from './neon/neon-tracks';

export type NyanMusicMode = 'off' | 'with-cat' | 'always';

type NyanMusicOptions = {
  profileId: string;
  mode: NyanMusicMode;
  enabled: boolean;
  crossing: boolean;
  paused: boolean;
  volume: number;
  bundledTrack?: Omit<Soundtrack, 'id' | 'name'>;
  preferBundled?: boolean;
};

const recordingStore = 'recordings';

async function withRecordingStore<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>
) {
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('depot-nyan-music', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(recordingStore);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(recordingStore, mode);
      const request = operation(transaction.objectStore(recordingStore));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

async function checkRecording(file: File) {
  if (!file.size) throw new Error('Choose a recording with audio.');
  const probe = new Audio();
  const url = URL.createObjectURL(file);
  try {
    await new Promise<void>((resolve, reject) => {
      probe.preload = 'metadata';
      probe.onloadedmetadata = () => resolve();
      probe.onerror = () => reject(new Error('This browser couldn’t open the recording.'));
      probe.src = url;
    });
  } finally {
    probe.removeAttribute('src');
    URL.revokeObjectURL(url);
  }
}

export function useNyanMusic({
  profileId,
  mode,
  enabled,
  crossing,
  paused,
  volume,
  bundledTrack,
  preferBundled = false
}: NyanMusicOptions) {
  const [recording, setRecording] = useState<{ profileId: string; blob?: Blob }>();
  const playerRef = useRef<HTMLAudioElement>(null);
  const localTrack = recording?.profileId === profileId ? recording.blob : undefined;
  const useLocalTrack = preferBundled && bundledTrack ? undefined : localTrack;
  const bundledPath = bundledTrack?.path;
  const startTime = useLocalTrack ? undefined : (
    (mode === 'with-cat' ? bundledTrack?.crossingStartTime : undefined) ?? bundledTrack?.startTime
  );
  const ready = enabled && mode !== 'off';
  const betweenCrossings = mode === 'with-cat' && !crossing;
  const shouldPlay = ready && !paused && volume > 0 && !betweenCrossings;

  useEffect(() => {
    if (!profileId) return;
    let cancelled = false;
    void withRecordingStore<Blob | undefined>('readonly', (store) => store.get(profileId))
      .then((blob) => {
        if (!cancelled) {
          setRecording((current) =>
            current?.profileId === profileId ? current : { profileId, blob }
          );
        }
      })
      .catch(() => {
        // The browser can deny access to local storage in private browsing.
      });
    return () => {
      cancelled = true;
    };
  }, [profileId]);

  useEffect(() => {
    if (!ready) return;
    const localUrl = useLocalTrack && URL.createObjectURL(useLocalTrack);
    const source = localUrl ?? bundledPath;
    if (!source) return;
    const player = new Audio();
    player.loop = startTime === undefined;
    player.preload = startTime === undefined ? 'none' : 'metadata';
    player.src = source;
    if (startTime !== undefined) player.currentTime = startTime;
    playerRef.current = player;
    return () => {
      playerRef.current = null;
      player.pause();
      player.removeAttribute('src');
      if (localUrl) URL.revokeObjectURL(localUrl);
    };
  }, [ready, useLocalTrack, bundledPath, startTime]);

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;

    // Keep the sustained recording at a similar level to the shorter sound effects.
    player.volume = Math.min(10, Math.max(0, volume)) * 0.03;
    if (!shouldPlay) {
      player.pause();
      if (betweenCrossings && startTime !== undefined && player.currentTime !== startTime) {
        player.currentTime = startTime;
      }
      return;
    }
    const play = () => {
      if (player.paused) void player.play().catch(() => {});
    };
    if (startTime !== undefined) {
      player.onended = () => {
        player.currentTime = startTime;
        play();
      };
    }
    play();
    // Browsers may require a gesture after a reload before they allow sound.
    document.addEventListener('click', play, true);
    document.addEventListener('keydown', play, true);
    return () => {
      player.onended = null;
      document.removeEventListener('click', play, true);
      document.removeEventListener('keydown', play, true);
    };
  }, [shouldPlay, betweenCrossings, volume, useLocalTrack, bundledPath, startTime]);

  async function installTrack(file: File) {
    if (!profileId) throw new Error('Select a profile before adding a recording.');
    await checkRecording(file);
    const blob = file.slice(0, file.size, file.type);
    try {
      await withRecordingStore('readwrite', (store) => store.put(blob, profileId));
    } catch {
      throw new Error('Couldn’t save the recording in this browser.');
    }
    setRecording({ profileId, blob });
  }

  async function removeTrack() {
    if (!profileId) return;
    try {
      await withRecordingStore('readwrite', (store) => store.delete(profileId));
    } catch {
      throw new Error('Couldn’t remove the recording from this browser.');
    }
    setRecording({ profileId });
  }

  return {
    hasTrack: Boolean(localTrack || bundledTrack),
    hasLocalTrack: Boolean(localTrack),
    installTrack,
    removeTrack
  };
}
