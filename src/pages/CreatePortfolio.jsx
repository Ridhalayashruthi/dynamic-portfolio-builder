import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

function CreatePortfolio() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    role: '',
    about: '',
    github: '',
    linkedin: '',
    skills: '',
    profileImage: '',
  });

  const [projects, setProjects] = useState([
    {
      title: '',
      description: '',
    },
  ]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleProjectChange = (index, e) => {
    const updatedProjects = [...projects];

    updatedProjects[index][e.target.name] = e.target.value;

    setProjects(updatedProjects);
  };

  const addProject = () => {
    setProjects([
      ...projects,
      {
        title: '',
        description: '',
      },
    ]);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];

    if (file) {
      const reader = new FileReader();

      reader.onloadend = () => {
        setFormData({
          ...formData,
          profileImage: reader.result,
        });
      };

      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.name || !formData.role || !formData.about) {
      alert('Please fill all required fields');
      return;
    }

    const finalData = {
      ...formData,
      projects,
    };

    localStorage.setItem('portfolioData', JSON.stringify(finalData));

    navigate('/preview');
  };

  return (
    <div className='form-container'>
      <h1>Create Portfolio</h1>

      <form onSubmit={handleSubmit}>
        <input
          type='text'
          name='name'
          placeholder='Name'
          onChange={handleChange}
        />

        <input
          type='text'
          name='role'
          placeholder='Role'
          onChange={handleChange}
        />

        <textarea
          name='about'
          placeholder='About You'
          onChange={handleChange}
        />

        <input
          type='text'
          name='github'
          placeholder='GitHub URL'
          onChange={handleChange}
        />

        <input
          type='text'
          name='linkedin'
          placeholder='LinkedIn URL'
          onChange={handleChange}
        />
        <div className='upload-box'>
          <label>Upload Profile Image</label>

          <input type='file' accept='image/*' onChange={handleImageUpload} />
        </div>

        <input
          type='text'
          name='skills'
          placeholder='Enter your Skills'
          onChange={handleChange}
        />

        <h2>Experience</h2>

        {projects.map((project, index) => (
          <div key={index} className='project-input-box'>
            <input
              type='text'
              name='title'
              placeholder='Title'
              value={project.title}
              onChange={(e) => handleProjectChange(index, e)}
            />

            <textarea
              name='description'
              placeholder='Project Description'
              value={project.description}
              onChange={(e) => handleProjectChange(index, e)}
            />
          </div>
        ))}

        <button type='button' onClick={addProject}>
          + Add Project
        </button>

        <button type='submit'>Generate Portfolio</button>
      </form>
    </div>
  );
}

export default CreatePortfolio;
