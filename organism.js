import { Cell } from './cell.js';
import { Physics } from './physics.js';

export class Organism {
    constructor(x, y, type = 'heterotrophic', genome = null) {
        this.x = x;
        this.y = y;
        this.type = type;
        // Human-readable name for UI (Type-####)
        this.name = `${type.charAt(0).toUpperCase() + type.slice(1)}-${Math.floor(Math.random() * 9000) + 1000}`;
        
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
        
        // NEW: Energy storage (glycogen/lipids)
        this.energyReserves = 0;
        this.maxEnergyReserves = 300;
        
        // NEW: Hunting behavior for heterotrophs
        this.huntingTarget = null;
        this.huntingCooldown = 10;
        // NEW: Retarget timer and previous target tracking
        this.retargetTimer = 5000; // fixed 30 seconds
        this.previousTargetId = null;
        
        // NEW: Symbiotic relationships
        this.symbioticPartners = [];
        this.symbiosisBonus = 0;
        
        // NEW: Photosynthetic cluster bonus (nearby photosynthetics strengthen combat/resistance)
        this.psClusterBonus = 0;
        
        // NEW: Cell division tracking
        this.timeSinceLastDivision = 0;
        this.cellDivisionCooldown = 6; // slightly slower baseline division
        this.reproductionCooldown = 12;
        
        // NEW: Horizontal gene transfer tracking
        this.geneticExchanges = 0;
        this.acquiredGenes = [];
        
        // NEW: Ecological niche adaptation
        this.nicheAdaptation = {
            temperature: 37, // Optimal temperature
            pH: 7.3, // Optimal pH
            nutrientType: 'generalist' // 'generalist', 'specialist'
        };
        
        // NEW: Population-level genetics
        this.geneticDiversity = 1.0;
        
        // Metabolism constants - now derived from genome
        this.baseMetabolicRate = this.genome.metabolicRate;
        this.reproductionThreshold = this.genome.reproductionThreshold;
        this.reproductionCost = 240;
        
        // Grid position for spatial partitioning
        this.gridX = 0;
        this.gridY = 0;
        
        // Reference to environment
        this.environment = null;
        
        // NEW: Combat strength bonus for heterotrophs (stronger mechanical force)
        this.combatStrength = this.type === 'heterotrophic' ? 2.6 : 1.0;
        // Faster division cadence for heterotrophs
        if (this.type === 'heterotrophic') {
            this.cellDivisionCooldown = 18; // globally slower baseline division
            this.reproductionCooldown = 24; // globally slower reproduction
        }
        // Slower division cadence for decomposers
        if (this.type === 'decomposer') {
            this.cellDivisionCooldown = 36; // further slowed for decomposers
            this.reproductionCooldown = 60; // longer cooldown before new organism
            this.reproductionCost = 320;    // higher energy cost to reproduce
        } else {
            this.reproductionCooldown = 24;
        }
        this.timeSinceLastReproduction = 0;
        
        this.updatePhysicalProperties();
        // NEW: initialize combat strength with cell-count-based scaling
        this.combatStrength = this.computeCombatStrength();
        this.oldCellDiscardCooldown = 0; // NEW: cooldown between old cell discards
    }
    
