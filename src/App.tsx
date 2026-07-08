import { StoreProvider } from './state/store';
import { AppShell } from './ui/AppShell';
import './styles/app.css';

export function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
