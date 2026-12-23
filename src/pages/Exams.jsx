import { useState } from 'react';
import PageHeader from '../components/PageHeader';
import Button from '../components/Button';
import { TextField } from '../components/Field';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { readText, extract } from '../utils/scan';
import { loadExams, saveExams } from '../utils/exams';
import { formatDate, daysUntil } from '../utils/dates';

const EMPTY = { name: '', date: '', time: '', venue: '', roll: '' };
const LABELS = { name: 'Examination', date: 'Exam date', time: 'Reporting or exam time', venue: 'Exam centre', roll: 'Roll or registration number' };
const pick = (t, re) => t.match(re)?.[1]?.trim() || '';

export default function Exams() {
  const { user } = useAuth();
  const toast = useToast();
  const [list, setList] = useState(() => loadExams(user.id));
  const [form, setForm] = useState(EMPTY);
  const [status, setStatus] = useState('');
  const store = (next) => { saveExams(user.id, next); setList(next); };

  const scan = async (file) => {
    if (!file) return;
    setStatus('Reading hall ticket…');
    try {
      const text = await readText(file, (p) => setStatus(`Reading: ${p}%`));
      // Only a date printed beside an exam-date label is used, so a birth date is never picked up.
      const raw = pick(text, /(?:date of exam\w*|exam\w* date|test date)[^\n\d]{0,20}([^\n]{6,20})/i);
      const date = raw ? extract(`Issued date: ${raw}`).values.issueDate : '';
      setForm((f) => ({
        ...f, date,
        time: pick(text, /(?:reporting|exam\w*) time\s*[:-]?\s*([^\n]+)/i),
        venue: pick(text, /(?:cent(?:re|er)|venue)[^:\n]{0,20}:\s*([^\n]+)/i),
        roll: pick(text, /(?:roll|registration|register) (?:no|number)\.?\s*[:-]?\s*([A-Z0-9/-]{4,})/i),
      }));
      setStatus('Check each field against your hall ticket before saving.');
    } catch {
      setStatus('Could not read it. Type the details.');
    }
  };
  const save = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Enter the examination name.');
    store([...list.filter((x) => x.id !== form.id), { ...form, id: form.id || crypto.randomUUID() }]);
    setForm(EMPTY);
    window.Notification?.requestPermission();
    toast.success('Exam saved.');
  };

  return (
    <>
      <PageHeader title="My examinations" />
      <div className="stack-lg">
        <form className="panel stack narrow" onSubmit={save}>
          <label className="dropzone">Upload hall ticket<input type="file" accept="image/*,.pdf" onChange={(e) => scan(e.target.files[0])} /></label>
          <p role="status" className="small">{status}</p>
          {Object.entries(LABELS).map(([k, label]) => <TextField key={k} label={label} type={k === 'date' ? 'date' : 'text'} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />)}
          <Button type="submit">Save exam</Button>
        </form>
        <section className="panel">
          {!list.length && <p className="muted">No examinations saved. Add one after you apply.</p>}
          {list.map((x) => (
            <div className="row-card" key={x.id}>
              <div><strong>{x.name}</strong><p className="muted small">{x.date ? `${formatDate(x.date)}${daysUntil(x.date) >= 0 ? `, in ${daysUntil(x.date)} day(s)` : ', past'}` : 'Date not added'} {x.time} {x.venue}</p></div>
              <div className="btn-row">
                <Button variant="secondary" onClick={() => setForm(x)}>Edit</Button>
                <Button variant="danger-ghost" onClick={() => store(list.filter((y) => y.id !== x.id))}>Delete</Button>
              </div>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
