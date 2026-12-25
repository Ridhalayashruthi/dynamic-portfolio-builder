import { useState } from 'react';
import { BrowserRouter, Link, Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { LayoutTemplate } from 'lucide-react';
import './styles/App.css';
import Home from './pages/Home.jsx';
import CreatePortfolio from './pages/CreatePortfolio.jsx';
import PortfolioPreview from './pages/PortfolioPreview.jsx';
import SharedPortfolio from './pages/SharedPortfolio.jsx';
import { blankPortfolio, clearDraft, loadDraft, saveDraft } from './portfolio.js';

function Workspace() {
  const [data, setData] = useState(loadDraft);
  const [saved, setSaved] = useState(null);

  function update(next) {
    setData(next);
    setSaved(saveDraft(next));
  }

  function reset() {
    setData({ ...blankPortfolio });
    setSaved(clearDraft() ? null : false);
  }

  return <>
    <a className="skip-link" href="#workspace">Skip to content</a>
    <header className="site-header">
      <div className="shell site-header-inner">
        <Link to="/" className="brand"><span className="brand-mark"><LayoutTemplate size={20} aria-hidden="true" /></span><span>Portfolio<span className="brand-tail"> Builder</span></span></Link>
        <nav aria-label="Main navigation">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/create">Builder</NavLink>
        </nav>
      </div>
    </header>
    <main id="workspace">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/create" element={<CreatePortfolio data={data} update={update} reset={reset} saved={saved} />} />
        <Route path="/preview" element={<PortfolioPreview data={data} />} />
        <Route path="/sample" element={<PortfolioPreview data={data} sampleOnly />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </main>
  </>;
}

function App() {
  return <BrowserRouter><Routes>
    <Route path="/share" element={<main id="workspace"><SharedPortfolio /></main>} />
    <Route path="*" element={<Workspace />} />
  </Routes></BrowserRouter>;
}
export default App;
