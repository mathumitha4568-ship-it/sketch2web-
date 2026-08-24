/**
 * Sketch2Web - Client Application Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  // App State
  const state = {
    currentImage: null, // { dataUrl, mimeType, name, size, width, height }
    generatedCode: {
      html: '',
      css: '',
      javascript: '',
      documentation: ''
    },
    activeTab: 'preview',
    activeViewport: 'desktop',
    isGenerating: false,
    hasApiKey: true
  };

  // DOM Elements
  const apiStatusPill = document.getElementById('api-status-pill');
  const apiBanner = document.getElementById('api-banner');
  const apiModal = document.getElementById('api-modal');
  const btnApiHelp = document.getElementById('btn-api-help');
  const btnCloseModal = document.getElementById('btn-close-modal');
  const btnModalGotit = document.getElementById('btn-modal-gotit');

  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('file-input');
  const dropzoneEmpty = document.getElementById('dropzone-empty');
  const dropzoneFilled = document.getElementById('dropzone-filled');
  const imagePreview = document.getElementById('image-preview');
  const imageName = document.getElementById('image-name');
  const imageStats = document.getElementById('image-stats');
  const btnRemoveImage = document.getElementById('btn-remove-image');
  const btnChangeImage = document.getElementById('btn-change-image');
  const browseBtn = document.getElementById('browse-btn');
  const customPromptInput = document.getElementById('custom-prompt-input');

  const btnGenerate = document.getElementById('btn-generate');
  const generateBtnText = document.getElementById('generate-btn-text');
  const heroUploadBtn = document.getElementById('hero-upload-btn');
  const heroSampleBtn = document.getElementById('hero-sample-btn');
  const sampleChips = document.querySelectorAll('.sample-chip');

  const loadingSection = document.getElementById('loading-state');
  const resultsSection = document.getElementById('results');

  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabPanes = document.querySelectorAll('.tab-pane');
  const btnTabCopy = document.getElementById('btn-tab-copy');
  const tabCopyLabel = document.getElementById('tab-copy-label');
  const btnTabDownload = document.getElementById('btn-tab-download');
  const tabDownloadLabel = document.getElementById('tab-download-label');

  const vpButtons = document.querySelectorAll('.vp-btn');
  const previewFrameWrapper = document.getElementById('preview-frame-wrapper');
  const previewIframe = document.getElementById('preview-iframe');
  const btnReloadPreview = document.getElementById('btn-reload-preview');
  const btnPopoutPreview = document.getElementById('btn-popout-preview');

  const codeHtml = document.getElementById('code-html');
  const codeCss = document.getElementById('code-css');
  const codeJs = document.getElementById('code-js');
  const docsContent = document.getElementById('docs-content');

  const htmlLinesCount = document.getElementById('html-lines-count');
  const cssLinesCount = document.getElementById('css-lines-count');
  const jsLinesCount = document.getElementById('js-lines-count');

  const btnGenerateAgain = document.getElementById('btn-generate-again');
  const btnDownloadBundle = document.getElementById('btn-download-bundle');
  const toastContainer = document.getElementById('toast-container');

  // ==========================================
  // 1. Toast Notification System
  // ==========================================
  function showToast(message, type = 'info', duration = 3500) {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let icon = '⚡';
    if (type === 'success') icon = '✅';
    if (type === 'error') icon = '❌';
    if (type === 'warning') icon = '⚠️';

    toast.innerHTML = `<span>${icon}</span><span>${message}</span>`;
    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  // ==========================================
  // 2. Server Health Check
  // ==========================================
  async function checkServerHealth() {
    try {
      const response = await fetch('/api/health');
      if (!response.ok) throw new Error('Health check failed');
      const data = await response.json();

      state.hasApiKey = data.hasApiKey;

      if (data.hasApiKey) {
        apiStatusPill.className = 'status-pill ready';
        apiStatusPill.querySelector('.status-text').textContent = 'AI Ready';
        apiStatusPill.title = 'Google Gemini API is configured and ready';
        apiBanner.classList.add('hidden');
      } else {
        apiStatusPill.className = 'status-pill missing';
        apiStatusPill.querySelector('.status-text').textContent = 'API Key Required';
        apiStatusPill.title = 'Add GEMINI_API_KEY to .env';
        apiBanner.classList.remove('hidden');
      }
    } catch (err) {
      console.warn('Could not contact Sketch2Web health endpoint:', err);
      apiStatusPill.className = 'status-pill missing';
      apiStatusPill.querySelector('.status-text').textContent = 'Offline';
    }
  }

  // ==========================================
  // 3. Modal Helpers
  // ==========================================
  function openApiModal() {
    apiModal.classList.remove('hidden');
  }
  function closeApiModal() {
    apiModal.classList.add('hidden');
  }
  btnApiHelp?.addEventListener('click', openApiModal);
  btnCloseModal?.addEventListener('click', closeApiModal);
  btnModalGotit?.addEventListener('click', closeApiModal);
  apiModal?.addEventListener('click', (e) => {
    if (e.target === apiModal) closeApiModal();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !apiModal.classList.contains('hidden')) {
      closeApiModal();
    }
  });

  // ==========================================
  // 4. File & Image Handling
  // ==========================================
  function handleImageFile(file) {
    if (!file) return;

    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      showToast('Invalid file format. Please upload PNG, JPG, JPEG, or WEBP.', 'error');
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      showToast('Image exceeds 20MB limit. Please choose a smaller file.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target.result;
      const img = new Image();
      img.onload = () => {
        state.currentImage = {
          dataUrl,
          mimeType: file.type || 'image/png',
          name: file.name || 'uploaded_sketch.png',
          size: file.size,
          width: img.naturalWidth,
          height: img.naturalHeight
        };
        updateImagePreviewUI();
        showToast('Sketch image loaded successfully!', 'success');
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }

  function updateImagePreviewUI() {
    if (!state.currentImage) {
      dropzoneEmpty.classList.remove('hidden');
      dropzoneFilled.classList.add('hidden');
      btnGenerate.disabled = true;
      sampleChips.forEach(c => c.classList.remove('active'));
      return;
    }

    imagePreview.src = state.currentImage.dataUrl;
    imageName.textContent = state.currentImage.name;
    const kb = (state.currentImage.size / 1024).toFixed(1);
    imageStats.textContent = `${kb} KB • ${state.currentImage.width}×${state.currentImage.height}px`;

    dropzoneEmpty.classList.add('hidden');
    dropzoneFilled.classList.remove('hidden');
    btnGenerate.disabled = false;
  }

  function removeImage() {
    state.currentImage = null;
    fileInput.value = '';
    updateImagePreviewUI();
  }

  // Dropzone drag/drop events
  ['dragenter', 'dragover'].forEach(eventName => {
    dropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzone.classList.add('dragover');
    });
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzone.classList.remove('dragover');
    });
  });

  dropzone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    if (dt && dt.files && dt.files.length > 0) {
      handleImageFile(dt.files[0]);
    }
  });

  fileInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files.length > 0) {
      handleImageFile(e.target.files[0]);
    }
  });

  browseBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    fileInput.click();
  });
  btnChangeImage?.addEventListener('click', (e) => {
    e.stopPropagation();
    fileInput.click();
  });
  btnRemoveImage?.addEventListener('click', (e) => {
    e.stopPropagation();
    removeImage();
  });

  // Global Clipboard Paste Support (Ctrl+V)
  window.addEventListener('paste', (e) => {
    const items = (e.clipboardData || window.clipboardData).items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile();
        handleImageFile(file);
        document.getElementById('upload').scrollIntoView({ behavior: 'smooth' });
        break;
      }
    }
  });

  // ==========================================
  // 5. Preset Sample Wireframes
  // ==========================================
  const sampleWireframes = {
    landing: {
      name: 'saas_landing_wireframe.png',
      width: 960,
      height: 640,
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="640" viewBox="0 0 960 640" fill="#0f172a">
        <rect width="100%" height="100%" fill="#0f172a"/>
        <!-- Navbar -->
        <rect x="40" y="24" width="880" height="50" rx="8" fill="#1e293b" stroke="#334155" stroke-width="2"/>
        <rect x="60" y="38" width="100" height="22" rx="4" fill="#6366f1"/>
        <rect x="520" y="42" width="60" height="14" rx="3" fill="#64748b"/>
        <rect x="600" y="42" width="60" height="14" rx="3" fill="#64748b"/>
        <rect x="680" y="42" width="60" height="14" rx="3" fill="#64748b"/>
        <rect x="780" y="34" width="110" height="30" rx="6" fill="#8b5cf6"/>
        <!-- Hero Section -->
        <rect x="40" y="100" width="500" height="36" rx="6" fill="#f8fafc"/>
        <rect x="40" y="150" width="460" height="18" rx="4" fill="#94a3b8"/>
        <rect x="40" y="176" width="380" height="18" rx="4" fill="#94a3b8"/>
        <rect x="40" y="220" width="140" height="42" rx="8" fill="#6366f1"/>
        <rect x="200" y="220" width="130" height="42" rx="8" fill="#334155"/>
        <!-- Hero Image Mockup -->
        <rect x="580" y="100" width="340" height="180" rx="10" fill="#1e293b" stroke="#6366f1" stroke-dasharray="6 6" stroke-width="2"/>
        <circle cx="750" cy="190" r="30" fill="#334155"/>
        <!-- 3 Feature Cards Grid -->
        <rect x="40" y="320" width="270" height="170" rx="10" fill="#1e293b" stroke="#334155" stroke-width="2"/>
        <circle cx="75" cy="355" r="16" fill="#6366f1"/>
        <rect x="60" y="390" width="160" height="18" rx="4" fill="#f8fafc"/>
        <rect x="60" y="420" width="220" height="12" rx="3" fill="#64748b"/>
        <rect x="60" y="440" width="180" height="12" rx="3" fill="#64748b"/>

        <rect x="345" y="320" width="270" height="170" rx="10" fill="#1e293b" stroke="#8b5cf6" stroke-width="2"/>
        <circle cx="380" cy="355" r="16" fill="#8b5cf6"/>
        <rect x="365" y="390" width="160" height="18" rx="4" fill="#f8fafc"/>
        <rect x="365" y="420" width="220" height="12" rx="3" fill="#64748b"/>
        <rect x="365" y="440" width="180" height="12" rx="3" fill="#64748b"/>

        <rect x="650" y="320" width="270" height="170" rx="10" fill="#1e293b" stroke="#334155" stroke-width="2"/>
        <circle cx="685" cy="355" r="16" fill="#ec4899"/>
        <rect x="670" y="390" width="160" height="18" rx="4" fill="#f8fafc"/>
        <rect x="670" y="420" width="220" height="12" rx="3" fill="#64748b"/>
        <rect x="670" y="440" width="180" height="12" rx="3" fill="#64748b"/>
        <!-- Footer -->
        <rect x="40" y="520" width="880" height="80" rx="8" fill="#111827"/>
        <rect x="60" y="550" width="120" height="18" rx="4" fill="#64748b"/>
        <rect x="740" y="550" width="160" height="18" rx="4" fill="#475569"/>
      </svg>`
    },
    product: {
      name: 'ecommerce_product_wireframe.png',
      width: 860,
      height: 580,
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="860" height="580" viewBox="0 0 860 580" fill="#0f172a">
        <rect width="100%" height="100%" fill="#0f172a"/>
        <!-- Top Nav -->
        <rect x="40" y="24" width="780" height="50" rx="8" fill="#1e293b"/>
        <rect x="60" y="38" width="120" height="22" rx="4" fill="#38bdf8"/>
        <rect x="680" y="36" width="110" height="26" rx="6" fill="#6366f1"/>
        <!-- Product Grid Split -->
        <!-- Product Left Gallery -->
        <rect x="40" y="100" width="380" height="340" rx="12" fill="#1e293b" stroke="#334155" stroke-width="2"/>
        <circle cx="230" cy="240" r="50" fill="#334155"/>
        <rect x="40" y="460" width="70" height="70" rx="8" fill="#334155"/>
        <rect x="120" y="460" width="70" height="70" rx="8" fill="#334155"/>
        <rect x="200" y="460" width="70" height="70" rx="8" fill="#334155"/>
        <!-- Product Right Info -->
        <rect x="450" y="100" width="120" height="18" rx="4" fill="#a855f7"/>
        <rect x="450" y="130" width="350" height="32" rx="6" fill="#f8fafc"/>
        <rect x="450" y="175" width="140" height="26" rx="4" fill="#10b981"/>
        <rect x="450" y="220" width="360" height="14" rx="3" fill="#94a3b8"/>
        <rect x="450" y="240" width="320" height="14" rx="3" fill="#94a3b8"/>
        <!-- Color Selector -->
        <circle cx="465" cy="290" r="14" fill="#ef4444"/>
        <circle cx="505" cy="290" r="14" fill="#3b82f6"/>
        <circle cx="545" cy="290" r="14" fill="#10b981"/>
        <!-- CTA Button & Quantity -->
        <rect x="450" y="340" width="80" height="42" rx="8" fill="#1e293b" stroke="#475569" stroke-width="2"/>
        <rect x="545" y="340" width="240" height="42" rx="8" fill="#6366f1"/>
        <!-- Guarantee Box -->
        <rect x="450" y="410" width="340" height="100" rx="10" fill="#1e293b" stroke="#334155" stroke-dasharray="4 4"/>
      </svg>`
    },
    auth: {
      name: 'login_modal_wireframe.png',
      width: 700,
      height: 600,
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="700" height="600" viewBox="0 0 700 600" fill="#090a0f">
        <rect width="100%" height="100%" fill="#090a0f"/>
        <!-- Centered Modal Card -->
        <rect x="130" y="40" width="440" height="520" rx="16" fill="#181b24" stroke="#6366f1" stroke-width="2"/>
        <circle cx="350" cy="90" r="24" fill="#6366f1"/>
        <rect x="230" y="130" width="240" height="24" rx="6" fill="#f8fafc"/>
        <rect x="260" y="162" width="180" height="14" rx="4" fill="#64748b"/>
        <!-- Input 1 Email -->
        <rect x="170" y="200" width="80" height="12" rx="3" fill="#94a3b8"/>
        <rect x="170" y="220" width="360" height="42" rx="8" fill="#0f172a" stroke="#334155" stroke-width="1.5"/>
        <!-- Input 2 Password -->
        <rect x="170" y="280" width="90" height="12" rx="3" fill="#94a3b8"/>
        <rect x="170" y="300" width="360" height="42" rx="8" fill="#0f172a" stroke="#334155" stroke-width="1.5"/>
        <!-- Remember Me Checkbox & Forgot Password -->
        <rect x="170" y="360" width="16" height="16" rx="4" fill="#6366f1"/>
        <rect x="195" y="362" width="90" height="12" rx="3" fill="#94a3b8"/>
        <rect x="420" y="362" width="110" height="12" rx="3" fill="#8b5cf6"/>
        <!-- Submit Button -->
        <rect x="170" y="400" width="360" height="44" rx="8" fill="#6366f1"/>
        <!-- Social OAuth Row -->
        <rect x="170" y="470" width="170" height="38" rx="8" fill="#1e293b" stroke="#334155"/>
        <rect x="360" y="470" width="170" height="38" rx="8" fill="#1e293b" stroke="#334155"/>
      </svg>`
    },
    dashboard: {
      name: 'analytics_dashboard_wireframe.png',
      width: 960,
      height: 600,
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600" viewBox="0 0 960 600" fill="#0b0f19">
        <rect width="100%" height="100%" fill="#0b0f19"/>
        <!-- Left Sidebar -->
        <rect x="20" y="20" width="180" height="560" rx="12" fill="#111827" stroke="#1f2937"/>
        <rect x="40" y="40" width="100" height="24" rx="6" fill="#6366f1"/>
        <rect x="40" y="100" width="140" height="32" rx="6" fill="#374151"/>
        <rect x="40" y="145" width="140" height="32" rx="6" fill="#1f2937"/>
        <rect x="40" y="190" width="140" height="32" rx="6" fill="#1f2937"/>
        <rect x="40" y="235" width="140" height="32" rx="6" fill="#1f2937"/>
        <!-- Top Nav Header -->
        <rect x="220" y="20" width="720" height="50" rx="10" fill="#111827" stroke="#1f2937"/>
        <rect x="240" y="32" width="220" height="26" rx="6" fill="#1f2937"/>
        <circle cx="910" cy="45" r="16" fill="#8b5cf6"/>
        <!-- 3 Stat Metrics Cards -->
        <rect x="220" y="90" width="220" height="110" rx="10" fill="#111827" stroke="#374151"/>
        <rect x="240" y="110" width="90" height="14" rx="3" fill="#9ca3af"/>
        <rect x="240" y="135" width="110" height="28" rx="6" fill="#f9fafb"/>
        <rect x="240" y="172" width="70" height="12" rx="3" fill="#10b981"/>

        <rect x="470" y="90" width="220" height="110" rx="10" fill="#111827" stroke="#374151"/>
        <rect x="490" y="110" width="90" height="14" rx="3" fill="#9ca3af"/>
        <rect x="490" y="135" width="110" height="28" rx="6" fill="#f9fafb"/>
        <rect x="490" y="172" width="70" height="12" rx="3" fill="#10b981"/>

        <rect x="720" y="90" width="220" height="110" rx="10" fill="#111827" stroke="#374151"/>
        <rect x="740" y="110" width="90" height="14" rx="3" fill="#9ca3af"/>
        <rect x="740" y="135" width="110" height="28" rx="6" fill="#f9fafb"/>
        <rect x="740" y="172" width="70" height="12" rx="3" fill="#ec4899"/>
        <!-- Main Chart & Activity Table -->
        <rect x="220" y="220" width="460" height="220" rx="10" fill="#111827" stroke="#1f2937"/>
        <polyline points="240,400 320,340 400,360 480,280 560,310 640,250" fill="none" stroke="#6366f1" stroke-width="4"/>
        <rect x="700" y="220" width="240" height="220" rx="10" fill="#111827" stroke="#1f2937"/>
        <!-- Recent Orders Table -->
        <rect x="220" y="460" width="720" height="120" rx="10" fill="#111827" stroke="#1f2937"/>
      </svg>`
    }
  };

  function loadSampleSketch(key) {
    const sample = sampleWireframes[key];
    if (!sample) return;

    sampleChips.forEach(c => {
      if (c.dataset.sample === key) {
        c.classList.add('active');
      } else {
        c.classList.remove('active');
      }
    });

    const dataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(sample.svg)}`;
    state.currentImage = {
      dataUrl,
      mimeType: 'image/svg+xml',
      name: sample.name,
      size: sample.svg.length,
      width: sample.width,
      height: sample.height
    };
    updateImagePreviewUI();
    showToast(`Loaded sample wireframe: ${sample.name}`, 'info');
  }

  sampleChips.forEach(chip => {
    chip.addEventListener('click', () => {
      loadSampleSketch(chip.dataset.sample);
    });
  });

  heroSampleBtn?.addEventListener('click', () => {
    document.getElementById('upload').scrollIntoView({ behavior: 'smooth' });
    loadSampleSketch('landing');
  });

  heroUploadBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('upload').scrollIntoView({ behavior: 'smooth' });
  });

  // ==========================================
  // 6. Multi-Step Pipeline Animation & Generation
  // ==========================================
  let progressInterval = null;

  function startProgressPipeline() {
    const stepIds = ['step-vision', 'step-html', 'step-css', 'step-js', 'step-docs'];
    let currentIdx = 0;

    // Reset steps
    stepIds.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.className = 'pipeline-step';
    });

    const firstEl = document.getElementById(stepIds[0]);
    if (firstEl) firstEl.className = 'pipeline-step active';

    progressInterval = setInterval(() => {
      if (currentIdx < stepIds.length - 1) {
        const prevEl = document.getElementById(stepIds[currentIdx]);
        if (prevEl) prevEl.className = 'pipeline-step done';

        currentIdx++;
        const nextEl = document.getElementById(stepIds[currentIdx]);
        if (nextEl) nextEl.className = 'pipeline-step active';
      }
    }, 1800);
  }

  function finishProgressPipeline() {
    if (progressInterval) clearInterval(progressInterval);
    const stepIds = ['step-vision', 'step-html', 'step-css', 'step-js', 'step-docs'];
    stepIds.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.className = 'pipeline-step done';
    });
  }

  async function generateWebsite() {
    if (!state.currentImage) {
      showToast('Please upload or select a sketch first.', 'warning');
      return;
    }

    if (state.isGenerating) return;
    state.isGenerating = true;

    // UI state transitions
    btnGenerate.disabled = true;
    generateBtnText.textContent = 'Generating Website...';
    loadingSection.classList.remove('hidden');
    resultsSection.classList.add('hidden');
    loadingSection.scrollIntoView({ behavior: 'smooth' });

    startProgressPipeline();

    const customPrompt = customPromptInput.value.trim();

    try {
      const response = await fetch('/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          image: state.currentImage.dataUrl,
          mimeType: state.currentImage.mimeType,
          prompt: customPrompt
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        if (data.code === 'MISSING_API_KEY') {
          openApiModal();
        }
        throw new Error(data.error || 'Server returned an error generating code.');
      }

      finishProgressPipeline();

      // Store generated code
      state.generatedCode = {
        html: data.html || '',
        css: data.css || '',
        javascript: data.javascript || '',
        documentation: data.documentation || ''
      };

      // Populate Code Viewers & Line counters
      codeHtml.textContent = state.generatedCode.html;
      codeCss.textContent = state.generatedCode.css;
      codeJs.textContent = state.generatedCode.javascript;

      htmlLinesCount.textContent = `${state.generatedCode.html.split('\n').length} lines`;
      cssLinesCount.textContent = `${state.generatedCode.css.split('\n').length} lines`;
      jsLinesCount.textContent = `${state.generatedCode.javascript.split('\n').length} lines`;

      // Render Documentation Markdown
      docsContent.innerHTML = renderSimpleMarkdown(state.generatedCode.documentation);

      // Render Sandboxed Live Preview
      renderLivePreview();

      // Switch to Results
      setTimeout(() => {
        loadingSection.classList.add('hidden');
        resultsSection.classList.remove('hidden');
        switchTab('preview');
        resultsSection.scrollIntoView({ behavior: 'smooth' });
        showToast('Website generated successfully!', 'success');
      }, 400);

    } catch (err) {
      console.error('Generation Error:', err);
      finishProgressPipeline();
      loadingSection.classList.add('hidden');
      showToast(err.message || 'Failed to generate website. Please try again.', 'error', 6000);
    } finally {
      state.isGenerating = false;
      btnGenerate.disabled = false;
      generateBtnText.textContent = 'Generate Website';
    }
  }

  btnGenerate.addEventListener('click', generateWebsite);

  // ==========================================
  // 7. Live Preview Sandbox Renderer
  // ==========================================
  function renderLivePreview() {
    const { html, css, javascript } = state.generatedCode;

    // Build standalone HTML bundle
    const fullHtmlBundle = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Fira+Code:wght@400;500&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <style>
    /* Reset & Sandbox Isolation Styles */
    *, *::before, *::after { box-sizing: border-box; }
    body { margin: 0; padding: 0; font-family: 'Inter', sans-serif; }
    ${css}
  </style>
