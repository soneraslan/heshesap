import React, { useState } from 'react';
import { Toaster } from 'react-hot-toast';
import Sidebar        from './components/layout/Sidebar';
import Topbar         from './components/layout/Topbar';
import DashboardPage  from './pages/DashboardPage';
import TurbinePage    from './pages/TurbinePage';
import DraftTubePage  from './pages/DraftTubePage';
import GeneratorPage  from './pages/GeneratorPage';
import ExcitationPage from './pages/ExcitationPage';
import TransformerPage from './pages/TransformerPage';
import InsulationPage from './pages/InsulationPage';
import AuxiliaryPage  from './pages/AuxiliaryPage';
import GovernorPage   from './pages/GovernorPage';
import SpiralCasePage from './pages/SpiralCasePage';
import PowerhousePage from './pages/PowerhousePage';
import IntakePage     from './pages/IntakePage';

const PAGES = {
  dashboard:   <DashboardPage />,
  turbine:     <TurbinePage />,
  drafttube:   <DraftTubePage />,
  generator:   <GeneratorPage />,
  excitation:  <ExcitationPage />,
  transformer: <TransformerPage />,
  insulation:  <InsulationPage />,
  auxiliary:   <AuxiliaryPage />,
  governor:    <GovernorPage />,
  spiralcase:  <SpiralCasePage />,
  powerhouse:  <PowerhousePage />,
  intake:      <IntakePage />,
};

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [projectName, setProjectName] = useState('');
  return (
    <div className="app-shell">
      <Toaster position="top-right" />
      <Sidebar activePage={activePage} onNavigate={setActivePage} />
      <div className="main-area">
        <Topbar projectName={projectName} setProjectName={setProjectName} activePage={activePage} />
        <main className="page-content">
          {React.cloneElement(PAGES[activePage] || PAGES.dashboard, { projectName })}
        </main>
      </div>
    </div>
  );
}
