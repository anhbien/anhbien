// `shape` is the figure drawn in the ring (see src/halo/shapes.js); `year` is its label on the dial.
export const experience = [
  {
    id: 'docusign',
    year: '2020',
    shape: 'signedPage',
    colors: [[0.4, 0.9, 0.85], [0.6, 0.5, 1]],
    company: 'Docusign',
    role: 'Software Engineer, Chicago',
    period: 'January 2020 to present',
    summary:
      'Accessible React and .NET apps for managing contracts. I led the UI for the platforms that track counterparties and agreements.',
    figure: { value: '80%', label: 'less manual testing, from Selenium suites written in C#' },
    details: [
      "Developed accessible ReactJS applications for DocuSign's Contract Lifecycle Management (CLM) products, utilizing JavaScript and TypeScript for a seamless UI and .NET C# for back-end, improving user experience for diverse B2B customers.",
      'Led UI implementation for platforms managing business counterparties and agreements, collaborating with API teams and designers to ensure seamless UX.',
      'Mentored junior engineers and contributed to comprehensive management solutions, delivering key frontend and backend functionalities.',
      'Developed robust Selenium automation test suites in C# for web applications, improving product quality, reducing manual testing efforts by 80%, and accelerating release cycles.',
    ],
  },
  {
    id: 'bosch',
    year: '2014',
    shape: 'portal',
    colors: [[1, 0.72, 0.32], [1, 0.36, 0.2]],
    company: 'Bosch USA',
    role: 'Software Engineer, Mount Prospect',
    period: 'September 2014 to January 2020',
    summary:
      'Moved the Bosch Developer Portal to Angular in six months, alongside designers and back-end engineers.',
    figure: { value: '40%', label: 'less time for managers to estimate a project, with a new Angular app' },
    details: [
      'Pioneered an Angular-based web application using the Design Thinking Process, reducing project estimation times for managers by 40%.',
      "Enhanced the Bosch App Center's React website by removing 20% of unnecessary code, improving code maintainability and application performance.",
      'Successfully migrated the Bosch Developer Portal to Angular within a six-month timeframe, in collaboration with designers and back-end engineers, ensuring seamless transition and enhanced user engagement.',
    ],
  },
  {
    id: 'depaul',
    year: '2013',
    shape: 'hourglass',
    colors: [[1, 0.84, 0.5], [0.3, 0.8, 0.78]],
    company: 'DePaul University',
    role: 'Website Developer, Chicago',
    period: 'August 2013 to August 2014',
    summary: 'Built C# web forms for student registration and record management.',
    figure: { value: '1 hour', label: 'or less, for a process that used to take a week' },
  },
  {
    id: 'gameloft',
    year: '2010',
    shape: 'creature',
    colors: [[1, 0.42, 0.62], [0.45, 0.95, 0.8]],
    company: 'Gameloft',
    role: 'Application Developer, Ho Chi Minh City',
    period: 'June 2010 to June 2011',
    summary:
      'Where it started: tuning Java mobile games so they played smoothly across many different phones.',
  },
];
