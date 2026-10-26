export interface Project {
  id: string
  title: string
  tagline: string
  description: string
  techStack: string[]
  highlights: string[]
  githubUrl?: string
  demoUrl?: string
  isPlaceholderLink?: boolean
}

export interface Achievement {
  id: string
  title: string
  award: string
  event: string
  date: string
  description: string
  tags: string[]
}

export interface SkillCategory {
  category: string
  icon: string
  skills: { name: string; level?: 'Core' | 'Proficient' | 'Familiar' }[]
}

export interface ContactInfo {
  name: string
  title: string
  location: string
  bio: string
  emailPlaceholder: string
  githubUrl?: string
  linkedinUrl?: string
  resumeUrl?: string
  isPlaceholder: boolean
}

export interface AboutMeData {
  introduction: {
    greeting: string
    role: string
    education: string
    summary: string
  }
  journey: {
    title: string
    philosophy: string
    approach: { title: string; desc: string }[]
  }
  whatIBuild: {
    area: string
    description: string
    examples: string[]
  }[]
  achievementsSummary: {
    highlightText: string
    targetZoneKey: 'achievements'
  }
  currentlyExploring: string[]
  lookingFor: {
    statement: string
    isPlaceholder: boolean
  }
  personalLinks: {
    label: string
    url?: string
    icon: string
  }[]
}

export type PortfolioZoneKey = 'about' | 'projects' | 'achievements' | 'skills' | 'contact'

export interface PortfolioZoneConfig {
  x: number
  z: number
  key: PortfolioZoneKey
  label: string
  icon: string
  description: string
}

export const ZONES_CONFIG: PortfolioZoneConfig[] = [
  {
    x: 0,
    z: 0,
    key: 'about',
    label: 'About Me',
    icon: '👤',
    description: 'Developer background, journey, what I build, and current pursuits',
  },
  {
    x: -5,
    z: 2,
    key: 'projects',
    label: 'Projects Lab',
    icon: '⚡',
    description: 'Explore active systems, full-stack prototypes, and AI tools',
  },
  {
    x: 6,
    z: 3,
    key: 'achievements',
    label: 'Achievement Hall',
    icon: '🏆',
    description: 'Verified hackathon awards and competition placements',
  },
  {
    x: -3,
    z: -5,
    key: 'skills',
    label: 'Skills Tower',
    icon: '✦',
    description: 'Technical proficiencies across languages, frameworks, and 3D web',
  },
  {
    x: 3,
    z: 6,
    key: 'contact',
    label: 'Contact Portal',
    icon: '✉',
    description: 'Direct communication channels and profile links',
  },
]

/* ------------------------------------------------------------------ */
/*  About Me Data                                                     */
/* ------------------------------------------------------------------ */
export const ABOUT_DATA: AboutMeData = {
  introduction: {
    greeting: "Hello! I'm a developer and creative technologist.",
    role: 'Full Stack & 3D Web Engineer',
    education: '[VERIFY / EDIT: Computer Science / Engineering Student]',
    summary:
      'Passionate about architecting performant full-stack systems, intelligent productivity applications, and immersive 3D spatial web experiences.',
  },
  journey: {
    title: 'My Developer Journey',
    philosophy:
      'I approach software engineering with a focus on high reliability, elegant user experience, and deep technical curiosity. Whether developing responsive cloud architectures or optimizing procedural WebGL vertex pipelines, I emphasize clean type contracts, modular systems, and measurable performance.',
    approach: [
      {
        title: 'Systems & Architecture',
        desc: 'Structuring modular, scalable codebases with typed boundaries across frontend interfaces, REST/WebSocket APIs, and data layers.',
      },
      {
        title: 'Fast Prototyping & Iteration',
        desc: 'Transforming novel ideas and user needs into functional, battle-tested prototypes through rapid iterative cycles.',
      },
      {
        title: 'End-User Empathy & Polish',
        desc: 'Ensuring every application is intuitive, accessible, performant, and delightful across desktop and mobile devices.',
      },
    ],
  },
  whatIBuild: [
    {
      area: 'Full-Stack Web Applications',
      description:
        'Resilient web platforms featuring responsive modern UI, robust backend services, real-time synchronization, and clean relational/document databases.',
      examples: ['StudyBee', 'TidelQ', 'DevArena'],
    },
    {
      area: 'AI-Powered Solutions & Automation',
      description:
        'Productivity tools, adaptive study assistants, and conversational agents leveraging large language models, retrieval (RAG), and agentic task orchestration.',
      examples: ['StudyBee Adaptive Planner', 'Kookie Pantry Assistant'],
    },
    {
      area: 'Interactive 3D & Spatial Web',
      description:
        'Engaging in-browser 3D environments, telemetry dashboards, and voxel worlds built using Three.js, React Three Fiber, and procedural mesh generation.',
      examples: ['Minecraft-Inspired Voxel Island', 'TideIQ Telemetry Visualizer'],
    },
  ],
  achievementsSummary: {
    highlightText:
      'Awarded 1st Prize in the AI Productivity Hackathon (StudyBee) and 2nd Place in the Coastal Health Hackathon (TideIQ).',
    targetZoneKey: 'achievements',
  },
  currentlyExploring: [
    'Procedural Voxel Shaders & WebGPU Graphics Pipelines',
    'Autonomous Multi-Agent Workflows & Spaced Repetition Algorithms',
    'Real-Time Multiplayer State Synchronization over WebSockets',
    'Performance Optimization & Core Web Vitals for Heavy 3D Canvas Apps',
  ],
  lookingFor: {
    statement:
      'Open to software engineering internships, collaborative technical projects, and creative web engineering roles. [VERIFY / EDIT: Update your current availability and career objectives here]',
    isPlaceholder: true,
  },
  personalLinks: [
    { label: 'GitHub Profile', url: undefined, icon: '🐙' },
    { label: 'LinkedIn Profile', url: undefined, icon: '💼' },
    { label: 'Download Resume', url: undefined, icon: '📄' },
  ],
}

