import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { readShareHash } from '../sharePortfolio.js';
import { renderPortfolio } from '../portfolio.js';

export default function SharedPortfolio() {
  const { hash } = useLocation();
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    readShareHash(hash).then(data => {
      if (active) setResult({ hash, data });
    }).catch(() => {
      if (active) setResult({ hash, error: true });
    });
    return () => { active = false; };
  }, [hash]);

  const current = result?.hash === hash ? result : null;
  if (!current) return <div className="shell standalone"><p role="status">Opening shared portfolio…</p></div>;
  if (current.error) return <div className="shell standalone">
    <h1>Portfolio link unavailable</h1><p className="lede">The link is incomplete or unsupported. Ask the sender for a fresh link or HTML file.</p>
    <Link to="/create" className="button button-secondary">Create your own portfolio</Link>
  </div>;
  return <div className="shared-portfolio">
    <iframe className="shared-frame" title={current.data.name + ' portfolio'} sandbox="allow-popups allow-popups-to-escape-sandbox" srcDoc={renderPortfolio(current.data)} />
  </div>;
}
