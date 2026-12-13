'use client';
import DownloadProvider from '../providers/DownloadProvider';
import Header from './Header';
import Sidebar from './Sidebar';
import Footer from './Footer';
import PlayerProvider from '../providers/PlayerProvider';
import { AccessProvider, type AccessState } from '../providers/AccessProvider';
export default function AppShell({
  children,
  accessState,
}: {
  children: React.ReactNode;
  accessState: AccessState;
}) {
  return (
    <AccessProvider value={accessState}>
      <PlayerProvider>
        <DownloadProvider>
          <a className="skip-link" href="#main-content">
            Перейти к содержимому
          </a>
          <div className="app-shell">
            <Sidebar />
            <div className="app-body">
              <Header />
              <main id="main-content" className="main-content">
                {children}
              </main>
              <Footer />
            </div>
          </div>
        </DownloadProvider>
      </PlayerProvider>
    </AccessProvider>
  );
}
