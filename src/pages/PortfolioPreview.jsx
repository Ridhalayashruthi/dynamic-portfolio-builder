import { Link } from 'react-router-dom';
import { ArrowLeft, Download } from 'lucide-react';
import PortfolioShare from '../features/PortfolioShare.jsx';
import { canExport, downloadPortfolio, getPortfolioPreview, renderPortfolio } from '../portfolio.js';

export default function PortfolioPreview({ data, sampleOnly = false }) {
  const preview = getPortfolioPreview(data, sampleOnly);
  const ready = !preview.isSample && canExport(data);
  return <div className="shell standalone">
    <div className="builder-heading">
      <div><p className="eyebrow">{preview.isSample ? 'FICTIONAL EXAMPLE' : 'REVIEW YOUR WORK'}</p><h1>{preview.isSample ? 'Sample portfolio' : 'Portfolio preview'}</h1><p className="lede">{preview.isSample ? 'This is a fictional example, not your draft. Your draft is unchanged.' : ready ? 'Happy with it? Share a link or download the standalone HTML file.' : 'Add your name and headline in the builder to enable download.'}</p></div>
      <div className="actions">
        <Link to="/create" className="button button-secondary"><ArrowLeft size={17} aria-hidden="true" /> Back to editor</Link>
        {!preview.isSample && <PortfolioShare data={data} disabled={!ready} />}
        {!preview.isSample && <button className="button button-primary" type="button" disabled={!ready} onClick={() => downloadPortfolio(data)}><Download size={17} aria-hidden="true" /> Download HTML</button>}
      </div>
    </div>
    <iframe className="full-frame" title={preview.isSample ? 'Full sample portfolio' : 'Full portfolio preview'} sandbox="allow-popups allow-popups-to-escape-sandbox" srcDoc={renderPortfolio(preview.data)} />
  </div>;
}