    createGenome() {
        // Lower metabolic rate for decomposers so they need fewer nutrients
        const baseGenome = {
            metabolicRate: this.type === 'photosynthetic' ? 0.4 : (this.type === 'decomposer' ? 0.35 : 1.1),
            // 5x higher energy threshold for reproducing whole organisms
            reproductionThreshold: this.type === 'photosynthetic' ? 480 * 5 : (this.type === 'decomposer' ? 900 * 5 : 1400 * 5),
            maxSpeed: this.type === 'decomposer' ? 25 : (this.type === 'heterotrophic' ? 80 + Math.random() * 20 : 65 + Math.random() * 15),
            nutrientEfficiency: this.type === 'photosynthetic' ? 1.1 : (this.type === 'decomposer' ? 1.4 : 0.75),
            mutationRate: 0.05,
            lifespan: this.type === 'photosynthetic' ? 340 : (this.type === 'decomposer' ? 300 : 300),
            maxCells: this.type === 'decomposer' ? 3 : (7 + Math.floor(Math.random() * 10)),
            // 5x higher energy threshold for individual cell divisions
            cellDivisionThreshold: this.type === 'photosynthetic' ? 140 * 5 : (this.type === 'decomposer' ? 300 * 5 : 140 * 5)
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
        cell.age = 0; // ensure new cell age starts at 0
        // New cells inside organism should start with organism average hunger (for single-cell start it's cell.hunger)
        cell.hunger = this.getAverageHunger ? this.getAverageHunger() : cell.hunger;
        this.cells.push(cell);
        // NEW: Initialize telomere to organism average telomere
        const avgTel = this.cells.reduce((s, c) => s + (c.telomereLength || 100), 0) / this.cells.length;
        cell.telomereLength = avgTel;
        // Give initial cell more ATP to jumpstart growth
        cell.atp = 120;
    }
    
    // NEW: return average hunger across all cells (0-1)
    getAverageHunger() {
        if (!this.cells || this.cells.length === 0) return 0;
        const sum = this.cells.reduce((s, c) => s + (c.hunger || 0), 0);
        return sum / this.cells.length;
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
    
    // NEW: Energy-based division/reproduction boost for heterotrophs
    getEnergyDivisionBoost() {
        if (this.type !== 'heterotrophic' || this.energy <= 500) return 1;
        const excess = this.energy - 500;
        return 1 + Math.min(2.0, Math.pow(excess / 400, 0.8) * 1.5);
    }

    // NEW: Energy-based reproduction boost above 600 energy
    getHighEnergyReproBoost() {
        if (this.energy <= 600) return 1;
        const excess = this.energy - 600;
        // Smoothly increasing boost, capped to avoid runaway
        return 1 + Math.min(2.5, Math.sqrt(excess) * 0.05);
    }
    
    // NEW: Effective max speed with high-energy boost for heterotrophs
    getEffectiveMaxSpeed() {
        const base = this.genome.maxSpeed;
        const boost = this.type === 'heterotrophic' ? Math.min(2.5, this.getEnergyDivisionBoost()) : 1;
        // Small speed buff when organism has low cell count (1–2 cells)
        const lowCellSpeedBoost = (this.cells.length <= 2) ? 1.15 : 1.0;
        return base * boost * lowCellSpeedBoost;
    }
    
    update(dt) {
        if (this.isDead) return;
        
        // this.age += dt; // remove direct age accumulation, age is derived from cells now
        this.timeSinceLastDivision += dt;
        this.huntingCooldown = Math.max(0, this.duntingCooldown - dt);
        this.timeSinceLastReproduction += dt;
        
        // Update all cells (pass organism reference for cell-cell interactions)
        for (const cell of this.cells) {
            cell.update(dt, this.environment, this.x, this.y, this);
        }
        
        // NEW: Decomposers become slightly stronger with age
        if (this.type === 'decomposer') {
            const avgAge = this.cells.reduce((s, c) => s + c.age, 0) / Math.max(1, this.cells.length);
            this.combatStrength = 1.0 + Math.min(1.2, avgAge / 90);
        }
        // NEW: Always incorporate cell-count-based scaling into combat strength
        this.combatStrength = this.computeCombatStrength();
        
        // NEW: Handle cell-cell mechanical interactions
        this.handleCellularMechanics(dt);
        
        // NEW: Cell sorting in multicellular organisms
        this.sortCellsByType(dt);
        
        // Biological processes
        this.metabolize(dt);
        
        // NEW: Check for symbiotic relationships
        this.updateSymbioticRelationships(dt);
        
        // NEW: Intelligent movement with hunting
        this.intelligentMovement(dt);
        
        // NEW: Attempt horizontal gene transfer
        this.attemptHorizontalGeneTransfer(dt);
        
        // NEW: Environmental adaptation
        this.adaptToEnvironment(dt);
        
        this.attemptCellDivision();
        // NEW: Prune old cells when count > 5 (photosynthetic/heterotrophic only)
        if ((this.type === 'photosynthetic' || this.type === 'heterotrophic') && this.cells.length > 5) {
            const removable = this.cells.filter(c => c.age > 110).sort((a, b) => b.age - a.age);
            this.oldCellDiscardCooldown = Math.max(0, this.oldCellDiscardCooldown - dt);
            if (this.cells.length > 5 && removable.length && this.oldCellDiscardCooldown <= 0) {
                const cell = removable.shift();
                this.removeCell(cell);
                this.oldCellDiscardCooldown = 3.0; // NEW: 3x slower discard pacing
            }
        }
        this.checkReproduction();
        this.checkSurvival();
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
                
                // NEW: Prevent cell overlap with strong repulsion at close distances
                if (dist < cell1.radius + cell2.radius && dist > 0.01) {
                    // Hard collision - strong repulsive force
                    let repulsionForce = (cell1.radius + cell2.radius - dist) * 2.0;
                    repulsionForce *= this.combatStrength; // heterotrophs push harder
                    const fx = (dx / dist) * repulsionForce;
                    const fy = (dy / dist) * repulsionForce;
                    
                    cell1.relX -= fx * dt * 0.5;
                    cell1.relY -= fy * dt * 0.5;
                    cell2.relX += fx * dt * 0.5;
                    cell2.relY += fy * dt * 0.5;
                    
                    // Collision damage
                    const collisionStress = repulsionForce * 0.1;
                    cell1.stressLevel += collisionStress;
                    cell2.stressLevel += collisionStress;
                    cell1.membraneIntegrity -= collisionStress * 0.001;
                    cell2.membraneIntegrity -= collisionStress * 0.001;
                }
                
                // Spring force (Hooke's law)
                const displacement = dist - idealDist;
                const springConstant = 0.5 * Math.min(cell1.adhesionStrength, cell2.adhesionStrength) * this.combatStrength; // heterotrophs bind/pull stronger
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
                if (cell1.adhesionStrength < 0.3 || cell2.adhesionStrength < 0.3) {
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
        this.checkOrganismIntegrity();
    }
    
    // NEW: Horizontal gene transfer between nearby organisms
    attemptHorizontalGeneTransfer(dt) {
        if (!this.environment) return;
        if (Math.random() > 0.001 * dt) return; // Rare event
        
        // Find nearby organisms
        const nearby = this.environment.getNearbyOrganisms(this.x, this.y, this.radius * 3);
        
        for (const other of nearby) {
            if (other === this || other.isDead) continue;
            if (other.type === this.type) continue; // Different species more interesting
            
            const distance = Math.hypot(other.x - this.x, other.y - this.y);
            if (distance < this.radius + other.radius + 10) {
                // Gene transfer can occur
                if (Math.random() < 0.1) { // 10% chance when in contact
                    this.performGeneTransfer(other);
                    break;
                }
            }
        }
    }
    
    // NEW: Transfer genetic material between organisms
    performGeneTransfer(donor) {
        // Acquire a trait from the donor
        const traits = ['metabolicRate', 'nutrientEfficiency', 'maxSpeed', 'lifespan'];
        const transferredTrait = traits[Math.floor(Math.random() * traits.length)];
        
        // Blend the trait (partial acquisition)
        const currentValue = this.genome[transferredTrait];
        const donorValue = donor.genome[transferredTrait];
        const blendFactor = 0.2 + Math.random() * 0.3; // 20-50% incorporation
        
        this.genome[transferredTrait] = currentValue * (1 - blendFactor) + donorValue * blendFactor;
        
        // Track acquisition
        this.geneticExchanges++;
        this.acquiredGenes.push({
            trait: transferredTrait,
            from: donor.type,
            generation: this.generation
        });
        
        // Update physical properties if needed
        if (transferredTrait === 'metabolicRate') {
            this.baseMetabolicRate = this.genome.metabolicRate;
        }
        
        // Gene transfer costs energy (integrating new DNA)
        this.energy -= 15;
        
        // Small chance of beneficial or detrimental mutations during transfer
        if (Math.random() < 0.3) {
            // Beneficial
            this.genome.mutationRate *= 0.95;
        } else if (Math.random() < 0.1) {
            // Detrimental
            for (const cell of this.cells) {
                cell.dnaDamage += 10;
            }
        }
    }
    
    // NEW: Adapt to environmental conditions over time
    adaptToEnvironment(dt) {
        if (!this.environment) return;
        
        // Gradual adaptation to current temperature
        const currentTemp = this.environment.temperature;
        const tempDiff = currentTemp - this.nicheAdaptation.temperature;
        
        if (Math.abs(tempDiff) > 2) {
            // Slowly shift optimal temperature
            this.nicheAdaptation.temperature += tempDiff * 0.001 * dt;
        }
        
        // Adaptation to pH
        const currentpH = this.environment.getFieldValue(this.environment.pH, this.x, this.y);
        const pHDiff = currentpH - this.nicheAdaptation.pH;
        
        if (Math.abs(pHDiff) > 0.3) {
            this.nicheAdaptation.pH += pHDiff * 0.002 * dt;
        }
        
        // Metabolic efficiency bonus when in optimal niche
        const tempStress = Math.abs(currentTemp - this.nicheAdaptation.temperature);
        const pHStress = Math.abs(currentpH - this.nicheAdaptation.pH);
        
        const nicheBonus = Math.max(0, 1.0 - tempStress * 0.02 - pHStress * 0.1);
        
        // Apply niche adaptation to cells
        if (nicheBonus < 0.8) {
            // Out of niche - stress
            for (const cell of this.cells) {
                cell.stressLevel += (0.8 - nicheBonus) * 5 * dt;
            }
        } else if (nicheBonus > 0.95) {
            // In optimal niche - bonus
            this.energy += nicheBonus * 0.5 * dt;
        }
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
        // Convert completed-apoptosis cells into persistent dead cells (they remain until consumed)
        for (const cell of this.cells) {
            if (cell.isDead) {
                // dead cells persist; optionally leave small nutrient leak into environment over time
                if (this.environment) {
                    const worldX = this.x + cell.relX;
                    const worldY = this.y + cell.relY;
                    this.environment.modifyFieldValue(this.environment.nutrients, worldX, worldY, 0.02);
                }
            }
        }
        // Cleanup fully decayed corpses (optional): if many dead cells and tiny radius -> keep until consumed by scavengers
        this.updatePhysicalProperties();
    }
    
    // NEW: Remove a cell from the organism immediately
    removeCell(cell) {
        const idx = this.cells.indexOf(cell);
        if (idx !== -1) this.cells.splice(idx, 1);
        this.updatePhysicalProperties();
        if (this.cells.length === 0) this.isDead = true;
    }
    
    metabolize(dt) {
        if (!this.environment) return;
        
        // NEW: Q10 temperature coefficient - metabolism doubles every 10°C
        const Q10 = 2.0;
        const referenceTemp = 37;
        const tempFactor = Math.pow(Q10, (this.environment.temperature - referenceTemp) / 10);
        
        // Base metabolic cost
        const baseCost = this.baseMetabolicRate * this.mass * dt * tempFactor;
        this.energy -= baseCost;
        
        // NEW: Convert excess energy to reserves
        if (this.energy > 150 && this.energyReserves < this.maxEnergyReserves) {
            const storageRate = (this.energy - 150) * 0.2 * dt;
            this.energy -= storageRate;
            this.energyReserves += storageRate * 0.9; // 90% efficiency
        }
        
        // NEW: Use reserves when energy is low
        if (this.energy < 50 && this.energyReserves > 0) {
            const mobilizationRate = Math.min(this.energyReserves, 20 * dt);
            this.energyReserves -= mobilizationRate;
            this.energy += mobilizationRate * 0.85; // 85% efficiency
        }
        
        // Type-specific metabolism
        if (this.type === 'photosynthetic') {
            this.photosynthesize(dt, tempFactor);
        } else if (this.type === 'decomposer') {
            this.decompose(dt, tempFactor);
        } else {
            this.consumeNutrients(dt, tempFactor);
        }
        
        // All cells perform cellular respiration
        this.cellularRespiration(dt, tempFactor);

        // NEW: Excess energy handling — consume more above 1000 and grant small health benefits
        if (this.energy > 1000) {
            const excess = this.energy - 1000;
            // Consume energy faster the higher the excess
            const extraCost = excess * 0.03 * dt; // proportional drain
            this.energy -= extraCost;
            // Small organism-wide benefits distributed to cells
            const ecmBoost = excess * 0.0005 * dt;
            const misfoldReduce = excess * 0.0004 * dt;
            const stressReduce = excess * 0.0006 * dt;
            for (const cell of this.cells) {
                cell.ecmAround = Math.min(50, cell.ecmAround + ecmBoost);
                cell.misfoldedProteins = Math.max(0, cell.misfoldedProteins - misfoldReduce);
                cell.stressLevel = Math.max(0, cell.stressLevel - stressReduce);
            }
        }
    }
    
    photosynthesize(dt, tempFactor = 1) {
        // Photosynthesis: 6 CO2 + 6 H2O + light → C6H12O6 + 6 O2
        // Efficiency: ~3-6% of light energy converted (we use 5%)
        
        const lightEnergy = this.environment.lightIntensity * 20 * dt * tempFactor; // increased from 18
        const co2Available = this.environment.getFieldValue(this.environment.co2, this.x, this.y);
        
        const maxPhotosynthesis = Math.min(lightEnergy * 0.08, co2Available * 1.6); // increased efficiency and CO2 cap
        
        if (maxPhotosynthesis > 0) {
            this.energy += maxPhotosynthesis * this.cells.length * 1.6; // increased from 1.4
            
            this.environment.modifyFieldValue(
                this.environment.co2,
                this.x, this.y,
                -maxPhotosynthesis * 0.6 * dt
            );
            
            this.environment.modifyFieldValue(
                this.environment.oxygen,
                this.x, this.y,
                maxPhotosynthesis * 1.8 * dt // increased oxygen production from 1.1
            );
            
            // NEW: Create photosynthesis particle effects
            if (this.environment.renderer && Math.random() < 0.3 * maxPhotosynthesis && this.environment.lightIntensity > 0.5) {
                const angle = Math.random() * Math.PI * 2;
                const radius = this.radius * (0.5 + Math.random() * 0.5);
                this.environment.renderer.addParticle(
                    this.x + Math.cos(angle) * radius,
                    this.y + Math.sin(angle) * radius,
                    'photosynthesis',
                    {
                        velocity: {
                            x: (Math.random() - 0.5) * 10,
                            y: (Math.random() - 0.5) * 10 - 5
                        },
                        size: 6,
                        maxLife: 0.6
                    }
                );
            }
        }
        
        // FUTURE IMPROVEMENT: Separate light-dependent and light-independent reactions
        // FUTURE IMPROVEMENT: Chlorophyll concentration affects efficiency
        // FUTURE IMPROVEMENT: Photorespiration at high O2/low CO2
    }
    
    // NEW: Decomposer metabolism
    decompose(dt, tempFactor = 1) {
        // Decomposers break down waste and dead organic matter
        const waste = this.environment.getFieldValue(this.environment.waste, this.x, this.y);
        if (waste > 0.2) {
            // More persistent waste: slower consumption rate
            const decompositionRate = 0.5 * dt * this.cells.length * tempFactor; // slower breakdown
            const consumed = Math.min(waste, decompositionRate);
            this.environment.modifyFieldValue(this.environment.waste, this.x, this.y, -consumed);
            // Lower conversion efficiency
            this.environment.modifyFieldValue(this.environment.nutrients, this.x, this.y, consumed * 0.35);
            // Lower energy gain
            this.energy += consumed * 1.4; // reduced energy gain
        }
        
        // Also consume nutrients like heterotrophs (but less efficiently)
        const nutrients = this.environment.getFieldValue(
            this.environment.nutrients,
            this.x, this.y
        );
        
        if (nutrients > 0.1) {
            const uptakeRate = 1.4 * dt * this.cells.length; // slower uptake
            const consumed = Math.min(nutrients, uptakeRate);
            
            this.environment.modifyFieldValue(
                this.environment.nutrients,
                this.x, this.y,
                -consumed
            );
            
            this.energy += consumed * (this.type === 'heterotrophic' ? 5.0 : 3.2) * this.genome.nutrientEfficiency; // reduced gain
        }
        
        // NEW: Actively consume nearby dead cells from other organisms
        if (this.environment) {
            // search a small radius around organism for corpses
            const searchRadius = Math.max(20, this.radius * 1.2);
            for (const other of this.environment.organisms) {
                if (other === this || other.isDead) continue;
                for (let i = other.cells.length - 1; i >= 0; i--) {
                    const cell = other.cells[i];
                    if (!cell.isDead) continue;
                    const worldX = other.x + cell.relX;
                    const worldY = other.y + cell.relY;
                    const dist = Math.hypot(worldX - this.x, worldY - this.y);
                    if (dist < searchRadius) {
                        // Consume corpse: give energy and nutrients, remove cell from host
                        const gained = 8 + Math.random() * 6;
                        this.energy += gained;
                        this.environment.modifyFieldValue(this.environment.nutrients, worldX, worldY, gained * 0.4);
                        // create consumption particles
                        if (this.environment.renderer) {
                            for (let p = 0; p < 6; p++) {
                                const angle = Math.random() * Math.PI * 2;
                                this.environment.renderer.addParticle(worldX, worldY, 'consumption', {
                                    velocity: { x: Math.cos(angle) * 30, y: Math.sin(angle) * 30 },
                                    size: 3, maxLife: 0.5
                                });
                            }
                        }
                        // remove corpse cell from other organism
                        other.cells.splice(i, 1);
                        other.updatePhysicalProperties();
                    }
                }
            }
        }
    }
    
    consumeNutrients(dt, tempFactor = 1) {
        // Active transport of glucose across membrane
        
        // Photosynthetic are more nutrient hungry; heterotrophs less
        const uptakeMultiplier = this.type === 'photosynthetic' ? 2.2 : (this.type === 'heterotrophic' ? 0.8 : 1.0);
        const nutrients = this.environment.getFieldValue(
            this.environment.nutrients,
            this.x, this.y
        );
        
        if (nutrients > 0.1) {
            const uptakeRate = 1.7 * uptakeMultiplier * dt * this.cells.length * this.genome.nutrientEfficiency * tempFactor;
            const consumed = Math.min(nutrients, uptakeRate);
            
            // Consume nutrients from environment
            this.environment.modifyFieldValue(
                this.environment.nutrients,
                this.x, this.y,
                -consumed
            );
            
            this.energy += consumed * (this.type === 'heterotrophic' ? 5.0 : 4.2) * this.genome.nutrientEfficiency;
            
            // NEW: Create consumption particle effects
            if (this.environment.renderer && consumed > 0.5 && Math.random() < 0.2) {
                for (let i = 0; i < 2; i++) {
                    const angle = Math.random() * Math.PI * 2;
                    const distance = this.radius * 1.2;
                    this.environment.renderer.addParticle(
                        this.x + Math.cos(angle) * distance,
                        this.y + Math.sin(angle) * distance,
                        'consumption',
                        {
                            velocity: {
                                x: -Math.cos(angle) * 30,
                                y: -Math.sin(angle) * 30
                            },
                            size: 4,
                            maxLife: 0.4
                        }
                    );
                }
            }
        }
        
        // NEW: Heterotrophic target selection with priority and cooldown
        this.selectHuntingTarget();
    }
    
    // NEW: Heterotrophic target selection with priority and cooldown
    selectHuntingTarget() {
        if (!this.environment) return;
        // Hunting starts below 300 and persists until 3000
        if (this.type === 'heterotrophic') {
            if (this.energy >= 3000) { this.huntingTarget = null; return; }
            if (this.energy >= 300) {
                // Keep current target (do not retarget or stop) until 3000 is reached
                if (this.huntingTarget && !this.huntingTarget.isDead) return;
                return;
            }
        }

        // Remember the previous target to avoid repeating immediately
        const prevId = this.huntingTarget ? this.huntingTarget.name : this.previousTargetId;
        const searchRadius = 800; // farther acquisition range
        const nearby = this.environment.getNearbyOrganisms(this.x, this.y, searchRadius);

        let best = null;
        let bestScore = -Infinity;

        for (const prey of nearby) {
            if (prey === this || prey.isDead) continue;
            // Do not target other heterotrophs
            if (prey.type === 'heterotrophic') continue;
            // Prefer smaller organisms
            if (prey.radius >= this.radius * 0.95) continue;

            // Exclude the immediate previous target
            if (prevId && prey.name === prevId) continue;

            const dist = Math.hypot(prey.x - this.x, prey.y - this.y);
            // Priority: photosynthetic > decomposer; closer is better
            const typePriority =
                prey.type === 'photosynthetic' ? 3.0 :
                prey.type === 'decomposer' ? 1.5 : 1.0;
            const sizeBias = Math.max(0.4, (this.radius / Math.max(1, prey.radius)) * 0.5);
            const score = typePriority * sizeBias * (1 / (dist + 1));

            if (score > bestScore) {
                bestScore = score;
                best = prey;
            }
        }

        // Update target and retarget timer
        this.previousTargetId = prevId || null;
        this.huntingTarget = best || null;
        this.retargetTimer = 30; // fixed 30 seconds
    }
    
    // NEW: Heterotrophic attack siphon vs photosynthetic prey
    attackPrey(prey, dt) {
        if (!prey || prey.isDead) return;
        const damagePerCell = 0.03 * this.combatStrength; // reduced damage
        const stressPerCell = 1.4 * this.combatStrength;  // reduced stress
        const siphonEnergy = 7.0 * this.combatStrength; // reduced energy gain
        
        // Damage a subset of prey cells (up to 6 random)
        const targetCount = Math.min(6, prey.cells.length);
        for (let i = 0; i < targetCount; i++) {
            const idx = Math.floor(Math.random() * prey.cells.length);
            const c = prey.cells[idx];
            c.membraneIntegrity = Math.max(0, c.membraneIntegrity - damagePerCell * dt);
            c.stressLevel += stressPerCell * dt;
            c.rosLevel += 0.8 * dt;
        }
        
        // Gain nutrients and bolster useful stats; decomposers less bonus than photosynthetic
        const typeBonus = prey.type === 'photosynthetic' ? 1.6 : (prey.type === 'decomposer' ? 1.2 : 1.0);
        this.energy += siphonEnergy * typeBonus * 1.2 * dt;
        this.energyReserves = Math.min(this.maxEnergyReserves, this.energyReserves + (siphonEnergy * 0.8 * dt)); // slightly less reserve gain
        
        // Slightly drain local nutrients from prey and add near attacker
        if (this.environment) {
            const drain = 0.12 * dt;
            this.environment.modifyFieldValue(this.environment.nutrients, prey.x, prey.y, -drain);
            this.environment.modifyFieldValue(this.environment.nutrients, this.x, this.y, drain * 0.6);
        }
        
        // Bolster resilience stats
        for (const cell of this.cells) {
            if (cell.type === 'heterotrophic') {
                cell.antioxidants = Math.min(80, cell.antioxidants + 2.0 * dt);
                cell.proteasomeActivity = Math.min(1.3, cell.proteasomeActivity + 0.03 * dt);
                cell.chaperoneProteins = Math.min(100, cell.chaperoneProteins + 1.5 * dt);
                cell.stressLevel = Math.max(0, cell.stressLevel - 1.6 * dt);
                cell.membraneIntegrity = Math.min(1.0, cell.membraneIntegrity + 0.008 * dt);
            }
        }
        
        // Optional: small waste increase at prey location
        if (this.environment) {
            this.environment.modifyFieldValue(this.environment.waste, prey.x, prey.y, 0.08 * dt);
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
            // Consume three times less oxygen overall (reduced uptake)
            const oxygenUsed = Math.min(oxygen * (0.1 / 3), respirationRate);
            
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
                oxygenUsed * 0.15 // increased by 50% (was 0.1)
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
        
        // Speed limit based on genome, scaled so smaller organisms are relatively faster
        const sizeFactor = 1 + (5 / Math.max(1, this.radius)); // smaller radius -> larger factor
        const maxSpeed = this.getEffectiveMaxSpeed() * Math.min(3, sizeFactor);
        const speed = Math.hypot(this.vx, this.vy);
        if (speed > maxSpeed) {
            this.vx = (this.vx / speed) * maxSpeed;
            this.vy = (this.vy / speed) * maxSpeed;
        }
        
        // Update position
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        
        // Border collision instead of wrapping
        this.handleBorderCollision();

        // Energy cost of movement
        const movementCost = speed * 0.001 * dt * this.mass;
        this.energy -= movementCost;
    }
    
    sampleGradient() {
        // Sample chemical concentration gradient
        const sampleDist = 10;
        // Photosynthetic organisms should follow nutrient gradients (prefer nutrients),
        // others (heterotrophs) follow nutrients too; fallback to CO2 rarely.
        const fieldForSampling = this.type === 'photosynthetic' ? this.environment.nutrients : this.environment.nutrients;
        
        const current = this.environment.getFieldValue(fieldForSampling, this.x, this.y);
        const right = this.environment.getFieldValue(fieldForSampling, this.x + sampleDist, this.y);
        const up = this.environment.getFieldValue(fieldForSampling, this.x, this.y + sampleDist);
        
        return {
            x: (right - current) / sampleDist,
            y: (up - current) / sampleDist
        };
    }

    // NEW: Handle collisions with world borders (bounce with damping)
    handleBorderCollision() {
        const w = this.environment.width;
        const h = this.environment.height;
        const r = Math.max(5, this.radius); // safety radius

        // Wrap-around: when crossing a border, appear on the opposite side
        if (this.x - r < 0) {
            this.x = w - r;
        } else if (this.x + r > w) {
            this.x = r;
        }

        if (this.y - r < 0) {
            this.y = h - r;
        } else if (this.y + r > h) {
            this.y = r;
        }
    }

    // NEW: Multicellular growth through cell division
    attemptCellDivision() {
        if (this.cells.length >= this.genome.maxCells) return;
        const boost = this.getEnergyDivisionBoost();
        const effThreshold = this.genome.cellDivisionThreshold / Math.pow(boost, this.type === 'heterotrophic' ? 1.2 : 0.8);
        const effCooldown = this.cellDivisionCooldown / (this.type === 'heterotrophic' ? (boost * 1.1) : boost);
        if (this.energy < effThreshold) return;
        if (this.timeSinceLastDivision < effCooldown) return;
        
        // Find a cell ready for division (more lenient conditions)
        let dividingCell = null;
        for (const cell of this.cells) {
            const psPenalty = (this.type === 'photosynthetic' && cell.age > 50 && cell.misfoldedProteins > 200 && cell.dnaDamage > 10);
            if (((cell.readyForDivision || cell.atp > (psPenalty ? 100 : 80)) && !cell.isApoptotic && cell.membraneIntegrity > 0.5)) {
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
        const divisionCost = 45;
        this.energy -= divisionCost;
        
        // Create new cell adjacent to dividing cell
        const angle = Math.random() * Math.PI * 2;
        const distance = dividingCell.radius * 1.8;
        const newCell = new Cell(
            dividingCell.relX + Math.cos(angle) * distance,
            dividingCell.relY + Math.sin(angle) * distance,
            this.type
        );
        newCell.age = 0; // ensure new cell age starts at 0
        
        // New cell inherits some properties
        newCell.atp = dividingCell.atp * 0.5;
        dividingCell.atp *= 0.5;
        // NEW: Start new cell hunger at organism average hunger
        newCell.hunger = this.getAverageHunger();
        
        // NEW: Inherit cellular state
        newCell.glucose = dividingCell.glucose * 0.5;
        dividingCell.glucose *= 0.5;
        newCell.antioxidants = dividingCell.antioxidants * 0.5;
        dividingCell.antioxidants *= 0.5;
        
        // NEW: Inherit aging characteristics
        // NEW: new cells start with organism average telomere length
        const avgTel = this.cells.reduce((s, c) => s + c.telomereLength, 0) / this.cells.length;
        newCell.telomereLength = avgTel;
        newCell.divisionCount = dividingCell.divisionCount;
        newCell.mutationAccumulation = dividingCell.mutationAccumulation;
        newCell.dnaRepairCapacity = dividingCell.dnaRepairCapacity;
        
        // NEW: Some damage is not inherited (reset)
        newCell.dnaDamage = dividingCell.dnaDamage * 0.3; // Partial reset
        newCell.misfoldedProteins = dividingCell.misfoldedProteins * 0.2;
        newCell.damagedOrganelles = dividingCell.damagedOrganelles * 0.4;
        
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
        
        // NEW: Create particle effects for cell division
        if (this.environment && this.environment.renderer) {
            const worldX = this.x + dividingCell.relX;
            const worldY = this.y + dividingCell.relY;
            
            // Sparkle particles
            for (let i = 0; i < 8; i++) {
                const angle = (i / 8) * Math.PI * 2;
                const speed = 20 + Math.random() * 30;
                this.environment.renderer.addParticle(
                    worldX, worldY,
                    'division',
                    {
                        velocity: {
                            x: Math.cos(angle) * speed,
                            y: Math.sin(angle) * speed
                        },
                        size: 4,
                        maxLife: 0.8
                    }
                );
            }
        }
        
        // Log major growth milestones only
        if (this.environment) {
            if (this.cells.length === 5 || this.cells.length === 10 || this.cells.length === 15 || 
                (this.cells.length >= 20 && this.cells.length % 10 === 0)) {
                this.environment.logEvent('multicellular', `${this.type} grew to ${this.cells.length} cells`);
            }
        }
    }
    
    checkReproduction() {
        const boost = this.getEnergyDivisionBoost();
        const energyReproBoost = this.getHighEnergyReproBoost();
        // Allow heterotrophs to reproduce at very high energy even if many cells are apoptotic or count is low
        if (this.type === 'heterotrophic') {
            const effReproThresh = (this.reproductionThreshold * 1.4 / Math.pow(boost, 0.2)) / energyReproBoost;
            // NEW: Require at least one young cell (<20s) for reproduction
            const hasYoungCell = this.cells.some(c => c.age < 20);
            if (!hasYoungCell) return;
            if (this.energy > this.reproductionCost * 1.5) return this.reproduce(); // much higher extreme energy
            if (this.cells.length < 40) return; // need more cells before reproducing
            if (this.energy > effReproThresh) return this.reproduce();
        } else if (this.type === 'decomposer') {
            const effReproThresh = (this.reproductionThreshold * 2.0 / Math.pow(boost, 0.5)) / energyReproBoost;
            const effCooldown = this.reproductionCooldown / energyReproBoost;
            if (this.timeSinceLastReproduction >= effCooldown && this.energy > effReproThresh) return this.reproduce();
        } else {
            const effReproThresh = (this.reproductionThreshold / Math.pow(boost, 0.7)) / energyReproBoost;
            // NEW: Require at least one young cell (<20s) for reproduction
            const hasYoungCell = this.cells.some(c => c.age < 20);
            if (!hasYoungCell) return;
            if (this.energy > effReproThresh) this.reproduce();
        }
    }
    
    reproduce() {
        // Binary fission with genetic inheritance and mutation
        this.energy -= this.reproductionCost;
        this.timeSinceLastReproduction = 0;
        
        // Create offspring with mutated genome
        const offspring = new Organism(
            this.x + (Math.random() - 0.5) * 30,
            this.y + (Math.random() - 0.5) * 30,
            this.type,
            this.mutateGenome(this.genome)
        );
        
        offspring.generation = this.generation + 1;
        const boost = this.getEnergyDivisionBoost();
        offspring.energy = this.reproductionCost * 0.8 * Math.pow(boost, 0.8);
        
        // NEW: Seed offspring initial cell using parent's youngest cell
        const youngest = this.cells.reduce((best, c) => (best == null || c.age < best.age) ? c : best, null);
        if ((this.type === 'heterotrophic' || this.type === 'photosynthetic') && youngest && offspring.cells && offspring.cells[0]) {
            const oc = offspring.cells[0];
            // Preserve positioning at offspring center
            oc.relX = 0;
            oc.relY = 0;
            // Copy core physical and health properties
            oc.radius = youngest.radius;
            oc.mass = youngest.mass;
            oc.membraneIntegrity = youngest.membraneIntegrity;
            oc.membranePotential = youngest.membranePotential;
            oc.intracellularNa = youngest.intracellularNa;
            oc.intracellularK = youngest.intracellularK;
            oc.intracellularCl = youngest.intracellularCl;
            // Metabolic and internal state
            oc.atp = youngest.atp;
            oc.glucose = youngest.glucose;
            oc.oxygen = youngest.oxygen;
            oc.metabolicMode = youngest.metabolicMode;
            oc.metabolicEfficiency = youngest.metabolicEfficiency;
            oc.warburgEffect = youngest.warburgEffect;
            // Stress/damage and QC
            oc.rosLevel = youngest.rosLevel;
            oc.antioxidants = youngest.antioxidants;
            oc.oxidativeDamage = youngest.oxidativeDamage;
            oc.misfoldedProteins = youngest.misfoldedProteins;
            oc.proteasomeActivity = youngest.proteasomeActivity;
            oc.chaperoneProteins = youngest.chaperoneProteins;
            oc.stressLevel = youngest.stressLevel;
            oc.heatShockProteins = youngest.heatShockProteins;
            // Age and division history
            oc.age = youngest.age; // use the younger cell's age
            oc.telomereLength = youngest.telomereLength;
            oc.hayflickLimit = youngest.hayflickLimit;
            oc.divisionCount = youngest.divisionCount;
            oc.dnaDamage = youngest.dnaDamage;
            oc.dnaRepairCapacity = youngest.dnaRepairCapacity;
            oc.mutationAccumulation = youngest.mutationAccumulation;
            // Adhesion/ECM and role
            oc.adhesionStrength = youngest.adhesionStrength;
            oc.ecmAround = youngest.ecmAround;
            oc.ecmProduction = youngest.ecmProduction;
            oc.integrinBinding = youngest.integrinBinding;
            oc.cellRole = youngest.cellRole;
            oc.differentiationLevel = youngest.differentiationLevel;
            // Cycle state reset for a clean start
            oc.cyclePhase = 'G1';
            oc.cycleProgress = 0;
            oc.cyclinsLevel = 0;
            oc.readyForDivision = false;
            oc.dnaContent = 1;
            // Ensure not apoptotic/dead
            oc.isApoptotic = false;
            oc.isDead = false;
        }
        
        offspring.updatePhysicalProperties();
        
        if (this.environment) {
            this.environment.addOrganism(offspring);
        }
        
        // NEW: Offspring consumes a third of the father organism
        // 1) Transfer a third of energy and reserves from parent to offspring
        const energyTransfer = this.energy * 0.33;
        const reservesTransfer = this.energyReserves * 0.33;
        this.energy -= energyTransfer;
        this.energyReserves -= reservesTransfer;
        offspring.energy += energyTransfer * 0.85; // transfer efficiency
        offspring.energyReserves = Math.min(offspring.maxEnergyReserves, (offspring.energyReserves || 0) + reservesTransfer * 0.85);
        
        // 2) Remove one third of parent's cells as consumed biomass and release nutrients locally
        if (this.environment && this.cells.length > 1) {
            const toConsume = Math.floor(this.cells.length * 0.33);
            for (let i = 0; i < toConsume; i++) {
                // Pick a random cell to consume
                const idx = Math.floor(Math.random() * this.cells.length);
                const cell = this.cells[idx];
                if (!cell) continue;
                
                const worldX = this.x + cell.relX;
                const worldY = this.y + cell.relY;
                
                // Release nutrients and waste into environment to reflect consumption
                const biomass = Math.max(0.5, cell.mass * 800); // scale mass to nutrient units
                this.environment.modifyFieldValue(this.environment.nutrients, worldX, worldY, biomass * 0.4);
                this.environment.modifyFieldValue(this.environment.waste, worldX, worldY, biomass * 0.1);
                
                // Remove the cell from the parent
                this.removeCell(cell);
            }
        }
        
        // Recompute physical properties after consumption
        this.updatePhysicalProperties();
    }
    
    checkSurvival() {
        // Death conditions
        
        const wasDead = this.isDead;
        
        if (this.energy <= 0) {
            this.isDead = true;
        }
        
        // Maximum age based on genome (use average cell age)
        const avgAge = this.cells.reduce((s, c) => s + c.age, 0) / Math.max(1, this.cells.length); // NEW
        if (avgAge > this.genome.lifespan) {
            this.isDead = true;
        }
        
        // IMPROVEMENT: Check for cell membrane rupture
        // Consider organism dead only when no viable (non-dead) cells remain
        const viabilityThreshold = (this.type === 'heterotrophic') ? 0.05 : (this.type === 'decomposer' ? 0.08 : 0.1);
        const hasViableCell = this.cells.some(c => !c.isDead && c.membraneIntegrity > viabilityThreshold);
        if (!hasViableCell) {
            this.isDead = true;
        }
        
        // NEW: Create death particles when organism dies
        if (!wasDead && this.isDead && this.environment && this.environment.renderer) {
            // Dramatic death effect
            const particleCount = Math.min(30, 10 + this.cells.length * 3);
            for (let i = 0; i < particleCount; i++) {
                const angle = (i / particleCount) * Math.PI * 2 + Math.random() * 0.5;
                const speed = 30 + Math.random() * 50;
                const size = 3 + Math.random() * 5;
                
                this.environment.renderer.addParticle(
                    this.x, this.y,
                    'death',
                    {
                        velocity: {
                            x: Math.cos(angle) * speed,
                            y: Math.sin(angle) * speed
                        },
                        size: size,
                        maxLife: 1.0 + Math.random() * 0.5
                    }
                );
            }
        }
        
        // NEW: Healing pulse when a cell dies inside the organism
        this.applyCellDeathHealing();
    }
    
    // NEW: Healing pulse when a cell dies inside the organism
    applyCellDeathHealing(deadCell) {
        const bonus = 3 + (deadCell?.mass || 0) * 30; // heavily reduced reserve bonus
        for (const cell of this.cells) {
            if (cell === deadCell || cell.isDead) continue;
            cell.stressLevel = Math.max(0, cell.stressLevel - 2);
            cell.apoptoticSignals = Math.max(0, cell.apoptoticSignals - 3);
            cell.oxidativeDamage = Math.max(0, cell.oxidativeDamage - 1);
            cell.antioxidants = Math.min(50, cell.antioxidants + 1);
            cell.heatShockProteins = Math.min(100, cell.heatShockProteins + 1);
            cell.membraneIntegrity = Math.min(1, cell.membraneIntegrity + 0.01);
            cell.atp = Math.min(200, cell.atp + 2);
        }
        this.energyReserves = Math.min(this.maxEnergyReserves, this.energyReserves + bonus * 0.15);
    }
    
    // NEW: Intelligent movement with hunting and avoidance
    intelligentMovement(dt) {
        if (!this.environment) return;
        
        // Stop hunting when energy >= 3000
        if (this.type === 'heterotrophic' && this.energy >= 3000) { this.huntingTarget = null; }
        
        // NEW: Player control overrides autonomous movement
        if (this.environment.controlledOrganism === this) {
            // Disable autonomous hunting while under player control
            this.huntingTarget = null;
            const chemotaxisStrength = 50; // same acceleration scale as normal
            const input = this.environment.playerInput || { up:false,down:false,left:false,right:false };
            const ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
            const ay = (input.down ? 1 : 0) - (input.up ? 1 : 0);
            // Apply acceleration if any directional input
            const mag = Math.hypot(ax, ay);
            if (mag > 0) {
                this.vx += (ax / mag) * chemotaxisStrength * dt;
                this.vy += (ay / mag) * chemotaxisStrength * dt;
            }
            // No random/autonomous forces while controlled; just drag, clamp, move, cost
            const drag = 0.95;
            this.vx *= drag;
            this.vy *= drag;
            const sizeFactor = 1 + (5 / Math.max(1, this.radius));
            const maxSpeed = this.getEffectiveMaxSpeed() * Math.min(3, sizeFactor);
            const speed = Math.hypot(this.vx, this.vy);
            if (speed > maxSpeed) {
                this.vx = (this.vx / speed) * maxSpeed;
                this.vy = (this.vy / speed) * maxSpeed;
            }
            this.x += this.vx * dt;
            this.y += this.vy * dt;
            this.handleBorderCollision();
            const movementCost = Math.hypot(this.vx, this.vy) * 0.001 * dt * this.mass;
            this.energy -= movementCost;
            return; // skip autonomous behavior when controlled
        }
        
        const chemotaxisStrength = 50;
        // High energy boosts heterotroph combat while moving
        if (this.type === 'heterotrophic') {
            const b = this.getEnergyDivisionBoost();
            this.combatStrength = 2.6 * Math.min(1.8, b);
        }
        let targetX = 0;
        let targetY = 0;
        let hasTarget = false;
        
        // Heterotrophs hunt smaller organisms with timed retargeting
        if (this.type === 'heterotrophic') {
            this.retargetTimer -= dt;

            // Retarget if timer elapsed, no target, or target dead
            if (this.retargetTimer <= 0 || !this.huntingTarget || this.huntingTarget.isDead) {
                this.selectHuntingTarget();
            }

            if (this.huntingTarget && !this.huntingTarget.isDead) {
                targetX = this.huntingTarget.x - this.x;
                targetY = this.huntingTarget.y - this.y;
                hasTarget = true;
            }
        }
        
        // All organisms avoid toxins
        const toxinLevel = this.environment.getFieldValue(this.environment.toxins, this.x, this.y);
        if (this.type === 'photosynthetic' && toxinLevel > 0.05) {
            const safe = this.findNearestSafeSpot();
            if (safe) { targetX = safe.x - this.x; targetY = safe.y - this.y; hasTarget = true; }
        } else if (toxinLevel > 0.5) {
            const gradient = this.sampleToxinGradient();
            targetX -= gradient.x * 100; // Move away from toxins
            targetY -= gradient.y * 100;
            hasTarget = true;
        }
        
        // Move toward higher oxygen if current oxygen is low
        const localO2 = this.environment.getFieldValue(this.environment.oxygen, this.x, this.y);
        if (localO2 < 0.35) {
            const o2Grad = {
                x: this.environment.getFieldValue(this.environment.oxygen, this.x + 10, this.y) - localO2,
                y: this.environment.getFieldValue(this.environment.oxygen, this.x, this.y + 10) - localO2
            };
            targetX += o2Grad.x * 80;
            targetY += o2Grad.y * 80;
            hasTarget = true;
        }
        
        // If no specific target, follow nutrient/light gradients
        if (!hasTarget) {
            const gradient = this.sampleGradient();
            targetX = gradient.x;
            targetY = gradient.y;
            // Photosynthetic organisms move less when local nutrients are high (they linger)
            if (this.type === 'photosynthetic') {
                const localNutrients = this.environment.getFieldValue(this.environment.nutrients, this.x, this.y);
                // If local nutrients above threshold, dampen movement force to make them linger
                const lingerFactor = localNutrients > 1.5 ? 0.2 : (localNutrients > 0.8 ? 0.5 : 1.0);
                targetX *= lingerFactor;
                targetY *= lingerFactor;
            }
        }
        
        // Apply movement forces
        if (hasTarget || (targetX !== 0 || targetY !== 0)) {
            const magnitude = Math.hypot(targetX, targetY);
            if (magnitude > 0) {
                this.vx += (targetX / magnitude) * chemotaxisStrength * dt;
                this.vy += (targetY / magnitude) * chemotaxisStrength * dt;
            }
        }
        
        // NEW: Pre-kill attack siphon against photosynthetic prey when in striking range
        if (this.type === 'heterotrophic' && this.huntingTarget && !this.huntingTarget.isDead) {
            const dist = Math.hypot(this.huntingTarget.x - this.x, this.huntingTarget.y - this.y);
            const strikeRange = this.radius + this.huntingTarget.radius * 1.2;
            if (dist < strikeRange && dist > (this.radius + this.huntingTarget.radius) * 0.6) {
                this.attackPrey(this.huntingTarget, dt);
            }
        }
        
        // Random motion (Brownian motion approximation)
        this.vx += (Math.random() - 0.5) * 30 * dt;
        this.vy += (Math.random() - 0.5) * 30 * dt;
        
        // Drag (viscosity of medium)
        const drag = 0.95;
        this.vx *= drag;
        this.vy *= drag;
        
        // Speed limit scaled by organism size so smaller organisms are faster
        const sizeFactor = 1 + (5 / Math.max(1, this.radius));
        const maxSpeed = this.getEffectiveMaxSpeed() * Math.min(3, sizeFactor);
        const speed = Math.hypot(this.vx, this.vy);
        if (speed > maxSpeed) {
            this.vx = (this.vx / speed) * maxSpeed;
            this.vy = (this.vy / speed) * maxSpeed;
        }
        
        // Update position
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        
        // Border collision instead of wrapping
        this.handleBorderCollision();
        
        // Energy cost of movement
        const movementCost = Math.hypot(this.vx, this.vy) * 0.001 * dt * this.mass;
        this.energy -= movementCost;
    }
    
    sampleToxinGradient() {
        const sampleDist = 10;
        const current = this.environment.getFieldValue(this.environment.toxins, this.x, this.y);
        const right = this.environment.getFieldValue(this.environment.toxins, this.x + sampleDist, this.y);
        const up = this.environment.getFieldValue(this.environment.toxins, this.x, this.y + sampleDist);
        
        return {
            x: (right - current) / sampleDist,
            y: (up - current) / sampleDist
        };
    }

    // NEW: Handle collisions with world borders (bounce with damping)
    handleBorderCollision() {
        const w = this.environment.width;
        const h = this.environment.height;
        const r = Math.max(5, this.radius); // safety radius

        // Wrap-around: when crossing a border, appear on the opposite side
        if (this.x - r < 0) {
            this.x = w - r;
        } else if (this.x + r > w) {
            this.x = r;
        }

        if (this.y - r < 0) {
            this.y = h - r;
        } else if (this.y + r > h) {
            this.y = r;
        }
    }

    // NEW: Symbiotic relationships between organisms
    updateSymbioticRelationships(dt) {
        if (!this.environment) return;
        
        // Find nearby organisms of compatible types
        const nearby = this.environment.getNearbyOrganisms(this.x, this.y, this.radius * 5);
        this.symbioticPartners = [];
        this.symbiosisBonus = 0;
        
        // Remove photosynthetic clustering effects
        let psNeighborCount = 0;
        
        for (const other of nearby) {
            if (other === this || other.isDead) continue;
            
            const dist = Math.hypot(other.x - this.x, other.y - this.y);
            
            // Photosynthetic + Heterotrophic mutualism
            if ((this.type === 'photosynthetic' && other.type === 'heterotrophic') ||
                (this.type === 'heterotrophic' && other.type === 'photosynthetic')) {
                
                if (dist < this.radius * 3) {
                    this.symbioticPartners.push(other);
                    
                    // Exchange benefits
                    if (this.type === 'photosynthetic') {
                        // Give O2, receive CO2
                        const o2Bonus = 2 * dt;
                        this.environment.modifyFieldValue(this.environment.oxygen, other.x, other.y, o2Bonus);
                        this.energy += 1 * dt; // Benefit from CO2
                    } else {
                        // Receive O2, give CO2
                        this.symbiosisBonus += 1 * dt;
                        this.energy += this.symbiosisBonus;
                    }
                }
            }
            
            // Photosynthetic clustering bonus removed
            
            // Same-type cooperation for defense
            if (this.type === other.type && dist < this.radius * 4) {
                this.symbiosisBonus += 0.5 * dt; // Safety in numbers
            }
        }
        
        // Explicitly clear any cluster bonus each frame
        this.psClusterBonus = 0;
        
        // Remove resistance boost tied to photosynthetic clustering
        // (No additional stressResistance or membraneIntegrity changes here)
    }
    
    // NEW: Cell sorting in multicellular organisms (like in real development)
    sortCellsByType(dt) {
        if (this.cells.length < 4) return;
        
        // Cells of the same type attract each other (differential adhesion)
        for (let i = 0; i < this.cells.length; i++) {
            const cell1 = this.cells[i];
            if (cell1.cellRole === 'general') continue;
            
            let avgX = 0, avgY = 0, count = 0;
            
            // Find other cells of same type
            for (let j = 0; j < this.cells.length; j++) {
                if (i === j) continue;
                const cell2 = this.cells[j];
                
                if (cell1.cellRole === cell2.cellRole) {
                    avgX += cell2.relX;
                    avgY += cell2.relY;
                    count++;
                }
            }
            
            if (count > 0) {
                avgX /= count;
                avgY /= count;
                
                // Move toward center of same-type cells
                const dx = avgX - cell1.relX;
                const dy = avgY - cell1.relY;
                const dist = Math.sqrt(dx * dx + dy * dy);
                
                if (dist > 0.1) {
                    const sortingForce = 0.5 * dt;
                    cell1.relX += (dx / dist) * sortingForce;
                    cell1.relY += (dy / dist) * sortingForce;
                }
            }
        }
        
        // Protective cells move to periphery
        for (const cell of this.cells) {
            if (cell.cellRole === 'protective') {
                const dist = Math.sqrt(cell.relX * cell.relX + cell.relY * cell.relY);
                const targetDist = this.radius * 0.8;
                
                if (dist < targetDist && dist > 0.1) {
                    const pushForce = 0.3 * dt;
                    cell.relX += (cell.relX / dist) * pushForce;
                    cell.relY += (cell.relY / dist) * pushForce;
                }
            }
        }
    }
    
    findNearestSafeSpot() {
        const f=this.environment.toxins,res=f.resolution,thr=0.05,max=400;
        for (let r=res; r<=max; r+=res) {
            for (let a=0; a<Math.PI*2; a+=Math.PI/12) {
                const tx=this.x+Math.cos(a)*r, ty=this.y+Math.sin(a)*r;
                if (this.environment.getFieldValue(f, tx, ty) <= thr) return { x: tx, y: ty };
            }
        }
        return null;
    }
    
    // NEW: Cell-count-based combat scaling with stronger penalty for heterotrophs
    computeCellCountModifier() {
        const n = Math.max(1, this.cells.length);
        // Small debuff when low cell count (1–2 cells), otherwise no debuff
        return (n <= 2) ? 0.9 : 1.0;
    }
    
    // NEW: Compute overall combat strength considering energy and cell count
    computeCombatStrength() {
        const base = (this.type === 'heterotrophic') ? 2.0 : (this.type === 'photosynthetic' ? 1.5 : 1.0);
        const energyBoost = (this.type === 'heterotrophic') ? Math.min(1.3, this.getEnergyDivisionBoost()) : (this.type === 'photosynthetic' ? Math.min(1.4, Math.sqrt(this.energy / 100)) : 1.0);
        const cellMod = this.computeCellCountModifier();
        // Photosynthetic cluster bonus removed
        return base * energyBoost * cellMod;
    }
    
    getInfo() {
        // Add new info
        const avgTelomere = this.cells.reduce((sum, c) => sum + c.telomereLength, 0) / this.cells.length;
        const avgDNADamage = this.cells.reduce((sum, c) => sum + c.dnaDamage, 0) / this.cells.length;
        const senescentCells = this.cells.filter(c => c.isSenescent).length;
        const avgAge = this.cells.reduce((sum, c) => sum + c.age, 0) / Math.max(1, this.cells.length);
        
        // NEW: Calculate average oxygen percentage
        const avgOxygenLevel = this.cells.reduce((sum, c) => sum + c.oxygen, 0) / Math.max(1, this.cells.length);
        const avgOxygenPercent = Math.min(100, avgOxygenLevel * 100);
        
        const avgHunger = this.getAverageHunger();
        
        return {
            type: this.type,
            cells: this.cells.length,
            energy: this.energy.toFixed(1),
            reserves: this.energyReserves.toFixed(1),
            age: avgAge.toFixed(1),
            avgHunger: (avgHunger).toFixed(2),
            generation: this.generation,
            radius: this.radius.toFixed(1),
            mass: this.mass.toFixed(2),
            speed: Math.hypot(this.vx, this.vy).toFixed(1),
            hunting: this.huntingTarget ? 'Yes' : 'No',
            symbionts: this.symbioticPartners.length,
            geneTransfers: this.geneticExchanges,
            avgTelomere: avgTelomere.toFixed(1),
            dnaDamage: avgDNADamage.toFixed(1),
            senescent: senescentCells,
            avgOxygen: avgOxygenPercent.toFixed(1) // NEW
        };
    }
}