# Nakshatra Gravity — Luxury Sky Residences

Official interactive web experience and digital presentation for **Gravity by Nakshatra Group**, showcasing pre-launch ultra-luxury 2700 Sq. Ft. sky residences at Kudasan, Gandhinagar.

---

## 🌟 Key Features

- **Dynamic Celestial 3D Horizon & Follow-The-Sun Interaction**:
  - Photorealistic curved Earth horizon with real spherical arc mathematics.
  - Authentic anamorphic optical solar lens flare gliding along orbital coordinates.
  - Handcrafted SVG celestial constellations (Cassiopeia, Orion, Pleiades, Ursa Major with Polaris indicator, Lyra, Vega).
- **Horizontal Expanding Amenities Accordion**:
  - All 15+ curated luxury amenities in a single fluid horizontal row.
  - Hover/click expansion with smooth cubic-bezier transitions (`flex-grow`), revealing icon, badge, category, and specifications.
- **Cinematic Gate Opening Preloader**:
  - Dual sliding architectural gates revealing Nakshatra's signature emblem.
- **Monograph Luxury Sidebar Navigation**:
  - Alabaster ivory monograph aesthetic with 3-tier layout, gold accents, and quick contact action pills.
- **Interactive Nakshatra Constellation Prism Carousel**:
  - Three.js WebGL and Motion animations highlighting project pillars and legacy since 1992.

---

## 🛠 Tech Stack

- **Bundler & Build Tool**: [Vite](https://vitejs.dev/) 8.x
- **UI & 3D Libraries**: [React](https://react.dev/), [Motion](https://motion.dev/), [Three.js](https://threejs.org/)
- **Styling**: Modern modular CSS (Flexbox, CSS Grid, high-performance GPU transforms, custom typography)

---

## 🚀 How to Run Locally

### 1. Prerequisites
Ensure you have Node.js installed on your computer:
- **Node.js**: v18.0.0 or higher recommended ([Download Node.js](https://nodejs.org/))
- **npm** (comes bundled with Node.js) or **pnpm** / **yarn**

To check your Node and npm versions:
```bash
node -v
npm -v
```

### 2. Installation
Open your terminal (PowerShell, Command Prompt, or Terminal) in this project folder and install dependencies:
```bash
npm install
```

### 3. Start Local Development Server
Run the Vite development server:
```bash
npm run dev
```

Your server will start immediately. Open your browser and navigate to:
```
http://localhost:3000/
```
*(or the port printed in your terminal, e.g., `http://localhost:5173/`)*

### 4. Build for Production
To create an optimized production build:
```bash
npm run build
```
This outputs all compiled static assets into the `dist/` directory.

### 5. Preview Production Build Locally
To test the production build before deployment:
```bash
npm run preview
```

---

## 📁 Project Structure

```
├── public/                 # Static assets
│   ├── images/             # High-resolution property & Earth imagery, lens flare, logo
│   ├── icons.svg           # Scalable SVG iconography
│   └── favicon.svg         # Favicon
├── src/                    # TypeScript / React components
├── amenities-accordion.css # Expanding horizontal amenities layout
├── cinematic.css & .js     # Gate opening preloader animations
├── follow-the-sun.css & .js# Photorealistic Earth limb, lens flare & constellations
├── construction-scene.js   # Three.js 3D structural progress visualization
├── style.css               # Core styling, responsive layouts & typography
├── index.html              # Main HTML entry document
├── package.json            # Project dependencies & scripts
├── vercel.json             # Vercel deployment configuration
└── vite.config.js          # Vite bundler configuration
```

---

## 🌐 Deploy to Vercel (or Netlify)

1. Push your code to GitHub.
2. Go to [Vercel](https://vercel.com/) and click **"Add New Project"**.
3. Import your GitHub repository.
4. Framework Preset: **Vite** (auto-detected).
5. Click **Deploy**. Your site will be live worldwide in seconds!

---

© Nakshatra Group — Gandhinagar's Premier Real Estate Developer Since 1992.
