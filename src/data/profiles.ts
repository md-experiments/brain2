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
      'High "sensory processing sensitivity" (SPS): a temperament trait in which people notice subtle details, process information deeply and respond strongly to others\' emotions. Around a fifth to a third of people score high.',
    caveat: 'Based on a small number of fMRI studies with modest sample sizes. SPS is a normal temperament variant, not a disorder.',
    refs: ['aron1997', 'acevedo2014', 'jagiellowicz2011', 'acevedo2018'],
    rules: [
      {
        when: [{ kinds: ['face', 'mentalize', 'emotion'] }, { tags: ['social'] }],
        gain: { ains: 1.4, vlpfc: 1.3, sma: 1.2, tpj: 1.15, dmpfc: 1.15, psts: 1.15 },
        note: "Stronger insula, inferior frontal and premotor responses to others' emotional expressions — regions linked to awareness, empathy and preparing to act.",
        refs: ['acevedo2014'],
      },
      {
        when: [{ tags: ['sensory-detail'] }, { kinds: ['see', 'sound'] }],
        gain: { v2: 1.2, loc: 1.3, ips: 1.25, precuneus: 1.2, belt: 1.15 },
        note: 'Greater activation of visual association and attention areas when noticing subtle changes in scenes.',
        refs: ['jagiellowicz2011'],
      },
    ],
  },
  {
    id: 'anxious',
    name: 'High trait anxiety',
    short: 'Anxious',
    description:
      'A stable tendency to experience worry and to perceive situations as threatening. Associated with stronger and longer-lasting threat responses and weaker prefrontal control of attention.',
    caveat: 'Findings come from both anxiety-prone healthy volunteers and clinical anxiety disorders; effect sizes vary across studies.',
    refs: ['etkin2007', 'stein2007', 'bishop2007', 'bishop2009'],
    rules: [
      {
        when: [{ valence: 'negative' }, { tags: ['threat', 'uncertainty', 'criticism'] }],
        gain: { amygdala: 1.55, ains: 1.4, dacc: 1.2, hypothalamus: 1.3, lc: 1.3 },
        tauScale: { amygdala: 1.8, ains: 1.5, hypothalamus: 1.6 },
        note: 'Hyper-reactivity of the amygdala and insula to negative or threatening input, and slower return to baseline.',
        refs: ['etkin2007', 'stein2007'],
      },
      {
        when: { kinds: ['regulate', 'attention', 'decide'] },
        gain: { dlpfc: 0.72, vlpfc: 0.8 },
        note: 'Reduced recruitment of lateral prefrontal cortex when attention must be controlled — making it harder to disengage from threat.',
        refs: ['bishop2009', 'bishop2007'],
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
    refs: ['hamilton2011', 'hamilton2015', 'disner2011'],
    rules: [
      {
        when: { valence: 'negative', kinds: ['thought', 'memory', 'emotion'] },
        gain: { sgacc: 1.5, pcc: 1.3, dmpfc: 1.2 },
        tauScale: { pcc: 1.8, sgacc: 1.8, dmpfc: 1.5 },
        note: 'Self-focused negative thought keeps the default network and subgenual cingulate active for longer.',
        refs: ['hamilton2011', 'hamilton2015'],
      },
      {
        when: [{ tags: ['criticism', 'negative'] }],
        add: [
          { r: 'pcc', p: 'spontaneousThought', a: 0.35, d: 3, hold: 2.5 },
          { r: 'sgacc', p: 'lowMood', a: 0.3, d: 3.2, hold: 2.5 },
          { r: 'hippocampus', p: 'patternCompletion', a: 0.25, d: 3.5, hold: 1.5 },
        ],
        note: 'Negative moments are mentally replayed a few seconds later.',
        refs: ['hamilton2015'],
      },
      {
        when: { kinds: ['regulate'] },
        gain: { dlpfc: 0.85, vlpfc: 0.85 },
        note: 'Reappraisal is engaged less effectively.',
        refs: ['disner2011'],
      },
    ],
  },
  {
    id: 'regulator',
    name: 'Skilled reappraiser',
    short: 'Reappraiser',
    description:
      'Someone who habitually and quickly reinterprets difficult situations. Reappraisal reliably recruits lateral prefrontal cortex and reduces amygdala activity.',
    caveat: 'Modelled on the effects of instructed reappraisal in experiments, applied here as a habitual tendency.',
    refs: ['ochsner2002', 'buhle2014', 'goldin2008'],
    rules: [
      {
        when: { valence: 'negative' },
        gain: { amygdala: 0.72, ains: 0.82, hypothalamus: 0.8, lc: 0.85 },
        tauScale: { amygdala: 0.65, ains: 0.75, hypothalamus: 0.7 },
        note: 'Negative events are reframed early, so threat and arousal responses are smaller and settle faster.',
        refs: ['buhle2014', 'goldin2008'],
      },
      {
        when: { kinds: ['regulate'] },
        gain: { dlpfc: 1.3, vlpfc: 1.35, dmpfc: 1.2 },
        note: 'Stronger engagement of the reappraisal network.',
        refs: ['ochsner2002', 'buhle2014'],
      },
    ],
  },
]

export const PROFILE_BY_ID: Record<string, Profile> = Object.fromEntries(PROFILES.map((p) => [p.id, p]))
