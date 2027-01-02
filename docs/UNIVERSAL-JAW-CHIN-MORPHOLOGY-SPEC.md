# Universal Jaw and Chin Morphology Specification

**Status:** normative design specification / audit baseline  
**Scope:** universal morphology, including biological, fictional, caricatural, hybrid and artificial organisms  
**Target branch:** `feat/hair-grammar`  
**Implementation status:** specification only; this document does not assert that the current engine implements these capabilities.

---

## 0. Purpose and non-negotiable principles

The engine must be able to construct, represent, render, transform and animate jaw-like, mouth-supporting and lower craniofacial structures across known and invented morphologies.

This is **not** a human jaw engine with animal presets. Nor is it a finite catalogue of species, silhouettes or named chin types.

The target is an open morphogenetic system:

1. Reusable geometric and relational primitives.
2. Multiple structural organizations rather than one mandatory anatomy.
3. Optional anatomical or functional interpretations attached to structures.
4. Composable grammars that can be extended without adding a dedicated generator for every species or design.
5. Explicit constraints where justified, but no hidden human assumptions in the universal layer.
6. Consistent geometry, materials, views, deformation and animation.
7. Unknown or novel morphologies must be representable through composition of primitives and relations, even when no named preset exists.

A morphology family list is a coverage aid, never a closed whitelist.

### 0.1 Terminology

- **Jaw-like apparatus:** a structure or assembly that bounds, opens, closes, captures, processes, filters, manipulates or otherwise participates in an oral/feeding interface. It need not be homologous to a vertebrate jaw.
- **Chin:** a specifically defined anatomical region in some organisms, especially humans and certain other mammals. It is not a universal mandatory component.
- **Lower craniofacial structure:** a spatially lower head/face region, whether or not it contains a jaw or chin.
- **Morphogenetic grammar:** rules for constructing and varying structures, not a list of finished meshes.
- **Structural organization:** the actual topology and attachment arrangement of components.
- **Style transform:** a representation-level or design-level transformation that changes visual language without silently replacing structural identity.
- **Caricatural transform:** deliberate non-proportional exaggeration, compression, displacement, simplification or selective distortion.
- **Phenotype/specimen configuration:** a concrete instance assembled from reusable structures, parameters and relations.

Do not use “jaw”, “mandible” and “chin” as synonyms in universal schemas.

---

## 1. Universal architecture

The system should separate concerns while preserving explicit contracts between them.

### 1.1 Layers

| Layer | Responsibility | Must not assume |
|---|---|---|
| Morphogenetic primitives | Curves, surfaces, volumes, shells, fields, joints, cavities, attachments, constraints | Human anatomy or a fixed species |
| Structural topology | Components, connectivity, nesting, articulation, attachment and boundary relations | That every organism has bones, two jaws or bilateral symmetry |
| Material/physical organization | Rigid, flexible, elastic, layered, fibrous, fluid, cellular, composite or artificial behavior | That every structure is skin over bone |
| Functional organization | Capture, bite, chew, filter, suck, scrape, communicate, protect, display, etc. | That every mouth has the same function |
| Morphology grammars | Human, animal, insectoid, avian, aquatic, humanoid, fictional, artificial and hybrid organizations | A closed taxonomy |
| Style and design transforms | Realism, anime, cartoon, caricature, graphic simplification, abstraction | That style is equivalent to anatomy |
| Representation | 2D projection, 2.5D, 3D geometry, linework, shading and compositing | That 2D detail can fake all 3D behavior |
| Motion | Articulation, deformation, contact, collision, dynamics and temporal continuity | That a static render is sufficient proof |

These layers may share data structures and algorithms. They must not be collapsed into one large species-specific parameter object.

### 1.2 Universal structural primitives

At minimum, the underlying system must be able to compose:

