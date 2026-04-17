# Card Show Scavenger Hunt Builder (MVP)

A proof-of-concept web app for promoters/admins to build print-ready scavenger hunt sheets for local card shows.

## Recommended Stack

- **Backend:** Flask (Python) for fast setup, easy local run, and clean deployment path to VPS/PaaS/container.
- **Frontend:** Vanilla HTML/CSS/JS for low overhead MVP iteration.
- **Drag/Resize:** Interact.js for marker movement and resizing on map overlays.
- **Reordering:** SortableJS for drag-and-drop sidebar ordering.
- **Export:** Browser print styles optimized for front/back pages and PDF export via `Print -> Save as PDF`.

Why this stack:
- Python-friendly and easy for future auth/payment integrations.
- Simple static-serving and upload APIs for MVP speed.
- Low coupling so it can evolve into React/Vue later if needed.

---

## Features Included

### Core Editor Modes
- **Map Mode** (when map is uploaded): place draggable/resizable vendor markers over floor map.
- **List Mode fallback** (automatic when no map is uploaded): printable checklist layout.

### Vendor Management
- Add vendor with:
  - Company name
  - Optional booth number
  - Optional logo upload
  - Display mode per vendor (`logo`, `name`, `both`)
- Batch logo upload creates vendor items from file names.
- Left sidebar includes:
  - Thumbnail
  - Name/booth
  - Checkbox
  - Drag handle reorder
  - Display mode selector

### Event Metadata
- Show name/date
- Show logo
- Scavenger hunt title
- Rules/instructions
- Sponsor logos
- Prize claim area text
- Snap-to-grid toggle (simple implementation)

### Print / Export
- Front page includes title block, map/list content, sponsors, prize claim.
- Back page includes rules/instructions.
- `Print / Export PDF` button uses print CSS for WYSIWYG-style output.

### Image Handling / Future Hook
- Preserves uploaded images (PNG transparency remains intact).
- Auto default marker sizing on creation; editable via resize.
- `backgroundRemovalStatus` field included in vendor state as a future integration hook.

---

## Project Structure

```text
.
├── app.py
├── requirements.txt
├── README.md
├── templates/
│   └── index.html
└── static/
    ├── css/
    │   └── styles.css
    ├── js/
    │   └── app.js
    └── uploads/
        └── .gitkeep
```

---

## Local Setup

### 1) Create virtual env and install deps

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### 2) Run the app

```bash
python app.py
```

### 3) Open in browser

```text
http://127.0.0.1:5000
```

---

## How to Use (MVP Workflow)

1. Fill show metadata (name/date/title).
2. Upload show logo and sponsor logos.
3. Upload map image (optional).
   - If uploaded → **Map Mode** appears.
   - If not uploaded → **List Mode** checklist appears automatically.
4. Add vendors one-by-one or batch upload logos.
5. Reorder vendors in left sidebar.
6. In map mode, drag/resize vendor markers.
7. Click **Print / Export PDF** and save as PDF from browser dialog.

---

## Future-Ready Notes

### WordPress Credential Integration / SSO

Recommended evolution:
- Add Flask-Login + OAuth/OpenID layer.
- Use WordPress as identity provider via plugin (JWT/OAuth).
- Add backend token verification endpoint and user mapping table.
- Persist projects by `user_id` once auth is live.

### Payments / Accounts

Recommended path:
- Stripe Checkout for per-event or per-export billing.
- Add `projects`, `variants`, `exports`, `billing_events` tables.
- Gate PDF export or watermark removal behind paid status.
- Add webhooks to mark invoices/payments and unlock features.

### Saved Projects / Variants / Templates

Data model to add:
- `events`
- `scavenger_hunt_variants`
- `vendors`
- `layout_overrides`
- `template_presets`

Persist layout JSON (marker x/y/w/h, display mode, ordering, metadata).

---

## Architectural Decisions (Brief)

- **Thin Flask backend + rich client editor**: upload APIs and static hosting keep backend minimal while enabling highly interactive WYSIWYG editing.
- **State-first frontend model**: one in-memory `state` object drives sidebar, markers, and print layouts consistently.
- **Print CSS over heavy PDF libs**: fastest reliable MVP path for professional PDF output with broad browser support.
- **Extension hooks included now**: vendor metadata includes future background-removal status and scalable project model guidance.

