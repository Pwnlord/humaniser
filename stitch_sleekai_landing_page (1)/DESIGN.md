# Design System Specification: High-End Digital Editorial

## 1. Overview & Creative North Star

### Creative North Star: "The Obsidian Catalyst"
This design system is engineered to feel like a high-performance instrument—minimalist, luxurious, and precision-tuned. We move beyond the "standard SaaS" aesthetic by embracing a dark, editorial atmosphere where light is used as a functional tool rather than a decoration. 

To break the "template" look, we utilize **intentional asymmetry** and **tonal depth**. Layouts should favor generous whitespace (breathing room) and overlapping elements that suggest a three-dimensional workspace. This isn't a flat interface; it is a series of layered, translucent surfaces floating in a deep, infinite void.

---

## 2. Colors & Surface Architecture

The palette is anchored in a deep black (`background: #0f141b` / `#0A0A0A`) to provide the ultimate stage for our electric cyan accents.

### The "No-Line" Rule
**Explicit Instruction:** Designers are prohibited from using 1px solid borders for sectioning or layout containment. 
*   **How to define boundaries:** Use background color shifts. A `surface-container-low` section sitting on a `surface` background creates a natural, sophisticated break.
*   **Tonal Transitions:** Use soft, radial gradients (15% opacity) to suggest areas of focus rather than drawing a line around them.

### Surface Hierarchy & Nesting
Treat the UI as a physical stack of frosted glass.
*   **Layer 0 (Base):** `surface` (#0f141b) - The foundation.
*   **Layer 1 (Sections):** `surface-container-low` (#171c23) - Large layout blocks.
*   **Layer 2 (Cards):** `surface-container` (#1b2027) - Interactive units.
*   **Layer 3 (Modals/Popovers):** `surface-container-highest` (#30353d) - Floating elements.

### The "Glass & Gradient" Rule
To achieve a "high-tech" soul, primary CTAs and hero elements must utilize a subtle linear gradient from `primary_container` (#00e5ff) to `primary` (#c3f5ff) at a 135-degree angle. Floating elements should employ **Glassmorphism**: 
*   **Background:** `surface_container` at 60% opacity.
*   **Blur:** `backdrop-filter: blur(12px)`.

---

## 3. Typography: The Editorial Voice

We use **Inter** as our primary typeface, but we treat it with editorial precision. The hierarchy is designed to convey authority through scale contrast.

*   **Display (lg/md):** Reserved for hero moments. Use `letter-spacing: -0.04em` and `font-weight: 600`. This creates a "tight," custom-font feel.
*   **Headlines:** Large, bold, and commanding. These should always be `on_surface` (#dee2ed) to ensure maximum "pop" against the dark background.
*   **Body:** We utilize `body-md` (0.875rem) for most interface text to keep the UI feeling compact and professional.
*   **Labels & Mono:** For technical data or "high-tech" details, use `label-md` with `text-transform: uppercase` and `letter-spacing: 0.1em` to mimic terminal interfaces.

---

## 4. Elevation & Depth

### The Layering Principle
Depth is achieved by "stacking" the surface-container tiers. Place a `surface-container-lowest` card on a `surface-container-low` section to create a soft, natural lift without needing a shadow.

### Ambient Shadows
Shadows must be invisible until noticed.
*   **Formula:** `box-shadow: 0 20px 40px rgba(0, 0, 0, 0.4), 0 0 15px rgba(0, 229, 255, 0.05)`.
*   The secondary shadow (cyan tint) mimics the "glow" of the primary accent light hitting the surface.

### The "Ghost Border" Fallback
If a border is required for accessibility:
*   **Token:** `outline_variant` at **15% opacity**.
*   **Constraint:** Never use 100% opaque borders. The goal is a "shimmer" at the edge, not a box.

---

## 5. Components

### Buttons: The "Glowing" Variant
*   **Primary:** Gradient (`primary_container` to `primary`). 
    *   *Effect:* Apply a subtle `box-shadow` glow of the same color (20% opacity).
    *   *Interaction:* On hover, increase the blur of the glow and scale the button by 1.02x.
*   **Secondary:** Ghost style. `outline_variant` border (20% opacity) with `on_surface` text.

### Cards & Lists
*   **Forbid Dividers:** Do not use lines to separate list items. Use a `1.5` (0.375rem) spacing gap or a slight hover-state background shift (`surface_bright`).
*   **Border Radius:** Use `xl` (0.75rem) for main cards to maintain a premium, modern feel. Smaller elements (chips) use `full`.

### Input Fields
*   **Base:** `surface_container_lowest`.
*   **Active State:** The border transitions from 0% opacity to 40% `primary_fixed_dim`. A subtle "inner glow" should emanate from the bottom of the input.

### Signature Component: The "Data Glass"
*   For technical readouts (inspired by Resend’s logs), use `surface_container_low` with a `px` (1px) `outline_variant` at 10% opacity. Text should be `label-sm` using the `on_surface_variant` token.

---

## 6. Do's and Don'ts

### Do:
*   **Use Asymmetry:** Align a large headline to the left and a small supporting detail far to the right to create an editorial layout.
*   **Embrace the Void:** Use the `24` (6rem) spacing scale between major sections to let the design breathe.
*   **Micro-Animations:** Use "Spring" physics (stiffness: 400, damping: 30) for all hover transitions.

### Don't:
*   **Don't use pure grey:** Every "neutral" should have a slight blue/cyan undertone to maintain the "High-Tech" temperature.
*   **Don't over-glow:** Only one "Glowing" element should be visible on screen at a time to maintain its premium status.
*   **Don't use standard icons:** Use ultra-thin (1px or 1.5px) stroke icons to match the refined typography.

---

## 7. Token Summary Reference

| Role | Token | Hex | Usage |
| :--- | :--- | :--- | :--- |
| **Background** | `surface_dim` | `#0f141b` | Main app background |
| **Accent** | `primary_container` | `#00e5ff` | Action buttons, active states |
| **Accent Soft** | `secondary` | `#7cd6c5` | Success states, secondary icons |
| **Surface Mid** | `surface_container` | `#1b2027` | Standard card backgrounds |
| **Text High** | `on_surface` | `#dee2ed` | Headlines and primary body |
| **Text Low** | `outline` | `#849396` | Captions and disabled states |