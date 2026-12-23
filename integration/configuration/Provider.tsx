import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FC,
  type ReactNode
} from 'react';
import { useProfileContext } from '@/contexts/profile/context';
import {
  initialBook,
  initialPersonal,
  resolve,
  validateBook,
  validatePersonal,
  type Personal,
  type Values,
  type Workbook
} from './schema';

export interface ConfigurationContextValue {
  book: Workbook;
  personal: Personal;
  values: Values;
  loading: boolean;
  error: string;
  profileId: string;
  saveBook: (book: Workbook) => Promise<void>;
  savePersonal: (personal: Personal) => Promise<void>;
  reload: () => void;
}

const defaultValues = resolve(initialBook, initialPersonal);
const defaultContext: ConfigurationContextValue = {
  book: initialBook,
  personal: initialPersonal,
  values: defaultValues,
  loading: false,
  error: '',
  profileId: '',
  saveBook: async () => undefined,
  savePersonal: async () => undefined,
  reload: () => undefined
};

const ConfigurationContext = createContext<ConfigurationContextValue>(defaultContext);
const bookCache = new Map<string, { book: Workbook; etag: string | null }>();
const personalCache = new Map<string, { personal: Personal; etag: string | null }>();
const storageKey = (scope: string, profile = '') => `depot:configuration:${scope}:${profile}`;
const readStored = <T,>(key: string): T | undefined => {
  try {
    const value = window.localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : undefined;
  } catch {
    return undefined;
  }
};
const writeStored = (key: string, value: unknown): void => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* offline/private mode */
  }
};
const validBook = (snapshot: { book: Workbook; etag: string | null } | undefined) => {
  if (!snapshot) return undefined;
  try {
    return { ...snapshot, book: validateBook(snapshot.book) };
  } catch {
    return undefined;
  }
};
const validPersonal = (snapshot: { personal: Personal; etag: string | null } | undefined) => {
  if (!snapshot) return undefined;
  try {
    return { ...snapshot, personal: validatePersonal(snapshot.personal) };
  } catch {
    return undefined;
  }
};

export const clearConfigurationCache = (): void => {
  bookCache.clear();
  personalCache.clear();
  try {
    for (let index = window.localStorage.length - 1; index >= 0; index -= 1) {
      const key = window.localStorage.key(index);
      if (key?.startsWith('depot:configuration:')) window.localStorage.removeItem(key);
    }
  } catch {
    /* unavailable storage */
  }
};

const responseError = async (response: Response): Promise<Error> => {
  let message = `${response.status} ${response.statusText}`.trim();
  try {
    const body = (await response.json()) as { error?: string };
    if (body.error) message = body.error;
  } catch {
    // Preserve the HTTP status when the server returned no JSON error body.
  }
  const error = new Error(message);
  (error as Error & { status?: number }).status = response.status;
  return error;
};

const getJson = async <T,>(url: string, headers: HeadersInit = {}) => {
  const response = await fetch(url, { headers, credentials: 'same-origin' });
  if (!response.ok) throw await responseError(response);
  return { value: (await response.json()) as T, etag: response.headers.get('etag') };
};

const putJson = async <T,>(
  url: string,
  value: T,
  etag: string | null,
  headers: HeadersInit = {}
) => {
  const requestHeaders = new Headers(headers);
  requestHeaders.set('content-type', 'application/json');
  if (etag) requestHeaders.set('if-match', etag);
  const response = await fetch(url, {
    method: 'PUT',
    credentials: 'same-origin',
    headers: requestHeaders,
    body: JSON.stringify(value)
  });
  if (!response.ok) throw await responseError(response);
  return { value: (await response.json()) as T, etag: response.headers.get('etag') };
};

