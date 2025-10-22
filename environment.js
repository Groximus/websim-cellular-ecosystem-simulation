export class Environment {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        
        // Organisms in the environment
        this.organisms = [];
        this.selectedOrganism = null;
        
        // Environmental parameters (based on real biological conditions)
        this.temperature = 37; // Celsius (body temp)
        this.lightIntensity = 1.0; // 0-1 (for photosynthesis)
        this.nutrientDensity = 0.5; // 0-1 base nutrient availability
        
        // Spatial grid for efficient collision detection and nutrient tracking
        // FUTURE IMPROVEMENT: Use quadtree for better spatial partitioning with variable organism density
        this.gridSize = 50; // pixels per grid cell
        this.gridWidth = Math.ceil(width / this.gridSize);
        this.gridHeight = Math.ceil(height / this.gridSize);
        this.initializeGrid();
        
        // Chemical gradient fields (simplified for performance)
        // FUTURE IMPROVEMENT: Implement full reaction-diffusion equations (Turing patterns)
        // IMPROVEMENT: Add mineral gradients (Ca2+, Mg2+, Fe2+, etc.)
        this.nutrients = this.createField(); // Glucose, amino acids, etc.
        this.oxygen = this.createField(); // O2
        this.co2 = this.createField(); // CO2
        this.waste = this.createField(); // Metabolic waste products
        this.pH = this.createField(); // NEW: pH gradient (7.0 = neutral)
        
        // NEW: Signaling molecule field for cell communication
        // FUTURE IMPROVEMENT: Multiple signal types (growth factors, cytokines, chemokines)
        // FUTURE IMPROVEMENT: Signal degradation by proteases
        // FUTURE IMPROVEMENT: Signal binding to ECM for localized effects
        // FUTURE IMPROVEMENT: Morphogen gradients for pattern formation
        this.signalingMolecules = this.createField();
        
        this.initializeChemicals();
        
        // NEW: Event logging system
        this.events = [];
        this.simulationTime = 0;
    }
    
    initializeGrid() {
        this.grid = [];
        for (let y = 0; y < this.gridHeight; y++) {
            this.grid[y] = [];
            for (let x = 0; x < this.gridWidth; x++) {
                this.grid[y][x] = [];
            }
        }
    }
    
    createField() {
        // Create a lower resolution grid for chemical concentrations
        const resolution = 20; // pixels per field cell
        const width = Math.ceil(this.width / resolution);
        const height = Math.ceil(this.height / resolution);
        return {
            width,
            height,
            resolution,
            data: new Float32Array(width * height)
        };
    }
    
    initializeChemicals() {
        // Initialize with base concentrations (in mM - millimolar)
        // FUTURE IMPROVEMENT: Use realistic concentration ranges from cell biology
        
        // Nutrients (glucose): 5-10 mM (normal blood glucose)
        this.fillField(this.nutrients, 5 + Math.random() * 5);
        
        // Oxygen: ~0.2 mM (dissolved O2 at sea level)
        this.fillField(this.oxygen, 0.2);
        
        // CO2: ~1.2 mM (dissolved CO2 in equilibrium)
        this.fillField(this.co2, 1.2);
        
        // Waste: initially zero
        this.fillField(this.waste, 0);
        
        // NEW: pH - slightly alkaline (7.2-7.4 for most biological fluids)
        this.fillField(this.pH, 7.3);
        
        // NEW: Signaling molecules - initially zero
        this.fillField(this.signalingMolecules, 0);
    }
    
    fillField(field, value) {
        for (let i = 0; i < field.data.length; i++) {
            field.data[i] = value * (0.8 + Math.random() * 0.4); // Add variation
        }
    }
    
    getFieldValue(field, x, y) {
        const fx = Math.floor(x / field.resolution);
        const fy = Math.floor(y / field.resolution);
        
        if (fx < 0 || fx >= field.width || fy < 0 || fy >= field.height) {
            return 0;
        }
        
        return field.data[fy * field.width + fx];
    }
    
    setFieldValue(field, x, y, value) {
        const fx = Math.floor(x / field.resolution);
        const fy = Math.floor(y / field.resolution);
        
        if (fx < 0 || fx >= field.width || fy < 0 || fy >= field.height) {
            return;
        }
        
        field.data[fy * field.width + fx] = Math.max(0, value);
    }
    
    modifyFieldValue(field, x, y, delta) {
        const current = this.getFieldValue(field, x, y);
        this.setFieldValue(field, x, y, current + delta);
    }
    
    addOrganism(organism) {
        this.organisms.push(organism);
        organism.environment = this;
        this.updateOrganismGrid(organism);
        
        // Log organism creation
        if (organism.generation > 1) {
            this.logEvent('birth', `${organism.type} born (gen ${organism.generation})`);
        }
    }
    
    removeOrganism(organism) {
        const index = this.organisms.indexOf(organism);
        if (index !== -1) {
            this.organisms.splice(index, 1);
        }
        
        if (this.selectedOrganism === organism) {
            this.selectedOrganism = null;
        }
        
        // IMPROVEMENT: Decomposition - dead organisms become nutrient sources
        if (organism.isDead) {
            this.decomposeOrganism(organism);
        }
        
        // Log organism death - only for significant organisms
        if (organism.isDead && (organism.cells.length > 3 || organism.generation > 3)) {
            const cellCount = organism.cells.length;
            const multicellText = cellCount > 1 ? ` (${cellCount} cells)` : '';
            this.logEvent('death', `${organism.type} died at age ${organism.age.toFixed(1)}s${multicellText}`);
        }
    }
    
    decomposeOrganism(organism) {
        // Release stored energy and biomass back into environment
        // Decomposition efficiency: ~60% of biomass becomes available nutrients
        const nutrientRelease = organism.energy * 0.6 / organism.cells.length;
        
        for (const cell of organism.cells) {
            const worldX = organism.x + cell.relX;
            const worldY = organism.y + cell.relY;
            
            // Release nutrients in a radius around each cell
            const radius = cell.radius * 3;
            for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 4) {
                const x = worldX + Math.cos(angle) * radius;
                const y = worldY + Math.sin(angle) * radius;
                this.modifyFieldValue(this.nutrients, x, y, nutrientRelease);
                this.modifyFieldValue(this.waste, x, y, nutrientRelease * 0.2);
            }
        }
    }
    
    updateOrganismGrid(organism) {
        const gx = Math.floor(organism.x / this.gridSize);
        const gy = Math.floor(organism.y / this.gridSize);
        
        if (gx >= 0 && gx < this.gridWidth && gy >= 0 && gy < this.gridHeight) {
            organism.gridX = gx;
            organism.gridY = gy;
        }
    }
    
    getNearbyOrganisms(x, y, radius) {
        // FUTURE IMPROVEMENT: Use spatial hash for O(1) neighbor queries
        const nearby = [];
        const gx = Math.floor(x / this.gridSize);
        const gy = Math.floor(y / this.gridSize);
        const gridRadius = Math.ceil(radius / this.gridSize);
        
        for (let dy = -gridRadius; dy <= gridRadius; dy++) {
            for (let dx = -gridRadius; dx <= gridRadius; dx++) {
                const checkX = gx + dx;
                const checkY = gy + dy;
                
                if (checkX >= 0 && checkX < this.gridWidth && 
                    checkY >= 0 && checkY < this.gridHeight) {
                    
                    for (const organism of this.organisms) {
                        if (organism.gridX === checkX && organism.gridY === checkY) {
                            const dist = Math.hypot(organism.x - x, organism.y - y);
                            if (dist <= radius) {
                                nearby.push(organism);
                            }
                        }
                    }
                }
            }
        }
        
        return nearby;
    }
    
    update(dt) {
        this.simulationTime += dt;
        
        // Update all organisms
        for (let i = this.organisms.length - 1; i >= 0; i--) {
            const organism = this.organisms[i];
            organism.update(dt);
            this.updateOrganismGrid(organism);
            
            // Remove dead organisms
            // FUTURE IMPROVEMENT: Dead organisms should become nutrient sources (decomposition)
            if (organism.isDead) {
                this.removeOrganism(organism);
            }
        }
        
        // Simulate chemical diffusion and replenishment
        // FUTURE IMPROVEMENT: Use proper Fick's laws of diffusion with accurate diffusion coefficients
        this.diffuseChemicals(dt);
        this.replenishNutrients(dt);
        
        // NEW: pH buffering and regulation
        this.regulatepH(dt);
    }
    
    diffuseChemicals(dt) {
        // Simple diffusion simulation
        // FUTURE IMPROVEMENT: Implement Crank-Nicolson or other stable diffusion schemes
        const diffusionRate = 0.1 * dt;
        
        this.diffuseField(this.nutrients, diffusionRate * 0.5);
        this.diffuseField(this.oxygen, diffusionRate * 2.0); // O2 diffuses faster (smaller molecule)
        this.diffuseField(this.co2, diffusionRate * 1.8);
        this.diffuseField(this.waste, diffusionRate * 0.3);
        this.diffuseField(this.pH, diffusionRate * 0.2); // NEW: pH diffusion
        
        // NEW: Signaling molecules diffuse and degrade
        // FUTURE IMPROVEMENT: Different diffusion rates for different molecule sizes
        // FUTURE IMPROVEMENT: ECM binding affects diffusion
        this.diffuseField(this.signalingMolecules, diffusionRate * 1.5); // Fast diffusion
        this.degradeSignals(dt);
    }
    
    // NEW: Signaling molecules naturally degrade
    degradeSignals(dt) {
        // FUTURE IMPROVEMENT: Enzyme-mediated degradation
        // FUTURE IMPROVEMENT: Protease activity regulation
        const degradationRate = 0.05 * dt;
        
        for (let i = 0; i < this.signalingMolecules.data.length; i++) {
            this.signalingMolecules.data[i] *= (1 - degradationRate);
        }
    }
    
    diffuseField(field, rate) {
        const newData = new Float32Array(field.data.length);
        
        for (let y = 0; y < field.height; y++) {
            for (let x = 0; x < field.width; x++) {
                const idx = y * field.width + x;
                let sum = field.data[idx];
                let count = 1;
                
                // Average with neighbors
                const neighbors = [
                    [x-1, y], [x+1, y], [x, y-1], [x, y+1]
                ];
                
                for (const [nx, ny] of neighbors) {
                    if (nx >= 0 && nx < field.width && ny >= 0 && ny < field.height) {
                        sum += field.data[ny * field.width + nx];
                        count++;
                    }
                }
                
                const avg = sum / count;
                newData[idx] = field.data[idx] + (avg - field.data[idx]) * rate;
            }
        }
        
        field.data.set(newData);
    }
    
    replenishNutrients(dt) {
        // Slowly replenish nutrients (simulating external nutrient sources)
        // FUTURE IMPROVEMENT: Add nutrient sources (food particles, dead cells)
        // FUTURE IMPROVEMENT: Add nutrient sinks (consumption, degradation)
        
        const replenishRate = 0.01 * dt * this.nutrientDensity;
        
        for (let i = 0; i < this.nutrients.data.length; i++) {
            // Replenish toward baseline
            const baseline = 5 * this.nutrientDensity;
            this.nutrients.data[i] += (baseline - this.nutrients.data[i]) * replenishRate;
        }
        
        // Oxygen from photosynthesis is handled by photosynthetic organisms
        // Also slow atmospheric diffusion
        for (let i = 0; i < this.oxygen.data.length; i++) {
            const baseline = 0.2;
            this.oxygen.data[i] += (baseline - this.oxygen.data[i]) * replenishRate * 0.5;
        }
    }
    
    // NEW: Regulate pH through buffering systems
    regulatepH(dt) {
        // CO2 + H2O ⇌ H2CO3 ⇌ H+ + HCO3- (bicarbonate buffering system)
        // More CO2 = lower pH (more acidic)
        // Less CO2 = higher pH (more basic)
        
        for (let i = 0; i < this.pH.data.length; i++) {
            const co2Level = this.co2.data[i];
            const wasteLevel = this.waste.data[i];
            
            // Target pH based on CO2 and waste
            const targetpH = 7.4 - (co2Level - 1.2) * 0.3 - wasteLevel * 0.1;
            
            // Buffer toward target
            const bufferRate = 0.05 * dt;
            this.pH.data[i] += (targetpH - this.pH.data[i]) * bufferRate;
            
            // Clamp to reasonable biological range (5.5 - 8.5)
            this.pH.data[i] = Math.max(5.5, Math.min(8.5, this.pH.data[i]));
        }
    }
    
    selectOrganismAt(x, y) {
        // Find organism at click position - improved to select whole organism
        let closest = null;
        let closestDist = Infinity;
        
        for (const organism of this.organisms) {
            // For multicellular organisms, check if click is within organism boundary
            if (organism.cells.length > 1) {
                // Calculate bounding circle
                let maxDist = 0;
                for (const cell of organism.cells) {
                    const cellDist = Math.sqrt(cell.relX * cell.relX + cell.relY * cell.relY) + cell.radius;
                    maxDist = Math.max(maxDist, cellDist);
                }
                
                const distToOrganism = Math.hypot(organism.x - x, organism.y - y);
                
                // If click is within organism boundary
                if (distToOrganism < maxDist * 1.2 && distToOrganism < closestDist) {
                    closest = organism;
                    closestDist = distToOrganism;
                }
            } else {
                // Single cell - check direct hit
                for (const cell of organism.cells) {
                    const cellX = organism.x + cell.relX;
                    const cellY = organism.y + cell.relY;
                    const dist = Math.hypot(cellX - x, cellY - y);
                    
                    if (dist < cell.radius && dist < closestDist) {
                        closest = organism;
                        closestDist = dist;
                        break;
                    }
                }
            }
        }
        
        this.selectedOrganism = closest;
    }
    
    getStats() {
        let photosynthetic = 0;
        let heterotrophic = 0;
        let decomposer = 0;
        let totalEnergy = 0;
        let totalCells = 0;
        let multicellular = 0;
        let apoptoticCells = 0; // NEW
        
        for (const org of this.organisms) {
            if (org.type === 'photosynthetic') photosynthetic++;
            else if (org.type === 'decomposer') decomposer++;
            else heterotrophic++;
            
            totalEnergy += org.energy;
            totalCells += org.cells.length;
            if (org.cells.length > 1) multicellular++;
            
            // NEW: Count apoptotic cells
            for (const cell of org.cells) {
                if (cell.isApoptotic) apoptoticCells++;
            }
        }
        
        return {
            totalOrganisms: this.organisms.length,
            photosynthetic,
            heterotrophic,
            decomposer,
            multicellular,
            avgEnergy: totalEnergy / Math.max(1, this.organisms.length),
            totalCells,
            apoptoticCells, // NEW
            avgNutrients: this.getAverageFieldValue(this.nutrients),
            avgOxygen: this.getAverageFieldValue(this.oxygen),
            avgWaste: this.getAverageFieldValue(this.waste),
            avgpH: this.getAverageFieldValue(this.pH) // NEW
        };
    }
    
    getAverageFieldValue(field) {
        let sum = 0;
        for (let i = 0; i < field.data.length; i++) {
            sum += field.data[i];
        }
        return sum / field.data.length;
    }
    
    clear() {
        this.organisms = [];
        this.selectedOrganism = null;
        this.initializeGrid();
        this.initializeChemicals();
    }
    
    setTemperature(temp) {
        this.temperature = temp;
        // FUTURE IMPROVEMENT: Temperature affects metabolic rates (Q10 temperature coefficient)
    }
    
    setLightIntensity(intensity) {
        this.lightIntensity = intensity;
    }
    
    setNutrientDensity(density) {
        this.nutrientDensity = density;
    }
    
    initializeEcosystem() {
        // Called from main.js but we'll define structure here
    }
    
    logEvent(type, message) {
        this.events.push({
            type,
            message,
            time: this.simulationTime
        });
        
        // Keep only last 100 events
        if (this.events.length > 100) {
            this.events.shift();
        }
    }
    
    getRecentEvents(count = 20) {
        return this.events.slice(-count).reverse();
    }
}