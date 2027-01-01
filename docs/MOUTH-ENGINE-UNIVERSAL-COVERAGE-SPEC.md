# Mouth Engine — Universal Coverage & Expressive Range Specification

> Status: normative audit specification / implementation-gap register.  
> Target branch: `feat/hair-grammar`.  
> Scope: `src/mouth3d/` and its 2D face-mouth bridge.  
> Rule: this document describes the audit contract. A declared schema field is not evidence of a complete implementation, a visible effect, or artistic quality.

## 1. Objective and non-negotiable principles

The mouth engine must express natural anatomy, stylized anatomy, controlled exaggeration, extreme caricature, fantasy and non-human variants through composable parameters and relations—not through a finite collection of one-off mouth generators.

The engine must not become minimalist by silently:
- collapsing several anatomical dimensions into one global scalar;
- clamping an artistic range to a narrow natural range;
- replacing local variation with a uniform/global adjustment;
- dropping unsupported fields in adapters, bridges, serializers or render paths;
- accepting a field in the schema while never consuming it;
- consuming a field while producing no perceptible result;
- suppressing a requested extreme because a realism constraint was applied without regard to artistic mode.

A constraint is valid only when its purpose is explicit: anatomical plausibility, mechanical stability, style convention, topology safety, or user-authored artistic intent. Artistic intent may deliberately override naturalistic constraints while preserving declared safety/integrity invariants.

## 2. Evidence and audit vocabulary

Every statement in the eventual implementation audit must be classified:

- **SOURCE FACT** — directly observed in source code, schema, test or render.
- **DESIGN REQUIREMENT** — required by this specification, whether implemented or not.
- **HYPOTHESIS** — plausible interpretation requiring a test or render.
- **UNKNOWN** — not established by available evidence.
- **GAP** — requirement not implemented, not consumed, not propagated, or not visibly demonstrated.

For each parameter, record:
1. exact path and type;
2. default, accepted range, units and validation;
3. actual values/range produced by callers and presets;
4. transfer function, normalization, clamping and quantization;
5. every read/consumer and every downstream output;
6. parent, children, anatomical neighbors and contact surfaces;
7. directional influence and dependency conditions;
8. whether it can vary independently or is coupled;
9. visible evidence at low, middle, high and extreme values;
10. combinations tested and combinations blocked;
11. whether the limitation is intentional, technical, or unexplained.

Do not infer a parameter's full expressivity from its Zod range. The schema range is only the accepted input domain.

## 3. Expressive modes and exaggeration

Every relevant parameter and relation must be evaluated across these modes:

| Mode | Meaning | Constraint policy |
|---|---|---|
| Natural | Plausible human anatomy and motion | Anatomical and mechanical constraints active |
| Stylized | Graphic simplification or deliberate proportion shift | Preserve visual intent and structural continuity |
| Controlled exaggeration | Deliberately amplified anatomy, expression, material or motion | Permit values beyond natural ranges; preserve chosen invariants |
| Extreme exaggeration | Caricature, comedy, drama, fantasy or supernatural deformation | Allow major departures; prevent only unintended numerical/topological failure |
| Non-human | Animal, creature, hybrid or invented anatomy | Human assumptions must be replaceable, not silently imposed |

Exaggeration is not a synonym for random distortion. It must be controllable, directional, composable, reproducible and reversible. The engine must expose the difference between:
- natural limit;
- stylistic target;
- technical hard limit;
- user-selected exaggeration amount;
- actual rendered result.

A parameter may need an extended artistic domain or a mode-dependent mapping. Do not widen ranges blindly: document what the extension means and prove it in renders.

## 4. Parameter inventory: current public schema

The following inventory is transcribed from the current `src/mouth3d/schema.ts` contract inspected on `feat/hair-grammar`. It is a source-level inventory, not proof of downstream consumption. Nested paths are written explicitly to prevent them disappearing inside grouped objects.

### 4.1 Lips

