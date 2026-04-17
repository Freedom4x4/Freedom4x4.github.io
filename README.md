# Card Show Scavenger Hunt Builder (MVP)

A Flask-based web app for building print-ready scavenger hunts for card shows.

## Quick Start

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

Open `http://127.0.0.1:5000`.

## What’s in this MVP

- Map upload with drag-to-pan and zoom slider controls.
- Marker placement on top of map with drag + resize.
- Vendor logo cleanup pass on upload (auto-crop + white background transparency heuristic).
- Vendor list for add/reorder/delete with inline editing for vendor name and booth number (keyboard delete, right-click delete, list delete button).
- Display mode per vendor (`logo`, `name`, `both`).
- Automatic list-mode fallback when map is absent.
- Landscape-oriented WYSIWYG print layout (map position/zoom maintained in print) with:
  - centered, styled header
  - left vendor checklist + checkboxes
  - map/list content panel
  - sponsors + prize claim area
  - rules/instructions back page

## Notes

- Background removal is intentionally lightweight for MVP and is implemented as a hookable preprocessing step in `autoCropAndCleanLogo`.
- The frontend state model is ready for future persistence/auth/billing integrations.

## Project Structure

```text
.
├── app.py
├── requirements.txt
├── templates/
│   └── index.html
└── static/
    ├── css/styles.css
    ├── js/app.js
    └── uploads/.gitkeep
```

## Future Extensions

- User login + saved projects.
- WordPress SSO token exchange endpoint.
- Project variants/templates.
- Paid export workflow (Stripe).
- Advanced background removal (AI segmentation) and booth snap zones.
