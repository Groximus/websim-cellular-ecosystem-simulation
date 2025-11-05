import { Physics } from './physics.js';

export class Environment {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        
        // Organisms in the environment
        this.organisms = [];
        this.selectedOrganism = null;
        this.selectedCell = null; // NEW: track selected cell
        
        // Environmental parameters (based on real biological conditions)
        this.temperature = 37;
        this.lightIntensity = 1.0;
        this.nutrientDensity = 0.5;
        
        // Spatial grid for efficient collision detection and nutrient tracking
        this.gridSize = 50;
        this.gridWidth = Math.ceil(width / this.gridSize);
        this.gridHeight = Math.ceil(height / this.gridSize);
        this.initializeGrid();
        
        // Chemical gradient fields
        this.nutrients = this.createField();
        this.oxygen = this.createField();
        this.co2 = this.createField();
        this.waste = this.createField();
        this.pH = this.createField();
        this.signalingMolecules = this.createField();
        
        // NEW: Environmental toxins
        this.toxins = this.createField();
        // NEW: Baseline nutrient map to preserve patchiness over time
        this.nutrientBaseline = this.createField();
        
        this.initializeChemicals();
        
        // NEW: Periodically add toxin zones
        this.toxinSpawnTimer = 0;
        
        // Event logging system
        this.events = [];
        this.simulationTime = 0;
        
        // NEW: Reference to renderer for particle effects
        this.renderer = null;
        
        // NEW: Obituary tracking
        this.obituaries = [];
        
        // NEW: Player control state
        this.controlledOrganism = null;
        this.playerInput = { up: false, down: false, left: false, right: false };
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
        // Initialize with base concentrations
        // NEW: Patchy nutrient map (high/low/zero regions)
        this.generatePatchyNutrients();
        // Preserve the initial patchiness as a baseline to replenish toward
        this.nutrientBaseline.data.set(this.nutrients.data);
        // Make environment richer in oxygen by default
        this.fillField(this.oxygen, 1.0);
        this.fillField(this.co2, 1.2);
        this.fillField(this.waste, 0);
        this.fillField(this.pH, 7.3);
        this.fillField(this.signalingMolecules, 0);
        