| Parameter | Current contract | Variation and relations that must be audited |
|---|---|---|
| `lips.width` | 36–72 mm, default 50 | Total span; left/right distribution; face width, philtrum, commissures, cheek and jaw relation |
| `lips.upper` | 3–14 mm, default 8 | Upper vermilion height/thickness; Cupid bow, philtrum, nose base, teeth exposure |
| `lips.lower` | 4–16 mm, default 10.5 | Lower vermilion height/thickness; chin, labiomental fold, lower teeth and gravity |
| `lips.volume` | 0.6–1.5, default 1 | Global volume multiplier; must not erase regional thickness variation |
| `lips.balance` | -1–1, default 0 | Upper/lower volume balance; must be distinguishable from independent upper/lower dimensions |
| `lips.projection` | -1–1, default 0 | Forward/backward projection; profile, teeth, oral cavity, nose/chin profile |
| `lips.eversion` | -1–1, default 0 | Rolling outward/inward; vermilion exposure, wet mucosa, contact edge |
| `lips.cupid` | 0–1, default .6 | Cupid bow amplitude; philtral columns and upper vermilion contour |
| `lips.cupidWidth` | 0–1, default .5 | Bow width; must remain independently variable from amplitude |
| `lips.tubercle` | 0–1, default .45 | Central lower-lip tubercle; regional volume and highlight/shadow |
| `lips.curve` | -1–1, default .05 | Global contour curvature; distinguish frontal contour from 3D section curvature |
| `lips.asymmetry` | -1–1, default 0 | Signed left/right difference; preserve side semantics through camera mirroring |
| `lips.color` | hex, default #c4626c | Base color only; pigmentation, gradient, temperature, vascularity and material response require separate proof |
| `lips.furrows` | 0–1, default .4 | Furrow count/depth/spacing/orientation; relation to dryness, age, expression and light |
| `lips.sag` | 0–1, default 0 | Lower-lip sag; gravity, age, jaw opening and muscle tone |
| `lips.vermilion.height` | 0–1, default .5 | Visible vermilion height; independent from physical thickness |
| `lips.vermilion.border` | 0–1, default .5 | Border definition; edge softness, pigmentation and style |
| `lips.cleft.amount` | 0–1, default 0 | Cleft severity; upper lip continuity and philtral anatomy |
| `lips.cleft.offset` | -1–1, default -1 | Cleft position; side/philtral relation |
| `lips.cleft.scar` | 0–1, default .4 | Scar relief/visibility; tissue and color response |
| `lips.upperFollow` | 0–1.5, default 1 | Upper lip movement with jaw; distinguish passive follow from muscle-driven movement |
| `lips.cornerDepth` | 0–1, default .5 | Commissure depth; modiolus, cheek, orbicularis and oral seal |

Required additional audit dimensions: local thickness along the arc; upper/lower independence; vermilion-to-skin transition; wet/dry mucosal transition; philtrum and modiolus attachment; compression, stretch, fold and shear; contour continuity under extreme expressions; rotation and occlusion.

### 4.2 Jaw and muscles

| Parameter | Current contract | Variation and relations that must be audited |
|---|---|---|
| `jaw.open` | 0–1, default 0 | Rotation plus translation, opening trajectory, condyles, teeth clearance, lip separation |
| `jaw.protrude` | -0.3–1, default 0 | Mandibular translation; chin, lower teeth, joint and occlusion |
| `jaw.lateral` | -1–1, default 0 | Left/right excursion; asymmetric joint path and working/non-working sides |
| `jaw.clench` | 0–1, default 0 | Tooth contact, masseter/temporalis implication, lip and cheek compression |
| `muscles.smile`, `smileL`, `smileR` | 0–1 | Bilateral and unilateral lift; commissures, cheeks, nasolabial folds |
| `muscles.frown`, `frownL`, `frownR` | 0–1 | Depression/tension; lower lip, chin and commissures |
| `muscles.sneerL`, `sneerR` | 0–1 | Unilateral upper-lip lift; nostril/cheek/nasolabial relation |
| `muscles.upperRaise`, `upperRaiseL`, `upperRaiseR` | 0–1 | Upper lip lift and tooth exposure |
| `muscles.lowerDepress`, `lowerDepressL`, `lowerDepressR` | 0–1 | Lower lip depression and lower teeth exposure |
| `muscles.part` | 0–1 | Lip separation; distinct from jaw opening |
| `muscles.seal` | 0–1 | Lip closure; interaction with jaw, pressure and cheeks |
| `muscles.press` | 0–1 | Lip compression; thickness redistribution and folds |
| `muscles.pucker` | 0–1 | Radial contraction/protrusion; oral aperture and projection |
| `muscles.stretch` | 0–1 | Transverse stretch; commissures, vermilion and cheek |
| `muscles.mentalis` | 0–1 | Chin pad bunching and lower-lip support |
| `muscles.lowerTuck` | 0–1 | Lower-lip inversion; teeth and oral seal |
| `muscles.buccinator` | 0–1 | Cheek compression against dental arches; bolus/air pressure |

