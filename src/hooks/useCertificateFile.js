import { useEffect, useState } from 'react';
import { getFileUrl } from '../services/dataService';
import { useAuth } from '../context/AuthContext';

/** Loads the stored preview (data URL) for a certificate file. */
export default function useCertificateFile(certId, hasFile) {
  const { user } = useAuth();
  const [url, setUrl] = useState(null);
  const [loading, setLoading] = useState(Boolean(hasFile));

  useEffect(() => {
    let active = true;
    let objectUrl = null;
    if (!hasFile) { setUrl(null); setLoading(false); return undefined; }
    setLoading(true);
    getFileUrl(user.id, certId)
      .then((u) => {
        if (u && u.startsWith('blob:')) objectUrl = u;
        if (active) { setUrl(u); setLoading(false); }
        else if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
      })
      .catch(() => {
        if (active) { setUrl(null); setLoading(false); }
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [certId, hasFile, user.id]);

  return { url, loading };
}
