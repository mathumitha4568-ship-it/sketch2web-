import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '30mb' }));
app.use(express.urlencoded({ extended: true, limit: '30mb' }));

// Serve static frontend assets
app.use(express.static(path.join(__dirname, 'public')));

// Primary AI Vision System Instruction
const SYSTEM_INSTRUCTION = `You are a Principal Frontend Architect and UI/UX Designer.
Your task is to analyze a hand-drawn UI sketch, wireframe, or screenshot, and convert it into a complete, modern, responsive, and functional frontend website.

Analyze the image to identify all components:
1. Navigation bar & brand logo
2. Header / Hero section & Call to Action (CTA)
3. Content sections, layout grids, columns
4. Cards, feature lists, pricing tables, testimonials
5. Input fields, search bars, contact forms, checkboxes, selects
6. Buttons (primary, secondary, icon buttons)
7. Media placeholders (images, avatars, icons)
8. Footer with links, social icons, and copyright
9. Typography hierarchy, spacing, alignment, and visual balance
10. Responsive layout strategy (Desktop, Tablet, Mobile)

Generate production-grade code adhering to:
- HTML5: Clean, semantic elements (<header>, <nav>, <main>, <section>, <article>, <aside>, <footer>, <button>, <form>, <input>, <label>), accessible ARIA attributes, semantic class names. Use Unsplash image URLs (e.g., https://images.unsplash.com/photo-...) or SVG placeholders for images. Use Lucide or SVG icons where appropriate.
- CSS3: Modern CSS with CSS custom properties (variables) for palette, clean Flexbox and Grid layouts, smooth hover & focus transitions, beautiful cards with subtle borders/shadows, and explicit media queries for tablet (@media (max-width: 900px)) and mobile (@media (max-width: 600px)). Do NOT write inline styles.
- JavaScript: Meaningful vanilla JavaScript making the page truly functional. Include form submission handling (with input validation and feedback alerts), mobile menu hamburger toggles, interactive tab/filter switching if applicable, modal triggers, and button click ripple/feedback effects.
- Documentation: Markdown-formatted architecture documentation explaining the detected layout structure, key components, responsive design decisions, and suggested enhancements.

CRITICAL FORMAT REQUIREMENT:
You MUST respond with valid, parseable JSON matching this exact structure:
{
  "html": "<!DOCTYPE html>\\n<html lang=\\"en\\">...</html>",
  "css": "/* Modern CSS */\\n:root { ... }...",
  "javascript": "// Vanilla JavaScript\\ndocument.addEventListener('DOMContentLoaded', () => { ... });",
  "documentation": "### Layout Structure\\n- **Navigation Bar**: ...\\n\\n### Detected Components\\n- ...\\n\\n### Responsive Strategy\\n- ..."
}

DO NOT wrap your JSON response in markdown code blocks like \`\`\`json. Return raw JSON text only. Ensure all quotes and newlines inside the JSON strings are properly escaped.`;

/**
 * Helper to clean and parse JSON response from Gemini
 */
