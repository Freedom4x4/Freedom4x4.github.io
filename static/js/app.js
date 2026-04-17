const state = {
  meta: {
    showName: '',
    showDate: '',
    huntTitle: '',
    showLogoUrl: '',
    rules: '',
    prizeText: '',
    sponsors: [],
    mapUrl: '',
    snapToGrid: false,
  },
  vendors: [],
};

const els = {
  showName: document.getElementById('showName'),
  showDate: document.getElementById('showDate'),
  huntTitle: document.getElementById('huntTitle'),
  showLogoUpload: document.getElementById('showLogoUpload'),
  sponsorUpload: document.getElementById('sponsorUpload'),
  mapUpload: document.getElementById('mapUpload'),
  vendorLogoBatch: document.getElementById('vendorLogoBatch'),
  prizeText: document.getElementById('prizeText'),
  rulesText: document.getElementById('rulesText'),
  snapToggle: document.getElementById('snapToggle'),
  vendorForm: document.getElementById('vendorForm'),
  vendorName: document.getElementById('vendorName'),
  vendorBooth: document.getElementById('vendorBooth'),
  vendorLogoSingle: document.getElementById('vendorLogoSingle'),
  vendorDisplay: document.getElementById('vendorDisplay'),
  vendorList: document.getElementById('vendorList'),
  showNamePreview: document.getElementById('showNamePreview'),
  showDatePreview: document.getElementById('showDatePreview'),
  huntTitlePreview: document.getElementById('huntTitlePreview'),
  showLogoPreview: document.getElementById('showLogoPreview'),
  prizeTextPreview: document.getElementById('prizeTextPreview'),
  rulesPreview: document.getElementById('rulesPreview'),
  sponsorBar: document.getElementById('sponsorBar'),
  mapImage: document.getElementById('mapImage'),
  markerLayer: document.getElementById('markerLayer'),
  mapMode: document.getElementById('mapMode'),
  listMode: document.getElementById('listMode'),
  listChecklist: document.getElementById('listChecklist'),
  printBtn: document.getElementById('printBtn'),
};

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

async function uploadSingle(file) {
  const formData = new FormData();
  formData.append('file', file);
  const response = await fetch('/api/upload', { method: 'POST', body: formData });
  if (!response.ok) throw new Error('Upload failed');
  return response.json();
}

async function uploadBatch(files) {
  const formData = new FormData();
  Array.from(files).forEach((file) => formData.append('files', file));
  const response = await fetch('/api/upload/batch', { method: 'POST', body: formData });
  if (!response.ok) throw new Error('Batch upload failed');
  return response.json();
}

function formattedDate(dateStr) {
  if (!dateStr) return 'Show Date';
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString();
}

function applyModeVisibility() {
  const mapExists = !!state.meta.mapUrl;
  els.mapMode.classList.toggle('hidden', !mapExists);
  els.listMode.classList.toggle('hidden', mapExists);
}

function markerContent(vendor) {
  const marker = document.createElement('div');
  marker.className = 'marker-content';

  const canShowLogo = vendor.logoUrl && vendor.displayMode !== 'name';
  const canShowName = vendor.displayMode !== 'logo';

  if (canShowLogo) {
    const img = document.createElement('img');
    img.src = vendor.logoUrl;
    img.alt = vendor.name;
    img.className = 'marker-logo';
    marker.appendChild(img);
  }

  if (canShowName) {
    const name = document.createElement('div');
    name.className = 'marker-name';
    name.textContent = vendor.booth ? `${vendor.name} (${vendor.booth})` : vendor.name;
    marker.appendChild(name);
  }

  return marker;
}

function renderMarkers() {
  els.markerLayer.innerHTML = '';

  state.vendors.forEach((vendor) => {
    const marker = document.createElement('div');
    marker.className = 'map-marker draggable-marker';
    marker.dataset.vendorId = vendor.id;
    marker.style.width = `${vendor.width}px`;
    marker.style.height = `${vendor.height}px`;
    marker.style.transform = `translate(${vendor.x}px, ${vendor.y}px)`;

    marker.appendChild(markerContent(vendor));

    const resizeHandle = document.createElement('div');
    resizeHandle.className = 'resize-handle';
    marker.appendChild(resizeHandle);

    els.markerLayer.appendChild(marker);
  });

  activateInteractions();
}

