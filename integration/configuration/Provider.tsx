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

const putJson = async <T,>(url: string, value: T, etag: string | null, headers: HeadersInit = {}) => {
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
  const { profileId } = useProfileContext();
  const [book, setBook] = useState<Workbook>(initialBook);
  const [personal, setPersonal] = useState<Personal>(initialPersonal);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const generation = useRef(0);
  const activeProfile = profileId || '';

  const reload = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    const requestGeneration = ++generation.current;
    // Clear effective state synchronously. A response from the previous
    // identity must never remain visible while the new identity is loading.
    const force = revision > 0;
    const cachedBook = bookCache.get('shared');
    const cachedPersonal = activeProfile ? personalCache.get(activeProfile) : undefined;
    setBook(cachedBook?.book ?? initialBook);
    setPersonal(cachedPersonal?.personal ?? initialPersonal);
    setError('');
    setLoading(true);

    void (async () => {
      try {
        const bookResult = !force && cachedBook ? cachedBook : await getJson<Workbook>('/api/configuration');
        const nextBook = validateBook('book' in bookResult ? bookResult.book : bookResult.value);
        if (force || !cachedBook) bookCache.set('shared', { book: nextBook, etag: bookResult.etag });
        if (requestGeneration !== generation.current) return;
        setBook(nextBook);

        if (!activeProfile) return;
        const personalResult = !force && cachedPersonal ? cachedPersonal : await getJson<Personal>('/api/profile-configuration', {
          'x-depot-profile-id': activeProfile
        });
        const nextPersonal = validatePersonal('personal' in personalResult ? personalResult.personal : personalResult.value);
        if (force || !cachedPersonal) personalCache.set(activeProfile, {
          personal: nextPersonal,
          etag: personalResult.etag
        });
        if (requestGeneration !== generation.current) return;
        setPersonal(nextPersonal);
      } catch (cause) {
        if (requestGeneration !== generation.current) return;
        setError(cause instanceof Error ? cause.message : 'Unable to load configuration');
      } finally {
        if (requestGeneration === generation.current) setLoading(false);
      }
    })();
  }, [activeProfile, revision]);

  const saveBook = useCallback(async (next: Workbook) => {
    const requestGeneration = generation.current;
    const current = bookCache.get('shared');
    try {
      const result = await putJson('/api/configuration', next, current?.etag ?? null);
      const saved = validateBook(result.value);
      bookCache.set('shared', { book: saved, etag: result.etag });
      if (requestGeneration === generation.current) setBook(saved);
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to save configuration');
      throw cause;
    }
  }, []);

  const savePersonal = useCallback(async (next: Personal) => {
    if (!activeProfile) throw new Error('A profile is required to save personal configuration');
    const current = personalCache.get(activeProfile);
    const requestGeneration = generation.current;
    try {
      const result = await putJson('/api/profile-configuration', next, current?.etag ?? null, {
        'x-depot-profile-id': activeProfile
      });
      const saved = validatePersonal(result.value);
      personalCache.set(activeProfile, { personal: saved, etag: result.etag });
      // Do not update state if the profile switched during the write.
      if (requestGeneration === generation.current && activeProfile === profileId) setPersonal(saved);
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to save personal configuration');
      throw cause;
    }
  }, [activeProfile, profileId]);

  const value = useMemo(() => ({
    book,
    personal,
    values: resolve(book, personal),
    loading,
    error,
    profileId: activeProfile,
    saveBook,
    savePersonal,
    reload
  }), [book, personal, loading, error, activeProfile, saveBook, savePersonal, reload]);

  return <ConfigurationContext.Provider value={value}>{children}</ConfigurationContext.Provider>;
};

export const useConfiguration = (): ConfigurationContextValue => useContext(ConfigurationContext);

export default ConfigurationContext;
