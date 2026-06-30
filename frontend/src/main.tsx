import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ClerkProvider } from '@clerk/clerk-react';
import { AQuestAuthProvider } from './context/AQuestAuthContext';
import './index.css';
import App from './App.tsx';

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || '';

// Determine if we should instantiate Clerk Provider
const useClerk = publishableKeyCheck(PUBLISHABLE_KEY);

function publishableKeyCheck(key: string) {
  if (!key) return false;
  if (key.includes('your_clerk')) return false;
  if (key === 'pk_test_c2VjdXJlLWFyY2FkZS01MS5jbGVyay5hY2NvdW50cy5kZXYk') return false; // check for default dummy placeholder
  return true;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {useClerk ? (
      <ClerkProvider publishableKey={PUBLISHABLE_KEY} afterSignOutUrl="/">
        <AQuestAuthProvider>
          <App />
        </AQuestAuthProvider>
      </ClerkProvider>
    ) : (
      <AQuestAuthProvider>
        <App />
      </AQuestAuthProvider>
    )}
  </StrictMode>
);