Audit must determine whether muscle fields represent independent actions, proxies, or overlapping controls. Document precedence, summation, saturation, antagonism, bilateral asymmetry and anatomical propagation. A muscle control must not be a cosmetic mouth-shape switch only.

### 4.3 Cheeks and surrounding lower face

| Parameter | Current contract | Variation and relations that must be audited |
|---|---|---|
| `cheeks.puff` | 0–1, default 0 | Inflation, pressure and asymmetry; buccinator, oral cavity and lips |
| `cheeks.hollow` | 0–1, default 0 | Hollowing; cheek fat, zygomatic region and mouth corners |
| `cheeks.fat` | 0–1, default .5 | Soft-tissue volume and age/body-style variation |
| `cheeks.nasolabial` | 0–1, default .25 | Fold strength; nose, cheek lift, age and expression |
| `cheeks.mentolabial` | 0–1, default .5 | Labiomental fold; lower lip and chin |
| `cheeks.philtrum` | 0–1, default .6 | Philtrum relief; upper lip and nose base |
| `cheeks.dimple` | 0–1, default 0 | Dimple position, depth and expression dependence |
| `cheeks.asymmetry` | -1–1, default 0 | Side-specific volume/fold difference |
| `cheeks.chin` | -1–1, default 0 | Receding to projecting chin; lower lip seal and profile |
| `cheeks.masseter` | 0–1, default .3 | Masseter volume; clench, jaw width and cheek silhouette |

### 4.4 Teeth and dental arch

