import { useEffect, useRef, useState } from 'react';
import Button from './Button';

export default function Camera({ onCapture }) {
  const video = useRef(null);
  const [stream, setStream] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (stream && video.current) video.current.srcObject = stream;
    return () => stream?.getTracks().forEach((t) => t.stop());
  }, [stream]);

  const open = async () => {
    setError('');
    try {
      setStream(await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 } } }));
    } catch {
      setError('Camera unavailable. Allow camera access, or upload a file instead.');
    }
  };
  const snap = () => {
    const v = video.current;
    if (!v.videoWidth) return;
    const k = Math.min(1, 1600 / v.videoWidth);
    const c = Object.assign(document.createElement('canvas'), { width: v.videoWidth * k, height: v.videoHeight * k });
    c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
    c.toBlob((b) => { setStream(null); onCapture(new File([b], 'capture.jpg', { type: 'image/jpeg' })); }, 'image/jpeg', 0.85);
  };

  return (
    <div className="stack">
      {stream ? (
        <>
          <video ref={video} autoPlay playsInline muted className="art" />
          <Button onClick={snap}>Capture</Button>
          <Button variant="ghost" onClick={() => setStream(null)}>Close camera</Button>
        </>
      ) : <Button variant="secondary" onClick={open}>Use camera</Button>}
      {error && <p className="form-alert">{error}</p>}
    </div>
  );
}
