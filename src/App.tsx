import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { RailDeskProvider } from './context/RailDeskContext';
import { CalculatorsPage } from './pages/CalculatorsPage';
import { ChatPage } from './pages/ChatPage';
import { DrafterPage } from './pages/DrafterPage';
import { OverviewPage } from './pages/OverviewPage';
import { RajbhashaPage } from './pages/RajbhashaPage';
import { SummarizerPage } from './pages/SummarizerPage';
import { UpgradePage } from './pages/UpgradePage';

export default function App() {
  return (
    <BrowserRouter>
      <RailDeskProvider>
        <AppShell>
          <Routes>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/drafter" element={<DrafterPage />} />
            <Route path="/summarizer" element={<SummarizerPage />} />
            <Route path="/rajbhasha" element={<RajbhashaPage />} />
            <Route path="/calculators" element={<CalculatorsPage />} />
            <Route path="/upgrade" element={<UpgradePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
      </RailDeskProvider>
    </BrowserRouter>
  );
}