| Parameter | Current contract | Variation and relations that must be audited |
|---|---|---|
| `teeth.family` | natural/square/round/triangular/shark/continuous/spaced/irregular/exaggerated | Family semantics, per-tooth overrides, transition and non-human variants |
| `teeth.color` | hex, default #efe8d8 | Base enamel color; enamel/dentin separation and lighting |
| `teeth.yellowing` | 0–1, default .12 | Spatial distribution, age/stain vs intrinsic color |
| `teeth.size` | .75–1.25, default 1 | Global scale; preserve tooth-specific proportion and arch fit |
| `teeth.diastema` | 0–4 mm, default 0 | Spacing distribution; contact, papilla and arch |
| `teeth.irregularity` | 0–1, default .08 | Position/rotation/size irregularity; deterministic seed and local constraints |
| `teeth.wear`, `teeth.stain` | 0–1 | Global wear/stain distribution and per-tooth override interaction |
| `teeth.seed` | uint32, default 1 | Determinism and reproducibility |
| `teeth.arch.form` | ARCH_FORMS enum, default ovoid | V/ovoid/square form semantics, arch width and face relation |
| `teeth.arch.width` | -1–1, default 0 | Transverse width; cheek corridor, tongue room and lip support |
| `teeth.wisdom` | boolean, default false | Third molars and posterior anatomy |
| `teeth.each[FDI].width` | -1–1 | Individual tooth width and neighbor contact |
| `teeth.each[FDI].height` | -1–1 | Crown height and gingival exposure |
| `teeth.each[FDI].thickness` | -1–1 | Vestibulo-lingual thickness |
| `teeth.each[FDI].curvature` | -1–1 | Crown curvature and specular response |
| `teeth.each[FDI].corner` | -1–1 | Corner roundness and edge silhouette |
| `teeth.each[FDI].point` | -1–1 | Cusps/pointedness |
| `teeth.each[FDI].torque` | -30–30° | Buccolingual inclination |
| `teeth.each[FDI].tip` | -30–30° | Mesiodistal angulation |
| `teeth.each[FDI].turn` | -45–45° | Axial rotation |
| `teeth.each[FDI].buccal` | -4–4 mm | Buccal/lingual displacement |
| `teeth.each[FDI].extrude` | -3–3 mm | Eruption/intrusion |
| `teeth.each[FDI].shift` | -3–3 mm | Along-arch displacement |
| `teeth.each[FDI].wear`, `chip` | 0–1 | Local wear and fracture magnitude |
| `teeth.each[FDI].chipSide` | -1 or 1 | Fracture side |
| `teeth.each[FDI].relief` | 0–1, default .3 | Occlusal/incisal relief |
| `teeth.each[FDI].missing` | boolean | Missing tooth, socket/ridge and neighbor migration |
| `teeth.each[FDI].color` | nullable hex | Per-tooth color |
| `teeth.each[FDI].translucency` | 0–1, default .35 | Enamel edge transmission |
| `teeth.each[FDI].recession` | 0–1 | Local gingival recession |
| `teeth.each[FDI].form` | enum | Normal/peg/notched/geminated/hypoplastic semantics and geometry |
| `teeth.each[FDI].chipKind` | enum | Corner/edge/V-notch fracture topology |
| `teeth.each[FDI].crack`, `stain` | 0–1 | Crack and stain visibility/material behavior |

Do not treat dental variety as a single family enum. Audit tooth class, crown morphology, spacing, malposition, missing teeth, wear, fracture, color and occlusion as independent but related dimensions. Verify roots, periodontal attachment and alveolar support if represented; otherwise record them as absent or not represented, not implied.

### 4.5 Gums

| Parameter | Current contract | Variation and relations that must be audited |
|---|---|---|
| `gums.color` | hex, default #c9707a | Regional pigmentation, vascularity, wetness and light |
| `gums.margin` | 0–1, default .5 | Gingival margin height and tooth neck coverage |
| `gums.attached` | 2–8 mm, default 4.5 | Attached gingiva width and mucogingival transition |
| `gums.papilla` | 0–1, default .7 | Interdental papilla volume |
| `gums.papillaAsym` | -1–1, default 0 | Left/right papilla asymmetry |
| `gums.scallop` | 0–1, default .55 | Gingival festoon shape |
| `gums.sulcus` | 0–1, default .5 | Gingival sulcus depth/definition |
| `gums.stipple` | 0–1, default .5 | Surface stippling/microrelief |
| `gums.recession` | 0–1, default 0 | Global recession; combine with per-tooth recession |
| `gums.irregularity` | 0–1, default .1 | Local margin irregularity |
| `gums.inflammation` | 0–1, default 0 | Swelling, redness and surface response |
| `gums.melanin` | 0–1, default 0 | Physiological pigmentation distribution |
| `gums.thickness` | 0–1, default .5 | Thin/thick biotype; roots, festoon and translucency |

### 4.6 Tongue

