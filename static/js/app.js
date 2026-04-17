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
    mapScale: 1,
    mapOffsetX: 0,
    mapOffsetY: 0,
  },
  vendors: [],
  selectedVendorId: null,
};

const els = {
  showName: document.getElementById('showName'),
  showDate: document.getElementById('showDate'),
  huntTitle: document.getElementById('huntTitle'),
  showLogoUpload: document.getElementById('showLogoUpload'),
  sponsorUpload: document.getElementById('sponsorUpload'),
  mapUpload: document.getElementById('mapUpload'),
  mapZoom: document.getElementById('mapZoom'),
  fitMapBtn: document.getElementById('fitMapBtn'),
  resetMapBtn: document.getElementById('resetMapBtn'),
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
  mapViewport: document.getElementById('mapViewport'),
  mapContent: document.getElementById('mapContent'),
  mapMode: document.getElementById('mapMode'),
  listMode: document.getElementById('listMode'),
  listChecklist: document.getElementById('listChecklist'),
  printChecklist: document.getElementById('printChecklist'),
  printBtn: document.getElementById('printBtn'),
};

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function sanitizeName(name) {
  return name.replace(/[<>&"']/g, '');
}


function escapeAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function autoCropAndCleanLogo(file) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Failed to decode image'));
    image.src = dataUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);

  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const { data, width, height } = imageData;

  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];

      // lightweight white-background removal hook for common logo assets
      if (a > 8 && !(r > 245 && g > 245 && b > 245)) {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      } else if (r > 245 && g > 245 && b > 245) {
        data[i + 3] = 0;
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);

  if (minX >= maxX || minY >= maxY) {
    return file;
  }

  const padding = 8;
  const cropX = Math.max(0, minX - padding);
  const cropY = Math.max(0, minY - padding);
  const cropW = Math.min(width - cropX, maxX - minX + 1 + padding * 2);
  const cropH = Math.min(height - cropY, maxY - minY + 1 + padding * 2);

  const cropped = document.createElement('canvas');
  cropped.width = cropW;
  cropped.height = cropH;
  const cctx = cropped.getContext('2d');
  cctx.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);

  const blob = await new Promise((resolve) => cropped.toBlob(resolve, 'image/png'));
  return new File([blob], `${file.name.replace(/\.[^/.]+$/, '')}-clean.png`, { type: 'image/png' });
}

async function uploadSingle(file) {
  const formData = new FormData();
  formData.append('file', file);
  const response = await fetch('/api/upload', { method: 'POST', body: formData });
  if (!response.ok) throw new Error('Upload failed');
  return response.json();
}

async function uploadBatch(files, cleanupLogos = false) {
  const formData = new FormData();
  const fileList = Array.from(files);
  for (const file of fileList) {
    if (cleanupLogos) {
      formData.append('files', await autoCropAndCleanLogo(file));
    } else {
      formData.append('files', file);
    }
  }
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

function applyMapTransform() {
  els.mapContent.style.transform = `translate(${state.meta.mapOffsetX}px, ${state.meta.mapOffsetY}px) scale(${state.meta.mapScale})`;
}

function fitMapToViewport() {
  const viewport = els.mapViewport.getBoundingClientRect();
  const naturalW = els.mapImage.naturalWidth || viewport.width;
  const naturalH = els.mapImage.naturalHeight || viewport.height;
  const fit = Math.min(viewport.width / naturalW, viewport.height / naturalH);
  state.meta.mapScale = Math.max(0.5, Math.min(2, fit));
  els.mapZoom.value = String(Math.round(state.meta.mapScale * 100));
  state.meta.mapOffsetX = (viewport.width - naturalW * state.meta.mapScale) / 2;
  state.meta.mapOffsetY = (viewport.height - naturalH * state.meta.mapScale) / 2;
  applyMapTransform();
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

function deleteVendor(vendorId) {
  state.vendors = state.vendors.filter((v) => v.id !== vendorId);
  if (state.selectedVendorId === vendorId) {
    state.selectedVendorId = null;
  }
  renderAll();
}

function renderMarkers() {
  els.markerLayer.innerHTML = '';

  state.vendors.forEach((vendor) => {
    const marker = document.createElement('div');
    marker.className = 'map-marker draggable-marker';
    if (state.selectedVendorId === vendor.id) marker.classList.add('selected');

    marker.dataset.vendorId = vendor.id;
    marker.style.width = `${vendor.width}px`;
    marker.style.height = `${vendor.height}px`;
    marker.style.transform = `translate(${vendor.x}px, ${vendor.y}px)`;

    marker.addEventListener('click', () => {
      state.selectedVendorId = vendor.id;
      renderMarkers();
      renderVendorList();
    });

    marker.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      if (confirm(`Delete ${vendor.name}?`)) {
        deleteVendor(vendor.id);
      }
    });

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
  if (state.selectedVendorId === vendor.id) li.classList.add('selected');
  li.dataset.id = vendor.id;

  const thumb = vendor.logoUrl
    ? `<img class="thumb" src="${vendor.logoUrl}" alt="${vendor.name}" />`
    : `<div class="thumb fallback">TXT</div>`;

  li.innerHTML = `
    <div class="drag-handle" title="Reorder">☰</div>
    ${thumb}
    <div class="vendor-main">
      <input class="vendor-edit" data-action="name" value="${escapeAttr(vendor.name)}" />
      <input class="vendor-edit booth" data-action="booth" value="${escapeAttr(vendor.booth || '')}" placeholder="Booth #" />
    </div>
    <select data-action="displayMode">
      <option value="both" ${vendor.displayMode === 'both' ? 'selected' : ''}>both</option>
      <option value="logo" ${vendor.displayMode === 'logo' ? 'selected' : ''}>logo</option>
      <option value="name" ${vendor.displayMode === 'name' ? 'selected' : ''}>name</option>
    </select>
    <button class="btn danger" data-action="delete" type="button">✕</button>
  `;

  li.addEventListener('click', () => {
    state.selectedVendorId = vendor.id;
    renderMarkers();
    renderVendorList();
  });

  li.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    if (confirm(`Delete ${vendor.name}?`)) {
      deleteVendor(vendor.id);
    }
  });

  li.querySelector('[data-action="name"]').addEventListener('input', (e) => {
    vendor.name = sanitizeName(e.target.value);
    renderMarkers();
    renderChecklist();
  });

  li.querySelector('[data-action="booth"]').addEventListener('input', (e) => {
    vendor.booth = sanitizeName(e.target.value);
    renderMarkers();
    renderChecklist();
  });

  li.querySelector('[data-action="displayMode"]').addEventListener('change', (e) => {
    vendor.displayMode = e.target.value;
    renderAll();
  });

  li.querySelector('[data-action="delete"]').addEventListener('click', (e) => {
    e.stopPropagation();
    if (confirm(`Delete ${vendor.name}?`)) {
      deleteVendor(vendor.id);
    }
  });

  return li;
}

