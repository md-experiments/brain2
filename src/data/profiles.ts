import type { Profile } from './types'

/**
 * Individual-difference profiles.
 *
 * Each profile changes *how strongly and for how long* specific processes
 * respond, based on group-level findings. They describe tendencies seen on
 * average across study samples — not how any one person's brain works, and
 * not diagnoses.
 */
export const PROFILES: Profile[] = [
  {
    id: 'typical',
    name: 'Reference adult',
    short: 'Reference',
    description: 'Group-average response patterns from neuroimaging studies of healthy adults. Every other profile is defined relative to this one.',
    rules: [],
    refs: ['lindquist2012', 'yarkoni2011'],
  },
  {
    id: 'sensitive',
    name: 'Highly sensitive person',
    short: 'Highly sensitive',
    description:
      'High "sensory processing sensitivity" (SPS): a temperament trait in which people notice subtle details, process information deeply and respond strongly to others\' emotions. Estimates of how many people score high range from about 20% to 30%, depending on the cut-off.',
    caveat: 'Based on two small fMRI studies (16 and 18 participants). SPS is a normal temperament variant, not a disorder.',
    refs: ['aron1997', 'lionetti2018', 'acevedo2014', 'jagiellowicz2011', 'acevedo2018'],
    rules: [
      {
        when: [{ kinds: ['face', 'mentalize'] }, { tags: ['social'] }],
        gain: { dacc: 1.2, sma: 1.2, ains: 1.35, vlpfc: 1.3, psts: 1.15, tpj: 1.1, dmpfc: 1.1 },
        note: "Viewing others' emotional faces, higher sensitivity went with stronger cingulate and premotor activity; for happy and sad faces also insula, inferior frontal and middle temporal regions — linked to awareness, empathy, self–other processing and preparing to act. (One study of 18 people viewing photos of faces; applied here to social moments.)",
        refs: ['acevedo2014'],
      },
      {
        when: { tags: ['sensory-detail'] },
        gain: { loc: 1.3, ips: 1.25, precuneus: 1.2, cerebellum: 1.15 },
        note: 'When spotting subtle (rather than obvious) changes in visual scenes, higher sensitivity went with more activity in higher-order visual, temporal and parietal areas and the cerebellum.',
        refs: ['jagiellowicz2011'],
      },
    ],
  },
  {
    id: 'anxious',
    name: 'High trait anxiety',
    short: 'Anxious',
    description:
      'A stable tendency to experience worry and to perceive situations as threatening. Associated with stronger threat responses, worry that keeps the body\'s stress response going, and weaker prefrontal control of attention.',
    caveat: 'Findings come from both anxiety-prone healthy volunteers and clinical anxiety disorders; effect sizes vary across studies.',
    refs: ['etkin2007', 'stein2007', 'bishop2007', 'bishop2009'],
    rules: [
      {
        when: [{ valence: 'negative' }, { tags: ['threat', 'uncertainty', 'criticism'] }],
        gain: { amygdala: 1.55, ains: 1.4 },
        tauScale: { amygdala: 1.8, ains: 1.5, hypothalamus: 1.6 },
        note: 'Stronger amygdala and insula responses to negative or threatening input, in anxiety-prone volunteers as well as anxiety disorders. The slower settling is modelled on evidence that worry prolongs physiological stress responses; it is less directly established in brain imaging.',
        refs: ['stein2007', 'etkin2007', 'brosschot2006'],
      },
      {
        when: { kinds: ['attention'] },
        gain: { dlpfc: 0.72, vlpfc: 0.8 },
        note: 'When a task left spare attention, higher trait anxiety went with weaker lateral prefrontal recruitment to filter out distractors, even without any threat present.',
        refs: ['bishop2009'],
      },
      {
        when: { tags: ['uncertainty'] },
        add: [
          { r: 'dmpfc', p: 'worry', a: 0.35, d: 0.6, hold: 1.5 },
          { r: 'ains', p: 'feeling', a: 0.3, d: 0.4 },
        ],
        note: 'Ambiguous situations are more readily interpreted as threatening.',
        refs: ['bishop2007'],
      },
    ],
  },
  {
    id: 'ruminative',
    name: 'Rumination-prone',
    short: 'Ruminative',
    description:
      'A habit of repetitively dwelling on negative experiences and their causes ("why did this happen to me?"). Linked to the default-mode network staying engaged and to the subgenual cingulate.',
    caveat: 'Most imaging evidence comes from people with depression, where rumination is common; it is also a normal habit in many people.',
    refs: ['hamilton2015', 'hamilton2011', 'ray2005', 'disner2011', 'brosschot2006'],
    rules: [
      {
        when: { valence: 'negative', kinds: ['thought', 'memory', 'emotion'] },
        gain: { sgacc: 1.5, pcc: 1.2, dmpfc: 1.15 },
        tauScale: { pcc: 1.8, sgacc: 1.8, dmpfc: 1.5 },
        note: 'In rumination the subgenual cingulate is more active and more tightly coupled to the default network, which tends to dominate over task-focused networks; negative self-focused thought is modelled as lasting longer.',
        refs: ['hamilton2015', 'hamilton2011'],
      },
      {
        when: [{ tags: ['criticism', 'negative'] }],
        add: [
          { r: 'pcc', p: 'spontaneousThought', a: 0.35, d: 3, hold: 2.5 },
          { r: 'sgacc', p: 'lowMood', a: 0.3, d: 3.2, hold: 2.5 },
          { r: 'hippocampus', p: 'patternCompletion', a: 0.25, d: 3.5, hold: 1.5 },
        ],
        note: 'Negative moments are mentally replayed (the timing here is illustrative). Repetitive thought like this also prolongs bodily stress responses.',
        refs: ['hamilton2015', 'brosschot2006'],
      },
      {
        when: { valence: 'negative', kinds: ['thought', 'memory'] },
        gain: { amygdala: 1.2 },
        note: 'Trait rumination went with larger amygdala increases when people dwelt on negative interpretations of a situation.',
        refs: ['ray2005'],
      },
    ],
  },
  {
    id: 'regulator',
    name: 'Skilled reappraiser',
    short: 'Reappraiser',
    description:
      'Someone who habitually and quickly reinterprets difficult situations. Reappraisal reliably recruits lateral prefrontal cortex and reduces amygdala activity.',
    caveat: 'Based on instructed-reappraisal experiments and one study of habitual reappraisal (56 women); how fast responses settle is modelled.',
    refs: ['drabant2009', 'ochsner2002', 'buhle2014', 'goldin2008'],
    rules: [
      {
        when: { valence: 'negative' },
        gain: { amygdala: 0.72, ains: 0.82 },
        tauScale: { amygdala: 0.65, ains: 0.75 },
        note: 'People who habitually reappraise show smaller amygdala and larger prefrontal and parietal responses to negative faces; instructed reappraisal also reduces amygdala (and in some studies insula) responses. Settling faster is a modelling assumption.',
        refs: ['drabant2009', 'buhle2014', 'goldin2008'],
      },
      {
        when: { kinds: ['regulate'] },
        gain: { dlpfc: 1.3, vlpfc: 1.35, dmpfc: 1.2 },
        note: 'Stronger engagement of the reappraisal network.',
        refs: ['drabant2009', 'buhle2014'],
      },
    ],
  },
]

export const PROFILE_BY_ID: Record<string, Profile> = Object.fromEntries(PROFILES.map((p) => [p.id, p]))
