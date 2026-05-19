import { Link } from 'react-router-dom';

function Home() {
  return (
    <div className='landing-page'>
      {/* NAVBAR */}

      <nav className='navbar'>
        <h2 className='logo'>DynamicPortfolio</h2>

        <div className='nav-links'>
          <a href='#'>Features</a>

          <a href='#'>Templates</a>

          <a href='#'>Contact</a>

          <Link to='/create'>
            <button>Get Started</button>
          </Link>
        </div>
      </nav>

      {/* HERO SECTION */}

      <section className='hero'>
        <div className='hero-content'>
          <h1>Build Stunning Developer Portfolios in Minutes</h1>

          <p>
            Create beautiful portfolio websites instantly with dynamic
            templates, animations, responsive layouts, and modern UI.
          </p>

          <div className='hero-buttons'>
            <Link to='/create'>
              <button>Create Portfolio</button>
            </Link>

            <button className='secondary-btn'>Live Demo</button>
          </div>
        </div>

        <div className='hero-image'>
          <img
            src='https://images.unsplash.com/photo-1555066931-4365d14bab8c?q=80&w=1200&auto=format&fit=crop'
            alt='dashboard'
          />
        </div>
      </section>

      {/* FEATURES */}

      <section className='features-section'>
        <h2>Powerful Features</h2>

        <div className='features-grid'>
          <div className='feature-card'>
            <h3>Dynamic Portfolio</h3>
            <p>Create unlimited portfolio pages instantly.</p>
          </div>

          <div className='feature-card'>
            <h3>Modern UI</h3>
            <p>Beautiful responsive layouts with animations.</p>
          </div>

          <div className='feature-card'>
            <h3>Shareable Links</h3>
            <p>Generate public links for your portfolio.</p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;
