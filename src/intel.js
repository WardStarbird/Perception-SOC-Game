export const INTEL_REVIEWED = '2026-12-09';

export const INTEL_SOURCES = [
  {
    id: 'artex', title: 'Microsoft Threat Intelligence / ARTEX', date: '2026-11-25',
    url: 'https://www.microsoft.com/en-us/security/blog/2026/11/25/what-defenders-need-to-know-artex-agentic-ai-framework-threat-actors-abuse/',
  },
  {
    id: 'onyx', title: 'Microsoft / North Korean AI adoption', date: '2026-10-29',
    url: 'https://www.microsoft.com/en-us/security/blog/2026/10/29/tracking-ai-adoption-in-north-korean-threat-actor-tradecraft/',
  },
  { id: 'actor', title: 'MITRE ATT&CK / Andariel G0138', date: '2026-07-31', url: 'https://attack.mitre.org/groups/G0138/' },
  {
    id: 'agentic', title: 'Google Threat Intelligence / agentic threats', date: '2026-11-16',
    url: 'https://cloud.google.com/blog/topics/threat-intelligence/agentic-threat-activity-crosses-a-significant-threshold',
  },
  {
    id: 'perception', title: 'Microsoft Learn / Perception overview', date: '2026-12-03',
    url: 'https://learn.microsoft.com/en-us/security/agentic-security/agentic-security-overview',
  },
  {
    id: 'supervision', title: 'Microsoft Learn / human supervision', date: '2026-12-03',
    url: 'https://learn.microsoft.com/en-us/security/agentic-security/agentic-security-supervise-work',
  },
];

export const THREAT_INTEL = {
  ttp: {
    label: 'Scanner',
    fact: 'Active scanning probes reachable systems. ARTEX can automate these familiar discovery steps; AI does not make the technique new.',
    lesson: 'Know your open doors before an automated scanner does.',
  },
  ioc: {
    label: 'Password spray',
    fact: 'Password spraying tries a few common passwords across many accounts. Microsoft reports ARTEX-assisted spraying by Storm-0940, not this specific Onyx Sleet campaign.',
    lesson: 'One common password. Many accounts. Protect the identity boundary.',
  },
  swarm: {
    label: 'Exploit runner',
    fact: 'ARTEX can chain attacks against exposed application weaknesses. Its capability mapping is not proof that Onyx Sleet used every mapped technique.',
    lesson: 'An exposed application can become the first foothold.',
  },
  shell: {
    label: 'Web shell',
    fact: 'A web shell provides access through a server component. ARTEX reporting includes web-shell persistence and unusual web-server process behavior.',
    lesson: 'A web server starting a shell deserves investigation.',
  },
  boss: {
    label: 'Onyx proxy',
    fact: 'Microsoft assessed Onyx Sleet PDF-lure production as highly likely AI-assisted. The reporting describes human-directed operations, not fully autonomous campaigns.',
    lesson: 'Attackers automate familiar steps. Break the chain, not just one signal.',
  },
};

export const PRODUCT_ROLES = [
  ['RED', 'Simulate attacker behavior and map exposed attack paths. Recon is read-only.'],
  ['BLUE', 'Detect, triage and investigate threats.'],
  ['GREEN', 'Prioritize remediation and hardening; changes can require review.'],
  ['YOU', 'Approve high-impact actions and stop agentic work.'],
];

export const GAME_METAPHOR = 'Combat, shields, instant repairs and the adaptive boss are fictional game metaphors. They are not live Microsoft Perception capabilities, measured protection outcomes, or claims about a specific intrusion.';
