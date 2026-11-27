# NeuroTrace

An evidence-informed 3D model of how everyday experiences — conversations, reading, memories, emotions — engage the human brain.

An **event log** (left) plays through a scenario: what the person hears, sees, reads, thinks, remembers and feels. A realistic **3D brain** (centre) shows the regions involved as each moment unfolds, and a **person selector** shows how different people (e.g. highly sensitive, high trait anxiety, rumination-prone) respond to the same situation, side by side.

## Processes, not labels

Experiences like *anger* or *remembering* are not located in one place: they are names for patterns of distinct processes running in parallel ([Lindquist et al. 2012](https://doi.org/10.1017/S0140525X11000446); [Barrett 2017](https://doi.org/10.1093/scan/nsw154)). So every activation in the model states **what that region is doing in that moment**:

> **A flash of anger at the driver**
> Amygdala — *flags emotional relevance* · Locus coeruleus — *releases noradrenaline, raising alertness* · Hypothalamus — *raises heart rate & stress hormones* · Anterior insula — *turns body signals into a feeling* · dACC — *signals alarm & need for control* · Lateral OFC — *registers the violated expectation*

Labels on the 3D brain and the event cards always show these component processes, never the umbrella label of the event.

## Features

- Real neuroanatomy: FreeSurfer `fsaverage` pial cortex (~41k vertices / hemisphere) with sulcal-depth shading, plus amygdala, hippocampus, thalamus, striatum, hypothalamus, cerebellum and brainstem from the template's segmentation.
- 47 functional regions, each with role, location, evidence rating (strong / moderate / debated), caveats and verified references (DOIs).
- fMRI-style heat colouring, or colouring by process type; see-through mode for deep structures; left/right inner (medial) views; glow-through for activity on hidden surfaces.
- Four scripted scenarios with profile-specific variants (different thoughts, extra rumination loops, slower recovery…).
- Five person profiles grounded in group-level findings, with a side-by-side compare mode.
- Works on phones (stacked layout, touch orbit/pinch) and desktops (three-column layout).
- Deep links: `?s=nearmiss&t=16&p=anxious&c=typical&hemi=L&glass=1&mode=process`.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # content, engine and anatomy checks
npm run build      # type-check + production build to dist/
```

## Deploy (Vercel)

Import the repository in Vercel — the Vite preset is detected (`vercel.json` pins `npm run build` → `dist`). No environment variables or server functions are needed; it is a static site. Brain geometry ships as a 1.2 MB gzipped binary in `public/data/`, decompressed in the browser with the native `DecompressionStream`.

## How it works

```
src/
  data/            content model (pure data)
    regions.ts       functional regions: anatomy, role, evidence, refs
    processes.ts     vocabulary of component processes
    eventKinds.ts    per-kind and per-emotion activation templates
    scenarios.ts     scripted timelines with profile variants
    profiles.ts      individual-difference rules (gain, duration, extra activity)
    references.ts    bibliography (verified against Crossref + PubMed)
  engine/
    simulate.ts      pure (scenario, profile, t) → region levels + processes
    brainData.ts     decoder for the compact geometry format
    regionFields.ts  maps regions onto cortex vertices (atlas parcels × Gaussian peaks)
  three/             three.js / React Three Fiber renderer, shaders, labels
  ui/                React UI (event log, playback, panels, sheets)
scripts/
  build_brain_data.py  regenerates public/data/ from FreeSurfer fsaverage
tests/               vitest: content integrity, engine behaviour, anatomy placement
```

**Engine.** Each event expands into contributions — *(region, process, amplitude, onset, hold, decay)* — from its kind's template, its emotion pattern, its tags, and event-specific additions. Profile rules then scale gains, lengthen/shorten responses, or add activity. At time *t*, contributions follow an attack–hold–decay envelope; positive ones combine as a soft union, negative ones suppress ongoing activity (e.g. reappraisal dampening the amygdala, the default-mode network quietening during focused reading). Because it is a pure function of time, scrubbing and comparing are trivial.

**Rendering.** Region weights are baked into four (region, weight) slots per vertex; each frame only ~64 uniforms change, so the cortex shader combines live levels on the GPU. Deep structures are separate meshes with glow sprites that show through the cortex.

**Anatomy checks.** `tests/anatomy.test.ts` decodes the shipped geometry and verifies that every literature peak coordinate lands within 12 mm of its region on the template.

### Adding content

- **A moment:** add an event to a scenario in `src/data/scenarios.ts` — pick a `kind`, write the `text`, optionally an `emotion`, `tags`, a `why`, and `add` extra activations (each with a process `p`).
- **A different person's version:** use `variants: { anxious: { text: '…' } }`, or `only: ['ruminative']` for moments that happen only for some profiles.
- **A region:** add it to `regions.ts` (atlas parcels + peak coordinate), give it a default process in `processes.ts`, and run `npm test` to check placement.
- **A profile:** add rules to `profiles.ts` with a note and references.

## Scientific scope and limits

This is a **model, not a measurement**. Activation strengths are relative and illustrative, derived from meta-analyses and landmark studies of group averages. Time is stretched so the processing cascade is visible (real cortical latencies are tens to hundreds of ms; the fMRI signal behind most findings peaks 4–6 s later). Regions participate in many processes, so seeing one light up does not imply a particular mental state ([Poldrack 2006](https://doi.org/10.1016/j.tics.2005.12.004)). Profiles describe tendencies across study samples and are not diagnostic. See *Method & limits* in the app for details and the full bibliography.

## Data sources & licences

- **Brain geometry:** derived from FreeSurfer's `fsaverage` template subject (surfaces, Desikan-Killiany atlas, Yeo 2011 networks, Brodmann-area labels, `aseg` segmentation), obtained via MNE-Python's `fetch_fsaverage`. FreeSurfer is distributed under the [FreeSurfer Software License](https://surfer.nmr.mgh.harvard.edu/fswiki/FreeSurferSoftwareLicense); please review its terms for your use. Citations: Fischl et al. 1999; Fischl et al. 2002; Desikan et al. 2006.
- **To regenerate:** `pip install mne nibabel scipy scikit-image trimesh fast-simplification`, fetch fsaverage with `mne.datasets.fetch_fsaverage()`, then `python scripts/build_brain_data.py <path-to>/fsaverage public/data`.
- **References:** every citation was checked against Crossref and PubMed; the verification record is in `scripts/refs_verified.json`.
- **Icons:** [Lucide](https://lucide.dev) (ISC).