/* ------------------------------------------------------------------ */
/*  Projects Lab Data                                                 */
/* ------------------------------------------------------------------ */
export const PROJECTS_DATA: Project[] = [
  {
    id: 'studybee',
    title: 'StudyBee',
    tagline: 'AI-Powered Study Tracking & Productivity System',
    description:
      'An intelligent study companion that dynamically organizes learning goals, generates adaptive revision schedules, and tracks focus sessions with automated progress metrics.',
    techStack: ['React', 'TypeScript', 'Node.js', 'Python', 'OpenAI API', 'Tailwind CSS'],
    highlights: [
      'Adaptive study scheduling algorithm based on spaced repetition',
      'Context-aware study material summarization & quiz generation',
      'Real-time focus tracking with session analytics and heatmaps',
      'Winner of 1st Prize in AI Productivity Hackathon',
    ],
    githubUrl: undefined, // Add repository URL here
    demoUrl: undefined,   // Add live deployment URL here
    isPlaceholderLink: true,
  },
  {
    id: 'tidelq',
    title: 'TidelQ',
    tagline: 'Civic Engagement & Municipal Transparency Platform',
    description:
      'A digital public infrastructure platform empowering citizens to report community issues, follow municipal resolution workflows, and visualize city improvements in real time.',
    techStack: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Express', 'Leaflet / Maps'],
    highlights: [
      'Interactive geospatial civic issue mapping with automated geo-tagging',
      'Citizen verification and upvoting system for municipal resource prioritization',
      'Transparent resolution pipeline tracking for city councils and residents',
    ],
    githubUrl: undefined,
    demoUrl: undefined,
    isPlaceholderLink: true,
  },
  {
    id: 'tideiq',
    title: 'TideIQ',
    tagline: 'Coastal Health & Marine Ecology Monitoring Prototype',
    description:
      'An environmental sensor and telemetry dashboard built for coastal health monitoring, tracking tidal water quality, microbial risk indicators, and ecological hazards.',
    techStack: ['TypeScript', 'React', 'Three.js / D3', 'Python', 'FastAPI', 'IoT Telemetry'],
    highlights: [
      'Real-time marine ecosystem sensor telemetry visualization',
      'Predictive coastal hazard alerting using hydrological time-series models',
      'Awarded 2nd Place in Coastal Health & Climate Hackathon',
    ],
    githubUrl: undefined,
    demoUrl: undefined,
    isPlaceholderLink: true,
  },
  {
    id: 'devarena',
    title: 'DevArena',
    tagline: 'Competitive AI Coding & Skill Assessment Platform',
    description:
      'A real-time developer arena featuring sandboxed algorithm challenges, multiplayer code duels, and automated AI test evaluation.',
    techStack: ['React', 'TypeScript', 'Node.js', 'Docker', 'WebSockets', 'Redis'],
    highlights: [
      'Isolated Docker container sandboxes for secure code execution across languages',
      'Sub-second multiplayer match synchronization over WebSockets',
      'Automated code complexity and edge-case evaluation runner',
    ],
    githubUrl: undefined,
    demoUrl: undefined,
    isPlaceholderLink: true,
  },
  {
    id: 'kookie',
    title: 'Kookie',
    tagline: 'Conversational AI Recipe & Pantry Assistant',
    description:
      'A zero-waste cooking chatbot that generates creative chef-quality recipes based strictly on currently available pantry ingredients and dietary restrictions.',
    techStack: ['React', 'TypeScript', 'Python', 'LangChain', 'FastAPI', 'Vector DB'],
    highlights: [
      'Smart pantry inventory parser with allergen and dietary restriction filters',
      'Conversational step-by-step interactive cooking guidance',
      'Dynamic ingredient substitution engine based on culinary flavor pairing profiles',
    ],
    githubUrl: undefined,
    demoUrl: undefined,
    isPlaceholderLink: true,
  },
]

