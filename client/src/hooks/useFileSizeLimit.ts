import { useEffect, useState } from 'react';
import FileService from '../services/file.service';

/** The largest file the server accepts, in bytes; undefined until it is known (or if it cannot be fetched). */
export function useFileSizeLimit(): number | undefined {
  const [max, setMax] = useState<number | undefined>(undefined);
  useEffect(() => {
    let live = true;
    FileService.getMaxFileSize().then(
      (n) => live && setMax(n),
      () => undefined
    );
    return () => {
      live = false;
    };
  }, []);
  return max;
}
