import { Link } from 'react-router-dom';
import { ArrowRight, Check, Download, Shield, SlidersHorizontal } from 'lucide-react';
import { renderPortfolio, samplePortfolio, THEMES } from '../portfolio.js';

const features = [
  { icon: SlidersHorizontal, title: 'Make it yours', text: 'Add your headline, skills, projects, and experience. Try three visual themes.' },
  { icon: Shield, title: 'Keep control', text: 'Your draft is saved in this browser. No account or public link. Resume files stay on your device.' },
  { icon: Download, title: 'Take it with you', text: 'Download one HTML file, including the design and photo. Open it offline or publish it yourself.' },
];

export default function Home() {
  return <div className="shell landing">
    <div className="hero-grid">
      <section className="hero-copy">
        <p className="eyebrow">THE PORTFOLIO BUILDER</p>
        <h1>A portfolio that feels like <em>you.</em></h1>
        <p>Turn the work you’re proud of into a page you can share. Add your details, see the changes as you type, and leave with a website you own.</p>
        <Link to="/create" className="button button-primary">Start building <ArrowRight size={17} aria-hidden="true" /></Link>
        <span className="hero-note"><Check size={16} aria-hidden="true" /> Free to build and download</span>
      </section>
      <section className="demo" aria-label="Example portfolio">
        <div className="demo-top"><span className="demo-dots" aria-hidden="true"><i/><i/><i/></span><span>Sample portfolio · {THEMES[samplePortfolio.theme].label} theme</span><Link to="/sample">View sample</Link></div>
        <iframe title={`Example portfolio: ${samplePortfolio.name}`} sandbox="" srcDoc={renderPortfolio(samplePortfolio)} />
      </section>
    </div>
    <section className="feature-grid" aria-label="What you can do">
      {features.map(({icon: Icon, title, text}) => <article key={title}><Icon size={20} aria-hidden="true" /><h2>{title}</h2><p>{text}</p></article>)}
    </section>
  </div>;
}