| Parameter | Current contract | Variation and relations that must be audited |
|---|---|---|
| `tongue.color` | hex, default #c4616c | Regional color, coating, vascularity and moisture |
| `tongue.width`, `thickness` | 0–1, default .5 | Width and thickness independence; arch, teeth and palate clearance |
| `tongue.lift` | 0–1, default .25 | Whole tongue elevation and palate contact |
| `tongue.advance` | 0–1, default .3 | Translation forward; lips, teeth and jaw |
| `tongue.out` | 0–1, default 0 | Protrusion; oral seal, lower lip and jaw |
| `tongue.curl` | -1–1, default 0 | Curvature and tip shape |
| `tongue.side` | -1–1, default 0 | Lateral deviation and asymmetry |
| `tongue.groove` | 0–1, default .5 | Median groove depth/extent |
| `tongue.point` | 0–1, default .4 | Taper/pointed tip |
| `tongue.papillae` | 0–1, default .5 | Papilla density/relief; subtype distinction must be assessed |
| `tongue.dorsum` | 0–1, default .5 | Dorsal bulge independent of tip |
| `tongue.twist` | -1–1, default 0 | Axial twist and progressive deformation |
| `tongue.tip` | -1–1, default 0 | Tip elevation/depression |
| `tongue.back` | 0–1, default 0 | Posterior dorsum elevation, velum and phoneme contact |

Audit dorsal/ventral surfaces, frenulum, sublingual anatomy, papilla subtypes, coating, dryness, lesions, bifid/fantasy tips, collision and deformation continuity. Do not claim these are supported unless code and renders demonstrate them.

### 4.7 Palate

| Parameter | Current contract | Variation and relations that must be audited |
|---|---|---|
| `palate.velum` | 0–1, default .55 | Soft palate lift, nasal/oral passage and speech |
| `palate.uvula` | 0–1, default .45 | Length/shape/motion and soft palate |
| `palate.tonsils` | 0–1, default .3 | Volume, asymmetry and oropharyngeal visibility |
| `palate.rugae` | 0–1, default .5 | Palatal folds, spacing and relief |

### 4.8 Saliva

| Parameter | Current contract | Variation and relations that must be audited |
|---|---|---|
| `saliva.state` | dry/light/wet/pooling/strings/drops/flowing | Preset semantics; must not overwrite explicit local values |
| `saliva.film` | nullable 0–1 | Global film amount; null means state-derived |
| `saliva.thickness` | 0–1, default .5 | Film thickness and optical response |
| `saliva.continuity` | 0–1, default .85 | Continuous film vs separated patches |
| `saliva.local.lips/tongue/teeth/gums/cavity` | each 0–1, default 1 | Surface-specific wetting and material interaction |
| `saliva.droplets` | nullable integer 0–40 | Count and distribution |
| `saliva.dropletSize` | .3–2.5 mm, default .9 | Size distribution and gravity |
| `saliva.strings` | nullable integer 0–8 | Filament count, anchor pairing and topology |
| `saliva.stringRadius` | .1–1.2 mm, default .45 | Filament thickness and volume |
| `saliva.breakLength` | 4–45 mm, default 24 | Stretch/break threshold and retraction |
| `saliva.opacity` | 0–1, default .35 | Transparency and lighting |
| `saliva.tint` | hex, default #e2eaf2 | Color tint and background/light dependence |
| `saliva.stringAnchor` | lips/ tongue/teeth/palate | Anchor topology and valid endpoint pairs |
| `saliva.dropletsAt[].s` | -1–1 | Position along lip arc |
| `saliva.dropletsAt[].t` | 0–2.5 | Surface/vertical placement, including chin extension |
| `saliva.dropletsAt[].size` | .3–2.5 mm | Per-droplet size |
| `saliva.glint.size`, `sharpness` | each 0–1, default .5 | Highlight footprint and edge sharpness |
| `saliva.pool`, `flow` | nullable 0–1 | Accumulation and flow intensity |
| `saliva.seed` | uint32, default 1 | Deterministic distribution and animation |

Required physical relations: wetting, adhesion, contact angle, surface tension, coalescence, gravity, viscosity, filament thinning, rupture, residual droplets, pooling, flow over skin, and persistence across frames. If a phenomenon is absent, state so.

### 4.9 Look, style and render controls

