import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './styles/App.css'

import Home from './pages/Home'
import CreatePortfolio from './pages/CreatePortfolio'
import PortfolioPreview from './pages/PortfolioPreview'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/create" element={<CreatePortfolio />} />
        <Route path="/preview" element={<PortfolioPreview />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App