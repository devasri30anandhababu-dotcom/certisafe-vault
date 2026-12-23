import { daysUntil } from './dates';
const key = (u) => `certisafe.exams.${u}`;
export const loadExams = (u) => { try { return JSON.parse(localStorage.getItem(key(u))) || []; } catch { return []; } };
export const saveExams = (u, list) => localStorage.setItem(key(u), JSON.stringify(list));
export const upcoming = (u) => loadExams(u).filter((e) => e.date && daysUntil(e.date) >= 0 && daysUntil(e.date) <= 14);