function renderVendorList() {
  els.vendorList.innerHTML = '';
  state.vendors.forEach((v) => els.vendorList.appendChild(vendorListItem(v)));
}

function buildChecklistRow(vendor, includeCheckbox = true) {
  const row = document.createElement('div');
  row.className = 'check-row';
  const check = includeCheckbox ? '<input type="checkbox" />' : '';
  const logo = vendor.logoUrl && vendor.displayMode !== 'name'
    ? `<img class="check-logo" src="${vendor.logoUrl}" alt="${vendor.name}" />`
    : '';
  const name = vendor.displayMode !== 'logo'
    ? `<span class="check-name">${vendor.name}${vendor.booth ? ` (Booth ${vendor.booth})` : ''}</span>`
    : '';
  row.innerHTML = `${check}${logo}${name}`;
  return row;
}

function renderChecklist() {
  els.listChecklist.innerHTML = '';
  els.printChecklist.innerHTML = '';
  state.vendors.forEach((vendor) => {
    els.listChecklist.appendChild(buildChecklistRow(vendor, true));
    els.printChecklist.appendChild(buildChecklistRow(vendor, true));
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

  applyMapTransform();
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
    name: sanitizeName(name),
    booth: sanitizeName(booth || ''),
    logoUrl: logoUrl || '',
    displayMode,
    x: 20 + (state.vendors.length * 15),
    y: 20 + (state.vendors.length * 15),
    width: 160,
    height: 95,
    backgroundRemovalStatus: 'basic_cleanup_applied',
  });
  renderAll();
}

function activateInteractions() {
  if (!window.interact) return;

  interact('.draggable-marker')
    .draggable({
      listeners: {
        start(event) {
          state.selectedVendorId = event.target.dataset.vendorId;
        },
        move(event) {
          const id = event.target.dataset.vendorId;
          const vendor = state.vendors.find((v) => v.id === id);
          if (!vendor) return;
          vendor.x += event.dx / state.meta.mapScale;
          vendor.y += event.dy / state.meta.mapScale;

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
          vendor.width = Math.max(90, vendor.width + (event.deltaRect.width / state.meta.mapScale));
          vendor.height = Math.max(60, vendor.height + (event.deltaRect.height / state.meta.mapScale));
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

function setupMapPanning() {
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  els.mapViewport.addEventListener('mousedown', (e) => {
    const markerEl = e.target.closest('.map-marker');
    if (markerEl) return;
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
  });

  window.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    state.meta.mapOffsetX += dx;
    state.meta.mapOffsetY += dy;
    applyMapTransform();
  });

  window.addEventListener('mouseup', () => {
    dragging = false;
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

  els.mapZoom.addEventListener('input', (e) => {
    state.meta.mapScale = Number(e.target.value) / 100;
    applyMapTransform();
  });

  els.fitMapBtn.addEventListener('click', fitMapToViewport);

  els.resetMapBtn.addEventListener('click', () => {
    state.meta.mapScale = 1;
    state.meta.mapOffsetX = 0;
    state.meta.mapOffsetY = 0;
    els.mapZoom.value = '100';
    applyMapTransform();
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
    els.mapImage.onload = () => fitMapToViewport();
  });

  els.sponsorUpload.addEventListener('change', async (e) => {
    if (!e.target.files.length) return;
    const data = await uploadBatch(e.target.files, false);
    state.meta.sponsors.push(...data.files.map((f) => f.url));
    renderMeta();
  });

  els.vendorLogoBatch.addEventListener('change', async (e) => {
    if (!e.target.files.length) return;
    const data = await uploadBatch(e.target.files, true);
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
      const cleanedFile = await autoCropAndCleanLogo(els.vendorLogoSingle.files[0]);
      const upload = await uploadSingle(cleanedFile);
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

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Delete' && state.selectedVendorId) {
      const vendor = state.vendors.find((v) => v.id === state.selectedVendorId);
      if (vendor && confirm(`Delete ${vendor.name}?`)) {
        deleteVendor(vendor.id);
      }
    }
  });

  els.printBtn.addEventListener('click', () => window.print());
}

bindInputs();
setupSortable();
setupMapPanning();
renderAll();
