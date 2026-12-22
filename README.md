# AI-Driven Microfluidic Plasma Separator & Deep Learning Surrogate Optimizer

<!-- STANDARDS_BADGES_START -->
[![CodeQL](https://github.com/Runtime-Slayers/ai-microfluidic-plasma-separator/actions/workflows/codeql.yml/badge.svg)](https://github.com/Runtime-Slayers/ai-microfluidic-plasma-separator/actions/workflows/codeql.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/Runtime-Slayers/ai-microfluidic-plasma-separator/badge)](https://scorecard.dev/viewer/?uri=github.com/Runtime-Slayers/ai-microfluidic-plasma-separator)
[![fair-software.eu (3/5)](https://img.shields.io/badge/fair--software.eu-%E2%97%8F%20%20%E2%97%8F%20%20%E2%97%8B%20%20%E2%97%8F%20%20%E2%97%8B-yellow)](https://fair-software.eu)
[![REUSE status](https://api.reuse.software/badge/github.com/Runtime-Slayers/ai-microfluidic-plasma-separator)](https://api.reuse.software/info/github.com/Runtime-Slayers/ai-microfluidic-plasma-separator)
[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/Runtime-Slayers/ai-microfluidic-plasma-separator/blob/main/notebooks/ml_surrogate_optimization.ipynb)
[![Binder](https://mybinder.org/badge_logo.svg)](https://mybinder.org/v2/gh/Runtime-Slayers/ai-microfluidic-plasma-separator/HEAD)
<!-- ZENODO_DOI_BADGE -->
<!-- SWHID_BADGE -->
<!-- RRID_BADGE -->
<!-- BIOTOOLS_BADGE -->
<!-- OSF_BADGE -->
<!-- OPENSSF_BEST_PRACTICES_BADGE -->
<!-- READTHEDOCS_BADGE -->
<!-- PREPRINT_OR_JOSS_BADGE -->
<!-- STANDARDS_BADGES_END -->

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Python: 3.10+](https://img.shields.io/badge/Python-3.10+-blue.svg)](requirements.txt)
[![React: 19](https://img.shields.io/badge/React-19-cyan.svg)](designer/package.json)
[![Vite: 6](https://img.shields.io/badge/Vite-6-purple.svg)](designer/package.json)

An advanced, end-to-end framework for designing, simulating, and optimizing microfluidic blood plasma separators. By leveraging **Deep Learning surrogate modeling**, this platform replaces slow, computationally intensive Computational Fluid Dynamics (CFD) solvers with sub-millisecond neural network predictions. This enables real-time parametric optimization via an interactive 3D/2D design dashboard powered by React and Gemini AI.

---

## 🔬 Scientific Overview

Blood plasma separation is a foundational step in medical diagnostics. Microfluidic devices use arrays of microscopic pillars to filter red blood cells (RBCs) from plasma based on fluid dynamics (e.g., hydrodynamic filtration, Zweifach-Kung effect). 

Designing these devices traditionally requires:
1. Creating 3D geometries in CAD.
2. Generating high-resolution simulation meshes.
3. Running Navier-Stokes equations in CFD solvers (like OpenFOAM) which takes hours per design.

This project solves this bottleneck by training a **Deep Learning surrogate model** on CFD simulation results. The surrogate model maps the high-dimensional design parameters directly to key performance metrics in milliseconds, enabling instant optimization.

---

## 🛠️ System Architecture

```mermaid
graph TD
    subgraph Client Application [React Web Optimizer App]
        UI[Interactive UI / 3D Visualization]
        Opt[Random Search / Genetic Optimizer]
        SurrTS[TS Surrogate Model]
        Gemini[Gemini AI Rationale Generator]
    end

    subgraph Data & Simulation [In-Silico Environment]
        CadQuery[CadQuery 3D CAD Engine]
        CFD[OpenFOAM Physical Solver]
        DataGen[Voxelization & Dataset Generation]
    end

    subgraph Machine Learning [Surrogate Model Training]
        Notebook[Jupyter Notebook / PyTorch]
        DLModel[Trained Deep Learning Surrogate]
    end

    UI -->|Adjust Parameters| SurrTS
    Opt -->|Evaluate Candidates| SurrTS
    SurrTS -->|Instant Predictions| UI
    UI -->|Design Metrics| Gemini
    Gemini -->|Engineering Feedback| UI
    
    CadQuery -->|3D Geometry| CFD
    CFD -->|Ground Truth Purity/Recovery/Pressure| DataGen
    DataGen -->|Dataset CSVs| Notebook
    Notebook -->|Train Model| DLModel
    DLModel -->|Export Parameters| SurrTS
```

---

## 📂 Repository Structure

The project has been organized into a professional scientific repository structure:

```bash
├── LICENSE                  # MIT License allowing free contribution
├── README.md                # Comprehensive documentation
├── requirements.txt         # Python environment dependencies
├── data/                    # CSV datasets containing parameters and outcomes
│   ├── plasma_ml_dataset.csv
│   ├── microfluidics_field_dataset.csv
│   └── comprehensive_field_dataset.csv
├── designer/                # React / Vite / TypeScript Web Application
│   ├── App.tsx              # Main dashboard wrapper
│   ├── components/          # Device visualizer, charts, and Gemini panel
│   ├── services/            # Client-side optimization and Gemini client
│   └── package.json         # Node.js dependencies & scripts
├── notebooks/               # Jupyter notebooks for model training
│   └── ml_surrogate_optimization.ipynb
├── docs/                    # Flowcharts & physical simulation screenshots
│   ├── flowcharts/          # System design and simulation flowcharts
│   └── simulations/         # OpenFOAM velocity profiles and mesh snapshots
├── presentations/           # Academic review presentations (PDFs)
└── references/              # Scientific literature and PDF references
```

---

## 🧠 Machine Learning & Optimization

The Jupyter notebook `notebooks/ml_surrogate_optimization.ipynb` implements:
1. **Parametric CAD Modeling**: Automated 3D channel and pillar grid generation using `CadQuery`.
2. **Surrogate Model Training**: PyTorch/TensorFlow regression networks that learn the mapping from design parameters (width, height, pillar size, spacing, flow rate, hematocrit) to outputs (purity, recovery, pressure drop).
3. **Genetic Algorithm Optimizer**: Finds the global maximum of the fitness function:
   $$\text{Fitness} = 0.5 \cdot \text{Purity} + 0.3 \cdot \text{Recovery} - 0.2 \cdot \frac{\text{Pressure Drop}}{10}$$

---

## 💻 Web Optimizer Dashboard

The Vite application located in `designer/` provides a production-ready interface to interact with the system:
* **Interactive Geometry Visualizer**: Renders the microfluidic channel and pillar array in real-time as you slide parameter values.
* **In-Browser Optimizer**: Runs a high-performance optimization loop using the surrogate model rules.
* **Robustness Plotting**: Generates plots showing how the chosen design holds up across varying flow rates and blood hematocrits.
* **AI Design Rationale**: Uses the Gemini API to explain the physics behind the optimized design parameters (e.g., boundary layers, shear stress, flow resistances).

---

## 🚀 Setup & Installation

### 1. Python Notebook (Model Training & Simulation)
Prerequisites: Python 3.10+

```bash
# Clone the repository
git clone https://github.com/runtime-slayers/ai-microfluidic-plasma-separator.git
cd ai-microfluidic-plasma-separator

# Install dependencies
pip install -r requirements.txt

# Run the Jupyter environment
jupyter notebook
# Open notebooks/ml_surrogate_optimization.ipynb
```

### 2. React Web Application
Prerequisites: Node.js (v18+)

```bash
cd designer

# Install dependencies
npm install

# Set your API Key in .env.local
echo "API_KEY=your_gemini_api_key_here" > .env.local

# Run development server
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 🤝 Contribution License
This project is licensed under the **MIT License**. We welcome contributions that add new geometry definitions, integrate actual OpenFOAM solvers via APIs, or improve surrogate neural network architectures. Feel free to open issues or submit pull requests.