- Point, landmark, axis, plane, frame and coordinate field.
- Curve, spline, contour, ridge, groove and centerline.
- Surface patch, membrane, sheet, shell and layered surface.
- Solid volume, volume field, implicit surface and swept volume.
- Rigid body, deformable body, articulated segment and constrained body.
- Hinge, pivot, slider, ball joint, multi-axis joint, compliant joint and custom kinematic relation.
- Attachment, insertion, origin, contact, overlap, adjacency, containment and separation.
- Cavity, channel, opening, aperture, pocket, chamber and passage.
- Edge, seam, boundary, rim, lip and transition.
- Repeated structures, branching structures, segmented structures and nested assemblies.
- Spatial and temporal fields for deformation, tension, pressure, growth and motion.

A primitive must have a real consumer in geometry, rendering or motion. Decorative schema fields are not acceptable.

### 1.3 Topology before presets

A configuration must be able to describe:
- one or more structural elements;
- unilateral, bilateral, radial, segmented, branching or irregular organization;
- fused, separated, overlapping, nested or articulated elements;
- symmetric or asymmetric attachment;
- continuous or discontinuous surfaces;
- absent, vestigial, duplicated or additional components;
- components that change topology between life stages or animation states, when explicitly supported.

The topology must not be inferred solely from a style label or species name.

---

## 2. Morphology coverage domains

The following families are required audit domains. They are representative, not exhaustive.

### 2.1 Human morphology

Cover the full variation of the human mandible, chin and adjacent soft tissue:

**Mandibular body**
- Length, height, thickness, curvature, torsion and local cross-section.
- Body taper, robustness, gracility and regional variation.
- Alveolar relationship and dental-arch support.
- Symmetry and independent left/right variation.

**Ramus and posterior structures**
- Ramus height, width, thickness, inclination and curvature.
- Gonial angle, gonial flare, eversion/inversion and local prominence.
- Mandibular notch, coronoid process, condylar process and neck.
- Condylar head shape, orientation and articulation relationship.
- Variation in posterior-to-anterior width and depth.

**Symphysis and chin**
- Symphyseal height, width, depth, inclination and curvature.
- Pogonion projection and vertical placement.
- Mental eminence, mental tubercles and fossae.
- Chin breadth, taper, roundness, squareness, flatness and pointedness.
- Cleft, dimple, median groove, ridges and local depressions.
- Mentolabial sulcus and transition to lower lip.
- Soft-tissue pad, fullness, thinness and contour.
- Receding, neutral and projecting profiles; short/long and high/low configurations.
- Independent bone and soft-tissue profiles.

**Adjacent soft tissue**
- Mentalis and relevant perioral muscle relationships.
- Fat distribution, thickness, compartments and mobility.
- Skin thickness, elasticity, texture, laxity and attachment.
- Submental region, double-chin configurations, folds and platysmal relationships.
- Pre-jowl sulcus, jowls, sagging and age-related changes.
- Interactions with lower lip, mouth opening, cheeks, neck and dental occlusion.

Human-specific anatomical terms belong in a human grammar or semantic mapping, not in mandatory universal primitives.

### 2.2 Other vertebrates

Cover differences in skull and feeding organization rather than translating every structure into human equivalents.

- Mammals: varied jaw proportions, tooth-bearing regions, joint placement, snout integration, specialized feeding apparatus and soft-tissue envelopes.
- Reptiles: elongated or compact jaw assemblies, variable articulation, tooth attachment patterns, scales, keratinous coverings and specialized openings.
- Birds: beak-based upper/lower structures, keratinous sheaths, hinge relationships, rhamphothecal variation and absence of a mammalian chin.
- Fish: diverse jaw suspensions, protrusible assemblies, multiple jaw elements, oral cavities and feeding specializations.
- Amphibians: varied jaw, oral disc, tooth and soft-tissue configurations.
- Other vertebrates: permit unusual, reduced, fused, duplicated or highly specialized organizations.

Do not force one universal “mandible bone” object to stand for all these structures.

### 2.3 Invertebrates and non-vertebrate organisms

Support, where relevant:
- paired or unpaired mandibles;
- maxillae, palps and other mouthparts;
- beaks, radulae, proboscises, stylets, siphons and filtering structures;
- exoskeletal plates, flexible membranes and segmented appendages;
- articulated, sliding, telescoping, folding or retracting parts;
- radial, bilateral, asymmetric and non-bilateral organization;
- soft-bodied and hydrostatic structures without a rigid jaw skeleton.