| Parameter | Current contract | Variation and relations that must be audited |
|---|---|---|
| `look.style` | painted/cel | Distinct material/lighting/line behavior |
| `look.skin` | hex, default #c99a80 | Surrounding skin base; regional skin response |
| `look.lightAzimuth` | -180–180°, default -35 | Directional light and cast/highlight changes |
| `look.lightElevation` | -60–80°, default 40 | Light height and cavity visibility |
| `look.ink` | hex, default #3f2a28 | Line color and style-dependent contrast |
| `look.gloss` | 0–1, default .55 | Surface gloss by material, not one universal gloss |
| `look.preset` | custom/frontal/lateral/top/under/backlit/dramatic | Preset-to-parameter mapping and override semantics |
| `look.bounce` | 0–1, default .35 | Tongue/inner-mouth color bounce onto teeth/lips |
| `look.enamelLight` | 0–1, default 0 | Transmitted enamel light and backlighting |

Also inventory every field from `Finish`, `Repr`, `Vis` and `Nose` imported into the root schema. Their full definitions must be expanded from `schema-style.ts` rather than treated as opaque inherited groups.

## 5. Relation graph: mandatory coverage

Every parameter must be assigned to one or more relation classes:

- **Parent → child**: a parent component establishes coordinate frame, attachment, scale or deformation inherited by a child.
- **Neighbor ↔ neighbor**: adjacent anatomy shares boundaries, spacing, contact or collision constraints.
- **Driver → response**: muscle/action/material/pose changes another component.
- **Contact**: surfaces meet, compress, slide, seal or separate.
- **Occlusion**: visibility order and hidden geometry change with pose.
- **Material/light**: one surface changes another's reflected, transmitted or shadowed appearance.
- **Temporal**: state, velocity, inertia, lag, continuity and reversibility.

Minimum graph to verify:

- Face/head → oral region → lips, cheeks, jaw, chin, nose base.
- Jaw → mandibular teeth, lower gum, lower lip, tongue support, masseter and chin.
- Upper/lower lips ↔ commissures ↔ cheek/modiolus; lips ↔ teeth ↔ gingiva ↔ oral cavity.
- Dental arch ↔ individual teeth ↔ neighboring teeth ↔ gingiva/papillae ↔ tongue clearance.
- Tongue ↔ floor of mouth ↔ teeth ↔ palate ↔ velum ↔ pharynx.
- Saliva ↔ each wetted surface, with surface-specific anchors and pose-aware gravity.
- Muscles → local tissue deformation → folds/contours/material response.
- Camera/pose/light/style → all visible components and occlusion relationships.

For each edge, specify direction, strength/function, conditions, coordinate space, side convention, priority, and what happens when two influences conflict.

## 6. Anti-minimalism and anti-suppression audit

Explicitly search for:
- fields accepted but never read;
- fields read only in one branch or one style;
- fields overwritten by defaults, presets, bridges or assembly;
- fields mapped to the same output, making them aliases in practice;
- values clamped before reaching the intended consumer;
- high values producing a plateau too early;
- independent fields collapsed into a single scalar;
- per-side fields ignored in favor of bilateral symmetry;
- local fields replaced by global averages;
- unsupported combinations silently reset;
- geometry present but hidden by occlusion, material or render order;
- 2D↔3D bridge conversions that discard data;
- animation paths that rebuild or reset a component instead of deforming it;
- validators that reject intended stylization/exaggeration without an explicit mode-aware reason.

Every finding must include source path, symbol, exact field, call chain, evidence and severity. “Not found” must be reported as not found in searched scope, not as proof that it does not exist anywhere.

## 7. Parameter traceability matrix

Create one row per schema leaf, including inherited fields and array-record leaves. Required columns:

| Column | Required content |
|---|---|
| ID | Stable parameter identifier |
| Schema path | Exact path |
| Type/range | Type, units, min/max/default |
| Semantic meaning | What it represents artistically/anatomically |
| Variation modes | Natural, stylized, controlled, extreme, non-human |
| Parent | Owning component/coordinate frame |
| Neighbors | Adjacent/contacting components |
| Inputs | Drivers and upstream dependencies |
| Consumers | Exact functions and source locations |
| Transform | Formula, clamp, interpolation, remapping |
| Outputs | Geometry, topology, color, material, shadow, line, motion |
| Visibility proof | Render/test case and observable difference |
| Coupling | Independent, coupled, conditional, mutually exclusive |
| Failure mode | Ignored, saturated, hidden, unstable, contradictory |
| Status | Proven / partial / absent / unknown |

