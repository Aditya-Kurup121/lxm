/** All copy lives here. Source: the Luxarde Advanced Materials page supplied on 30 December 2026. */
export const site = {
  name: 'Luxarde Advanced Materials',
  title: 'Luxarde Advanced Materials | Engineering Beyond Limits',
  description: 'Luxarde Advanced Materials — advanced materials, engineered structures and high-performance solutions for demanding environments.',
  fields: 'Materials · Marine · Mobility · Defence',
  /**
   * Web address that receives enquiries as JSON (an email or CRM form service).
   * While this is empty the form tells visitors that nothing was sent.
   */
  enquiryEndpoint: '',
  /** Turn on at launch, once the enquiry form is connected. Until then search engines are asked not to index the site. */
  readyToLaunch: false,
};

/** Hero: the headline runs on into each line. */
export const breakFreeFrom = ['archaic methods', 'established limits', 'procrastinated thoughts', 'systematic vulnerabilities'];

export const nav = [
  { label: 'About', href: '#about' },
  { label: 'Capabilities', href: '#capabilities' },
  { label: 'Materials', href: '#materials' },
  { label: 'Approach', href: '#approach' },
  { label: 'Contact', href: '#contact' },
];

export const about = {
  kicker: 'The Luxarde perspective',
  title: ['Material intelligence.', 'Engineering ambition.'],
  text: [
    'Luxarde Advanced Materials is conceived around a simple principle: the next generation of engineering will be shaped by the materials we create, the structures we design and the way we bring them together.',
    'Our focus spans advanced composites, high-performance alloys and engineered systems for marine, mobility, naval and industrial applications.',
  ],
  statement: '“Breakthrough performance begins when material science meets purposeful engineering.”',
  pillars: [
    { title: 'Materials', text: 'Designed for performance' },
    { title: 'Engineering', text: 'Systems-led thinking' },
    { title: 'Applications', text: 'Built for demanding use' },
  ],
};

export const capabilitiesHead = {
  kicker: 'Areas of focus',
  title: ['Built for the environments', 'that test the limits.'],
  lead: 'A multidisciplinary view of materials and engineered platforms — from the open ocean to high-performance industrial systems.',
};
/** Each id is also the name of a 3D model in three/CapabilityScene.tsx and of a still picture. */
export const capabilities = [
  { id: 'marine', name: 'Marine Engineering', alt: 'Five-blade ship propeller in polished metal', link: { label: 'Explore marine', href: '#contact' },
    text: 'Performance-led concepts for vessels, propulsion, hydrodynamics and challenging ocean environments.' },
  { id: 'naval', name: 'Naval & Defence Systems', alt: 'Naval vessel with angular sides moving through dark water', link: { label: 'Explore systems', href: '#contact' },
    text: 'Exploring robust structures, specialist materials and integrated engineering for mission-critical settings.' },
  { id: 'composite', name: 'Carbon Composites', alt: 'Carbon-fibre panel cut back in steps to show its plies and honeycomb core', link: { label: 'Explore composites', href: '#materials' },
    text: 'Lightweight, high-stiffness composite concepts for structures where strength-to-weight matters.' },
  { id: 'alloy', name: 'Superalloys & Metals', alt: 'Metal turbine wheel with a full ring of blades', link: { label: 'Explore alloys', href: '#materials' },
    text: 'High-temperature and high-performance alloy development for demanding mechanical and thermal loads.' },
] as const;
export type CapabilityId = (typeof capabilities)[number]['id'];

export const materialsHead = {
  kicker: 'Material platforms',
  title: ['From molecular structure', 'to real-world performance.'],
  lead: 'A materials-first approach that connects composition, processing, geometry and application requirements.',
};
export const platforms = [
  { id: 'twill', name: 'Advanced Composites', text: 'Carbon-fibre architectures, hybrid reinforcements and resin systems — engineered around stiffness, durability and weight.' },
  { id: 'metal', name: 'High-Performance Alloys', text: 'Alloy systems and metallurgical pathways for strength, thermal stability, corrosion resistance and demanding service conditions.' },
] as const;
export type PlatformId = (typeof platforms)[number]['id'];

export const approach = {
  kicker: 'Our approach',
  title: ['Disciplined by science.', 'Driven by application.'],
  lead: 'A clear development pathway helps translate ambitious ideas into testable engineering outcomes.',
  steps: [
    { stage: 'Define', title: 'Understand the challenge', text: 'Establish operating conditions, performance priorities, constraints and measurable design objectives.' },
    { stage: 'Engineer', title: 'Develop the solution', text: 'Connect material selection, design architecture, manufacturing routes and system-level engineering.' },
    { stage: 'Validate', title: 'Test and refine', text: 'Use analysis, prototyping and appropriate testing to evaluate performance and guide refinement.' },
  ],
};

export const interests = ['Advanced composites', 'Superalloys & metals', 'Marine engineering', 'Naval & defence systems', 'Other engineering challenge'];