The engine must model functional and topological relationships without pretending these structures are homologous to vertebrate anatomy.

### 2.4 Humanoids and hybrids

Support:
- human-like but non-human skull and jaw organization;
- altered number, position and orientation of jaws;
- extended, shortened, split, hinged, layered or segmented lower structures;
- mixed anatomical systems (e.g. bone + chitin, tissue + mineral plates);
- species-specific proportions and articulation;
- hybrid structures that combine grammars without forcing a single parent species.

A hybrid is a composition with explicit interfaces and constraints, not merely a blend of two presets.

### 2.5 Fantasy, extraterrestrial and novel organisms

Must allow structures with no known biological equivalent:
- multiple oral openings or jaw assemblies;
- radial, vertical, lateral, internal or distributed feeding interfaces;
- retractable, telescoping, unfolding, rotating or branching components;
- non-bilateral and non-human symmetry;
- multiple hinge axes or non-hinge articulation;
- fluid, membranous, mineral, crystalline, metallic, organic or composite structures;
- distributed structures without a single central jaw;
- structures whose function is not feeding.

Do not require a creature to be classified as a known animal before it can be generated.

### 2.6 Artificial, robotic and cyborg structures

Support:
- mechanical jaws, grippers, clamps and manipulators;
- gears, pistons, linkages, rails, hinges and compliant mechanisms;
- shells, panels, actuators, cables and synthetic membranes;
- organic/mechanical interfaces and partial replacement;
- hard-surface articulation and material-specific deformation;
- non-biological opening/closing systems.

### 2.7 Caricature, cartoon and graphic deformation

Caricature is not merely a rendering style. It is a controlled morphometric transform.

Support:
- independent exaggeration of width, height, depth, projection and angle;
- selective expansion or compression of regions;
- landmark displacement and non-uniform scaling;
- silhouette exaggeration and controlled contour simplification;
- asymmetry, skew, eccentricity and intentional imbalance;
- fusion, omission or abstraction of secondary features;
- extreme proportions while preserving selected identity or recognition constraints;
- stylized impossible configurations, clearly marked as design transforms rather than anatomical facts.

The system must permit controlled violations of biological constraints without corrupting the underlying base morphology.

---

## 3. Parameter model and consumer contract

### 3.1 Parameter classes

Every parameter must be classified as one of:

1. **Topological:** existence, count, connectivity, fusion, segmentation and adjacency.
2. **Geometric:** dimensions, position, orientation, curvature, thickness and volume.
3. **Relational:** attachment, alignment, distance, containment, contact and dependency.
4. **Material:** rigidity, elasticity, density, roughness, translucency, layering and other supported properties.
5. **Functional:** movement range, force direction, contact role, opening behavior and functional constraints.
6. **Expressive/design:** exaggeration, simplification, stylization and identity-preserving distortion.
7. **Temporal:** velocity, acceleration, phase, delay, damping, deformation response and state transitions.

### 3.2 Required parameter record

Each declared parameter must document:

- stable identifier and semantic meaning;
- type, unit, coordinate frame and default;
- supported range and whether the range is bounded, conditional or open;
- anatomical/structural applicability;
- dependencies and conditional activation;
- parent, neighbor and attachment relationships;
- all code consumers;
- whether it affects topology, geometry, shading, motion or only metadata;
- interactions, compensation rules and incompatibilities;
- visible effect and expected direction;
- tests and render artefacts proving the effect;
- known limitations and unverified assumptions.

A parameter that has no actual consumer must be marked unsupported or removed from the active contract. A parameter that affects only a shadow must not be described as changing volume.

### 3.3 Independence and coupling

The system must distinguish:
- independent degrees of freedom;
- coupled parameters;
- derived parameters;
- constraints;
- style-controlled transforms;
- parameters that are only meaningful for a given topology.

Do not silently clamp a parameter into a narrow range. If a combination is constrained, expose the reason and the resulting value or compensation.

### 3.4 No finite morphology enum as the generative core

Enums may identify semantic categories or convenient presets, but must not be the only way to construct a form.

The generative core must support continuous parameters, structural composition and user-defined grammar extensions.

---

## 4. Relations and constraints