function vendorListItem(vendor) {
  const li = document.createElement('li');
  li.className = 'vendor-item';
  li.dataset.id = vendor.id;

  const thumb = vendor.logoUrl
    ? `<img class="thumb" src="${vendor.logoUrl}" alt="${vendor.name}" />`
    : `<div class="thumb fallback">TXT</div>`;

  li.innerHTML = `
    <div class="drag-handle" title="Reorder">☰</div>
    ${thumb}
    <div class="vendor-main">
      <div class="vendor-title">${vendor.name}</div>
      <div class="vendor-meta">${vendor.booth ? `Booth ${vendor.booth}` : 'No booth #'}</div>
    </div>
    <label class="small-inline">
      ✓
      <input type="checkbox" data-action="checked" ${vendor.checked ? 'checked' : ''}>
    </label>
    <select data-action="displayMode">
      <option value="both" ${vendor.displayMode === 'both' ? 'selected' : ''}>both</option>
      <option value="logo" ${vendor.displayMode === 'logo' ? 'selected' : ''}>logo</option>
      <option value="name" ${vendor.displayMode === 'name' ? 'selected' : ''}>name</option>
    </select>
  `;

  li.querySelector('[data-action="checked"]').addEventListener('change', (e) => {
    vendor.checked = e.target.checked;
    renderChecklist();
  });

  li.querySelector('[data-action="displayMode"]').addEventListener('change', (e) => {
    vendor.displayMode = e.target.value;
    renderAll();
  });

  return li;
}

function renderVendorList() {
  els.vendorList.innerHTML = '';
  state.vendors.forEach((v) => els.vendorList.appendChild(vendorListItem(v)));
}

function renderChecklist() {
  els.listChecklist.innerHTML = '';
  state.vendors.forEach((vendor) => {
    const row = document.createElement('div');
    row.className = 'check-row';
    const logo = vendor.logoUrl && vendor.displayMode !== 'name'
      ? `<img class="check-logo" src="${vendor.logoUrl}" alt="${vendor.name}" />`
      : '';
    const name = vendor.displayMode !== 'logo'
      ? `<span class="check-name">${vendor.name}${vendor.booth ? ` (Booth ${vendor.booth})` : ''}</span>`
      : '';
    row.innerHTML = `<input type="checkbox" ${vendor.checked ? 'checked' : ''} disabled>${logo}${name}`;
    els.listChecklist.appendChild(row);
  });
}

function renderMeta() {
  els.showNamePreview.textContent = state.meta.showName || 'Your Show Name';
  els.showDatePreview.textContent = formattedDate(state.meta.showDate);
  els.huntTitlePreview.textContent = state.meta.huntTitle || 'Scavenger Hunt Title';
  els.prizeTextPreview.textContent = state.meta.prizeText || 'Turn in your completed sheet to claim your prize.';
  els.rulesPreview.textContent = state.meta.rules || 'Add rules and instructions in the left panel.';

  if (state.meta.showLogoUrl) {
    els.showLogoPreview.src = state.meta.showLogoUrl;
    els.showLogoPreview.classList.remove('hidden');
  } else {
    els.showLogoPreview.classList.add('hidden');
  }

  els.sponsorBar.innerHTML = '';
  state.meta.sponsors.forEach((url) => {
    const img = document.createElement('img');
    img.src = url;
    img.alt = 'Sponsor logo';
    img.className = 'sponsor-logo';
    els.sponsorBar.appendChild(img);
  });

  if (state.meta.mapUrl) {
    els.mapImage.src = state.meta.mapUrl;
    els.mapImage.classList.remove('hidden');
  } else {
    els.mapImage.classList.add('hidden');
  }
}

function renderAll() {
  applyModeVisibility();
  renderMeta();
  renderVendorList();
  renderMarkers();
  renderChecklist();
}