        // NEW: Start with no toxins
        this.fillField(this.toxins, 0);
    }
    
    // NEW: Create a patchy nutrient field with random rich/poor/zero zones
    generatePatchyNutrients() {
        const field = this.nutrients;
        // Start with a low baseline everywhere
        for (let i = 0; i < field.data.length; i++) {
            field.data[i] = 0.2 * (0.8 + Math.random() * 0.4);
        }
        // Carve out several nutrient-rich patches
        const patchCount = Math.floor(10 + Math.random() * 10); // 10-20 patches
        for (let p = 0; p < patchCount; p++) {
            const cx = Math.random() * this.width;
            const cy = Math.random() * this.height;
            const radius = 150 + Math.random() * 250; // large patches
            const strength = 8 + Math.random() * 10;  // high nutrient levels
            // Paint a radial falloff patch
            const step = this.nutrients.resolution;
            for (let y = Math.max(0, cy - radius); y < Math.min(this.height, cy + radius); y += step) {
                for (let x = Math.max(0, cx - radius); x < Math.min(this.width, cx + radius); x += step) {
                    const d = Math.hypot(x - cx, y - cy);
                    if (d <= radius) {
                        const falloff = Math.max(0, 1 - d / radius);
                        this.modifyFieldValue(field, x, y, strength * falloff);
                    }
                }
            }
        }
        // Create some nutrient deserts (zero patches)
        const zeroCount = Math.floor(6 + Math.random() * 6); // 6-12 zero areas
        for (let z = 0; z < zeroCount; z++) {
            const cx = Math.random() * this.width;
            const cy = Math.random() * this.height;
            const radius = 60 + Math.random() * 120;
            const step = this.nutrients.resolution;
            for (let y = Math.max(0, cy - radius); y < Math.min(this.height, cy + radius); y += step) {
                for (let x = Math.max(0, cx - radius); x < Math.min(this.width, cx + radius); x += step) {
                    const d = Math.hypot(x - cx, y - cy);
                    if (d <= radius) {
                        this.setFieldValue(field, x, y, 0); // hard zero
                    }
                }
            }
        }
        // Slight smoothing to avoid harsh edges but keep patchiness
        this.diffuseField(field, 0.02);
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
            // NEW: Record obituary before decomposition
            this.recordObituary(organism);
            
            // NEW: For decomposers, each cell has 25% chance to spawn a new decomposer organism at cell position
            if (organism.type === 'decomposer' && organism.cells && organism.cells.length > 0) {
                import('./organism.js').then(mod => {
                    const NewOrganism = mod.Organism;
                    for (const cell of organism.cells) {
                        if (Math.random() < 0.25) {
                            const worldX = organism.x + cell.relX;
                            const worldY = organism.y + cell.relY;
                            const offspring = new NewOrganism(worldX, worldY, 'decomposer');
                            // ensure fresh start
                            offspring.generation = 1;
                            // explicitly set the new cell(s) age to 0s
                            if (offspring.cells && offspring.cells.length > 0) {
                                for (const c of offspring.cells) c.age = 0;
                            }
                            // add to environment
                            this.addOrganism(offspring);
                        }
                    }
                }).catch(() => {
                    // if dynamic import fails, skip spawning
                });
            }
            
            this.decomposeOrganism(organism);
        }
        
        // Log organism death - only for significant organisms
        if (organism.isDead && (organism.cells.length > 3 || organism.generation > 3)) {
            const cellCount = organism.cells.length;
            const multicellText = cellCount > 1 ? ` (${cellCount} cells)` : '';
            this.logEvent('death', `${organism.type} died at age ${organism.age.toFixed(1)}s${multicellText}`);
        }
    }
    
    // NEW: Record complete organism stats at time of death
    recordObituary(organism) {
        // Capture environmental conditions at death location
        const localNutrients = this.getFieldValue(this.nutrients, organism.x, organism.y);
        const localOxygen = this.getFieldValue(this.oxygen, organism.x, organism.y);
        const localCO2 = this.getFieldValue(this.co2, organism.x, organism.y);
        const localWaste = this.getFieldValue(this.waste, organism.x, organism.y);
        const localpH = this.getFieldValue(this.pH, organism.x, organism.y);
        const localToxins = this.getFieldValue(this.toxins, organism.x, organism.y);
        
        // Detailed cell-by-cell breakdown
        const cellDetails = organism.cells.map((cell, index) => ({
            index: index,
            radius: cell.radius,
            mass: cell.mass,
            atp: cell.atp,
            glucose: cell.glucose,
            oxygen: cell.oxygen,
            membraneIntegrity: cell.membraneIntegrity,
            membranePotential: cell.membranePotential,
            cyclePhase: cell.cyclePhase,
            cycleProgress: cell.cycleProgress,
            rosLevel: cell.rosLevel,
            antioxidants: cell.antioxidants,
            oxidativeDamage: cell.oxidativeDamage,
            stressLevel: cell.stressLevel,
            heatShockProteins: cell.heatShockProteins,
            isApoptotic: cell.isApoptotic,
            isDead: cell.isDead,
            adhesionStrength: cell.adhesionStrength,
            ecmAround: cell.ecmAround,
            differentiationLevel: cell.differentiationLevel,
            cellRole: cell.cellRole,
            telomereLength: cell.telomereLength,
            divisionCount: cell.divisionCount,
            hayflickLimit: cell.hayflickLimit,
            isSenescent: cell.isSenescent,
            dnaDamage: cell.dnaDamage,
            dnaRepairCapacity: cell.dnaRepairCapacity,
            mutationAccumulation: cell.mutationAccumulation,
            misfoldedProteins: cell.misfoldedProteins,
            chaperoneProteins: cell.chaperoneProteins,
            proteasomeActivity: cell.proteasomeActivity,
            autophagyLevel: cell.autophagyLevel,
            damagedOrganelles: cell.damagedOrganelles,
            metabolicMode: cell.metabolicMode,
            metabolicEfficiency: cell.metabolicEfficiency,
            signalingMolecules: cell.signalingMolecules
        }));
        
        const avgAge = organism.cells.reduce((s, c) => s + c.age, 0) / Math.max(1, organism.cells.length); // NEW
        
        const obituary = {
            name: organism.name,
            type: organism.type,
            generation: organism.generation,
            age: avgAge, // NEW: record average cell age
            position: { x: organism.x, y: organism.y },
            velocity: { vx: organism.vx, vy: organism.vy },
            finalEnergy: organism.energy,
            energyReserves: organism.energyReserves,
            maxEnergyReserves: organism.maxEnergyReserves,
            cellCount: organism.cells.length,
            maxCellsReached: organism.cells.length,
            timeOfDeath: this.simulationTime,
            deathCause: this.determineDeathCause(organism),
            genome: { ...organism.genome },
            achievements: this.getOrganismAchievements(organism),
            environmentAtDeath: {
                temperature: this.temperature,
                lightIntensity: this.lightIntensity,
                nutrientDensity: this.nutrientDensity,
                localNutrients: localNutrients,
                localOxygen: localOxygen,
                localCO2: localCO2,
                localWaste: localWaste,
                localpH: localpH,
                localToxins: localToxins
            },
            stats: {
                totalDivisions: organism.cells.reduce((sum, c) => sum + c.divisionCount, 0),
                avgTelomere: organism.cells.reduce((sum, c) => sum + c.telomereLength, 0) / organism.cells.length,
                avgDNADamage: organism.cells.reduce((sum, c) => sum + c.dnaDamage, 0) / organism.cells.length,
                avgMembraneIntegrity: organism.cells.reduce((sum, c) => sum + c.membraneIntegrity, 0) / organism.cells.length,
                avgOxidativeDamage: organism.cells.reduce((sum, c) => sum + c.oxidativeDamage, 0) / organism.cells.length,
                avgStressLevel: organism.cells.reduce((sum, c) => sum + c.stressLevel, 0) / organism.cells.length,
                senescentCells: organism.cells.filter(c => c.isSenescent).length,
                apoptoticCells: organism.cells.filter(c => c.isApoptotic).length,
                deadCells: organism.cells.filter(c => c.isDead).length,
                huntingSuccess: organism.huntingTarget ? 'Active' : 'None',
                symbionts: organism.symbioticPartners.length,
                geneTransfers: organism.geneticExchanges,
                finalRadius: organism.radius,
                finalMass: organism.mass,
                baseMetabolicRate: organism.baseMetabolicRate,
                reproductionThreshold: organism.reproductionThreshold,
                timeSinceLastDivision: organism.timeSinceLastDivision
            },
            cellDetails: cellDetails,
            nicheAdaptation: { ...organism.nicheAdaptation }
        };
        
        this.obituaries.push(obituary);
    }
    
    // NEW: Determine likely cause of death
    determineDeathCause(organism) {
        if (organism.energy <= 0) return 'Starvation';
        const avgAge = organism.cells.reduce((s, c) => s + c.age, 0) / Math.max(1, organism.cells.length); // NEW
        if (avgAge >= organism.genome.lifespan) return 'Old Age';
        
        const avgMembraneIntegrity = organism.cells.reduce((sum, c) => sum + c.membraneIntegrity, 0) / organism.cells.length;
        if (avgMembraneIntegrity < 0.2) return 'Membrane Failure';
        
        const avgOxidativeDamage = organism.cells.reduce((sum, c) => sum + c.oxidativeDamage, 0) / organism.cells.length;
        if (avgOxidativeDamage > 50) return 'Oxidative Stress';
        
        const apoptoticCount = organism.cells.filter(c => c.isApoptotic).length;
        if (apoptoticCount > organism.cells.length * 0.5) return 'Mass Apoptosis';
        
        return 'Unknown';
    }
    
    // NEW: Determine achievements of organism
    getOrganismAchievements(organism) {
        const achievements = [];
        
        if (organism.cells.length >= 10) achievements.push('Multicellular Master');
        if (organism.generation >= 5) achievements.push('Lineage Founder');
        if (organism.age > organism.genome.lifespan * 0.9) achievements.push('Long-lived');
        if (organism.energyReserves > 200) achievements.push('Well-fed');
        if (organism.geneticExchanges > 0) achievements.push('Genetic Pioneer');
        if (organism.symbioticPartners.length > 2) achievements.push('Social Organism');
        
        return achievements;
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
            
            // NEW: Create decomposition particle effects
            if (this.renderer && organism.cells.length > 1) {
                for (let i = 0; i < 5; i++) {
                    const angle = Math.random() * Math.PI * 2;
                    const speed = 5 + Math.random() * 10;
                    this.renderer.addParticle(
                        worldX, worldY,
                        'consumption',
                        {
                            velocity: {
                                x: Math.cos(angle) * speed,
                                y: Math.sin(angle) * speed
                            },
                            size: 3,
                            maxLife: 1.2
                        }
                    );
                }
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
        this.toxinSpawnTimer += dt;
        
        // Update all organisms
        for (let i = this.organisms.length - 1; i >= 0; i--) {
            const organism = this.organisms[i];
            organism.update(dt);
            this.updateOrganismGrid(organism);
            
            // NEW: Toxin damage
            this.applyToxinDamage(organism, dt);
            
            if (organism.isDead) {
                this.removeOrganism(organism);
            }
        }
        
        // NEW: Handle organism-organism collisions
        this.handleOrganismCollisions(dt);
        
        // AUTO-SPAWN: Keep ecosystem populated — spawn random organisms if low
        if (this.organisms.length < 10) {
            const toSpawn = 10 - this.organisms.length;
            for (let i = 0; i < toSpawn; i++) {
                this.spawnRandomOrganism();
            }
        }
        
        // Simulate chemical diffusion and replenishment
        this.diffuseChemicals(dt);
        this.replenishNutrients(dt);
        this.regulatepH(dt);
        
        // NEW: Spawn toxin zones occasionally
        if (this.toxinSpawnTimer > 30) {
            this.spawnToxinZone();
            this.toxinSpawnTimer = 0;
        }
        
        // NEW: Toxins degrade over time
        this.degradeToxins(dt);

        // NEW: Border toxin emission
        // this.emitBorderToxins(dt);
    }
    
    // NEW: Continuously emit toxins along the world borders
    emitBorderToxins(dt) {
        const field = this.toxins;
        const w = field.width;
        const h = field.height;
        if (!w || !h) return;

        // Emission strength per second (scaled by dt)
        const emission = 0.6 * dt;

        // Top and bottom rows
        for (let x = 0; x < w; x++) {
            field.data[x] += emission;                 // top row (y=0)
            field.data[(h - 1) * w + x] += emission;   // bottom row (y=h-1)
        }
        // Left and right columns
        for (let y = 0; y < h; y++) {
            field.data[y * w] += emission;             // left col (x=0)
            field.data[y * w + (w - 1)] += emission;   // right col (x=w-1)
        }
    }
    
    // NEW: Detect and resolve collisions between organisms
    handleOrganismCollisions(dt) {
        // Use spatial grid for efficient collision detection
        for (let i = 0; i < this.organisms.length; i++) {
            const org1 = this.organisms[i];
            if (org1.isDead) continue;
            
            // Check nearby organisms in spatial grid
            const nearby = this.getNearbyOrganisms(org1.x, org1.y, org1.radius * 4);
            
            for (const org2 of nearby) {
                if (org2 === org1 || org2.isDead) continue;
                
                const distance = Math.hypot(org2.x - org1.x, org2.y - org1.y);
                const minDistance = org1.radius + org2.radius;
                
                // Collision detected
                if (distance < minDistance) {
                    // Apply elastic collision
                    const collisionOccurred = Physics.resolveElasticCollision(org1, org2);
                    
                    if (collisionOccurred) {
                        // Energy loss from collision
                        const impactEnergy = 0.5 * Math.hypot(org1.vx - org2.vx, org1.vy - org2.vy);
                        org1.energy -= impactEnergy * 0.1;
                        org2.energy -= impactEnergy * 0.1;
                        
                        // Stress on cells from impact
                        const collisionForce = impactEnergy * 2;
                        for (const cell of org1.cells) {
                            cell.stressLevel += collisionForce * 0.5;
                            cell.membraneIntegrity -= collisionForce * 0.001;
                        }
                        for (const cell of org2.cells) {
                            cell.stressLevel += collisionForce * 0.5;
                            cell.membraneIntegrity -= collisionForce * 0.001;
                        }
                        
                        // Visual feedback: create collision particles
                        if (this.renderer && collisionForce > 5) {
                            const collisionX = (org1.x + org2.x) / 2;
                            const collisionY = (org1.y + org2.y) / 2;
                            
                            for (let p = 0; p < 8; p++) {
                                const angle = (p / 8) * Math.PI * 2;
                                const speed = 30 + Math.random() * 20;
                                this.renderer.addParticle(
                                    collisionX, collisionY,
                                    'energy',
                                    {
                                        velocity: {
                                            x: Math.cos(angle) * speed,
                                            y: Math.sin(angle) * speed
                                        },
                                        color: 'rgba(255, 255, 100, 0.8)',
                                        size: 3,
                                        maxLife: 0.4
                                    }
                                );
                            }
                        }
                    }
                }
            }
        }
    }
    
    // NEW: Apply damage from environmental toxins
    applyToxinDamage(organism, dt) {
        const toxinLevel = this.getFieldValue(this.toxins, organism.x, organism.y);
        const wasteLevel = this.getFieldValue(this.waste, organism.x, organism.y);
        // Per-type toxicity sensitivity: decomposers are highly resistant, photosynthetic are highly sensitive
        // Make heterotrophs much more resistant to toxins (similar to decomposers)
        // decomposers: very resistant, heterotrophs: also very resistant, photosynthetic: vulnerable
        let toxinFactor = 1.0;
        if (organism.type === 'decomposer') {
            toxinFactor = 0.02;
        } else if (organism.type === 'photosynthetic') {
            toxinFactor = 3.0;
        } else if (organism.type === 'heterotrophic') {
            // Buff heterotroph resistance substantially
            toxinFactor = 0.03;
        }

        // If organism is a decomposer, skip toxin damage entirely (they are unaffected)
        if (organism.type === 'decomposer') {
            return;
        }

        if (toxinLevel > 0.1) {
            for (const cell of organism.cells) {
                cell.rosLevel += toxinLevel * 5 * toxinFactor * dt;
                cell.stressLevel += toxinLevel * 3 * toxinFactor * dt;
            }
            organism.energy -= toxinLevel * 10 * toxinFactor * dt;
        }
        // Scale waste effects per type (decomposers resist waste strongly)
        // Also reduce waste sensitivity for heterotrophs (more tolerant)
        const wasteFactor = (organism.type === 'decomposer') ? 0.1 : (organism.type === 'heterotrophic' ? 0.25 : 1.0);
        if (wasteLevel > 0.2) {
            for (const cell of organism.cells) {
                cell.rosLevel += wasteLevel * 2.5 * wasteFactor * dt;
                cell.stressLevel += wasteLevel * 2.0 * wasteFactor * dt;
                cell.membraneIntegrity -= wasteLevel * 0.001 * wasteFactor * dt;
            }
            organism.energy -= wasteLevel * 4 * wasteFactor * dt;
        }

        // NEW: Produce local toxic waste proportional to toxinFactor × (DNA damage + misfolded proteins)
        // This makes toxin exposure generate more waste where it is causing molecular damage.
        if (toxinLevel > 0.05) {
            // Sum up DNA damage and misfolded proteins across non-decomposer cells
            let damageSum = 0;
            for (const cell of organism.cells) {
                damageSum += (cell.dnaDamage || 0) + (cell.misfoldedProteins || 0);
            }
            // Scale: small multiplier to avoid runaway accumulation; include dt for time dependence
            const wasteFromDamage = toxinLevel * toxinFactor * 0.002 * damageSum * dt;
            if (wasteFromDamage > 0) {
                // Deposit waste at organism position (small local pulse)
                this.modifyFieldValue(this.waste, organism.x, organism.y, wasteFromDamage);
            }
        }
        
        // Heterotrophic proximity zone: decomposers take DNA damage near heterotrophs
        if (organism.type === 'decomposer') {
            const nearby = this.getNearbyOrganisms(organism.x, organism.y, 150);
            let zoneIntensity = 0;
            for (const other of nearby) {
                if (other.type === 'heterotrophic' && !other.isDead) {
                    const d = Math.hypot(other.x - organism.x, other.y - organism.y);
                    const influence = Math.max(0, 1 - d / 150);
                    zoneIntensity += influence;
                }
            }
            if (zoneIntensity > 0) {
                for (const cell of organism.cells) {
                    cell.dnaDamage += zoneIntensity * 1.5 * dt;
                    cell.stressLevel += zoneIntensity * 2.0 * dt;
                }
            }
        }
    }
    
    // NEW: Spawn toxin zones as environmental challenges
    spawnToxinZone() {
        const x = Math.random() * this.width;
        const y = Math.random() * this.height;
        const radius = 100 + Math.random() * 100;
        
        // Create toxin gradient
        for (let angle = 0; angle < Math.PI * 2; angle += 0.2) {
            for (let r = 0; r < radius; r += 20) {
                const tx = x + Math.cos(angle) * r;
                const ty = y + Math.sin(angle) * r;
                const intensity = 3 * (1 - r / radius);
                this.modifyFieldValue(this.toxins, tx, ty, intensity);
            }
        }
        
        this.logEvent('stress', 'Toxin zone appeared in environment');
    }
    
    // NEW: Toxins naturally degrade
    degradeToxins(dt) {
        const degradationRate = 0.03 * dt;
        for (let i = 0; i < this.toxins.data.length; i++) {
            this.toxins.data[i] *= (1 - degradationRate);
        }
    }
    
    diffuseChemicals(dt) {
        const diffusionRate = 0.1 * dt;
        
        // Reduce nutrient diffusion so they stay more in place
        this.diffuseField(this.nutrients, diffusionRate * 0.15);
        // NEW: Significantly reduce oxygen diffusion
        // Make oxygen osmosis a bit faster so gradients equilibrate more readily
        this.diffuseField(this.oxygen, diffusionRate * 0.6);
        this.diffuseField(this.co2, diffusionRate * 1.8);
        this.osmoticDiffuseField(this.waste, diffusionRate * 1.8, 1.0);
        this.diffuseField(this.pH, diffusionRate * 0.2);
        this.diffuseField(this.signalingMolecules, diffusionRate * 1.5);
        this.diffuseField(this.toxins, diffusionRate * 0.4);
        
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
    
    osmoticDiffuseField(field, rate, k = 1.0) {
        // Osmotic-like diffusion: flux proportional to concentration difference
        const w = field.width, h = field.height, data = field.data;
        const newData = new Float32Array(data); // start from current values
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const idx = y * w + x;
                // Right neighbor
                if (x + 1 < w) {
                    const ridx = idx + 1;
                    const diff = data[idx] - data[ridx];
                    const flux = k * rate * Math.max(0, diff);
                    newData[idx] -= flux; newData[ridx] += flux;
                }
                // Down neighbor
                if (y + 1 < h) {
                    const didx = idx + w;
                    const diff = data[idx] - data[didx];
                    const flux = k * rate * Math.max(0, diff);
                    newData[idx] -= flux; newData[didx] += flux;
                }
            }
        }
        field.data.set(newData);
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
        
        // Reduce replenishment and restore toward local baseline to preserve patchiness
        const replenishRate = 0.004 * dt * this.nutrientDensity;
        const nData = this.nutrients.data;
        const bData = this.nutrientBaseline.data;
        for (let i = 0; i < nData.length; i++) {
            const baseline = bData[i];
            // Areas with near-zero baseline remain poor; rich areas stay rich
            nData[i] += (baseline - nData[i]) * replenishRate;
        }
        
        // Oxygen from photosynthesis is handled by photosynthetic organisms
        // Also slow atmospheric diffusion
        // Keep ambient oxygen higher to reflect richer environment baseline
        for (let i = 0; i < this.oxygen.data.length; i++) {
            const baseline = 1.0;
            this.oxygen.data[i] += (baseline - this.oxygen.data[i]) * replenishRate * 0.6;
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
        // NEW: try to select an individual cell first
        this.selectedCell = null;
        this.selectedOrganism = null;
        let closestCell = null, closestOrg = null, minCellDist = Infinity;
        for (const organism of this.organisms) {
            for (const cell of organism.cells) {
                const cx = organism.x + cell.relX, cy = organism.y + cell.relY;
                const d = Math.hypot(cx - x, cy - y);
                if (d < cell.radius && d < minCellDist) {
                    minCellDist = d; closestCell = cell; closestOrg = organism;
                }
            }
        }
        if (closestCell) {
            this.selectedOrganism = closestOrg;
            this.selectedCell = closestCell;
            // NEW: Gain control of selected organism
            this.controlledOrganism = closestOrg;
            return;
        }
        
        // Find organism at click position - improved to select whole organism
        let closest = null;
        let orgClosestDist = Infinity;
        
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
                if (distToOrganism < maxDist * 1.2 && distToOrganism < orgClosestDist) {
                    closest = organism;
                    orgClosestDist = distToOrganism;
                }
            } else {
                // Single cell - check direct hit
                for (const cell of organism.cells) {
                    const cellX = organism.x + cell.relX;
                    const cellY = organism.y + cell.relY;
                    const dist = Math.hypot(cellX - x, cellY - y);
                    
                    if (dist < cell.radius && dist < orgClosestDist) {
                        closest = organism;
                        orgClosestDist = dist;
                        break;
                    }
                }
            }
        }
        
        this.selectedOrganism = closest;
        // NEW: Set or clear controlled organism based on selection
        this.controlledOrganism = closest || null;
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
        this.selectedCell = null;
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
    
    spawnRandomOrganism() {
        // Lazy import to avoid circular issues if any; using module-local constructors
        try {
            // Prefer to create a mix of types
            const types = ['photosynthetic', 'heterotrophic', 'decomposer'];
            const type = types[Math.floor(Math.random() * types.length)];
            const x = Math.random() * this.width;
            const y = Math.random() * this.height;
            
            // Use global import path (Environment is a module so import at runtime)
            // eslint-disable-next-line no-undef
            const { Organism } = require ? require('./organism.js') : window; // fallback (some runtimes)
        } catch (e) {
            // runtime import fallback handled below
        }
        
        // Static import path safe construction: dynamically import module
        import('./organism.js').then(mod => {
            const Organism = mod.Organism;
            import('./cell.js').then(cellMod => {
                const Cell = cellMod.Cell;
                
                const x = Math.random() * this.width;
                const y = Math.random() * this.height;
                const types = ['photosynthetic', 'heterotrophic', 'decomposer'];
                const type = types[Math.floor(Math.random() * types.length)];
                
                const org = new Organism(x, y, type);
                
                // Randomize basic stats
                org.energy = 60 + Math.random() * 160; // 60 - 220
                org.energyReserves = Math.random() * 50;
                org.generation = 1;
                
                // Ensure 1-3 cells
                const targetCells = 1 + Math.floor(Math.random() * 3);
                while (org.cells.length < targetCells) {
                    const angle = Math.random() * Math.PI * 2;
                    const dist = (org.cells[0]?.radius || 8) * (1 + Math.random() * 1.5);
                    const relX = (org.cells[0]?.relX || 0) + Math.cos(angle) * dist;
                    const relY = (org.cells[0]?.relY || 0) + Math.sin(angle) * dist;
                    const cell = new Cell(relX, relY, type);
                    // Randomize some cell-level stats for variety
                    cell.atp = 40 + Math.random() * 140;
                    cell.membraneIntegrity = 0.6 + Math.random() * 0.4;
                    org.cells.push(cell);
                }
                
                org.updatePhysicalProperties();
                this.addOrganism(org);
            }).catch(() => {
                // If cell module fails, still add organism with initial cell
                this.addOrganism(org);
            });
        }).catch(err => {
            // If dynamic import fails (older runtime), skip spawning
            console.warn('spawnRandomOrganism import failed', err);
        });
    }
    
    getObituaries() {
        return this.obituaries;
    }
}