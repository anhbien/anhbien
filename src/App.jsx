import Halo from './components/Halo.jsx';
import PauseButton from './components/PauseButton.jsx';
import TiltButton from './components/TiltButton.jsx';
import Wordmark from './components/Wordmark.jsx';
import { experience } from './data/experience.js';
import { projects } from './data/projects.js';
import { skills, education } from './data/skills.js';

const RESUME = '/AnhBien_Resume.pdf';

function Stop({ id, className, children }) {
  return (
    <section id={id} className={className}>
      <div className="in">{children}</div>
    </section>
  );
}

function Job({ id, company, role, period, summary, figure, details }) {
  return (
    <Stop id={id}>
      <h2 tabIndex={-1}>{company}</h2>
      <p className="when">
        {role}. {period}
      </p>
      <p className="what">{summary}</p>
      {figure && (
        <p className="fig">
          <b>{figure.value}</b> <span>{figure.label}</span>
        </p>
      )}
      {details && (
        <details>
          <summary>More about this role</summary>
          <ul>
            {details.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </details>
      )}
    </Stop>
  );
}

export default function App() {
  return (
    <>
      <Halo />
      <div className="bar">
        <PauseButton />
        <a href={RESUME}>Resume (PDF)</a>
      </div>
      <main>
        <Stop id="anh" className="hero">
          <h1 tabIndex={-1} aria-label="Anh Bien">
            <Wordmark />
          </h1>
          <p>
            Senior software engineer in Chicago with a background in human-computer interaction. I lead front-end work at
            Docusign and build my own AI products.
          </p>
          <p className="how">Turn the ring or scroll to travel. Press and hold to gather the light.</p>
          <TiltButton />
        </Stop>
        {experience.map((job) => (
          <Job key={job.id} {...job} />
        ))}
        <Stop id="projects">
          <h2 tabIndex={-1}>My own work</h2>
          <dl className="rows">
            {projects.map(({ name, url, text }) => (
              <div key={name}>
                <dt>
                  <a href={url}>{name}</a>
                </dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </Stop>
        <Stop id="craft">
          <h2 tabIndex={-1}>Skills and study</h2>
          <dl>
            {[...skills, ...education].map(({ name, text }) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </Stop>
        <Stop id="hello">
          <h2 tabIndex={-1}>Say hello</h2>
          <div className="links">
            <a href="https://www.linkedin.com/in/anhbien">LinkedIn</a>
            <a href="https://github.com/anhbien">GitHub</a>
            <a href={RESUME}>Resume (PDF)</a>
          </div>
        </Stop>
      </main>
    </>
  );
}
