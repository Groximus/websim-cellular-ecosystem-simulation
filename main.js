import { Environment } from './environment.js';
import { Renderer } from './renderer.js';
import { UI } from './ui.js';
import { Organism } from './organism.js';

// FUTURE IMPROVEMENT: Add save/load simulation state functionality
// FUTURE IMPROVEMENT: Add time-lapse recording feature
// FUTURE IMPROVEMENT: Add genetic algorithm for organism evolution over many generations

class Simulation {
    constructor() {
        this.canvas = document.getElementById('simulationCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        // Set canvas size
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
        
        // Core systems
        this.environment = new Environment(1000, 1000); // 1000x1000 world
        this.renderer = new Renderer(this.canvas, this.ctx, this.environment);
        this.ui = new UI(this);
        
        // NEW: Link renderer to environment for particle effects
        this.environment.renderer = this.renderer;
        
        // Simulation state
        this.isRunning = false; // start paused until countdown completes
        this.speed = 1.0;
        this.lastTime = performance.now();
        this.deltaAccumulator = 0;
        this.fixedTimeStep = 1000 / 60; // 60 FPS physics
        
        // Initialize organisms
        this.initializeEcosystem();
        
        // Start simulation loop
        this.loop();
        
        // Handle mouse interaction
        this.setupInteraction();

        // NEW: Start 3-second countdown before running
        this.startCountdown();
    }
    
    resizeCanvas() {
        const container = this.canvas.parentElement;
        this.canvas.width = container.clientWidth;
        this.canvas.height = container.clientHeight;
    }
    
    initializeEcosystem() {
        // FUTURE IMPROVEMENT: Add different biomes with varying conditions
        // FUTURE IMPROVEMENT: Add seasonal changes that affect organism behavior
        
        // Add photosynthetic organisms (like algae/cyanobacteria) with better starting conditions
        for (let i = 0; i < 4; i++) {
            const x = Math.random() * this.environment.width;
            const y = Math.random() * this.environment.height;
            const organism = new Organism(x, y, 'photosynthetic');
            organism.energy = 190;
            this.environment.addOrganism(organism);
        }
        
        // Add heterotrophic organisms (consumers)
        for (let i = 0; i < 2; i++) {
            const x = Math.random() * this.environment.width;
            const y = Math.random() * this.environment.height;
            const organism = new Organism(x, y, 'heterotrophic');
            organism.energy = 160;
            this.environment.addOrganism(organism);
        }
        
        // NEW: Add decomposer organisms
        for (let i = 0; i < 2; i++) {
            const x = Math.random() * this.environment.width;
            const y = Math.random() * this.environment.height;
            const organism = new Organism(x, y, 'decomposer');
            organism.energy = 190;
            this.environment.addOrganism(organism);
        }
        
        // FUTURE IMPROVEMENT: Add parasitic organisms
        // FUTURE IMPROVEMENT: Add colonial organisms that can work together
    }
    
    setupInteraction() {
        let isDragging = false;
        let lastX = 0;
        let lastY = 0;
        let movedDistance = 0, dragThreshold = 5; // track movement for click vs drag
        let dragged = false; // NEW: track if this interaction became a drag

        this.canvas.addEventListener('mousedown', (e) => {
            isDragging = true;
            lastX = e.clientX; lastY = e.clientY;
            movedDistance = 0; dragged = false;
        });
        
        this.canvas.addEventListener('mousemove', (e) => {
            if (isDragging) {
                const dx = e.clientX - lastX;
                const dy = e.clientY - lastY;
                movedDistance += Math.hypot(dx, dy); // accumulate movement
                if (movedDistance >= dragThreshold) dragged = true; // NEW
                this.renderer.pan(dx, dy);
                lastX = e.clientX;
                lastY = e.clientY;
            }
        });
        
        this.canvas.addEventListener('mouseup', (e) => {
            if (isDragging && movedDistance < dragThreshold) {
                const rect = this.canvas.getBoundingClientRect();
                const { x, y } = this.renderer.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
                this.environment.selectOrganismAt(x, y);
            }
            isDragging = false;
        });
        
        this.canvas.addEventListener('mouseleave', () => {
            isDragging = false;
        });
        
        this.canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const delta = e.deltaY > 0 ? 0.9 : 1.1;
            this.renderer.zoom(delta);
        });
        
        this.canvas.addEventListener('click', (e) => { // NEW: reliable click-to-select
            if (dragged) return;
            const rect = this.canvas.getBoundingClientRect();
            const { x, y } = this.renderer.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
            this.environment.selectOrganismAt(x, y);
        });
    }
    
    update(dt) {
        // Update environment (diffusion, chemical reactions)
        this.environment.update(dt);
        
        // Update statistics
        this.ui.updateStats();
    }
    
    loop() {
        const currentTime = performance.now();
        const frameTime = currentTime - this.lastTime;
        this.lastTime = currentTime;
        
        if (this.isRunning) {
            // Accumulate time with speed multiplier
            this.deltaAccumulator += frameTime * this.speed;
            
            // Fixed timestep updates for stable physics
            while (this.deltaAccumulator >= this.fixedTimeStep) {
                this.update(this.fixedTimeStep / 1000);
                this.deltaAccumulator -= this.fixedTimeStep;
            }
        }
        
        // Always render (even when paused)
        this.renderer.render();
        
        requestAnimationFrame(() => this.loop());
    }
    
    reset() {
        this.environment.clear();
        this.initializeEcosystem();
        this.renderer.resetView();
    }
    
    togglePause() {
        this.isRunning = !this.isRunning;
        return this.isRunning;
    }
    
    setSpeed(speed) {
        this.speed = speed;
    }
    
    startCountdown() {
        const overlay = document.getElementById('countdownOverlay');
        if (!overlay) { this.isRunning = true; return; }
        let t = 3;
        overlay.style.display = 'flex';
        overlay.textContent = t;
        const interval = setInterval(() => {
            t -= 1;
            if (t <= 0) {
                clearInterval(interval);
                overlay.style.display = 'none';
                this.isRunning = true;
                const btn = document.getElementById('playPause');
                if (btn) btn.textContent = 'Pause';
            } else {
                overlay.textContent = t;
            }
        }, 1000);
    }
}

// Initialize simulation when page loads
window.addEventListener('load', () => {
    window.simulation = new Simulation();
});