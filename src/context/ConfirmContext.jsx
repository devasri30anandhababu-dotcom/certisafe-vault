import { createContext, useCallback, useContext, useRef, useState } from 'react';
import Modal from '../components/Modal';
import Button from '../components/Button';

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const resolver = useRef(null);

  const confirm = useCallback((options) => new Promise((resolve) => {
    resolver.current = resolve;
    setDialog(options);
  }), []);

  const close = (result) => {
    resolver.current?.(result);
    setDialog(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {dialog && (
        <Modal
          title={dialog.title}
          onClose={() => close(false)}
          size="sm"
          footer={
            <>
              <Button variant="ghost" onClick={() => close(false)}>{dialog.cancelLabel || 'Cancel'}</Button>
              <Button variant={dialog.tone === 'danger' ? 'danger' : 'primary'} onClick={() => close(true)}>
                {dialog.confirmLabel || 'Confirm'}
              </Button>
            </>
          }
        >
          <p className="muted">{dialog.message}</p>
        </Modal>
      )}
    </ConfirmContext.Provider>
  );
}

export const useConfirm = () => useContext(ConfirmContext);
