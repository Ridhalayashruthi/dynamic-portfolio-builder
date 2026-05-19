function PortfolioPreview() {
  const data = JSON.parse(localStorage.getItem('portfolioData'));

  return (
    <div className='portfolio-preview'>
      <section className='hero-section'>
        <div className='hero-left'>
          <h1>{data.name}</h1>

          <h3>{data.role}</h3>

          <p>{data.about}</p>

          <div className='social-icons'>
            <a href={data.github}>GitHub</a>

            <a href={data.linkedin}>LinkedIn</a>

            <a href='#'>Email</a>
          </div>
        </div>

        <div className='hero-right'>
          <img
            src={
              data.profileImage ||
              'https://cdn-icons-png.flaticon.com/512/3135/3135715.png'
            }
            alt='profile'
          />
        </div>
      </section>

      <section>
        <h2>Skills</h2>

        <div className='skills-container'>
          {data.skills.split(',').map((skill, index) => (
            <span key={index}>{skill}</span>
          ))}
        </div>
      </section>

      <section>
        <h2>Projects</h2>

        <div className='projects-grid'>
          {data.projects.map((project, index) => (
            <div key={index} className='project-card'>
              <h3>{project.title}</h3>

              <p>{project.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2>Contact</h2>

        <div className='contact-links'>
          <a href={data.github}>GitHub</a>

          <a href={data.linkedin}>LinkedIn</a>
        </div>
      </section>
    </div>
  );
}

export default PortfolioPreview;