function cleanAndParseJSON(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('Empty response received from AI model');
  }

  let cleaned = rawText.trim();

  // Strip markdown code fences if Gemini included them despite instructions
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.replace(/^```json\s*/i, '');
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```\s*/, '');
  }
  if (cleaned.endsWith('```')) {
    cleaned = cleaned.replace(/```\s*$/, '');
  }

  cleaned = cleaned.trim();

  try {
    return JSON.parse(cleaned);
  } catch (err) {
    // Attempt regex extraction of JSON object if there's conversational text around it
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[0]);
      } catch (nestedErr) {
        console.error('Failed secondary JSON extraction parse:', nestedErr.message);
      }
    }
    throw new Error(`Failed to parse AI output as JSON: ${err.message}. Raw output snippet: ${cleaned.slice(0, 200)}...`);
  }
}

/**
 * Built-in Sample Generation Presets (Used for instant testing when API key is pending)
 */
function getDemoPresetCode(prompt = '') {
  const p = prompt.toLowerCase();
  
  if (p.includes('product') || p.includes('commerce') || p.includes('shop')) {
    return {
      html: `<header class="site-header">
  <div class="container nav-wrapper">
    <a href="#" class="brand-logo">LUMEN<span>STUDIO</span></a>
    <nav class="nav-menu">
      <a href="#">Catalog</a>
      <a href="#">Accessories</a>
      <a href="#">Support</a>
    </nav>
    <div class="cart-pill">
      <i class="fa-solid fa-bag-shopping"></i>
      <span id="cart-count" class="cart-badge">0</span>
    </div>
  </div>
</header>

<main class="product-page container">
  <div class="product-grid">
    <div class="product-gallery">
      <div class="main-image-wrap">
        <img id="main-product-img" src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80" alt="Wireless Noise-Cancelling Headphones">
      </div>
      <div class="thumb-row">
        <button class="thumb active" data-img="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80">
          <img src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=200&auto=format&fit=crop&q=80" alt="Thumbnail 1">
        </button>
        <button class="thumb" data-img="https://images.unsplash.com/photo-1484704849700-f032a568e944?w=800&auto=format&fit=crop&q=80">
          <img src="https://images.unsplash.com/photo-1484704849700-f032a568e944?w=200&auto=format&fit=crop&q=80" alt="Thumbnail 2">
        </button>
        <button class="thumb" data-img="https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=800&auto=format&fit=crop&q=80">
          <img src="https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=200&auto=format&fit=crop&q=80" alt="Thumbnail 3">
        </button>
      </div>
    </div>

    <div class="product-details">
      <span class="category-tag">Premium Audio</span>
      <h1 class="product-title">SonicPro Ultra Wireless ANC Headphones</h1>
      <div class="rating-row">
        <div class="stars">
          <i class="fa-solid fa-star"></i>
          <i class="fa-solid fa-star"></i>
          <i class="fa-solid fa-star"></i>
          <i class="fa-solid fa-star"></i>
          <i class="fa-solid fa-star-half-stroke"></i>
        </div>
        <span class="review-count">(128 verified reviews)</span>
      </div>

      <div class="price-box">
        <span class="current-price">$249.00</span>
        <span class="original-price">$329.00</span>
        <span class="save-badge">Save 24%</span>
      </div>

      <p class="description">
        Engineered with custom 40mm titanium dynamic drivers and hybrid active noise cancellation for pristine acoustic clarity and deep bass response.
      </p>

      <div class="option-group">
        <label>Color Finish:</label>
        <div class="color-options">
          <button class="color-btn active" data-color="Space Black" style="background:#1e293b;"></button>
          <button class="color-btn" data-color="Silver Mist" style="background:#e2e8f0;"></button>
          <button class="color-btn" data-color="Midnight Navy" style="background:#1e3a8a;"></button>
        </div>
        <span id="selected-color-label" class="color-label">Space Black</span>
      </div>

      <div class="action-row">
        <div class="quantity-picker">
          <button type="button" id="btn-qty-minus">-</button>
          <input type="number" id="qty-input" value="1" min="1" max="10" readonly>
          <button type="button" id="btn-qty-plus">+</button>
        </div>
        <button type="button" id="btn-add-cart" class="btn-cta">
          <i class="fa-solid fa-cart-shopping"></i>
          <span>Add to Cart</span>
        </button>
      </div>

      <div class="perks-list">
        <div class="perk"><i class="fa-solid fa-truck-fast"></i> Free 2-day delivery</div>
        <div class="perk"><i class="fa-solid fa-shield-halved"></i> 2-Year Full Warranty</div>
        <div class="perk"><i class="fa-solid fa-rotate-left"></i> 30-Day Money Back Guarantee</div>
      </div>
    </div>
  </div>
</main>`,
      css: `:root {
  --primary: #6366f1;
  --primary-hover: #4f46e5;
  --bg: #0b0f19;
  --card-bg: #111827;
  --text: #f9fafb;
  --text-muted: #9ca3af;
  --border: #1f2937;
  --accent: #10b981;
}

body {
  background: var(--bg);
  color: var(--text);
  font-family: 'Inter', system-ui, sans-serif;
  margin: 0;
  line-height: 1.5;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 24px;
}

.site-header {
  border-bottom: 1px solid var(--border);
  padding: 16px 0;
  background: rgba(11, 15, 25, 0.8);
  backdrop-filter: blur(12px);
  position: sticky;
  top: 0;
  z-index: 50;
}

.nav-wrapper {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.brand-logo {
  font-size: 1.25rem;
  font-weight: 800;
  color: #fff;
  text-decoration: none;
  letter-spacing: -0.02em;
}

.brand-logo span { color: var(--primary); }

.nav-menu { display: flex; gap: 24px; }
.nav-menu a {
  color: var(--text-muted);
  text-decoration: none;
  font-weight: 500;
  transition: color 0.2s;
}
.nav-menu a:hover { color: #fff; }

.cart-pill {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #1f2937;
  padding: 8px 16px;
  border-radius: 20px;
  cursor: pointer;
}

.cart-badge {
  background: var(--primary);
  color: #fff;
  font-size: 0.75rem;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 10px;
}

.product-page {
  padding: 48px 24px;
}

.product-grid {
  display: grid;
  grid-template-columns: 1fr 1.1fr;
  gap: 48px;
  align-items: start;
}

.main-image-wrap {
  background: var(--card-bg);
  border: 1px solid var(--border);
  border-radius: 16px;
  overflow: hidden;
  height: 420px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.main-image-wrap img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s;
}

.thumb-row {
  display: flex;
  gap: 12px;
  margin-top: 16px;
}

.thumb {
  width: 80px;
  height: 80px;
  border-radius: 8px;
  border: 2px solid var(--border);
  overflow: hidden;
  cursor: pointer;
  background: transparent;
  padding: 0;
}

.thumb.active { border-color: var(--primary); }
.thumb img { width: 100%; height: 100%; object-fit: cover; }

.category-tag {
  color: var(--primary);
  font-weight: 700;
  font-size: 0.85rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.product-title {
  font-size: 2rem;
  font-weight: 800;
  margin: 8px 0 12px 0;
  line-height: 1.2;
}

.rating-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
}

.stars { color: #f59e0b; font-size: 0.9rem; }
.review-count { color: var(--text-muted); font-size: 0.85rem; }

.price-box {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 20px;
}

.current-price { font-size: 2rem; font-weight: 800; color: #fff; }
.original-price { font-size: 1.2rem; color: var(--text-muted); text-decoration: line-through; }
.save-badge {
  background: rgba(16, 185, 129, 0.15);
  color: var(--accent);
  border: 1px solid rgba(16, 185, 129, 0.3);
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 0.8rem;
  font-weight: 700;
}

.description {
  color: var(--text-muted);
  line-height: 1.6;
  margin-bottom: 24px;
}

.option-group { margin-bottom: 24px; }
.option-group label { display: block; font-weight: 600; font-size: 0.9rem; margin-bottom: 8px; }

.color-options { display: flex; gap: 10px; }
.color-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 2px solid transparent;
  cursor: pointer;
  outline: none;
}
.color-btn.active { border-color: #fff; box-shadow: 0 0 0 2px var(--primary); }
.color-label { display: inline-block; margin-top: 6px; font-size: 0.85rem; color: var(--text-muted); }

.action-row {
  display: flex;
  gap: 16px;
  margin-bottom: 32px;
}

.quantity-picker {
  display: flex;
  align-items: center;
  background: var(--card-bg);
  border: 1px solid var(--border);
  border-radius: 8px;
}

.quantity-picker button {
  background: transparent;
  border: none;
  color: #fff;
  font-size: 1.1rem;
  padding: 10px 16px;
  cursor: pointer;
}

.quantity-picker input {
  width: 40px;
  background: transparent;
  border: none;
  color: #fff;
  text-align: center;
  font-weight: 700;
  outline: none;
}

.btn-cta {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: var(--primary);
  color: #fff;
  border: none;
  padding: 14px 24px;
  border-radius: 8px;
  font-weight: 700;
  font-size: 1rem;
  cursor: pointer;
  transition: background 0.2s, transform 0.1s;
}

.btn-cta:hover { background: var(--primary-hover); transform: translateY(-1px); }

.perks-list {
  border-top: 1px solid var(--border);
  padding-top: 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.perk { display: flex; align-items: center; gap: 10px; font-size: 0.88rem; color: var(--text-muted); }
.perk i { color: var(--primary); }

@media (max-width: 900px) {
  .product-grid { grid-template-columns: 1fr; gap: 32px; }
  .nav-menu { display: none; }
}`,
      javascript: `document.addEventListener('DOMContentLoaded', () => {
  let cartCount = 0;
  const cartBadge = document.getElementById('cart-count');
  const mainImg = document.getElementById('main-product-img');
  const thumbs = document.querySelectorAll('.thumb');
  const colorBtns = document.querySelectorAll('.color-btn');
  const colorLabel = document.getElementById('selected-color-label');
  const qtyInput = document.getElementById('qty-input');
  const btnMinus = document.getElementById('btn-qty-minus');
  const btnPlus = document.getElementById('btn-qty-plus');
  const btnAddCart = document.getElementById('btn-add-cart');

  // Gallery Thumbnail Switcher
  thumbs.forEach(thumb => {
    thumb.addEventListener('click', () => {
      thumbs.forEach(t => t.classList.remove('active'));
      thumb.classList.add('active');
      mainImg.src = thumb.dataset.img;
    });
  });

  // Color Selector
  colorBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      colorBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      colorLabel.textContent = btn.dataset.color;
    });
  });

  // Quantity Counter
  btnMinus.addEventListener('click', () => {
    let val = parseInt(qtyInput.value, 10);
    if (val > 1) qtyInput.value = val - 1;
  });

  btnPlus.addEventListener('click', () => {
    let val = parseInt(qtyInput.value, 10);
    if (val < 10) qtyInput.value = val + 1;
  });

  // Add to Cart
  btnAddCart.addEventListener('click', () => {
    const qty = parseInt(qtyInput.value, 10);
    cartCount += qty;
    cartBadge.textContent = cartCount;
    
    // Button Feedback
    const origText = btnAddCart.innerHTML;
    btnAddCart.innerHTML = '<i class="fa-solid fa-check"></i> <span>Added to Cart!</span>';
    btnAddCart.style.background = '#10b981';
    
    setTimeout(() => {
      btnAddCart.innerHTML = origText;
      btnAddCart.style.background = '';
    }, 1500);
  });
});`,
      documentation: `### Layout Structure
- **Navigation Bar**: Clean sticky header with brand logo, product categories, and dynamic shopping bag badge.
- **Product Gallery**: High-resolution interactive media viewer with reactive thumbnail switcher.
- **Product Details**: Typography hierarchy featuring rating stars, price discount tag, color finish radio selectors, and interactive quantity stepper.
- **CTA & Trust Badges**: One-click add-to-cart action with real-time feedback and warranty/shipping guarantees.

### Detected Components
- 1 × Responsive Sticky Navbar with Cart Badge
- 1 × Multi-image Gallery with Thumbnail Selector
- 1 × Color Swatch Selector
- 1 × Quantity Stepper Controller
- 1 × Primary Call to Action Button
- 3 × Guarantee / Perk Badges

### Responsive Strategy
- **Desktop (1024px+)**: Dual-column 50/50 split layout.
- **Tablet & Mobile (<900px)**: Columns stack vertically with full-width action buttons and optimized touch targets.`
    };
  }

  // Default: SaaS Landing Page
  return {
    html: `<header class="navbar">
  <div class="container nav-content">
    <a href="#" class="brand">
      <div class="brand-logo"><i class="fa-solid fa-bolt"></i></div>
      <span class="brand-name">Nova<span>Cloud</span></span>
    </a>
    <nav class="nav-links">
      <a href="#features">Features</a>
      <a href="#solutions">Solutions</a>
      <a href="#pricing">Pricing</a>
      <a href="#company">Company</a>
    </nav>
    <div class="nav-cta">
      <a href="#login" class="btn-ghost">Sign In</a>
      <a href="#get-started" class="btn-primary">Start Free Trial</a>
    </div>
  </div>
</header>

<main>
  <!-- Hero Section -->
  <section class="hero-section">
    <div class="container hero-container">
      <div class="hero-text">
        <div class="badge">🚀 Next-Gen Autonomous Cloud Infrastructure</div>
        <h1>Scale Your Systems Faster with <span class="gradient-title">Intelligent Automation</span></h1>
        <p class="subtitle">
          Deploy, monitor, and scale distributed microservices effortlessly. Cut cloud infrastructure bills by 40% with automated resource orchestration.
        </p>
        <div class="hero-form">
          <input type="email" id="hero-email" placeholder="Enter your work email..." required>
          <button type="button" id="btn-hero-submit" class="btn-primary">Get Started Free</button>
        </div>
        <div class="social-proof">
          <span>Trusted by 10,000+ engineering teams worldwide</span>
        </div>
      </div>
      <div class="hero-visual">
        <div class="glass-card mockup-window">
          <div class="window-header">
            <span class="dot red"></span>
            <span class="dot yellow"></span>
            <span class="dot green"></span>
            <span class="window-title">cloud-cluster-v2.novacloud</span>
          </div>
          <div class="window-content">
            <div class="stat-row">
              <div class="stat-pill">
                <span class="stat-num">99.99%</span>
                <span class="stat-lbl">Uptime SLA</span>
              </div>
              <div class="stat-pill">
                <span class="stat-num">12ms</span>
                <span class="stat-lbl">Global Latency</span>
              </div>
            </div>
            <div class="chart-mockup">
              <div class="bar" style="height: 45%;"></div>
              <div class="bar" style="height: 70%;"></div>
              <div class="bar" style="height: 55%;"></div>
              <div class="bar" style="height: 88%;"></div>
              <div class="bar highlight" style="height: 100%;"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- 3 Feature Cards Grid -->
  <section id="features" class="features-section">
    <div class="container">
      <div class="section-heading">
        <span class="section-tag">Core Capabilities</span>
        <h2>Built for High-Velocity Engineering Teams</h2>
        <p>Everything you need to orchestrate workloads at enterprise scale.</p>
      </div>

      <div class="cards-grid">
        <div class="feature-card">
          <div class="card-icon-circle indigo">
            <i class="fa-solid fa-server"></i>
          </div>
          <h3>Zero-Config Deployments</h3>
          <p>Push code via Git and let our auto-provisioning engine handle Docker builds, DNS routing, and SSL certificates automatically.</p>
          <a href="#" class="card-link">Learn more &rarr;</a>
        </div>

        <div class="feature-card featured">
          <div class="card-icon-circle purple">
            <i class="fa-solid fa-chart-line"></i>
          </div>
          <h3>Real-Time Observability</h3>
          <p>Instant telemetry, distributed tracing, and automated anomaly detection powered by machine learning algorithms.</p>
          <a href="#" class="card-link">Learn more &rarr;</a>
        </div>

        <div class="feature-card">
          <div class="card-icon-circle rose">
            <i class="fa-solid fa-shield-virus"></i>
          </div>
          <h3>Zero-Trust Security</h3>
          <p>Automated mutual TLS, encrypted secret management, and compliance scanning for SOC2 and HIPAA readiness.</p>
          <a href="#" class="card-link">Learn more &rarr;</a>
        </div>
      </div>
    </div>
  </section>
</main>

<footer class="site-footer">
  <div class="container footer-grid">
    <div class="footer-col">
      <div class="brand">
        <div class="brand-logo"><i class="fa-solid fa-bolt"></i></div>
        <span class="brand-name">Nova<span>Cloud</span></span>
      </div>
      <p class="footer-desc">Next-generation cloud infrastructure platform.</p>
    </div>
    <div class="footer-col">
      <h4>Product</h4>
      <a href="#">Compute Engine</a>
      <a href="#">Kubernetes Fabric</a>
      <a href="#">Global Edge CDN</a>
    </div>
    <div class="footer-col">
      <h4>Resources</h4>
      <a href="#">Documentation</a>
      <a href="#">API Reference</a>
      <a href="#">System Status</a>
    </div>
    <div class="footer-col">
      <h4>Company</h4>
      <a href="#">About Us</a>
      <a href="#">Careers</a>
      <a href="#">Privacy Policy</a>
    </div>
  </div>
  <div class="container footer-bottom">
    <span>&copy; 2026 NovaCloud Systems Inc. All rights reserved.</span>
  </div>
</footer>`,
    css: `:root {
  --bg: #090b10;
  --bg-card: #121620;
  --primary: #6366f1;
  --primary-hover: #4f46e5;
  --purple: #8b5cf6;
  --text: #f8fafc;
  --text-muted: #94a3b8;
  --border: rgba(255, 255, 255, 0.08);
  --gradient: linear-gradient(135deg, #6366f1, #8b5cf6, #ec4899);
}

* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: var(--bg); color: var(--text); font-family: 'Inter', sans-serif; line-height: 1.6; }

.container { max-width: 1200px; margin: 0 auto; padding: 0 24px; }

/* Navbar */
.navbar { padding: 18px 0; border-bottom: 1px solid var(--border); background: rgba(9, 11, 16, 0.85); backdrop-filter: blur(12px); position: sticky; top: 0; z-index: 100; }
.nav-content { display: flex; align-items: center; justify-content: space-between; }
.brand { display: flex; align-items: center; gap: 10px; text-decoration: none; color: #fff; font-weight: 800; font-size: 1.25rem; }
.brand-logo { width: 34px; height: 34px; background: var(--gradient); border-radius: 8px; display: flex; align-items: center; justify-content: center; color: #fff; }
.brand-name span { color: var(--primary); }
.nav-links { display: flex; gap: 28px; }
.nav-links a { color: var(--text-muted); text-decoration: none; font-weight: 500; font-size: 0.95rem; transition: color 0.2s; }
.nav-links a:hover { color: #fff; }
.nav-cta { display: flex; align-items: center; gap: 14px; }
.btn-ghost { color: var(--text-muted); text-decoration: none; font-weight: 600; font-size: 0.9rem; padding: 8px 14px; }
.btn-ghost:hover { color: #fff; }
.btn-primary { background: var(--gradient); color: #fff; border: none; padding: 10px 20px; border-radius: 8px; font-weight: 600; font-size: 0.92rem; cursor: pointer; text-decoration: none; transition: transform 0.2s; }
.btn-primary:hover { transform: translateY(-2px); }

/* Hero Section */
.hero-section { padding: 80px 0 60px 0; }
.hero-container { display: grid; grid-template-columns: 1.1fr 0.9fr; gap: 48px; align-items: center; }
.badge { display: inline-block; padding: 6px 14px; background: rgba(99, 102, 241, 0.12); border: 1px solid rgba(99, 102, 241, 0.3); border-radius: 20px; font-size: 0.82rem; font-weight: 600; color: #c7d2fe; margin-bottom: 20px; }
.hero-text h1 { font-size: 2.8rem; font-weight: 800; line-height: 1.2; margin-bottom: 18px; letter-spacing: -0.03em; }
.gradient-title { background: var(--gradient); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
.subtitle { font-size: 1.1rem; color: var(--text-muted); margin-bottom: 32px; }
.hero-form { display: flex; gap: 10px; max-width: 480px; margin-bottom: 20px; }
.hero-form input { flex: 1; padding: 12px 16px; background: #121620; border: 1px solid var(--border); border-radius: 8px; color: #fff; font-size: 0.95rem; outline: none; }
.hero-form input:focus { border-color: var(--primary); }
.social-proof { font-size: 0.82rem; color: var(--text-muted); }

/* Mockup Window */
.mockup-window { background: var(--bg-card); border: 1px solid var(--border); border-radius: 14px; overflow: hidden; box-shadow: 0 20px 50px rgba(0,0,0,0.5); }
.window-header { display: flex; align-items: center; gap: 8px; padding: 12px 16px; background: rgba(0,0,0,0.3); border-bottom: 1px solid var(--border); }
.dot { width: 10px; height: 10px; border-radius: 50%; }
.dot.red { background: #ef4444; } .dot.yellow { background: #f59e0b; } .dot.green { background: #10b981; }
.window-title { margin-left: 8px; font-size: 0.75rem; color: var(--text-muted); font-family: monospace; }
.window-content { padding: 24px; }
.stat-row { display: flex; gap: 16px; margin-bottom: 24px; }
.stat-pill { flex: 1; background: rgba(255,255,255,0.03); border: 1px solid var(--border); padding: 12px; border-radius: 8px; }
.stat-num { display: block; font-size: 1.4rem; font-weight: 800; color: #fff; }
.stat-lbl { font-size: 0.75rem; color: var(--text-muted); }
.chart-mockup { display: flex; align-items: flex-end; gap: 12px; height: 120px; padding: 10px; background: rgba(0,0,0,0.2); border-radius: 8px; }
.bar { flex: 1; background: rgba(99, 102, 241, 0.3); border-radius: 4px; transition: height 0.5s; }
.bar.highlight { background: var(--primary); }

/* Features */
.features-section { padding: 80px 0; }
.section-heading { text-align: center; max-width: 600px; margin: 0 auto 50px auto; }
.section-tag { font-size: 0.78rem; font-weight: 700; text-transform: uppercase; color: var(--purple); letter-spacing: 0.05em; }
.section-heading h2 { font-size: 2.2rem; font-weight: 800; margin: 10px 0; }
.section-heading p { color: var(--text-muted); }

.cards-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
.feature-card { background: var(--bg-card); border: 1px solid var(--border); border-radius: 14px; padding: 32px 24px; transition: transform 0.2s, border-color 0.2s; }
.feature-card:hover { transform: translateY(-4px); border-color: rgba(99, 102, 241, 0.4); }
.feature-card.featured { border-color: var(--primary); background: linear-gradient(180deg, rgba(99, 102, 241, 0.08) 0%, var(--bg-card) 100%); }
.card-icon-circle { width: 50px; height: 50px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 1.3rem; margin-bottom: 20px; }
.card-icon-circle.indigo { background: rgba(99, 102, 241, 0.15); color: #818cf8; }
.card-icon-circle.purple { background: rgba(139, 92, 246, 0.15); color: #a78bfa; }
.card-icon-circle.rose { background: rgba(236, 72, 153, 0.15); color: #f472b6; }
.feature-card h3 { font-size: 1.25rem; font-weight: 700; margin-bottom: 12px; }
.feature-card p { color: var(--text-muted); font-size: 0.92rem; margin-bottom: 20px; line-height: 1.6; }
.card-link { color: var(--primary); text-decoration: none; font-weight: 600; font-size: 0.9rem; }

/* Footer */
.site-footer { border-top: 1px solid var(--border); padding: 60px 0 30px 0; background: #06070a; margin-top: 60px; }
.footer-grid { display: grid; grid-template-columns: 1.5fr repeat(3, 1fr); gap: 40px; margin-bottom: 40px; }
.footer-desc { color: var(--text-muted); font-size: 0.88rem; margin-top: 12px; }
.footer-col h4 { font-size: 0.9rem; font-weight: 700; margin-bottom: 16px; color: #fff; }
.footer-col a { display: block; color: var(--text-muted); text-decoration: none; font-size: 0.88rem; margin-bottom: 10px; }
.footer-col a:hover { color: #fff; }
.footer-bottom { border-top: 1px solid var(--border); padding-top: 24px; text-align: center; color: var(--text-muted); font-size: 0.82rem; }

@media (max-width: 900px) {
  .hero-container { grid-template-columns: 1fr; }
  .cards-grid { grid-template-columns: 1fr; }
  .nav-links { display: none; }
  .footer-grid { grid-template-columns: 1fr 1fr; }
}`,
    javascript: `document.addEventListener('DOMContentLoaded', () => {
  const emailInput = document.getElementById('hero-email');
  const submitBtn = document.getElementById('btn-hero-submit');

  submitBtn.addEventListener('click', (e) => {
    e.preventDefault();
    const email = emailInput.value.trim();
    if (!email || !email.includes('@')) {
      alert('Please enter a valid email address.');
      emailInput.focus();
      return;
    }

    submitBtn.textContent = 'Account Created! 🎉';
    submitBtn.style.background = '#10b981';
    emailInput.value = '';

    setTimeout(() => {
      submitBtn.textContent = 'Get Started Free';
      submitBtn.style.background = '';
    }, 3000);
  });
});`,
    documentation: `### Layout Structure
- **Navigation Bar**: Responsive top bar containing brand logo, internal navigational anchors, authentication actions, and trial CTA.
- **Hero Section**: High-conversion landing header with headline, subtitle, lead-capture email input, and interactive live cloud dashboard mockup.
- **Features Grid**: Three modular value proposition cards highlighting zero-config deployments, real-time observability, and zero-trust security.
- **Footer**: Multi-column footer covering product links, documentation, resources, and copyright notice.

### Detected Components
- 1 × Responsive Navigation Bar
- 1 × Hero Section with Lead Capture Form
- 1 × Live Telemetry Dashboard Mockup Window
- 3 × Feature Grid Cards with Icons and Anchor Links
- 1 × 4-Column Footer Navigation

### Responsive Strategy
- **Desktop (1024px+)**: 2-column hero split with 3-column feature grid.
- **Tablet (768px-1024px)**: 2-column footer with adjusted padding.
- **Mobile (<768px)**: Single column stacked layout with touch-friendly form buttons.`
  };
}

/**
 * Health check & API status endpoint
 */
app.get('/api/health', (req, res) => {
  const hasApiKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== '' && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here');
  res.json({
    status: 'ok',
    service: 'Sketch2Web API',
    hasApiKey,
    nodeVersion: process.version,
    timestamp: new Date().toISOString()
  });
});

/**
 * Generate code from sketch handler
 */
async function handleGenerate(req, res) {
  try {
    const { image, mimeType = 'image/png', prompt: userPrompt } = req.body;

    if (!image) {
      return res.status(400).json({
        success: false,
        error: 'No image data provided. Please upload a sketch, wireframe, or screenshot.'
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    const isApiKeyConfigured = Boolean(apiKey && apiKey.trim() !== '' && apiKey !== 'your_gemini_api_key_here');

    // If API key is not configured, supply high-quality demo preset fallback
    if (!isApiKeyConfigured) {
      console.log('[Sketch2Web] GEMINI_API_KEY not configured. Serving intelligent demo preset...');
      const demoResult = getDemoPresetCode(userPrompt || '');
      return res.json({
        success: true,
        isDemo: true,
        html: demoResult.html,
        css: demoResult.css,
        javascript: demoResult.javascript,
        documentation: demoResult.documentation
      });
    }

    // Sanitize base64 payload (strip data URL prefix if present)
    let base64Data = image;
    let detectedMime = mimeType;

    if (image.startsWith('data:')) {
      const match = image.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
      if (match) {
        detectedMime = match[1];
        base64Data = match[2];
      } else {
        const parts = image.split(',');
        if (parts.length === 2) {
          base64Data = parts[1];
        }
      }
    }

    // Check payload size
    const bufferSize = Buffer.byteLength(base64Data, 'base64');
    if (bufferSize > 20 * 1024 * 1024) {
      return res.status(400).json({
        success: false,
        error: 'Image is too large. Please upload an image under 20MB.'
      });
    }

    const promptText = userPrompt
      ? `Analyze this UI sketch / wireframe and generate complete HTML, CSS, JavaScript, and documentation. Additional User Instructions: "${userPrompt}"`
      : `Analyze this UI sketch / wireframe carefully. Identify all UI components, layout structure, text elements, buttons, cards, forms, images, navigation, and footer. Generate clean HTML5, modern CSS3 with responsive media queries, interactive vanilla JavaScript, and documentation in structured JSON.`;

    const ai = new GoogleGenAI({ apiKey });

    // Preferred vision models in order of priority
    const preferredModels = ['gemini-2.5-flash', 'gemini-3.7-flash', 'gemini-2.5-pro'];
    let lastError = null;
    let parsedResult = null;

    for (const modelName of preferredModels) {
      try {
        console.log(`[Sketch2Web] Calling model ${modelName} for sketch analysis...`);
        const response = await ai.models.generateContent({
          model: modelName,
          contents: [
            {
              inlineData: {
                data: base64Data,
                mimeType: detectedMime
              }
            },
            {
              text: `${SYSTEM_INSTRUCTION}\n\n${promptText}`
            }
          ],
          config: {
            responseMimeType: 'application/json'
          }
        });

        const responseText = response.text;
        parsedResult = cleanAndParseJSON(responseText);

        // Validate expected keys
        if (!parsedResult.html && !parsedResult.css) {
          throw new Error('AI response is missing required HTML/CSS fields');
        }

        // Ensure defaults if any field is empty
        parsedResult.html = parsedResult.html || '<div class="empty-state">No HTML generated</div>';
        parsedResult.css = parsedResult.css || '/* No CSS generated */';
        parsedResult.javascript = parsedResult.javascript || '// No JS required';
        parsedResult.documentation = parsedResult.documentation || '### Sketch2Web Analysis\nGenerated successfully from sketch.';

        console.log(`[Sketch2Web] Successfully generated code using ${modelName}`);
        break; // Success!
      } catch (err) {
        console.warn(`[Sketch2Web] Model ${modelName} attempt failed:`, err.message);
        lastError = err;
      }
    }

    if (!parsedResult) {
      throw lastError || new Error('All AI vision models failed to process the image.');
    }

    return res.json({
      success: true,
      html: parsedResult.html,
      css: parsedResult.css,
      javascript: parsedResult.javascript,
      documentation: parsedResult.documentation
    });

  } catch (error) {
    console.error('[Sketch2Web] Error generating code:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'An unexpected error occurred while analyzing the sketch and generating code.',
      details: error.toString()
    });
  }
}

// Support both /generate (as requested) and /api/generate
app.post('/generate', handleGenerate);
app.post('/api/generate', handleGenerate);

// Global 404 handler for unknown API routes
app.use((req, res, next) => {
  if (req.path.startsWith('/api') || req.path === '/generate') {
    return res.status(404).json({ error: 'Endpoint not found' });
  }
  // SPA / static fallback
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start the server
app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`🚀 Sketch2Web Server running at: http://localhost:${PORT}`);
  console.log(`   Frontend: http://localhost:${PORT}`);
  console.log(`   Health Check: http://localhost:${PORT}/api/health`);
  console.log(`   Generate Endpoint: http://localhost:${PORT}/generate`);
  console.log(`=======================================================`);
});