function addVendor({ name, booth, logoUrl, displayMode }) {
  state.vendors.push({
    id: uid(),
    name,
    booth,
    logoUrl: logoUrl || '',
    displayMode,
    checked: false,
    x: 20 + (state.vendors.length * 15),
    y: 20 + (state.vendors.length * 15),
    width: 140,
    height: 90,
    backgroundRemovalStatus: 'not_started',
  });
  renderAll();
}

function activateInteractions() {
  if (!window.interact) return;

  interact('.draggable-marker')
    .draggable({
      listeners: {
        move(event) {
          const id = event.target.dataset.vendorId;
          const vendor = state.vendors.find((v) => v.id === id);
          if (!vendor) return;
          vendor.x += event.dx;
          vendor.y += event.dy;

          if (state.meta.snapToGrid) {
            const grid = 20;
            vendor.x = Math.round(vendor.x / grid) * grid;
            vendor.y = Math.round(vendor.y / grid) * grid;
          }
          event.target.style.transform = `translate(${vendor.x}px, ${vendor.y}px)`;
        },
      },
    })
    .resizable({
      edges: { left: false, right: true, bottom: true, top: false },
      listeners: {
        move(event) {
          const id = event.target.dataset.vendorId;
          const vendor = state.vendors.find((v) => v.id === id);
          if (!vendor) return;
          vendor.width = Math.max(90, event.rect.width);
          vendor.height = Math.max(60, event.rect.height);
          event.target.style.width = `${vendor.width}px`;
          event.target.style.height = `${vendor.height}px`;
        },
      },
    });
}

function setupSortable() {
  if (!window.Sortable) return;
  new Sortable(els.vendorList, {
    animation: 120,
    handle: '.drag-handle',
    onEnd(evt) {
      if (evt.oldIndex === evt.newIndex) return;
      const moved = state.vendors.splice(evt.oldIndex, 1)[0];
      state.vendors.splice(evt.newIndex, 0, moved);
      renderAll();
    },
  });
}

function bindInputs() {
  els.showName.addEventListener('input', (e) => {
    state.meta.showName = e.target.value;
    renderMeta();
  });
  els.showDate.addEventListener('input', (e) => {
    state.meta.showDate = e.target.value;
    renderMeta();
  });
  els.huntTitle.addEventListener('input', (e) => {
    state.meta.huntTitle = e.target.value;
    renderMeta();
  });
  els.prizeText.addEventListener('input', (e) => {
    state.meta.prizeText = e.target.value;
    renderMeta();
  });
  els.rulesText.addEventListener('input', (e) => {
    state.meta.rules = e.target.value;
    renderMeta();
  });
  els.snapToggle.addEventListener('change', (e) => {
    state.meta.snapToGrid = e.target.checked;
  });

  els.showLogoUpload.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const data = await uploadSingle(file);
    state.meta.showLogoUrl = data.url;
    renderMeta();
  });

  els.mapUpload.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) {
      state.meta.mapUrl = '';
      renderAll();
      return;
    }
    const data = await uploadSingle(file);
    state.meta.mapUrl = data.url;
    renderAll();
  });

  els.sponsorUpload.addEventListener('change', async (e) => {
    if (!e.target.files.length) return;
    const data = await uploadBatch(e.target.files);
    state.meta.sponsors.push(...data.files.map((f) => f.url));
    renderMeta();
  });

  els.vendorLogoBatch.addEventListener('change', async (e) => {
    if (!e.target.files.length) return;
    const data = await uploadBatch(e.target.files);
    data.files.forEach((file) => {
      addVendor({
        name: file.filename.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' '),
        booth: '',
        logoUrl: file.url,
        displayMode: 'both',
      });
    });
  });

  els.vendorForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = els.vendorName.value.trim();
    if (!name) return;

    let logoUrl = '';
    if (els.vendorLogoSingle.files[0]) {
      const upload = await uploadSingle(els.vendorLogoSingle.files[0]);
      logoUrl = upload.url;
    }

    addVendor({
      name,
      booth: els.vendorBooth.value.trim(),
      logoUrl,
      displayMode: els.vendorDisplay.value,
    });

    els.vendorForm.reset();
  });

  els.printBtn.addEventListener('click', () => window.print());
}

bindInputs();
setupSortable();
renderAll();
