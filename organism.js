import { Cell } from './cell.js';
import { Physics } from './physics.js';

export class Organism {
    constructor(x, y, type = 'heterotrophic', genome = null) {
        this.x = x;
        this.y = y;
        this.type = type;
        
        // IMPROVEMENT: Genetic system with inheritable traits
        this.genome = genome || this.createGenome();
        
        // Cells that make up this organism
        this.cells = [];
        this.createInitialCell();
        
        // Physical properties
        this.vx = (Math.random() - 0.5) * 20;
        this.vy = (Math.random() - 0.5) * 20;
        this.radius = 0;
        this.mass = 0;
        
        // Biological state
        this.energy = 100;
        this.age = 0;
        this.generation = 1;
        this.isDead = false;
        
        // NEW: Cell division tracking
        this.timeSinceLastDivision = 0;
        this.cellDivisionCooldown = 5; // seconds between divisions
        
        // Metabolism constants - now derived from genome
        this.baseMetabolicRate = this.genome.metabolicRate;
        this.reproductionThreshold = this.genome.reproductionThreshold;
        this.reproductionCost = 100;
        
        // Grid position for spatial partitioning
        this.gridX = 0;
        this.gridY = 0;
        
        // Reference to environment
        this.environment = null;
        
        this.updatePhysicalProperties();
    }
    
    createGenome() {
        // IMPROVEMENT: Genetic traits that can be inherited and mutated
        const baseGenome = {
            metabolicRate: this.type === 'photosynthetic' ? 0.5 : (this.type === 'decomposer' ? 0.7 : 1.0),
            reproductionThreshold: 180 + Math.random() * 40,
            maxSpeed: this.type === 'decomposer' ? 25 : (45 + Math.random() * 10),
            nutrientEfficiency: 0.8 + Math.random() * 0.4,
            mutationRate: 0.05,
            lifespan: 280 + Math.random() * 40,
            maxCells: this.type === 'decomposer' ? 3 : (5 + Math.floor(Math.random() * 8)), // Increased max cells
            cellDivisionThreshold: 60 // Lowered further for faster growth
        };
        
        return baseGenome;
    }
    
    mutateGenome(genome) {
        // IMPROVEMENT: Random mutations during reproduction
        const mutated = { ...genome };
        
        for (const trait in mutated) {
            if (trait === 'mutationRate') continue;
            
            if (Math.random() < genome.mutationRate) {
                const change = (Math.random() - 0.5) * 0.2;
                mutated[trait] *= (1 + change);
                
                // Keep values in reasonable ranges
                if (trait === 'metabolicRate') {
                    mutated[trait] = Math.max(0.3, Math.min(2.0, mutated[trait]));
                } else if (trait === 'reproductionThreshold') {
                    mutated[trait] = Math.max(150, Math.min(300, mutated[trait]));
                } else if (trait === 'maxSpeed') {
                    mutated[trait] = Math.max(20, Math.min(80, mutated[trait]));
                } else if (trait === 'nutrientEfficiency') {
                    mutated[trait] = Math.max(0.5, Math.min(1.5, mutated[trait]));
                } else if (trait === 'lifespan') {
                    mutated[trait] = Math.max(200, Math.min(400, mutated[trait]));
                }
            }
        }
        
        return mutated;
    }
    
    createInitialCell() {
        const cell = new Cell(0, 0, this.type);
        this.cells.push(cell);
        
        // Give initial cell more ATP to jumpstart growth
        cell.atp = 120;
    }
    
    updatePhysicalProperties() {
        // Calculate organism size and mass from cells
        // FUTURE IMPROVEMENT: Account for cell packing efficiency in multicellular organisms
        
        let totalRadius = 0;
        let totalMass = 0;
        
        for (const cell of this.cells) {
            totalRadius += cell.radius;
            totalMass += cell.mass;
        }
        
        // For multicellular: approximate as circle containing all cells
        if (this.cells.length > 1) {
            this.radius = totalRadius * 0.6; // Rough packing approximation
        } else {
            this.radius = totalRadius;
        }
        
        this.mass = totalMass;
    }
    
