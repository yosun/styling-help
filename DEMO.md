# Stylr 2026: Deterministic Hackathon Demo Script

**Target Duration:** 90 Seconds
**Objective:** Visually demonstrate that Stylr is an autonomous multi-zone styling ecosystem combining FaceStylr and YouCam Generative Apparel VTO under a constraint-aware refinement loop.

---

## Demo Script & Timing Arc

```
[0:00 - 0:15] Historical Context & The 2026 Thesis
      │
      ▼
[0:15 - 0:35] Model Selection & Initial Styling Intent
      │
      ▼
[0:35 - 0:55] Multi-Zone Composition & YouCam Apparel VTO Realization
      │
      ▼
[0:55 - 1:15] Constraint-Aware Refinement: "Keep the jacket, make it stranger"
      │
      ▼
[1:15 - 1:30] Recomposed Look Payoff & Interactive Before/After Split Comparison
```

---

## Step-by-Step Execution Guide

### Scene 1: Introduction (0:00 – 0:15)
- **Voiceover:** *"In 2018, FaceStylr won Disrupt SF by bringing AR styling to the face. But the face is only half the story. In 2026, Stylr generalizes that thesis across the entire person, combining face styling with generative apparel virtual try-on powered by YouCam AI."*
- **Action:** Show the Stylr Studio interface at `http://localhost:3000`. Highlight the header badge: `FaceStylr (2018) -> Stylr (2026)`.

### Scene 2: Initial Intent & Composition (0:15 – 0:35)
- **Voiceover:** *"We start with Elena's studio portrait and give Stylr a styling goal: 'Autumn Tech Keynote in New York — smart casual, elevated, modern.' "*
- **Action:** Click the first intent preset chip and click **✨ Generate Look**.
- **Visual:** The loading indicator appears: *"Parsing Intent & Composing Structured Look (FaceStylr + Apparel)..."* followed by *"Realizing Apparel via YouCam Generative VTO API..."*

### Scene 3: The Structured Look & YouCam Realization (0:35 – 0:55)
- **Voiceover:** *"Stylr composes a complete structured ensemble: in the FaceStylr domain, authentic Zenni bold acetate frames and De Grisogono gold earrings; in the apparel domain, an Italian double-breasted camel cashmere overcoat, realized on Elena in photorealistic drape via YouCam's Cloud VTO API."*
- **Action:** Point to the Look Inspector showing the FaceStylr domain items and the Apparel domain item. Point to the green sponsor badge: `✨ YouCam Generative AI Realization`.

### Scene 4: Constraint-Aware Refinement (0:55 – 1:15)
- **Voiceover:** *"Now for the magic: personal styling is an iterative conversation. Let's refine the look: 'Make it stranger, less corporate. Keep the jacket.' "*
- **Action:** In the Refinement Console, click the preset chip: `"Make it stranger, less corporate"` and ensure the jacket is pinned (`🔒 Pinned`). Click **Refine Look**.
- **Visual:** Stylr locks the camel overcoat, swaps the face styling for avant-garde octagonal gold frames and cascade drop earrings, and re-renders the ensemble.

### Scene 5: The Payoff & Before/After Comparison (1:15 – 1:30)
- **Voiceover:** *"The result is not a random image generation, but a coherent, constraint-aware recomposition. Dragging the Before/After split slider shows the complete transformation from a raw portrait to a harmonized, editorial statement."*
- **Action:** Drag the interactive Before/After split slider back and forth across the canvas.
- **Closing:** *"Stylr: Polyvore endowed with sight, composition, and generative realization."*