</head>
<body>
  ${html}
  <script>
    (function() {
      try {
        ${javascript}
      } catch (err) {
        console.warn('[Sandbox Generated Script Warning]:', err);
      }
    })();
  <\/script>
</body>
</html>`;

    previewIframe.srcdoc = fullHtmlBundle;
  }

  btnReloadPreview?.addEventListener('click', () => {
    renderLivePreview();
    showToast('Preview refreshed', 'info');
  });

  btnPopoutPreview?.addEventListener('click', () => {
    const { html, css, javascript } = state.generatedCode;
    const fullHtmlBundle = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Sketch2Web - Live Generated Website</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <style>${css}</style>
</head>
<body>
  ${html}
  <script>${javascript}<\/script>
</body>
</html>`;

    const blob = new Blob([fullHtmlBundle], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  });

  // Viewport Switcher
  vpButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const vp = btn.dataset.viewport;
      vpButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      previewFrameWrapper.className = `preview-frame-wrapper viewport-${vp}`;
      state.activeViewport = vp;
    });
  });

  // ==========================================
  // 8. Tabs & Code Viewer Controller
  // ==========================================
  function switchTab(tabKey) {
    state.activeTab = tabKey;

    tabButtons.forEach(btn => {
      const isSelected = btn.dataset.tab === tabKey;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    });

    tabPanes.forEach(pane => {
      pane.classList.toggle('active', pane.id === `tab-pane-${tabKey}`);
    });

    // Update Tab Context Buttons
    if (tabKey === 'preview') {
      tabCopyLabel.textContent = 'Copy All';
      tabDownloadLabel.textContent = 'Download HTML';
    } else if (tabKey === 'html') {
      tabCopyLabel.textContent = 'Copy HTML';
      tabDownloadLabel.textContent = 'Download HTML';
    } else if (tabKey === 'css') {
      tabCopyLabel.textContent = 'Copy CSS';
      tabDownloadLabel.textContent = 'Download CSS';
    } else if (tabKey === 'js') {
      tabCopyLabel.textContent = 'Copy JS';
      tabDownloadLabel.textContent = 'Download JS';
    } else if (tabKey === 'docs') {
      tabCopyLabel.textContent = 'Copy Docs';
      tabDownloadLabel.textContent = 'Download Docs';
    }
  }

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      switchTab(btn.dataset.tab);
    });
  });

  // Tab Copy Handler
  btnTabCopy.addEventListener('click', async () => {
    let contentToCopy = '';
    const tab = state.activeTab;

    if (tab === 'preview') {
      contentToCopy = `<!-- HTML -->\n${state.generatedCode.html}\n\n/* CSS */\n${state.generatedCode.css}\n\n// JavaScript\n${state.generatedCode.javascript}`;
    } else if (tab === 'html') {
      contentToCopy = state.generatedCode.html;
    } else if (tab === 'css') {
      contentToCopy = state.generatedCode.css;
    } else if (tab === 'js') {
      contentToCopy = state.generatedCode.javascript;
    } else if (tab === 'docs') {
      contentToCopy = state.generatedCode.documentation;
    }

    if (!contentToCopy) {
      showToast('No content to copy', 'warning');
      return;
    }

    try {
      await navigator.clipboard.writeText(contentToCopy);
      const originalText = tabCopyLabel.textContent;
      tabCopyLabel.textContent = 'Copied!';
      showToast('Copied to clipboard!', 'success');
      setTimeout(() => {
        tabCopyLabel.textContent = originalText;
      }, 2000);
    } catch (err) {
      showToast('Failed to copy to clipboard', 'error');
    }
  });

  // Tab Download Handler
  btnTabDownload.addEventListener('click', () => {
    const tab = state.activeTab;
    if (tab === 'html' || tab === 'preview') {
      downloadFile('index.html', state.generatedCode.html, 'text/html');
    } else if (tab === 'css') {
      downloadFile('style.css', state.generatedCode.css, 'text/css');
    } else if (tab === 'js') {
      downloadFile('script.js', state.generatedCode.javascript, 'application/javascript');
    } else if (tab === 'docs') {
      downloadFile('DOCUMENTATION.md', state.generatedCode.documentation, 'text/markdown');
    }
  });

  function downloadFile(filename, content, mimeType) {
    if (!content) {
      showToast('No content to download', 'warning');
      return;
    }
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${filename}`, 'success');
  }

  // Full Project Bundle Downloader
  btnDownloadBundle?.addEventListener('click', () => {
    const { html, css, javascript, documentation } = state.generatedCode;
    if (!html) {
      showToast('Please generate a website first', 'warning');
      return;
    }

    // Download standalone index.html
    const bundleHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Generated Website - Sketch2Web</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <style>
${css}
  </style>
</head>
<body>
${html}
  <script>
${javascript}
  <\/script>
</body>
</html>`;

    downloadFile('index.html', bundleHtml, 'text/html');
    setTimeout(() => {
      downloadFile('style.css', css, 'text/css');
    }, 250);
    setTimeout(() => {
      downloadFile('script.js', javascript, 'application/javascript');
    }, 500);
    setTimeout(() => {
      downloadFile('DOCUMENTATION.md', documentation, 'text/markdown');
    }, 750);

    showToast('Triggered download for all project files!', 'success');
  });

  btnGenerateAgain?.addEventListener('click', () => {
    document.getElementById('upload').scrollIntoView({ behavior: 'smooth' });
    showToast('Ready for your next sketch!', 'info');
  });

  // ==========================================
  // 9. Lightweight Markdown Renderer
  // ==========================================
  function renderSimpleMarkdown(markdown) {
    if (!markdown) return '<p>No documentation available.</p>';

    let html = markdown
      // Escape HTML tags to prevent XSS
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      // Headers
      .replace(/^### (.*$)/gim, '<h3>$1</h3>')
      .replace(/^## (.*$)/gim, '<h2>$1</h2>')
      .replace(/^# (.*$)/gim, '<h1>$1</h1>')
      // Bold & Italic
      .replace(/\*\*(.*?)\*\*/gim, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/gim, '<em>$1</em>')
      // Inline Code
      .replace(/`([^`]+)`/gim, '<code>$1</code>')
      // Unordered lists
      .replace(/^\s*[\-\*]\s+(.*$)/gim, '<li>$1</li>')
      // Paragraphs & Line Breaks
      .replace(/\n\n+/g, '</p><p>')
      .replace(/\n/g, '<br>');

    // Wrap list items in <ul>
    html = html.replace(/(<li>.*<\/li>)/gis, '<ul>$1</ul>');

    return `<p>${html}</p>`;
  }

  // ==========================================
  // 10. Initialization
  // ==========================================
  checkServerHealth();
  updateImagePreviewUI();
});
