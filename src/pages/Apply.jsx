import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import { TextField } from '../components/Field';

const GROUPS = [["Certificates and IDs", [["TN e-Sevai: income, community, nativity certificates", "https://www.tnesevai.tn.gov.in/", "tamil nadu"], ["Aadhaar services", "https://myaadhaar.uidai.gov.in/", "uidai"], ["Passport Seva", "https://www.passportindia.gov.in/", ""], ["Voter ID", "https://voters.eci.gov.in/", "election epic"], ["PAN and income tax", "https://www.incometax.gov.in/", ""], ["Driving licence and vehicle (Parivahan)", "https://parivahan.gov.in/", "rc"], ["Birth and death registration", "https://crsorgi.gov.in/", ""], ["DigiLocker", "https://www.digilocker.gov.in/", "marksheet"]]], ["Schemes and scholarships", [["National Scholarship Portal", "https://scholarships.gov.in/", ""], ["myScheme: find schemes", "https://www.myscheme.gov.in/", "yojana"], ["UMANG services", "https://web.umang.gov.in/", "epf pension"], ["PM-KISAN", "https://pmkisan.gov.in/", "farmer"], ["National Government Services Portal", "https://services.india.gov.in/", "other state certificate"]]], ["Competitive examinations", [["TNPSC", "https://www.tnpsc.gov.in/", "group 4 2"], ["UPSC", "https://upsc.gov.in/", "civil services ias"], ["Staff Selection Commission", "https://ssc.gov.in/", "ssc cgl chsl"], ["IBPS bank exams", "https://www.ibps.in/", "po clerk"], ["JEE Main", "https://jeemain.nta.nic.in/", "engineering"], ["NEET UG", "https://neet.nta.nic.in/", "medical"], ["UGC NET", "https://ugcnet.nta.nic.in/", "lecturer"]]]];

export default function Apply() {
  const [query, setQuery] = useState('');
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const groups = GROUPS.map(([title, links]) => [title, links.filter(([name, , extra]) => words.every((w) => `${title} ${name} ${extra}`.toLowerCase().includes(w)))]).filter(([, l]) => l.length);
  return (
    <>
      <PageHeader title="Apply online" />
      <div className="stack-lg">
        <p className="muted">These links open government and exam-body websites in a new tab. Check the address ends in .gov.in or .nic.in (IBPS uses ibps.in) before entering details.</p>
        <p className="panel">Applied for an exam? <Link to="/exams">Save the examination details</Link> and add your hall ticket later.</p>
        <TextField label="Search a service, certificate or exam" value={query} onChange={(e) => setQuery(e.target.value)} />
        {!groups.length && <p className="panel">No match. Try <a href="https://services.india.gov.in/" target="_blank" rel="noopener noreferrer">services.india.gov.in</a>.</p>}
        {groups.map(([title, links]) => (
          <section key={title}>
            <h2>{title}</h2>
            <div className="link-grid">
              {links.map(([name, url]) => (
                <a key={url} href={url} target="_blank" rel="noopener noreferrer">
                  <strong>{name}</strong><span className="muted small">{new URL(url).hostname}</span><ExternalLink size={16} aria-hidden="true" />
                </a>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
