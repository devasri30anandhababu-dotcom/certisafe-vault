import { useState, useEffect } from 'react';
import { readJSON, writeJSON } from '../services/storage';

export default function useLocalStorageState(key, initial) {
  const [value, setValue] = useState(() => readJSON(key, initial));
  useEffect(() => { writeJSON(key, value); }, [key, value]);
  return [value, setValue];
}
