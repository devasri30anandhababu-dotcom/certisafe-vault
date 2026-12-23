import { useState } from 'react';
import PageHeader from '../components/PageHeader';
import Button from '../components/Button';
import { useData } from '../context/DataContext';
import { useConfirm } from '../context/ConfirmContext';

function List() {
  const { certificates, removeCertificate } = useData();
  const confirm = useConfirm();
  const remove = async (c) => {
    if (await confirm({ title: 'Delete this certificate?', message: `${c.name} and its file will be removed.`, confirmLabel: 'Delete', tone: 'danger' })) removeCertificate(c.id);
  };
  return (
    <section className="panel">
      {!certificates.length && <p className="muted">No certificates saved yet.</p>}
      {certificates.map((c) => (
        <div className="row-card" key={c.id}>
          <div><strong>{c.name}</strong><p className="muted small">{c.holder || 'No holder name'}, {c.certificateId || 'no ID'}</p></div>
          <div className="btn-row">
            <Button to={`/certificates/${c.id}/edit`} variant="secondary">Edit or replace file</Button>
            <Button variant="danger-ghost" onClick={() => remove(c)}>Delete</Button>
          </div>
        </div>
      ))}
    </section>
  );
}

export default function Modify() {
  return (<><PageHeader title="Modify certificate" /><List /></>);
}