    update(dt) {
        if (this.isDead) return;
        
        this.age += dt;
        this.timeSinceLastDivision += dt;
        
        // Update all cells (pass organism reference for cell-cell interactions)
        for (const cell of this.cells) {
            cell.update(dt, this.environment, this.x, this.y, this);
        }
        
        // NEW: Handle cell-cell mechanical interactions
        this.handleCellularMechanics(dt);
        
        // Biological processes
        this.metabolize(dt);
        this.move(dt);
        this.attemptCellDivision(); // NEW: Try to grow
        this.checkReproduction();
        this.checkSurvival();
        
        // IMPROVEMENT: Cell differentiation in multicellular organisms
        // IMPROVEMENT: Immune response to pathogens
    }
    
    // NEW: Handle mechanical interactions between cells in multicellular organisms
    handleCellularMechanics(dt) {
        if (this.cells.length < 2) return;
        
        // FUTURE IMPROVEMENT: Viscoelastic cell models
        // FUTURE IMPROVEMENT: Cell cortical tension
        // FUTURE IMPROVEMENT: Actomyosin contractility
        // FUTURE IMPROVEMENT: Extracellular matrix (ECM) production and remodeling
        // FUTURE IMPROVEMENT: Cell migration and collective cell movement
        // FUTURE IMPROVEMENT: Epithelial-mesenchymal transition (EMT)
        
        // Apply spring-like forces between adjacent cells (cell adhesion)
        for (let i = 0; i < this.cells.length; i++) {
            const cell1 = this.cells[i];
            
            for (let j = i + 1; j < this.cells.length; j++) {
                const cell2 = this.cells[j];
                
                const dx = cell2.relX - cell1.relX;
                const dy = cell2.relY - cell1.relY;
                const dist = Math.sqrt(dx * dx + dy * dy);
                
                // Ideal distance based on adhesion
                const idealDist = (cell1.radius + cell2.radius) * 1.1;
                
                // Spring force (Hooke's law)
                // FUTURE IMPROVEMENT: Non-linear elasticity (real cells don't follow Hooke's law perfectly)
                const displacement = dist - idealDist;
                const springConstant = 0.5 * Math.min(cell1.adhesionStrength, cell2.adhesionStrength);
                const force = springConstant * displacement;
                
                // Apply force
                if (dist > 0.01) { // Avoid division by zero
                    const fx = (dx / dist) * force;
                    const fy = (dy / dist) * force;
                    
                    // Move cells closer or apart
                    const damping = 0.1 * dt;
                    cell1.relX += fx * damping;
                    cell1.relY += fy * damping;
                    cell2.relX -= fx * damping;
                    cell2.relY -= fy * damping;
                }
                
                // Cells separate if adhesion is too weak
                // FUTURE IMPROVEMENT: Anoikis when cells detach
                if (cell1.adhesionStrength < 0.3 || cell2.adhesionStrength < 0.3) {
                    // Weak adhesion - cells drift apart
                    if (dist < idealDist * 3) {
                        const separationForce = 0.5 * dt;
                        cell1.relX -= (dx / dist) * separationForce;
                        cell1.relY -= (dy / dist) * separationForce;
                        cell2.relX += (dx / dist) * separationForce;
                        cell2.relY += (dy / dist) * separationForce;
                    }
                }
            }
        }
        
        // Check if cells have drifted too far (organism fragmentation)
        // FUTURE IMPROVEMENT: Allow controlled fragmentation (asexual reproduction strategy)
        this.checkOrganismIntegrity();
    }
    