Relations are first-class data, not incidental code scattered across renderers.

### 4.1 Spatial relations

- Parent/child, attachment, insertion and origin.
- Above/below, anterior/posterior, medial/lateral and local-frame equivalents.
- Distance, alignment, orientation, containment and overlap.
- Surface continuity, tangent continuity, curvature transition and seam behavior.
- Occlusion, collision, clearance and contact.
- Shared boundaries, gaps and openings.

These labels must be interpreted relative to an explicitly defined coordinate frame. Do not assume a universal anatomical front/back axis for every organism.

### 4.2 Mechanical and functional relations

- Joint constraints and degrees of freedom.
- Contact surfaces and contact limits.
- Coupled movement and independent movement.
- Force/torque transfer where supported.
- Soft-tissue attachment and sliding.
- Collision response and penetration prevention.
- Functional relationships between feeding structures and adjacent components.

### 4.3 Biological and non-biological constraints

Constraints must be scoped:
- biological plausibility constraints;
- species/grammar-specific constraints;
- mechanical constraints;
- material constraints;
- visual continuity constraints;
- stylistic constraints;
- intentionally relaxed or violated constraints.

A constraint must never be globally applied merely because it is true for humans.

### 4.4 Contradiction handling

For conflicting settings, the engine must:
1. identify the conflict;
2. identify the source and scope of each constraint;
3. resolve it deterministically where a valid resolution exists;
4. report any automatic compensation;
5. expose unresolved conflicts instead of silently producing arbitrary geometry.

---

## 5. Geometry, topology and cross-view coherence

### 5.1 Geometry

The system must support appropriate combinations of:
- explicit meshes;
- implicit/field-based volumes;
- curves and swept profiles;
- layered surfaces and shells;
- deformable and articulated assemblies;
- hybrid representations.

Do not force every morphology into a single mesh strategy.

### 5.2 Cross-view requirements

A single structural state must produce coherent:
- front;
- side/profile;
- three-quarter;
- top/bottom where meaningful;
- arbitrary 3D rotations;
- perspective and orthographic projections.

A feature must not exist only as a front-view line or shading trick if it is specified as actual volume.

### 5.3 Rotation

Rotation tests must distinguish:
- rigid rotation of a component;
- articulated rotation at a joint;
- deformation during rotation;
- camera rotation around a static object;
- 2D projection of a 3D structure.

The engine must not simulate 3D rotation by redrawing a 2D symbol and adding thick outlines or a pasted shell. Silhouette, occlusion, surface orientation, material response and depth must change coherently.

### 5.4 Topology changes

Where supported, topology changes such as unfolding, splitting, opening, retracting or extending must be explicit state transitions. They must not be approximated by uncontrolled mesh stretching.

---

## 6. Materials, surfaces and rendering

The same morphology may use different materials and visual languages.

Required material dimensions where applicable:
- base color and spatial color fields;
- roughness, gloss and specular response;
- opacity and translucency;
- thickness and subsurface response;
- texture scale, direction and frequency;
- pores, scales, plates, ridges, fibers, grooves and surface markings;
- wear, damage, dirt, moisture and other state-dependent appearance;
- layered material boundaries and transitions.

Rendering must account for:
- actual surface orientation and curvature;
- cast and contact shadows;
- self-shadowing and occlusion;
- depth and volume;
- line hierarchy and contour visibility;
- style-dependent simplification without loss of underlying structural state.

A material parameter must be traced to an actual renderer consumer and visible proof. A color overlay is not evidence of a material or volume change.

---

## 7. Motion and animation readiness

The system must support more than static open/closed poses.

Audit and design for:
- joint motion and multi-axis articulation;
- rigid-body movement;
- soft-tissue deformation;
- skin/membrane sliding and attachment;
- compression, stretching, bending, twisting and volume preservation;
- contact, collision and penetration handling;
- delayed and secondary motion;
- asymmetrical movement;
- state transitions and temporal continuity;
- expression and functional motion;
- topology-changing movement where applicable.

Motion parameters must be evaluated across time, not only at endpoints. Tests should measure continuity, drift, intersection, volume change and attachment stability.

---

