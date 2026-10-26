import { ZONES_CONFIG, type PortfolioZoneKey, type PortfolioZoneConfig } from './portfolio'

export interface TourStop {
  id: PortfolioZoneKey
  stepNumber: number
  totalSteps: number
  title: string
  subtitle: string
  introText: string
  zoneConfig: PortfolioZoneConfig
  standPosition: [number, number] // [x, z] where character stands
  targetLook: [number, number]    // [x, z] where character faces (toward beacon)
}

function getZone(key: PortfolioZoneKey): PortfolioZoneConfig {
  const z = ZONES_CONFIG.find(item => item.key === key)
  if (!z) throw new Error(`Zone ${key} not found in ZONES_CONFIG`)
  return z
}

export const TOUR_STOPS: TourStop[] = [
  {
    id: 'about',
    stepNumber: 1,
    totalSteps: 5,
    title: 'About Me',
    subtitle: 'IDENTITY & JOURNEY',
    introText:
      "Welcome to my floating island portfolio! I'm a full-stack developer and creative technologist who builds responsive web platforms, AI tools, and 3D web experiences.",
    zoneConfig: getZone('about'),
    standPosition: [0, 1.4], // Just in front of the central About Me beacon (0, 0)
    targetLook: [0, 0],
  },
  {
    id: 'projects',
    stepNumber: 2,
    totalSteps: 5,
    title: 'Projects Lab',
    subtitle: 'FLAGSHIP BUILDS & AI PROTOTYPES',
    introText:
      'Here in the Projects Lab, you can inspect 5 key applications including StudyBee (1st prize AI study scheduler), TideIQ (marine health telemetry), TidelQ (civic engagement), DevArena, and Kookie.',
    zoneConfig: getZone('projects'),
    standPosition: [-3.8, 2.0], // Position just in front of the projects beacon (-5, 2)
    targetLook: [-5.0, 2.0],
  },
  {
    id: 'achievements',
    stepNumber: 3,
    totalSteps: 5,
    title: 'Achievement Hall',
    subtitle: 'COMPETITION AWARDS & HONORS',
    introText:
      'At the Achievement Hall, you will find verified hackathon recognition, including a 1st Prize win in an AI & Productivity Hackathon and 2nd Place in a Coastal Health Hackathon.',
    zoneConfig: getZone('achievements'),
    standPosition: [4.6, 3.0], // Just in front of achievements beacon (6, 3)
    targetLook: [6.0, 3.0],
  },
  {
    id: 'skills',
    stepNumber: 4,
    totalSteps: 5,
    title: 'Skills Tower',
    subtitle: 'ENGINEERING & 3D WEB STACK',
    introText:
      'The Skills Tower outlines core competencies across TypeScript, React, Three.js spatial web development, Node.js/Python backends, databases, and AI/LLM integration.',
    zoneConfig: getZone('skills'),
    standPosition: [-2.2, -3.8], // Just in front of skills beacon (-3, -5)
    targetLook: [-3.0, -5.0],
  },
  {
    id: 'contact',
    stepNumber: 5,
    totalSteps: 5,
    title: 'Contact Portal',
    subtitle: 'DIRECT DIALOGUE & LINKS',
    introText:
      'This final stop is the Contact Portal. Quickly copy my direct contact email, check social links, and connect for software engineering opportunities and collaborations.',
    zoneConfig: getZone('contact'),
    standPosition: [2.5, 4.6], // Just in front of contact beacon (3, 6)
    targetLook: [3.0, 6.0],
  },
]