    // NEW: Check if multicellular organism is falling apart
    checkOrganismIntegrity() {
        if (this.cells.length < 2) return;
        
        // Find cells that are too far from center of mass
        let centerX = 0, centerY = 0;
        for (const cell of this.cells) {
            centerX += cell.relX;
            centerY += cell.relY;
        }
        centerX /= this.cells.length;
        centerY /= this.cells.length;
        
        // Maximum distance before cell is considered detached
        const maxDistance = this.radius * 3;
        
        for (let i = this.cells.length - 1; i >= 0; i--) {
            const cell = this.cells[i];
            const dx = cell.relX - centerX;
            const dy = cell.relY - centerY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist > maxDistance && cell.adhesionStrength < 0.4) {
                // Cell has detached - trigger apoptosis
                // FUTURE IMPROVEMENT: Detached cell could become new organism
                // FUTURE IMPROVEMENT: Anoikis (detachment-induced cell death)
                cell.apoptoticSignals += 50;
                cell.isApoptotic = true;
            }
        }
    }
    
    // NEW: Remove cells that have completed apoptosis
    removeApoptoticCells() {
        for (let i = this.cells.length - 1; i >= 0; i--) {
            const cell = this.cells[i];
            if (cell.isApoptotic && cell.membraneIntegrity < 0.05) {
                // Cell has completed apoptosis - release contents
                if (this.environment) {
                    const worldX = this.x + cell.relX;
                    const worldY = this.y + cell.relY;
                    
                    // Release some nutrients back (controlled release)
                    this.environment.modifyFieldValue(
                        this.environment.nutrients,
                        worldX, worldY,
                        cell.atp * 0.3
                    );
                }
                
                this.cells.splice(i, 1);
                this.updatePhysicalProperties();
            }
        }
        
        // If all cells are gone, organism dies
        if (this.cells.length === 0) {
            this.isDead = true;
        }
    }
    
    metabolize(dt) {
        if (!this.environment) return;
        
        // NEW: Q10 temperature coefficient - metabolism doubles every 10°C
        const Q10 = 2.0;
        const referenceTemp = 37; // °C
        const tempFactor = Math.pow(Q10, (this.environment.temperature - referenceTemp) / 10);
        
        // Base metabolic cost (ATP hydrolysis for maintaining cellular functions)
        // Real cells use ~10^9 ATP per second - we simplify this
        const baseCost = this.baseMetabolicRate * this.mass * dt * tempFactor;
        this.energy -= baseCost;
        
        // Type-specific metabolism
        if (this.type === 'photosynthetic') {
            this.photosynthesize(dt, tempFactor);
        } else if (this.type === 'decomposer') {
            this.decompose(dt, tempFactor); // NEW: Decomposer metabolism
        } else {
            this.consumeNutrients(dt, tempFactor);
        }
        
        // All cells perform cellular respiration
        this.cellularRespiration(dt, tempFactor);
        
        // FUTURE IMPROVEMENT: Fermentation pathway when oxygen is low (Pasteur effect)
        // FUTURE IMPROVEMENT: Nitrogen fixation for some organisms
        // FUTURE IMPROVEMENT: Chemosynthesis near thermal vents
    }
    
    photosynthesize(dt, tempFactor = 1) {
        // Photosynthesis: 6 CO2 + 6 H2O + light → C6H12O6 + 6 O2
        // Efficiency: ~3-6% of light energy converted (we use 5%)
        
        const lightEnergy = this.environment.lightIntensity * 10 * dt * tempFactor;
        const co2Available = this.environment.getFieldValue(this.environment.co2, this.x, this.y);
        
        // Limited by light or CO2 (Liebig's law of minimum)
        const maxPhotosynthesis = Math.min(lightEnergy * 0.05, co2Available * 2);
        
        if (maxPhotosynthesis > 0) {
            this.energy += maxPhotosynthesis * this.cells.length;
            
            // Consume CO2
            this.environment.modifyFieldValue(
                this.environment.co2,
                this.x, this.y,
                -maxPhotosynthesis * 0.5 * dt
            );
            
            // Produce O2
            this.environment.modifyFieldValue(
                this.environment.oxygen,
                this.x, this.y,
                maxPhotosynthesis * 0.5 * dt
            );
        }
        
        // FUTURE IMPROVEMENT: Separate light-dependent and light-independent reactions
        // FUTURE IMPROVEMENT: Chlorophyll concentration affects efficiency
        // FUTURE IMPROVEMENT: Photorespiration at high O2/low CO2
    }
    
    // NEW: Decomposer metabolism
    decompose(dt, tempFactor = 1) {
        // Decomposers break down waste and dead organic matter
        const waste = this.environment.getFieldValue(
            this.environment.waste,
            this.x, this.y
        );
        
        if (waste > 0.1) {
            const decompositionRate = 3.0 * dt * this.cells.length * tempFactor;
            const consumed = Math.min(waste, decompositionRate);
            
            // Consume waste
            this.environment.modifyFieldValue(
                this.environment.waste,
                this.x, this.y,
                -consumed
            );
            
            // Convert waste back to nutrients (60% efficiency)
            this.environment.modifyFieldValue(
                this.environment.nutrients,
                this.x, this.y,
                consumed * 0.6
            );
            
            // Gain energy from decomposition
            this.energy += consumed * 3;
        }
        
        // Also consume nutrients like heterotrophs (but less efficiently)
        const nutrients = this.environment.getFieldValue(
            this.environment.nutrients,
            this.x, this.y
        );
        
        if (nutrients > 0.1) {
            const uptakeRate = 1.0 * dt * this.cells.length;
            const consumed = Math.min(nutrients, uptakeRate);
            
            this.environment.modifyFieldValue(
                this.environment.nutrients,
                this.x, this.y,
                -consumed
            );
            
            this.energy += consumed * 3;
        }
    }
    
    consumeNutrients(dt, tempFactor = 1) {
        // Active transport of glucose across membrane
        
        const nutrients = this.environment.getFieldValue(
            this.environment.nutrients,
            this.x, this.y
        );
        
        if (nutrients > 0.1) {
            const uptakeRate = 2.0 * dt * this.cells.length * this.genome.nutrientEfficiency * tempFactor;
            const consumed = Math.min(nutrients, uptakeRate);
            
            // Consume nutrients from environment
            this.environment.modifyFieldValue(
                this.environment.nutrients,
                this.x, this.y,
                -consumed
            );
            
            this.energy += consumed * 5 * this.genome.nutrientEfficiency;
        }
        
        // Predation: consume nearby organisms
        const nearby = this.environment.getNearbyOrganisms(this.x, this.y, this.radius * 3);
        for (const prey of nearby) {
            if (prey !== this && prey.radius < this.radius * 0.7 && !prey.isDead) {
                const dist = Math.hypot(prey.x - this.x, prey.y - this.y);
                if (dist < this.radius + prey.radius) {
                    // Consume the prey
                    this.energy += prey.energy * 0.7;
                    prey.isDead = true;
                }
            }
        }
    }
    
    cellularRespiration(dt, tempFactor = 1) {
        // Aerobic respiration: C6H12O6 + 6 O2 → 6 CO2 + 6 H2O + 32 ATP
        // FUTURE IMPROVEMENT: Model actual electron transport chain
        // FUTURE IMPROVEMENT: Proton gradient and ATP synthase
        
        const oxygen = this.environment.getFieldValue(
            this.environment.oxygen,
            this.x, this.y
        );
        
        if (oxygen > 0.01 && this.energy > 10) {
            const respirationRate = 1.0 * dt * this.cells.length * tempFactor;
            const oxygenUsed = Math.min(oxygen * 0.1, respirationRate);
            
            // Consume O2
            this.environment.modifyFieldValue(
                this.environment.oxygen,
                this.x, this.y,
                -oxygenUsed
            );
            
            // Produce CO2
            this.environment.modifyFieldValue(
                this.environment.co2,
                this.x, this.y,
                oxygenUsed * 0.9
            );
            
            // Produce waste products
            this.environment.modifyFieldValue(
                this.environment.waste,
                this.x, this.y,
                oxygenUsed * 0.1
            );
            
            // Gain energy (ATP) - aerobic is efficient
            this.energy += oxygenUsed * 3;
        }
    }
    
    move(dt) {
        if (!this.environment) return;
        
        // Random walk with biased movement toward favorable conditions
        const chemotaxisStrength = 50;
        
        // Sample nutrient gradient
        const gradient = this.sampleGradient();
        
        // Add gradient-following force
        this.vx += gradient.x * chemotaxisStrength * dt;
        this.vy += gradient.y * chemotaxisStrength * dt;
        
        // Random motion (Brownian motion approximation)
        this.vx += (Math.random() - 0.5) * 30 * dt;
        this.vy += (Math.random() - 0.5) * 30 * dt;
        
        // Drag (viscosity of medium)
        const drag = 0.95;
        this.vx *= drag;
        this.vy *= drag;
        
        // Speed limit based on genome
        const maxSpeed = this.genome.maxSpeed;
        const speed = Math.hypot(this.vx, this.vy);
        if (speed > maxSpeed) {
            this.vx = (this.vx / speed) * maxSpeed;
            this.vy = (this.vy / speed) * maxSpeed;
        }
        
        // Update position
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        
        // Wrap around boundaries
        if (this.x < 0) this.x += this.environment.width;
        if (this.x > this.environment.width) this.x -= this.environment.width;
        if (this.y < 0) this.y += this.environment.height;
        if (this.y > this.environment.height) this.y -= this.environment.height;
        
        // Energy cost of movement
        const movementCost = speed * 0.001 * dt * this.mass;
        this.energy -= movementCost;
    }
    
    sampleGradient() {
        // Sample chemical concentration gradient
        const sampleDist = 10;
        const current = this.environment.getFieldValue(
            this.type === 'photosynthetic' ? 
                this.environment.co2 : 
                this.environment.nutrients,
            this.x,
            this.y
        );
        
        const right = this.environment.getFieldValue(
            this.type === 'photosynthetic' ? 
                this.environment.co2 : 
                this.environment.nutrients,
            this.x + sampleDist,
            this.y
        );
        
        const up = this.environment.getFieldValue(
            this.type === 'photosynthetic' ? 
                this.environment.co2 : 
                this.environment.nutrients,
            this.x,
            this.y + sampleDist
        );
        
        return {
            x: (right - current) / sampleDist,
            y: (up - current) / sampleDist
        };
    }
    
    // NEW: Multicellular growth through cell division
    attemptCellDivision() {
        if (this.cells.length >= this.genome.maxCells) return;
        if (this.energy < this.genome.cellDivisionThreshold) return;
        if (this.timeSinceLastDivision < this.cellDivisionCooldown) return;
        
        // Find a cell ready for division (more lenient conditions)
        let dividingCell = null;
        for (const cell of this.cells) {
            // Allow division if cell has enough ATP or is ready
            if ((cell.readyForDivision || cell.atp > 80) && !cell.isApoptotic && cell.membraneIntegrity > 0.5) {
                dividingCell = cell;
                break;
            }
        }
        
        if (!dividingCell) {
            // If no cell is ready but organism has lots of energy, force a division
            if (this.energy > this.genome.cellDivisionThreshold * 1.5) {
                // Pick the healthiest cell
                dividingCell = this.cells.reduce((best, cell) => 
                    (!cell.isApoptotic && cell.atp > best.atp) ? cell : best
                , this.cells[0]);
            }
        }
        
        if (!dividingCell) return;
        
        // Log multicellular formation - only first time
        if (this.cells.length === 1 && this.environment) {
            this.environment.logEvent('multicellular', `${this.type} forming multicellular organism`);
        }
        
        // Cell division costs energy (reduced cost)
        const divisionCost = 25; // Reduced from 30
        this.energy -= divisionCost;
        
        // Create new cell adjacent to dividing cell
        const angle = Math.random() * Math.PI * 2;
        const distance = dividingCell.radius * 1.8;
        const newCell = new Cell(
            dividingCell.relX + Math.cos(angle) * distance,
            dividingCell.relY + Math.sin(angle) * distance,
            this.type
        );
        
        // New cell inherits some properties
        newCell.atp = dividingCell.atp * 0.5;
        dividingCell.atp *= 0.5;
        
        // NEW: Inherit cellular state
        newCell.glucose = dividingCell.glucose * 0.5;
        dividingCell.glucose *= 0.5;
        newCell.antioxidants = dividingCell.antioxidants * 0.5;
        dividingCell.antioxidants *= 0.5;
        
        // NEW: Inherit some ECM and adhesion properties
        newCell.ecmAround = dividingCell.ecmAround * 0.3;
        newCell.adhesionStrength = dividingCell.adhesionStrength;
        
        // Reset division markers
        dividingCell.readyForDivision = false;
        dividingCell.dnaContent = 1;
        newCell.dnaContent = 1;
        
        this.cells.push(newCell);
        this.updatePhysicalProperties();
        this.timeSinceLastDivision = 0;
        
        // Log major growth milestones only
        if (this.environment) {
            if (this.cells.length === 5 || this.cells.length === 10 || this.cells.length === 15 || 
                (this.cells.length >= 20 && this.cells.length % 10 === 0)) {
                this.environment.logEvent('multicellular', `${this.type} grew to ${this.cells.length} cells`);
            }
        }
    }
    
    checkReproduction() {
        if (this.energy > this.reproductionThreshold) {
            this.reproduce();
        }
    }
    
    reproduce() {
        // Binary fission with genetic inheritance and mutation
        
        this.energy -= this.reproductionCost;
        
        // Create offspring with mutated genome
        const offspring = new Organism(
            this.x + (Math.random() - 0.5) * 30,
            this.y + (Math.random() - 0.5) * 30,
            this.type,
            this.mutateGenome(this.genome)
        );
        
        offspring.generation = this.generation + 1;
        offspring.energy = this.reproductionCost * 0.8;
        
        // For multicellular organisms, split cells more realistically
        if (this.cells.length > 1) {
            const splitPoint = Math.floor(this.cells.length / 2);
            offspring.cells = this.cells.splice(splitPoint);
            
            // Reposition cells to be centered around new organism
            for (const cell of offspring.cells) {
                cell.relX += (offspring.x - this.x);
                cell.relY += (offspring.y - this.y);
            }
            
            this.updatePhysicalProperties();
        }
        
        offspring.updatePhysicalProperties();
        
        if (this.environment) {
            this.environment.addOrganism(offspring);
        }
    }
    
    checkSurvival() {
        // Death conditions
        
        if (this.energy <= 0) {
            this.isDead = true;
        }
        
        // Maximum age based on genome
        if (this.age > this.genome.lifespan) {
            this.isDead = true;
        }
        
        // IMPROVEMENT: Check for cell membrane rupture
        let hasViableCell = false;
        for (const cell of this.cells) {
            if (cell.membraneIntegrity > 0.2) {
                hasViableCell = true;
                break;
            }
        }
        if (!hasViableCell) {
            this.isDead = true;
        }
    }
    
    getInfo() {
        return {
            type: this.type,
            cells: this.cells.length,
            energy: this.energy.toFixed(1),
            age: this.age.toFixed(1),
            generation: this.generation,
            radius: this.radius.toFixed(1),
            mass: this.mass.toFixed(2),
            speed: Math.hypot(this.vx, this.vy).toFixed(1)
        };
    }
}