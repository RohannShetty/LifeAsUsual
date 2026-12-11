# liquid-glass-system Specification

## Purpose

Defines the WebGL liquid-glass materials for chrome surfaces, the capability gate, the motion rules, and the CSS fallback states. ADR-013 governs this system.

## Requirements

### Requirement: WebGL chrome surfaces with CSS fallback

The system SHALL draw chrome surfaces through one shared WebGL2 engine. The surfaces are the bottom nav capsule, the left rail, the sticky chapter header, and interactive buttons. The engine runs when the capability gate passes. Each surface SHALL keep its CSS look underneath. The engine SHALL replace that look only after the first glass frame draws.

#### Scenario: Visitor with WebGL2 opens a chapter page

- **WHEN** the gate passes and the chapter page loads
- **THEN** the sticky chapter header and the bottom nav capsule render as WebGL glass, and the header text stays above the glass

#### Scenario: Reader enables Reduce Transparency in settings

- **WHEN** the reader checks "Reduce Transparency" in the Reading Settings sheet
- **THEN** the root element receives `data-reduce-transparency="true"`, every WebGL mount unmounts, and each surface returns to its opaque CSS look

### Requirement: Capability gate

The system SHALL keep the plain CSS look for each no-capability case. The cases are no JavaScript, no WebGL2, OS reduced motion, and OS reduced transparency. Forced colours and the in-app Reduce Transparency setting also keep the plain look. An enhanced control SHALL leave exactly one visible tab stop for its plain counterpart.

#### Scenario: Reduced motion is on

- **WHEN** the OS requests reduced motion
- **THEN** no glass engine loads, and the plain link and the CSS surfaces remain fully usable

#### Scenario: WebGL2 context creation fails

- **WHEN** the browser returns no WebGL2 context
- **THEN** the engine never mounts, and no surface changes layout

### Requirement: Bounded rendering cost

The system SHALL serve all chrome surfaces from one WebGL2 context. The system SHALL pause a surface while the surface is outside the viewport. The system SHALL NOT place a WebGL surface inside a tip card or the reading column.

#### Scenario: Reader scrolls past the sticky header

- **WHEN** the sticky chapter header scrolls out of view
- **THEN** its glass stops drawing until the header returns to view

### Requirement: Button motion

Buttons SHALL swell on hover, grow on press, and pull toward the pointer with a spring return. Container surfaces SHALL set swell and pull off. Every enhanced target SHALL measure at least 44 px.

#### Scenario: Reader presses the About call to action

- **WHEN** the pointer presses the enhanced button
- **THEN** the glass grows and stretches along the press, and the button activates the same link as the plain control

### Requirement: Glass content surfaces with bounded cost

The system SHALL keep `backdrop-filter` on reading content only through the in-view blur budget from ADR-010. Every other content surface SHALL keep an opaque-tinted material.

#### Scenario: Comparing chrome and content glass

- **WHEN** a chapter page renders with its sticky header and bottom navigation
- **THEN** the chrome uses WebGL glass. Tip cards take 16px blur only while in view (maximum three). No glass surface nests inside another glass surface

### Requirement: Contrast floor on tinted reading surfaces

The system SHALL keep reading text at no less than 7:1 contrast on all four palettes. Measure the text against the resolved tint. Do not measure against the ground.

#### Scenario: Checking contrast on the light palettes

- **WHEN** the reader selects Chandni or Kora and opens a chapter
- **THEN** title and body text measure at least 7:1 against the 72% white card tint, and the ground's accent pools remain decorative only

### Requirement: Interface face carries the Latin script, not the rupee sign

The system SHALL declare the interface face as Mukta. A platform UI fallback carries glyphs the subset lacks. The system SHALL NOT ship a webfont for an unsupported glyph alone.

#### Scenario: Rendering a rupee amount

- **WHEN** a page contains `₹` inside interface text
- **THEN** the glyph renders from the platform UI fallback without any additional webfont request