## 8. Style is orthogonal to morphology

The same structural organization must be representable in multiple styles:
- realistic;
- semi-realistic;
- anime/manga;
- cartoon;
- caricature;
- graphic/flat;
- painterly;
- sculptural;
- abstract;
- hybrid.

Style may simplify, exaggerate or omit visible details, but the system must preserve the underlying structural state unless an explicit style transform changes it.

A cartoon animal is still an animal morphology with a cartoon representation. A caricatured human is still based on a human morphology plus deliberate deformation. A fantasy creature may have an invented morphology independently of its rendering style.

---

## 9. Audit methodology for the existing repository

This document is a target specification, not evidence of current implementation. The repository must be audited against it before new features are added.

### 9.1 Required audit order

1. **Repository inventory:** identify schemas, parameter types, geometry, topology, relation systems, renderers, motion systems, tests and artefacts.
2. **Morphology inventory:** identify which structural families are genuinely supported versus merely named in docs.
3. **Atomic parameter inventory:** record every parameter, default, range, conditional and derived value.
4. **Consumer tracing:** trace each parameter through all consumers to geometry, material, render or motion.
5. **Relation tracing:** trace parents, neighbors, attachments, constraints and cross-component effects.
6. **Representation tracing:** compare 2D, 2.5D, 3D, profile, arbitrary rotation and animation paths.
7. **Combination audit:** test independent combinations, coupled combinations, edge cases and conflicts.
8. **Visual proof:** render controlled parameter sweeps and multi-view turntables.
9. **Regression proof:** run relevant tests, type checks and scripts; record exact commands and outcomes.
10. **Gap report:** classify complete, partial, absent, decorative, constrained, contradictory and unverified capabilities.

### 9.2 Evidence standard

Every implementation claim must point to:
- exact source path and symbol;
- parameter definition;
- consumer path(s);
- test path(s);
- render/artefact path(s), where visual;
- exact validation command and observed result.

Do not treat a documentation statement, enum value, schema field or passing unit test as proof of visible morphological capability by itself.

### 9.3 Parameter sweep requirements

For every continuous parameter:
- test minimum, default, maximum and representative intermediate values;
- isolate the parameter from other changing variables;
- record pixel/geometry deltas;
- inspect whether the change has the intended direction;
- test in relevant views and styles;
- test combinations with parent and neighboring components;
- identify dead zones, saturation, clipping and hidden clamping.

For conditional parameters, test both activation and deactivation conditions. For topology parameters, test each topology and transition.

### 9.4 Coverage matrix

Use a matrix with at least these columns:

| Field | Meaning |
|---|---|
| Morphology family | Human, animal subgroup, insectoid, fictional, artificial, etc. |
| Structural organization | Actual component topology |
| Feature/phenomenon | Concrete morphological capability |
| Parameter(s) | Atomic controls involved |
| Source definition | Exact code path and symbol |
| Consumer(s) | Geometry/material/render/motion paths |
| Relations | Parent, neighbor, attachment and constraints |
| Views | Front/profile/three-quarter/arbitrary rotation |
| Styles | Styles in which it is tested |
| Motion | Static, articulated, deformable, temporal |
| Proof | Tests and render artefacts |
| Status | Complete/partial/absent/decorative/constrained/unverified |
| Gap | Exact missing behavior |

Do not mark an entire family “supported” because one sample silhouette can be rendered.

---

## 10. Minimum validation suite

The future validation suite must include:

### 10.1 Structural diversity
- bilateral, unilateral, radial, segmented, branching and irregular topologies;
- single, paired, multiple and absent jaw-like structures;
- rigid, flexible, soft, layered and composite constructions;
- structures with and without a chin-like region.

### 10.2 Morphological diversity
- continuous parameter sweeps;
- extreme proportions;
- asymmetry;
- hybrid compositions;
- rare and deliberately unfamiliar configurations;
- caricatural distortions;
- user-defined grammar not present in the preset catalogue.

### 10.3 View and rotation
- front, profile, three-quarter and arbitrary rotations;
- orthographic and perspective;
- silhouette continuity;
- occlusion ordering;
- surface and material response;
- no pasted-shell or line-thickening fake-volume artifacts.

