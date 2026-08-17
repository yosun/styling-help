# Stylr 2026: Implementation Notes & Archaeology Trace

## 1. Evidence Classification Log

Every design and implementation decision in Stylr is classified using the project's evidence schema:

| Feature / Primitive | Classification | Evidence Source & Rationale |
|---|---|---|
| **Multi-Item Look Composition** | **[OBSERVED]** | Derived directly from 2018 `lookdump.php` and Devpost caption: *"Users can browse different styles, mix and create their own look sets from a selection of products."* |
| **Zenni Optical Eyewear Assets** | **[OBSERVED]** | 1,239 authentic Zenni PNG assets extracted from `legacy-site/shopface/testimages/` (e.g. `eyewear_zenni4412623.png`). |
| **De Grisogono Jewelry Assets** | **[OBSERVED]** | Authentic earring PNG assets extracted from `legacy-site/shopface/testimages/degrisogono-india-13802-18_1.png`. |
| **FaceStylr as Subsystem** | **[OBSERVED]** | The original brand and functional scope dedicated to the face/head zone. |
| **Apparel Domain Styling** | **[NEW]** | Generalization beyond the face enabled by modern generative cloud AI; not present in 2018 runtime. |
| **YouCam Apparel VTO** | **[NEW]** | Sponsor API integration (`https://yce-api-01.makeupar.com/s2s/v2.0/task/cloth`). |
| **Natural Language Intent & Refinement** | **[INFERRED / NEW]** | 2018 stated ambition was an *"AI stylist omniscient of everything you can buy online"*; formalized in 2026 as a structured semantic parser and constraint loop. |
| **Interactive Before/After Slider** | **[NEW]** | Modern editorial comparison component replacing static snapshot rendering. |

---

## 2. Engineering Decisions & Disclosures

1. **Deterministic Intent Parser vs Opaque AI:**
   - In accordance with the project standard, `stylrComposer.ts` is implemented as a deterministic semantic parser and rule-based catalog scorer. It parses formality (`smart`, `casual`, `editorial`, `avant-garde`), palette affinities, and explicit constraints (`"keep the jacket"`).
   - This ensures 100% deterministic, reproducible demo runs during video recording without dependency on third-party LLM rate limits.

2. **YouCam Sponsor Integration Contract:**
   - The live API endpoint `https://yce-api-01.makeupar.com/s2s/v2.0/task/cloth` is called with `YOUCAM_KEY`.
   - The server handles task creation, polling with exponential interval, and error trapping.
   - If network latency or API quotas occur, a clearly marked fallback preview is rendered. Fallbacks are never misrepresented as YouCam AI output.

3. **Terminology Precision:**
   - In adherence to sponsor guidelines, apparel visualization is designated as **Generative Apparel Realization / Garment Visualization** rather than physical fit simulation or sizing prediction.

---

## 3. Known Limitations & Roadmap

- **Face Landmark Anchors:** Current implementation uses responsive CSS anchor percentages matched to portrait framing. Post-hackathon roadmap includes integrating YouCam 3D AR facial mesh tracking.
- **Multi-Garment Layering:** Currently renders the primary outer garment (overcoat, blazer, top) via YouCam VTO. Layering multiple garments (e.g. jacket over blouse over skirt) in a single generative pass is planned as YouCam multi-garment VTO evolves.
