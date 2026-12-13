import { Link } from 'react-router-dom';
import { ArrowLeft, Download } from 'lucide-react';
import { canExport, downloadPortfolio, renderPortfolio } from '../portfolio.js';

export default function PortfolioPreview({ data }) {
  const ready = canExport(data);
  return <div className="shell standalone">
    <div className="builder-heading">
      <div><p className="eyebrow">REVIEW YOUR WORK</p><h1>Portfolio preview</h1><p className="lede">{ready ? 'Happy with it? Download the standalone HTML file.' : 'Add your name and headline in the builder to enable download.'}</p></div>
      <div className="actions">
        <Link to="/create" className="button button-secondary"><ArrowLeft size={17} aria-hidden="true" /> Back to editor</Link>
        <button className="button button-primary" type="button" disabled={!ready} onClick={() => downloadPortfolio(data)}><Download size={17} aria-hidden="true" /> Download HTML</button>
      </div>
    </div>
    <iframe className="full-frame" title="Full portfolio preview" sandbox="" srcDoc={renderPortfolio(data)} />
  </div>;
}