No row may be marked “proven” without both a code trace and a visible or measurable output proof.

## 8. Combinatorial and extreme-range validation

Test each parameter at minimum, low, default, high, maximum and beyond-natural artistic settings where supported. Include intermediate values to reveal discontinuities and saturation. Test asymmetry on both sides and under mirrored camera views.

Required combination families:
1. lip morphology × jaw opening × muscle actions;
2. lip projection/eversion × dental protrusion/arch × profile camera;
3. tooth family × per-tooth form × wear/chip/missing × gingival recession;
4. gingival biotype × pigmentation × inflammation × lighting;
5. tongue width/thickness/twist/curl × arch width × jaw opening;
6. palate/velum × tongue articulation × speech/viseme;
7. saliva film/local wetness × material × gravity × head rotation;
8. unilateral expression × facial asymmetry × camera mirroring;
9. extreme exaggeration × collision/occlusion × style;
10. all above through 2D↔3D bridge and full face/head pipeline.

Include pairwise coverage, selected high-order stress cases and deliberately adversarial combinations. Record combinations that are unsupported as explicit limitations, never silently omit them.

## 9. Render evidence standard

For each phenomenon, produce:
- neutral frontal, three-quarter and profile;
- relevant yaw/pitch/roll views;
- low/default/high/exaggerated values;
- natural and stylized render modes;
- close-up and full-face context;
- isolated component and integrated face;
- stills plus temporal sequences for moving/contact phenomena.

Renders must make the tested effect observable. A parameter change that cannot be distinguished visually is not proven expressive coverage. Use deterministic seeds and record the exact input payload, camera, style, lighting and renderer version.

## 10. Invariants and conflict policy

Separate:
- **hard technical invariants**: finite coordinates, valid indices, no NaN/Infinity, valid mesh topology;
- **anatomical invariants**: optional by mode and species;
- **mechanical invariants**: attachment, collision response, contact and continuity;
- **style invariants**: intentional graphic conventions;
- **artistic overrides**: explicit permission to break natural anatomy or normal proportions.

When constraints conflict, resolve by declared priority and log the resolution. Do not silently normalize away a user-requested exaggeration. A naturalistic profile must not be used as the universal validator for fantasy, caricature or stylized modes.

## 11. Audit deliverables and order

1. Exhaustive schema leaf inventory, including imported `Finish`, `Repr`, `Vis`, `Nose`.
2. Source-level consumer trace for every leaf.
3. Parent/neighbor/contact/dependency graph.
4. Range and transfer-function analysis, including saturation and dead zones.
5. 2D/3D bridge and full-pipeline data-loss audit.
6. Geometry/topology/occlusion audit.
7. Material/chromatic/light audit.
8. Controlled-exaggeration and non-human capability audit.
9. Combinatorial matrix and invariant/conflict audit.
10. Render evidence suite.
11. Gap report with severity, evidence, exact paths and minimal next actions.

Do not begin new feature implementation until the audit distinguishes existing capability, partial capability, missing capability and unverified capability. Do not create a dedicated generator for each morphology when a reusable grammar, relation or deformation primitive can express it.

## 12. Definition of universal coverage

The mouth engine is not universal merely because it has many fields, enums, tests or mesh modules. It approaches universal coverage only when:
- every declared field has a documented semantic domain and real consumer;
- independent dimensions remain independently controllable;
- local and asymmetric variation is preserved;
- relations propagate correctly through neighboring anatomy;
- controlled exaggeration is first-class and not mistaken for an error;
- extreme combinations have explicit, tested behavior;
- materials, lighting, occlusion and animation preserve the intended effect;
- 2D and 3D paths do not silently lose expressive information;
- render evidence demonstrates the range in integrated scenes.

**Central audit question:** for every parameter, can we show exactly what it can vary, what it influences, what influences it, where its effect goes, and what the final image looks like at natural, stylized and exaggerated settings?
