import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { PwaUpdatePrompt } from './components/PwaUpdatePrompt';
import './fonts.css';
import './index.css';

function Root() {
  const [needRefresh, setNeedRefresh] = useState(false);
  const updateSW = useRef<(reloadPage?: boolean) => Promise<void>>(async () => {});

  useEffect(() => {
    if (!import.meta.env.PROD) return;
    updateSW.current = registerSW({
      immediate: true,
      onNeedRefresh() {
        setNeedRefresh(true);
      },
    });
  }, []);

  return (
    <>
      <App />
      <PwaUpdatePrompt needRefresh={needRefresh} onReload={() => void updateSW.current(true)} />
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
