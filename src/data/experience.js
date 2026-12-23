// `shape` is the figure drawn in the ring (see src/halo/shapes.js); `label` is its name on the dial.
export const experience = [
  {
    id: 'docusign',
    label: 'Docusign',
    shape: 'signedPage',
    colors: [[0.4, 0.9, 0.85], [0.6, 0.5, 1]],
    company: 'Docusign',
    role: 'Senior Software Engineer, Chicago',
    period: '2020 to present',
    summary:
      "I lead the front end for parties and company hierarchies in Agreement Manager, Docusign's AI-powered home for signed contracts.",
    figure: { value: '2 months', label: 'to ship a feature planned for four' },
    details: [
      'Led a team of five to ship Party Profile Risk, which lets customers set a risk level for each company they work with.',
      'Sped up Party Hub, the profile page for each company on a contract, and made it reachable straight from search.',
      'Wrote the technical design for moving the company hierarchy view into a reusable design-system component.',
      'Built the status screens for a long-running job that cleans up inconsistent company names.',
      "One of the team's top three code reviewers, for teammates and for guest developers from other teams.",
      'Mentored junior engineers, interviewed candidates, and wrote the React and TypeScript challenges used to assess them.',
    ],
  },
  {
    id: 'bosch',
    label: 'Bosch',
    shape: 'portal',
    colors: [[1, 0.72, 0.32], [1, 0.36, 0.2]],
    company: 'Bosch USA',
    role: 'Software Engineer, Mount Prospect',
    period: '2014 to 2019',
    summary: 'Built a web app for estimating projects, shaped by a design-thinking process.',
    figure: { value: '40%', label: 'less time for managers to estimate a project' },
  },
  {
    id: 'gameloft',
    label: 'Gameloft',
    shape: 'creature',
    colors: [[1, 0.42, 0.62], [0.45, 0.95, 0.8]],
    company: 'Gameloft',
    role: 'Application Developer, Ho Chi Minh City',
    period: '2010 to 2011',
    summary:
      'Where it started: tuning Java mobile games so they played smoothly across many different phones.',
  },
];
