# Design System Specification: The Obsidian Logic

## 1. Overview & Creative North Star
**The Creative North Star: "The Digital Alchemist"**

This design system is not a utility; it is a premium environment. To move beyond the "SaaS template" look, we embrace **The Digital Alchemist**—a philosophy where AI processing isn't hidden behind a curtain, but revealed through ethereal, high-fidelity surfaces. 

We break the rigid, boxy constraints of traditional enterprise software through **Intentional Asymmetry** and **Tonal Depth**. By utilizing a high-contrast typography scale (pairing the technical precision of *Inter* with the editorial elegance of *Manrope*) and prioritizing "breathing room" over density, we create an experience that feels like a luxury physical workspace rather than a browser tab.

---

## 2. Color Architecture
Our palette is rooted in the absence of light, using deep obsidian tones to create a sense of infinite space.

### The Foundation
- **Background:** `#131313` (The void)
- **Surface (Base):** `#131313`
- **Primary Accent:** `primary` (#ddb7ff) — A desaturated neon purple that feels "electric" yet sophisticated.
- **Secondary Accent:** `secondary` (#adc6ff) — An icy blue for supportive actions.

### The "No-Line" Rule
**Explicit Instruction:** Designers are prohibited from using 1px solid borders to define sections. 
Structure must be achieved through:
1.  **Background Shifts:** Place a `surface_container_low` section against the `surface` background.
2.  **Tonal Transitions:** Use subtle shifts between `surface_container_lowest` (#0e0e0e) and `surface_container` (#201f1f) to imply boundaries.

### The "Glass & Gradient" Rule
Floating elements (Modals, Hover Cards, Navigation) must utilize **Glassmorphism**.
- **Recipe:** `surface_variant` at 40% opacity + `backdrop-blur: 24px`.
- **Signature Texture:** Use a linear gradient from `primary` to `primary_container` (#b76dff) at 10% opacity as a background "glow" for hero sections to provide visual soul.

---

## 3. Typography
We use a dual-font system to balance enterprise authority with modern AI innovation.

*   **Display & Headlines (Manrope):** Chosen for its wide stance and geometric clarity. Use `display-lg` (3.5rem) with tighter letter-spacing (-0.04em) for a high-end editorial feel.
*   **Body & Labels (Inter):** The industry standard for legibility. Used for all functional data and long-form "humanized" text.

**Hierarchy as Identity:**
- **The Power Gap:** Create high contrast between `headline-lg` and `body-md`. Large, airy headlines should sit far above compact, legible body clusters to emphasize "The Digital Alchemist" North Star.

---

## 4. Elevation & Depth
In this system, depth is biological, not mechanical. We stack layers like sheets of obsidian glass.

### The Layering Principle
Hierarchy is achieved by nesting `surface-container` tiers:
- **Level 0 (Base):** `surface` (#131313)
- **Level 1 (Sections):** `surface_container_low` (#1c1b1b)
- **Level 2 (Cards):** `surface_container_highest` (#353534)

### Ambient Shadows & Ghost Borders
- **Shadows:** Use a 60px blur, 0px spread, at 6% opacity using `on_surface`. This creates an atmospheric "glow" rather than a harsh drop shadow.
- **The "Ghost Border":** If a container requires definition for accessibility, use the `outline_variant` token at **15% opacity**. Never use 100% opaque borders.

---

## 5. Component Guidelines

### Buttons (The Kinetic Triggers)
- **Primary:** Gradient fill (`primary` to `primary_container`). Border-radius: `full`. No border.
- **Secondary:** Glass effect. `surface_variant` (20% opacity) + `outline_variant` (20% opacity).
- **Micro-animation:** On hover, a subtle `primary` outer glow (4px blur) should expand slowly.

### Input Fields (The Humanizer Portal)
- **Styling:** `surface_container_lowest` background. 
- **Focus State:** Transition the "Ghost Border" from 15% opacity to 60% `primary` opacity. 
- **Interaction:** Labels use `label-md` and should never be trapped inside the box; they sit above in `on_surface_variant` for an airy, open feel.

### Cards & Lists (The Editorial Feed)
- **Rule:** **No Dividers.** 
- Separate list items using the `spacing scale (3)` (1rem). 
- For AI-processed text cards, use a `surface_container_high` background with a subtle "Glass" header to distinguish the "Humanized" output from the "Raw" input.

### AI Progress Indicator (Signature Component)
- Instead of a standard spinner, use a horizontal "Glow Bar" using the `primary` to `secondary` gradient, pulsing with a `2s ease-in-out` animation to mimic "thought."

---

## 6. Do’s and Don’ts

### Do:
*   **Embrace Whitespace:** Use `spacing-16` (5.5rem) or `spacing-20` (7rem) between major sections. Luxury is defined by the space you *don't* use.
*   **Layer Neutrals:** Use `surface_bright` sparingly for "active" or "highlighted" container states to draw the eye without using color.
*   **Soft Transitions:** All hover states must have a minimum `200ms` transition time. Snap-on states break the luxury illusion.

### Don’t:
*   **Don't Use Pure White:** Never use `#FFFFFF`. Use `on_surface` (#e5e2e1) for text to prevent eye strain and maintain the "dark mode" premium feel.
*   **Don't Use Sharp Corners:** Avoid `none` or `sm` rounding. Use `xl` (0.75rem) for cards and `full` for interactive triggers to maintain the "Apple-inspired" softness.
*   **Don't Box Everything:** Allow images and AI visualizations to "bleed" off the edge of containers or overlap background shifts to break the "grid" feel.