export const ConfigurationProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const profileContext = useProfileContext() as ReturnType<typeof useProfileContext> & {
    loading?: boolean;
    profile?: { id?: string } | null;
  };
  const { profileId } = profileContext;
  const [book, setBook] = useState<Workbook>(initialBook);
  const [loaded, setLoaded] = useState({ id: '', data: initialPersonal });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const generation = useRef(0);
  const profileConfirmed =
    !profileContext.loading && !!profileId && profileContext.profile?.id === profileId;
  const activeProfile = profileConfirmed ? profileId : '';
  const personal = loaded.id === activeProfile ? loaded.data : initialPersonal;
  const setPersonal = (data: Personal) => setLoaded({ id: activeProfile, data });

  const reload = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    const requestGeneration = ++generation.current;
    const cachedBook = validBook(
      bookCache.get('shared') ??
        readStored<{ book: Workbook; etag: string | null }>(storageKey('book'))
    );
    const cachedPersonal =
      profileConfirmed && activeProfile
        ? validPersonal(
            personalCache.get(activeProfile) ??
              readStored<{ personal: Personal; etag: string | null }>(
                storageKey('personal', activeProfile)
              )
          )
        : undefined;
    setBook(cachedBook?.book ?? initialBook);
    setPersonal(cachedPersonal?.personal ?? initialPersonal);
    setError('');
    setLoading(true);

    void (async () => {
      try {
        let nextBook: Workbook;
        let bookEtag: string | null;
        try {
          const bookResult = await getJson<Workbook>('/api/configuration');
          nextBook = validateBook(bookResult.value);
          bookEtag = bookResult.etag;
        } catch (cause) {
          if (!cachedBook) throw cause;
          if (requestGeneration === generation.current)
            setError('Using the last shared settings saved on this device.');
          nextBook = cachedBook.book;
          bookEtag = cachedBook.etag;
        }
        if (requestGeneration !== generation.current) return;
        {
          const snapshot = { book: nextBook, etag: bookEtag };
          bookCache.set('shared', snapshot);
          writeStored(storageKey('book'), snapshot);
        }
        setBook(nextBook);

        if (!profileConfirmed || !activeProfile) return;
        let nextPersonal: Personal;
        let personalEtag: string | null;
        try {
          const personalResult = await getJson<Personal>('/api/profile-configuration', {
            'x-depot-profile-id': activeProfile
          });
          nextPersonal = validatePersonal(personalResult.value);
          personalEtag = personalResult.etag;
        } catch (cause) {
          if (!cachedPersonal) throw cause;
          if (requestGeneration === generation.current)
            setError('Using this profile’s last settings saved on this device.');
          nextPersonal = cachedPersonal.personal;
          personalEtag = cachedPersonal.etag;
        }
        if (requestGeneration !== generation.current) return;
        {
          const snapshot = { personal: nextPersonal, etag: personalEtag };
          personalCache.set(activeProfile, snapshot);
          writeStored(storageKey('personal', activeProfile), snapshot);
        }
        setPersonal(nextPersonal);
      } catch (cause) {
        if (requestGeneration !== generation.current) return;
        setError(cause instanceof Error ? cause.message : 'Unable to load configuration');
      } finally {
        if (requestGeneration === generation.current) setLoading(false);
      }
    })();
  }, [activeProfile, profileConfirmed, revision]);

  useEffect(() => {
    const onFocus = () => {
      if (document.querySelector('[data-configuration-dirty="true"]')) return;
      reload();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [reload]);

  const saveBook = useCallback(async (next: Workbook) => {
    const requestGeneration = generation.current;
    const current = bookCache.get('shared');
    try {
      const result = await putJson('/api/configuration', next, current?.etag ?? null);
      const saved = validateBook(result.value);
      const snapshot = { book: saved, etag: result.etag };
      bookCache.set('shared', snapshot);
      writeStored(storageKey('book'), snapshot);
      if (requestGeneration === generation.current) setBook(saved);
      if (requestGeneration === generation.current) setError('');
    } catch (cause) {
      if (requestGeneration === generation.current) {
        setError(cause instanceof Error ? cause.message : 'Unable to save configuration');
      }
      throw cause;
    }
  }, []);

  const savePersonal = useCallback(
    async (next: Personal) => {
      if (!profileConfirmed || !activeProfile)
        throw new Error('A confirmed profile is required to save personal configuration');
      const current = personalCache.get(activeProfile);
      const requestGeneration = generation.current;
      try {
        const result = await putJson('/api/profile-configuration', next, current?.etag ?? null, {
          'x-depot-profile-id': activeProfile
        });
        const saved = validatePersonal(result.value);
        const snapshot = { personal: saved, etag: result.etag };
        personalCache.set(activeProfile, snapshot);
        writeStored(storageKey('personal', activeProfile), snapshot);
        // Do not update state if the profile switched during the write.
        if (requestGeneration === generation.current && activeProfile === profileId)
          setPersonal(saved);
        if (requestGeneration === generation.current && activeProfile === profileId) setError('');
      } catch (cause) {
        if (requestGeneration === generation.current && activeProfile === profileId) {
          setError(
            cause instanceof Error ? cause.message : 'Unable to save personal configuration'
          );
        }
        throw cause;
      }
    },
    [activeProfile, profileConfirmed, profileId]
  );

  const value = useMemo(
    () => ({
      book,
      personal,
      values: resolve(book, personal),
      loading: loading || !!profileContext.loading || loaded.id !== activeProfile,
      error,
      profileId: activeProfile,
      saveBook,
      savePersonal,
      reload
    }),
    [
      book,
      personal,
      loading,
      profileContext.loading,
      loaded.id,
      error,
      activeProfile,
      saveBook,
      savePersonal,
      reload
    ]
  );

  return <ConfigurationContext.Provider value={value}>{children}</ConfigurationContext.Provider>;
};

export const useConfiguration = (): ConfigurationContextValue => useContext(ConfigurationContext);

export default ConfigurationContext;