### 10.4 Relations and interactions
- attachment integrity;
- collision and clearance;
- contact behavior;
- parent/neighbor deformation;
- mouth opening and closure where relevant;
- compatibility and conflict reporting.

### 10.5 Animation
- stable attachments;
- no unintended penetration;
- controlled deformation;
- temporal continuity;
- reproducible deterministic test cases;
- meaningful intermediate frames, not only start/end screenshots.

### 10.6 Regression
- fixed seeds;
- repeatable scripts;
- machine-readable measurements;
- image artefacts with documented camera, lighting, style and parameters;
- explicit tolerances and failure conditions.

---

## 11. Open-world extensibility

A genuinely universal engine must accept a new morphology grammar without requiring changes to the universal core for every new species or creature.

A new grammar should be able to declare:
- its component topology;
- structural roles;
- local coordinate frames;
- relations and constraints;
- geometry construction strategy;
- material assignments;
- articulation and deformation behavior;
- semantic labels and optional functional interpretations;
- validation fixtures.

The core should provide reusable primitives and execution contracts. Grammar extensions provide composition rules.

Unknown morphologies must remain possible through direct composition of primitives even before a dedicated semantic grammar exists.

---

## 12. Explicit non-goals and anti-patterns

The following do not satisfy this specification:

- A finite list of human chin presets relabeled as universal.
- A human mandible with animal ears, teeth or skin applied.
- A single “jaw” schema that assumes two symmetric bones and one hinge.
- Species-specific generators that duplicate the same geometry and relation logic.
- A style enum used as a substitute for morphology.
- A 2D drawing with thicker lines presented as 3D rotation.
- A shading change presented as a volume change.
- Parameters that exist in types but have no effective consumer.
- Parameter tests that change several variables simultaneously while claiming to isolate one.
- Silent clamping or undocumented coupling.
- A render that works in one view but breaks in profile or rotation.
- Static endpoint tests presented as animation readiness.
- Claims of universal coverage based only on a few successful examples.

---

## 13. Deliverables required before implementation

The audit phase must produce:

1. Repository inventory with exact paths.
2. Universal primitive and structural-topology inventory.
3. Morphology-family coverage matrix.
4. Complete parameter/consumer ledger.
5. Relation and constraint graph.
6. Cross-view and representation audit.
7. Material/render audit.
8. Motion-readiness audit.
9. Controlled render suite and measured results.
10. Gap report ranked by architectural impact.
11. Proposed implementation sequence with dependencies and acceptance criteria.

No new morphology feature should be implemented merely to make the coverage table look fuller. First establish what the current engine really supports, what it only describes, and what architectural primitives are missing.

---

## 14. Acceptance criteria for the universal claim

The engine may claim **broad universal morphogenetic capability** only when:

- novel structures can be composed without a new hard-coded generator per creature;
- multiple incompatible anatomical organizations are supported without human assumptions leaking into the core;
- parameters have verified consumers and meaningful ranges;
- relations and constraints are explicit, inspectable and scoped;
- 2D/2.5D/3D representations remain coherent;
- arbitrary rotations reveal actual geometry rather than redraw tricks;
- material and lighting respond to the underlying structure;
- animation preserves attachments and produces controlled deformation;
- caricature and stylistic transformations are independent of base morphology;
- tests cover both representative families and previously unseen compositions;
- limitations are documented rather than hidden.

“Universal” is an architectural direction and a falsifiable coverage claim, not a label granted because the engine can render many presets.

---

## 15. Immediate next step

Perform a **read-only audit** of the existing jaw/chin implementation against this specification.

Do not:
- add parameters;
- add species presets;
- rewrite geometry;
- create new generators;
- change render behavior;
- claim support from documentation alone.

First map the current implementation to the coverage matrix, trace every existing parameter to its consumers, and identify where the present architecture assumes human anatomy. The resulting gap report must distinguish:
- reusable universal capability already present;
- human-specific capability;
- style-only approximation;
- unimplemented capability;
- architectural blocker;
- unknown requiring a render or code experiment.

Only after that evidence is complete should implementation architecture be proposed.