/* ------------------------------------------------------------------ */
/*  Achievement Hall Data                                             */
/* ------------------------------------------------------------------ */
export const ACHIEVEMENTS_DATA: Achievement[] = [
  {
    id: 'studybee-1st',
    title: 'StudyBee — 1st Prize Winner',
    award: '1st Place 🏆',
    event: 'AI & Productivity Innovation Hackathon',
    date: 'Verified Competition Award',
    description:
      'Awarded first place among competing teams for architecting StudyBee, an end-to-end intelligent study scheduling and adaptive learning companion praised for UX and practical utility.',
    tags: ['AI/ML', 'Productivity', 'Full Stack', '1st Prize'],
  },
  {
    id: 'tideiq-2nd',
    title: 'TideIQ — 2nd Place Winner',
    award: '2nd Place 🥈',
    event: 'Coastal Health & Environmental Hackathon',
    date: 'Verified Competition Award',
    description:
      'Recognized with second place for designing an environmental telemetry dashboard prototype that visualizes coastal ecological data and alerts communities to tidal hazards.',
    tags: ['IoT', 'Data Visualization', 'Climate Tech', '2nd Place'],
  },
  {
    id: 'open-source-contributor',
    title: 'Open Source & Creative Tech',
    award: 'Continuous ✦',
    event: 'Voxel 3D World & Modern Web Engineering',
    date: 'Ongoing',
    description:
      'Building performant 3D spatial web experiences with React, Three.js, procedural mesh generation, and responsive web design.',
    tags: ['Three.js', 'React', 'TypeScript', 'WebGL'],
  },
]

/* ------------------------------------------------------------------ */
/*  Skills Tower Data                                                 */
/* ------------------------------------------------------------------ */
export const SKILLS_DATA: SkillCategory[] = [
  {
    category: 'Programming Languages',
    icon: '⚡',
    skills: [
      { name: 'TypeScript', level: 'Core' },
      { name: 'JavaScript (ESNext)', level: 'Core' },
      { name: 'Python', level: 'Proficient' },
      { name: 'HTML5 & CSS3', level: 'Core' },
      { name: 'SQL', level: 'Proficient' },
    ],
  },
  {
    category: 'Frontend & 3D Graphics',
    icon: '✦',
    skills: [
      { name: 'React', level: 'Core' },
      { name: 'Three.js / WebGL', level: 'Proficient' },
      { name: 'React Three Fiber (@react-three/fiber)', level: 'Proficient' },
      { name: 'Vite', level: 'Core' },
      { name: 'Modern Responsive CSS', level: 'Core' },
    ],
  },
  {
    category: 'Backend & APIs',
    icon: '⚙',
    skills: [
      { name: 'Node.js', level: 'Core' },
      { name: 'Express', level: 'Proficient' },
      { name: 'RESTful Architecture', level: 'Core' },
      { name: 'FastAPI / Python Backends', level: 'Proficient' },
      { name: 'WebSockets', level: 'Familiar' },
    ],
  },
  {
    category: 'Databases & Storage',
    icon: '🗄',
    skills: [
      { name: 'PostgreSQL', level: 'Proficient' },
      { name: 'MongoDB', level: 'Proficient' },
      { name: 'Redis', level: 'Familiar' },
      { name: 'Vector Databases', level: 'Familiar' },
    ],
  },
  {
    category: 'AI / Machine Learning',
    icon: '🤖',
    skills: [
      { name: 'OpenAI API Integration', level: 'Proficient' },
      { name: 'LangChain & Agentic Workflows', level: 'Proficient' },
      { name: 'Prompt Engineering & Retrieval (RAG)', level: 'Proficient' },
      { name: 'Vector Embeddings', level: 'Proficient' },
    ],
  },
  {
    category: 'Developer Tools & Practices',
    icon: '🛠',
    skills: [
      { name: 'Git & GitHub', level: 'Core' },
      { name: 'Docker / Containers', level: 'Familiar' },
      { name: 'Performance Optimization & Profiling', level: 'Proficient' },
      { name: 'Responsive & Accessible UX', level: 'Core' },
    ],
  },
]

/* ------------------------------------------------------------------ */
/*  Contact Portal Data                                               */
/* ------------------------------------------------------------------ */
export const CONTACT_DATA: ContactInfo = {
  name: 'Developer & Creative Technologist',
  title: 'Full Stack & 3D Web Engineer',
  location: 'Available for Remote & Hybrid Opportunities',
  bio: 'Specializing in building intuitive web applications, AI-integrated productivity tools, and immersive 3D web experiences.',
  emailPlaceholder: 'your.name@example.com',
  githubUrl: undefined,   // E.g., 'https://github.com/yourusername'
  linkedinUrl: undefined, // E.g., 'https://linkedin.com/in/yourusername'
  resumeUrl: undefined,   // Set to '/resume.pdf' when you add your file to public/
  isPlaceholder: true,
}
