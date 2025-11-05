export class Cell {
    constructor(relX, relY, type) {
        // Position relative to organism center
        this.relX = relX;
        this.relY = relY;
        
        this.type = type;
        
        // Physical properties (based on real cell dimensions)
        // Typical eukaryotic cell: 10-100 μm diameter
        // We scale: 1 unit = 1 μm, so radius 5-15 units
        this.radius = 8 + Math.random() * 4;
        this.mass = Math.PI * this.radius * this.radius * 0.001; // Simplified mass
        
        // Membrane properties
        // IMPROVEMENT: Lipid bilayer with realistic permeability
        // IMPROVEMENT: Endoplasmic reticulum and Golgi apparatus
        // IMPROVEMENT: Lysosomes for digestion
        this.membraneIntegrity = 1.0; // 0-1 scale
        
        // NEW: Membrane potential (mV) - resting potential
        this.membranePotential = -70; // Typical resting potential
        this.sodiumPumpsActive = true; // Na+/K+ ATPase
        
        // NEW: Ion concentrations (mM)
        this.intracellularNa = 12; // Low inside
        this.intracellularK = 140; // High inside
        this.intracellularCl = 4; // Low inside
        
        // Organelles (simplified representation)
        // IMPROVEMENT: Explicit mitochondria with cristae
        // IMPROVEMENT: Nucleus with DNA and gene expression
        this.organelles = this.createOrganelles(type);
        
        // Cell cycle state - IMPROVED with proper phases
        this.cyclePhase = 'G1'; // G1, S, G2, M
        this.cycleProgress = 0;
        this.cyclinsLevel = 0; // Cyclin proteins that control cell cycle
        this.readyForDivision = false;
        
        // NEW: DNA content (in chromosome copies)
        this.dnaContent = 1; // Will be 2 after S phase
        
        // NEW: Cellular aging mechanisms
        this.telomereLength = 100; // Replicative potential
        this.hayflickLimit = 50 + Math.floor(Math.random() * 20); // Max divisions before senescence
        this.divisionCount = 0;
        this.isSenescent = false; // Senescent cells stop dividing
        
        // NEW: DNA damage and repair
        this.dnaDamage = 0; // Accumulates from ROS and other stressors
        this.dnaRepairCapacity = 1.0; // Declines with age
        this.mutationAccumulation = 0; // Permanent genetic damage
        
        // NEW: Protein quality control
        this.misfoldedProteins = 0; // Accumulates with stress and age
        this.proteasomeActivity = 1.0; // Protein degradation system efficiency
        this.chaperoneProteins = 50; // Help proteins fold correctly
        this.hunger = 0; // 0-1 hunger level (0 = full, 1 = starving)
        
        // NEW: Autophagy system
        this.autophagyLevel = 0; // Self-eating of damaged organelles
        this.damagedOrganelles = 0; // Dysfunctional mitochondria, etc.
        this.autophagosomes = 0; // Vesicles for degradation
        
        // NEW: Metabolic flexibility
        this.metabolicMode = 'oxidative'; // 'oxidative' or 'glycolytic'
        this.warburgEffect = false; // Switch to glycolysis even with O2 (cancer-like)
        this.metabolicEfficiency = 1.0;
        
        // Internal chemistry (simplified)
        // IMPROVEMENT: Track actual molecule counts
        // IMPROVEMENT: Metabolic pathway networks
        this.atp = 100; // Local ATP store
        this.glucose = 0;
        this.oxygen = 0;
        
        // NEW: Reactive Oxygen Species (ROS) and oxidative stress
        this.rosLevel = 0; // Accumulates over time, damages cell
        this.antioxidants = 50; // Defense against ROS
        this.oxidativeDamage = 0; // Permanent damage accumulation
        
        // NEW: Apoptosis markers
        this.apoptoticSignals = 0; // When high enough, triggers apoptosis
        this.isApoptotic = false;
        this.isDead = false; // NEW: persistent dead cell flag
        this.age = 0; // NEW: per-cell age (seconds)
        this.apoptosisType = null; // NEW: 'old_age' or null
        
        // NEW: Cell-cell interaction properties
        this.adhesionStrength = 0.8; // How well this cell sticks to others (cadherins)
        this.gapJunctions = []; // Connections to neighboring cells for direct communication
        this.signalingMolecules = 0; // Growth factors, cytokines released
        this.receptors = {
            growthFactors: 1.0, // Sensitivity to growth signals
            stressSignals: 1.0, // Sensitivity to danger signals
            quorum: 1.0 // Sensitivity to population density signals
        };
        this.contactInhibited = false; // Cell stops dividing when crowded
        
        // FUTURE IMPROVEMENT: Notch-Delta signaling for cell fate determination
        // FUTURE IMPROVEMENT: Wnt signaling pathway for development
        // FUTURE IMPROVEMENT: TGF-beta signaling for growth regulation
        // FUTURE IMPROVEMENT: Cytokine signaling for immune response
        // FUTURE IMPROVEMENT: Neurotransmitter signaling for specialized cells
        // FUTURE IMPROVEMENT: Hormone receptors for endocrine signaling
        // FUTURE IMPROVEMENT: Integrin-ECM interactions
        // FUTURE IMPROVEMENT: Selectin-based cell rolling and adhesion
        // FUTURE IMPROVEMENT: Chemokine gradients for cell migration
        // FUTURE IMPROVEMENT: Exosome-mediated communication
        
        // NEW: Extracellular Matrix (ECM) properties
        this.ecmProduction = 0; // Rate of ECM secretion
        this.ecmAround = 0; // ECM density around this cell
        this.integrinBinding = 0.5; // Strength of ECM attachment
        
        // NEW: Stress response system
        this.stressLevel = 0; // Accumulated cellular stress
        this.heatShockProteins = 20; // Protective proteins (HSPs)
        this.stressResistance = 1.0; // Multiplier for stress tolerance
        // NEW: Sensitivity multipliers (heterotrophs take half damage from age/misfold/DNA damage)
        this.damageSensitivity = this.type === 'heterotrophic' ? 0.4 : (this.type === 'decomposer' ? 0.8 : 1.0);
        this.ageSensitivity = this.type === 'heterotrophic' ? 0.4 : (this.type === 'decomposer' ? 0.3 : 1.0);
        
        // NEW: Cell differentiation state
        this.differentiationLevel = 0; // 0 = stem-like, 1 = fully differentiated
        this.cellRole = 'general'; // 'general', 'structural', 'metabolic', 'protective'
        
        // Type-specific resilience boosts for heterotrophs
        if (this.type === 'heterotrophic') {
            this.antioxidants = Math.min(80, this.antioxidants + 20);
            this.proteasomeActivity = Math.min(1.3, this.proteasomeActivity + 0.2);
            this.chaperoneProteins = Math.min(100, this.chaperoneProteins + 12);
            this.adhesionStrength = Math.min(1.0, this.adhesionStrength + 0.15);
            this.stressResistance = 1.8;
            this.membraneIntegrity = Math.min(1.0, this.membraneIntegrity + 0.1);
        }
        
        // NEW: Buff photosynthetic cells with better defences
        if (this.type === 'photosynthetic') {
            this.antioxidants = Math.min(70, this.antioxidants + 18); // improved antioxidants
            this.proteasomeActivity = Math.min(1.25, this.proteasomeActivity + 0.15); // better protein handling
            this.chaperoneProteins = Math.min(100, this.chaperoneProteins + 10); // more heat shock proteins
            this.adhesionStrength = Math.min(1.0, this.adhesionStrength + 0.12); // stronger adhesion
            this.stressResistance = 1.5; // improved stress handling
            this.membraneIntegrity = Math.min(1.0, this.membraneIntegrity + 0.08); // stronger membranes
        }
        
        // NEW: baseline boosts for decomposers and remember base radius
        if (this.type === 'decomposer') {
            this.antioxidants = Math.min(60, this.antioxidants + 10);
            this.proteasomeActivity = Math.min(1.2, this.proteasomeActivity + 0.1);
            this.chaperoneProteins = Math.min(100, this.chaperoneProteins + 6);
            this.adhesionStrength = Math.min(1.0, this.adhesionStrength + 0.05);
            this.stressResistance = Math.min(3.0, this.stressResistance + 0.3);
            this.membraneIntegrity = Math.min(1.0, this.membraneIntegrity + 0.05);
            this.baseRadius = this.radius;
            this.telomereLength = 80; // base telomere for decomposers
        }
        
        // FUTURE IMPROVEMENT: Stem cell markers and pluripotency factors
        // FUTURE IMPROVEMENT: Transcription factor networks
        // FUTURE IMPROVEMENT: Epigenetic modifications
    }
    
    createOrganelles(type) {
        const organelles = {
            mitochondria: type === 'heterotrophic' ? 15 : 8,
            ribosomes: 50, // Protein synthesis
            // FUTURE: Add more organelle types
        };
        
        if (type === 'photosynthetic') {
            organelles.chloroplasts = 20;
        }
        
        return organelles;
    }
    
    update(dt, environment, orgX, orgY, organism) {
        // Store reference to organism for event logging
        this.organism = organism;
        this.age += dt; // NEW: accumulate cell age
        
        if (this.isApoptotic) {
            this.executeApoptosis(dt);
            return;
        }
        
        // Absolute position in world
        const worldX = orgX + this.relX;
        const worldY = orgY + this.relY;
        
        // Cells slightly reposition locally toward richer oxygen when local O2 is low
        if (environment) {
            const localO2 = environment.getFieldValue(environment.oxygen, worldX, worldY);
            if (localO2 < 0.35) {
                const right = environment.getFieldValue(environment.oxygen, worldX + 6, worldY);
                const down = environment.getFieldValue(environment.oxygen, worldX, worldY + 6);
                const gradX = right - localO2;
                const gradY = down - localO2;
                // small local displacement toward higher oxygen (kept subtle)
                this.relX += Math.sign(gradX) * Math.min(1.0, Math.abs(gradX)) * 0.6 * (dt || 1);
                this.relY += Math.sign(gradY) * Math.min(1.0, Math.abs(gradY)) * 0.6 * (dt || 1);
            }
        }
        
        // Decomposer cells slowly release small amounts of toxins into the environment
        if (environment && this.type === 'decomposer') {
            const base = 0.6 * dt; // increased emission
            const radius = this.radius * 2.5; // larger area
            for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) {
                const tx = worldX + Math.cos(a) * radius;
                const ty = worldY + Math.sin(a) * radius;
                environment.modifyFieldValue(environment.toxins, tx, ty, base);
            }
            environment.modifyFieldValue(environment.toxins, worldX, worldY, base * 2); // stronger core
        }
        
        // NEW: Cell-cell interactions
        this.cellCellInteractions(dt, organism);
        
        // NEW: Ion pump activity (Na+/K+ ATPase)
        this.maintainIonGradients(dt);
        
        // Membrane transport
        // IMPROVEMENT: Active vs passive transport
        // IMPROVEMENT: Endocytosis and exocytosis
        this.transportAcrossMembrane(dt, environment, worldX, worldY);
        
        // Internal metabolism
        this.metabolizeInternally(dt);
        
        // Hunger malus (stronger for photosynthetic cells when underfed)
        if (this.hunger > 0.3) {
            const k = (this.type === 'photosynthetic' ? 1.0 : 0.5) * (this.hunger - 0.3);
            this.misfoldedProteins += 3.0 * k * dt;
            this.dnaDamage += 1.5 * k * dt;
            this.membraneIntegrity -= 0.01 * k * dt;
            this.metabolicEfficiency = Math.max(0.4, this.metabolicEfficiency - 0.02 * k * dt);
        }
        
        // NEW: ROS production and damage
        this.handleOxidativeStress(dt);
        
        // NEW: Stress response and cellular adaptation
        this.handleStressResponse(dt, environment, orgX, orgY);
        
        // NEW: ECM production and maintenance
        this.produceECM(dt, organism);
        
        // NEW: Cell differentiation in multicellular organisms
        this.updateDifferentiation(dt, organism);
        
        // NEW: Cellular aging processes
        this.updateCellularAging(dt);
        
        // NEW: DNA damage and repair
        this.updateDNAIntegrity(dt);
        
        // NEW: Protein quality control
        this.updateProteinQuality(dt);
        
        // NEW: Autophagy
        this.performAutophagy(dt);
        
        // NEW: Check for senescence
        this.checkSenescence();
        
        // Membrane maintenance and damage
        // IMPROVEMENT: Membrane repair mechanisms
        this.updateMembrane(dt);
        
        // Cell cycle progression - IMPROVED
        this.updateCellCycle(dt);
        
        // NEW: Check for apoptosis triggers
        this.checkApoptosis();
    }
    
    // NEW: Handle cell-to-cell interactions
    cellCellInteractions(dt, organism) {
        if (!organism) return;
        
        // 1. Gap Junction Communication (direct cytoplasmic bridges)
        // FUTURE IMPROVEMENT: Connexin protein regulation
        // FUTURE IMPROVEMENT: Selective permeability based on molecule size
        // FUTURE IMPROVEMENT: Voltage-gated gap junctions
        this.gapJunctionCommunication(dt, organism);
        
        // 2. Paracrine Signaling (secreted molecules affect nearby cells)
        // FUTURE IMPROVEMENT: Multiple signaling molecule types
        // FUTURE IMPROVEMENT: Receptor downregulation with overstimulation
        // FUTURE IMPROVEMENT: Signal amplification cascades (MAPK, etc.)
        this.paracrineSignaling(dt, organism);
        
        // 3. Contact Inhibition (cells stop dividing when crowded)
        // FUTURE IMPROVEMENT: Hippo pathway for organ size control
        // FUTURE IMPROVEMENT: Density-dependent growth regulation
        this.checkContactInhibition(organism);
        
        // 4. Cell Adhesion (mechanical connections between cells)
        // FUTURE IMPROVEMENT: E-cadherin, N-cadherin switching in development
        // FUTURE IMPROVEMENT: Focal adhesion kinase (FAK) signaling
        // FUTURE IMPROVEMENT: Mechanotransduction from cell tension
        this.maintainAdhesion(dt, organism);
        
        // FUTURE IMPROVEMENT: Immune cell recognition (MHC presentation)
        // FUTURE IMPROVEMENT: Syncytium formation (cell fusion)
        // FUTURE IMPROVEMENT: Plasmodesmata in plant-like cells
        // FUTURE IMPROVEMENT: Bacterial quorum sensing with autoinducers
    }
    
    // NEW: Comprehensive stress response system
    handleStressResponse(dt, environment, x, y) {
        // Calculate various stress sources
        let environmentalStress = 0;
        
        // Temperature stress (optimal around 37°C)
        if (environment) {
            const tempDeviation = Math.abs(environment.temperature - 37);
            environmentalStress += tempDeviation * 0.5;
            
            // pH stress (optimal 7.2-7.4)
            const pH = environment.getFieldValue(environment.pH, x, y);
            const pHDeviation = Math.abs(pH - 7.3);
            environmentalStress += pHDeviation * 2;
        }
        
        // Oxidative stress
        environmentalStress += this.rosLevel * 0.3;
        
        // Nutrient stress
        if (this.atp < 30) {
            environmentalStress += (30 - this.atp) * 0.2;
        }
        
        // Membrane damage stress
        if (this.membraneIntegrity < 0.7) {
            environmentalStress += (0.7 - this.membraneIntegrity) * 10;
        }
        
        // Accumulate stress
        const previousStress = this.stressLevel;
        this.stressLevel += environmentalStress * dt;
        
        // NEW: Create stress particles when stress increases significantly
        if (this.organism && this.organism.environment && this.organism.environment.renderer) {
            if (this.stressLevel > previousStress + 5 && Math.random() < 0.15) {
                const pxX = this.organism.x + this.relX;
                const pxY = this.organism.y + this.relY;
                const angle = Math.random() * Math.PI * 2;
                const speed = 20 + Math.random() * 20;
                
                this.organism.environment.renderer.addParticle(
                    pxX, pxY,
                    'stress',
                    {
                        velocity: {
                            x: Math.cos(angle) * speed,
                            y: Math.sin(angle) * speed
                        },
                        size: 4,
                        maxLife: 0.5
                    }
                );
            }
        }
        
        // Stress naturally decays slower
        this.stressLevel *= Math.pow(0.995, dt);
        // NEW: Stress drives genomic/protein damage production
        this.dnaDamage += this.stressLevel * 0.02 * dt;
        this.mutationAccumulation += this.stressLevel * 0.005 * dt;
        this.misfoldedProteins += this.stressLevel * 0.03 * dt;
        
        // Heat Shock Protein (HSP) response
        if (this.stressLevel > 10 && this.atp > 10) {
            // Upregulate HSPs (costs ATP)
            const hspProduction = Math.min(5 * dt, this.atp * 0.1);
            this.heatShockProteins += hspProduction;
            this.atp -= hspProduction * 0.5;
        }
        
        // HSPs protect against damage
        if (this.heatShockProteins > 20) {
            // HSPs reduce oxidative damage
            this.oxidativeDamage -= this.heatShockProteins * 0.01 * dt;
            
            // HSPs help refold damaged proteins
            if (this.membraneIntegrity < 1.0) {
                this.membraneIntegrity += this.heatShockProteins * 0.0005 * dt;
            }
            
            // Increase stress resistance
            this.stressResistance = 1.0 + (this.heatShockProteins - 20) * 0.02;
        }
        
        // HSPs degrade naturally
        this.heatShockProteins *= Math.pow(0.98, dt);
        
        // High chronic stress triggers apoptosis
        if (this.stressLevel > 50 / this.stressResistance) {
            this.apoptoticSignals += this.stressLevel * 0.1 * dt;
        }
        
        // Clamp values
        this.stressLevel = Math.max(0, this.stressLevel);
        this.heatShockProteins = Math.max(0, Math.min(100, this.heatShockProteins));
        this.stressResistance = Math.max(1.0, Math.min(3.0, this.stressResistance));
        
        // NEW: Nutrient-supported stress healing when resources are sufficient
        if (this.glucose > 1 && this.atp > 30) {
            const heal = (Math.min(this.antioxidants, 50) * 0.02 + this.ecmAround * 0.005 + (this.organism?.energyReserves || 0) * 0.001) * dt;
            this.stressLevel = Math.max(0, this.stressLevel - heal);
            this.oxidativeDamage = Math.max(0, this.oxidativeDamage - heal * 0.5);
            this.membraneIntegrity = Math.min(1, this.membraneIntegrity + heal * 0.01);
            this.rosLevel = Math.max(0, this.rosLevel - heal * 0.3);
            this.atp -= heal * 0.4;
            this.glucose -= heal * 0.1;
        }
    }
    
    // NEW: Extracellular matrix production and binding
    produceECM(dt, organism) {
        if (!organism || organism.cells.length < 2) return;
        
        // Only produce ECM if in multicellular organism and healthy
        if (this.atp > 40 && this.membraneIntegrity > 0.6 && !this.isApoptotic) {
            // ECM production costs ATP and requires glucose
            if (this.glucose > 0.5) {
                const productionRate = 0.5 * dt;
                this.ecmProduction += productionRate;
                this.atp -= productionRate * 2;
                this.glucose -= productionRate * 0.1;
                // Share ECM with nearby cells
                this.ecmAround += productionRate * 2;
            }
        }
        
        // ECM degrades naturally (matrix metalloproteinases)
        this.ecmAround *= Math.pow(0.98, dt);
        
        // NEW: Strong ECM reduction from age, misfolding, and DNA damage
        const agePenalty = Math.min(0.5, this.age / 100) * 2.0 * this.ageSensitivity * dt;
        const misfoldPenalty = Math.min(3.0, this.misfoldedProteins * 0.02) * this.damageSensitivity * dt;
        const dnaPenalty = Math.min(2.0, this.dnaDamage * 0.05) * this.damageSensitivity * dt;
        this.ecmAround = Math.max(0, this.ecmAround - (agePenalty + misfoldPenalty + dnaPenalty));
        this.ecmProduction = Math.max(0, this.ecmProduction - (0.5 * agePenalty + 0.3 * misfoldPenalty + 0.3 * dnaPenalty));
        
        // ECM enhances adhesion
        const ecmBonus = Math.min(0.3, this.ecmAround * 0.01);
        this.adhesionStrength = Math.min(1.0, this.adhesionStrength + ecmBonus);
        
        // ECM provides structural support (reduces membrane damage)
        if (this.ecmAround > 5) {
            const protection = Math.min(0.01, this.ecmAround * 0.0002) * dt;
            this.membraneIntegrity = Math.min(1.0, this.membraneIntegrity + protection);
        }
        
        // Distribute ECM to neighbors through gap junctions
        const maxDistance = this.radius * 2.5;
        for (const otherCell of organism.cells) {
            if (otherCell === this) continue;
            
            const dx = otherCell.relX - this.relX;
            const dy = otherCell.relY - this.relY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist < maxDistance) {
                // Share ECM
                const ecmFlux = (this.ecmAround - otherCell.ecmAround) * 0.05 * dt;
                this.ecmAround -= ecmFlux;
                otherCell.ecmAround += ecmFlux;
            }
        }
        
        // Clamp values
        this.ecmProduction = Math.max(0, this.ecmProduction);
        this.ecmAround = Math.max(0, Math.min(50, this.ecmAround));
    }
    
    // NEW: Cell differentiation in multicellular organisms
    updateDifferentiation(dt, organism) {
        if (!organism || organism.cells.length < 3) return;
        
        // Cells differentiate based on their position and signals
        const centerDist = Math.sqrt(this.relX * this.relX + this.relY * this.relY);
        const isPeripheral = centerDist > organism.radius * 0.6;
        
        // Differentiation is influenced by:
        // 1. Position (center vs edge)
        // 2. Neighbor signals
        // 3. Stress levels
        // 4. Age in organism
        
        if (organism.cells.length >= 4) {
            // Peripheral cells become protective (like epithelial cells)
            if (isPeripheral && this.cellRole === 'general') {
                this.cellRole = 'protective';
                this.differentiationLevel = 0.3;
            }
            
            // Central cells become metabolic (like liver cells)
            if (!isPeripheral && this.cellRole === 'general' && this.atp > 60) {
                this.cellRole = 'metabolic';
                this.differentiationLevel = 0.3;
            }
        }
        
        // Gradually increase differentiation
        if (this.cellRole !== 'general') {
            this.differentiationLevel += 0.01 * dt;
            this.differentiationLevel = Math.min(1.0, this.differentiationLevel);
        }
        
        // Role-specific modifications
        if (this.cellRole === 'protective') {
            // Protective cells have stronger membranes
            if (this.membraneIntegrity < 0.9 && this.atp > 30) {
                this.membraneIntegrity += 0.005 * dt * this.differentiationLevel;
                this.atp -= 0.3 * dt;
            }
            
            // Produce more ECM
            this.ecmProduction += 0.1 * dt * this.differentiationLevel;
            
        } else if (this.cellRole === 'metabolic') {
            // Metabolic cells are better at energy production
            if (this.glucose > 0.1 && this.oxygen > 0.01) {
                const bonus = 5 * dt * this.differentiationLevel;
                this.atp += bonus;
            }
            
            // More mitochondria
            this.organelles.mitochondria += 0.5 * dt * this.differentiationLevel;
            
        } else if (this.cellRole === 'structural') {
            // Structural cells produce lots of ECM and resist compression
            this.ecmProduction += 0.2 * dt * this.differentiationLevel;
            this.adhesionStrength = Math.min(1.0, this.adhesionStrength + 0.01 * dt);
        }
        
        // Specialized cells are more vulnerable to dedifferentiation under stress
        if (this.stressLevel > 30 && this.differentiationLevel > 0.1) {
            this.differentiationLevel -= 0.02 * dt;
            // May revert to general role if stress is severe
            if (this.differentiationLevel < 0.1 && this.stressLevel > 50) {
                this.cellRole = 'general';
            }
        }
    }
    
    // Gap junctions allow direct sharing of small molecules (ATP, ions, cAMP)
    gapJunctionCommunication(dt, organism) {
        // Find neighboring cells (within close proximity)
        const maxDistance = this.radius * 2.5;
        
        for (const otherCell of organism.cells) {
            if (otherCell === this) continue;
            
            const dx = otherCell.relX - this.relX;
            const dy = otherCell.relY - this.relY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist < maxDistance && !otherCell.isApoptotic) {
                // Share ATP through gap junctions
                // Rate depends on concentration gradient and gap junction permeability
                const atpGradient = this.atp - otherCell.atp;
                const gapJunctionPermeability = (this.type === 'heterotrophic' || otherCell.type === 'heterotrophic') ? 0.14 : 0.1; // better coupling for heterotrophs
                const flux = atpGradient * gapJunctionPermeability * dt;
                
                this.atp -= flux;
                otherCell.atp += flux;
                
                // Share ions (helps coordinate electrical activity)
                const naGradient = this.intracellularNa - otherCell.intracellularNa;
                const ionFlux = naGradient * 0.05 * dt;
                this.intracellularNa -= ionFlux;
                otherCell.intracellularNa += ionFlux;
                
                // NEW: Share stress signals and HSPs
                const stressFlux = (this.stressLevel - otherCell.stressLevel) * 0.03 * dt;
                this.stressLevel -= stressFlux;
                otherCell.stressLevel += stressFlux;
                
                const hspFlux = (this.heatShockProteins - otherCell.heatShockProteins) * 0.02 * dt;
                this.heatShockProteins -= hspFlux;
                otherCell.heatShockProteins += hspFlux;
                
                // FUTURE IMPROVEMENT: Share cAMP for coordinated signaling
                // FUTURE IMPROVEMENT: Share Ca2+ for synchronized activity
                // FUTURE IMPROVEMENT: Share IP3 for calcium wave propagation
            }
        }
    }
    
    // Cells release signaling molecules that affect nearby cells
    paracrineSignaling(dt, organism) {
        // Release signaling molecules based on cell state
        if (this.atp > 80 && !this.isApoptotic) {
            // Healthy cells release growth factors
            this.signalingMolecules += 2 * dt;
        } else if (this.isApoptotic || this.oxidativeDamage > 40) {
            // Stressed/dying cells release danger signals
            const danger = this.apoptosisType === 'old_age' ? 1.2 : 5; // NEW: reduced signaling for old-age apoptosis
            this.signalingMolecules += danger * dt;
        }
        
        // NEW: Differentiated cells release specialized signals
        if (this.cellRole === 'metabolic' && this.atp > 100) {
            // Metabolic cells signal high energy availability
            this.signalingMolecules += 3 * dt;
        }
        
        // Signaling molecules diffuse and degrade
        this.signalingMolecules *= Math.pow(0.9, dt);
        
        // Receive signals from nearby cells
        const maxDistance = this.radius * 5;
        let totalGrowthSignal = 0;
        let totalStressSignal = 0;
        let neighborCount = 0;
        
        for (const otherCell of organism.cells) {
            if (otherCell === this) continue;
            
            const dx = otherCell.relX - this.relX;
            const dy = otherCell.relY - this.relY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist < maxDistance) {
                neighborCount++;
                // Distance-dependent signal strength
                const signalStrength = otherCell.signalingMolecules / (1 + dist / this.radius);
                
                if (otherCell.isApoptotic || otherCell.oxidativeDamage > 40) {
                    totalStressSignal += signalStrength * this.receptors.stressSignals;
                } else {
                    totalGrowthSignal += signalStrength * this.receptors.growthFactors;
                }
            }
        }
        
        // Growth signals promote cell cycle and ATP production
        if (totalGrowthSignal > 1) {
            const growthBoost = (this.type === 'heterotrophic') ? 1.25 : 1.0;
            this.cyclinsLevel += totalGrowthSignal * 0.01 * growthBoost * dt;
            this.atp += totalGrowthSignal * 0.5 * growthBoost * dt;
        }
        
        // Stress signals trigger defensive responses
        if (totalStressSignal > 2) {
            this.antioxidants += totalStressSignal * 0.2 * dt; // Boost antioxidants
            this.apoptoticSignals += totalStressSignal * 0.5; // Consider apoptosis if neighbors dying
        }
        
        // NEW: Quorum sensing - coordinated behavior at high density
        if (neighborCount > organism.genome.maxCells * 0.7) {
            this.contactInhibited = true;
            // High density: reduce growth signals
            this.receptors.growthFactors *= 0.95;
            
            // NEW: High density triggers collective responses
            // Cells synchronize their activity
            if (Math.random() < 0.1 * dt) {
                // Coordinate stress response
                if (totalStressSignal > 5) {
                    // All cells boost antioxidants together
                    this.antioxidants += 2 * dt;
                    this.atp -= 1 * dt;
                }
            }
        } else {
            this.contactInhibited = false;
            // Low density: restore sensitivity
            if (this.receptors.growthFactors < 1.0) {
                this.receptors.growthFactors += 0.01 * dt;
            }
        }
    }
    
    // Contact inhibition prevents overcrowding
    checkContactInhibition(organism) {
        // Count how many cells are in direct contact
        let contactCount = 0;
        const contactDistance = this.radius * 2.2;
        
        for (const otherCell of organism.cells) {
            if (otherCell === this) continue;
            
            const dx = otherCell.relX - this.relX;
            const dy = otherCell.relY - this.relY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist < contactDistance) {
                contactCount++;
            }
        }
        
        // Strong contact inhibition if surrounded
        // FUTURE IMPROVEMENT: Loss of contact inhibition in cancer-like cells
        // FUTURE IMPROVEMENT: Anoikis (detachment-induced apoptosis)
        if (contactCount >= 4) {
            this.contactInhibited = true;
            this.cyclinsLevel *= 0.9; // Reduce cell cycle
        } else {
            this.contactInhibited = false;
        }
    }
    
    // Maintain adhesion between cells
    maintainAdhesion(dt, organism) {
        // Cell adhesion costs energy (maintaining adhesion molecules)
        // FUTURE IMPROVEMENT: Cadherin-catenin complex dynamics
        // FUTURE IMPROVEMENT: Adherens junctions vs tight junctions vs desmosomes
        // FUTURE IMPROVEMENT: Dynamic adhesion during migration
        
        if (organism.cells.length > 1) {
            const adhesionCost = 0.5 * dt * organism.cells.length;
            this.atp -= adhesionCost;
            
            // Adhesion degrades if ATP is low
            if (this.atp < 20) {
                this.adhesionStrength -= 0.01 * dt;
            } else if (this.adhesionStrength < 0.8) {
                // Restore adhesion with ATP (faster for heterotrophs)
                this.adhesionStrength += (this.type === 'heterotrophic' ? 0.03 : 0.02) * dt;
                this.atp -= 0.2 * dt;
            }
            
            this.adhesionStrength = Math.max(0, Math.min(1, this.adhesionStrength));
        }
    }
    
    // NEW: Maintain membrane potential through ion pumps
    maintainIonGradients(dt) {
        if (!this.sodiumPumpsActive || this.atp < 5) {
            // Pumps fail without ATP - gradients collapse (slower depolarization)
            this.intracellularNa += 2 * dt;
            this.intracellularK -= 2 * dt;
            this.membranePotential += (this.type === 'heterotrophic' ? 9 : 12) * dt; // even slower depolarization for heterotrophs
        } else {
            // Na+/K+ ATPase: 3 Na+ out, 2 K+ in, 1 ATP consumed
            const pumpRate = 5 * dt * this.membraneIntegrity;
            this.atp -= pumpRate * 0.1; // ATP cost
            // Restore gradients
            if (this.intracellularNa > 12) {
                this.intracellularNa -= pumpRate * 0.3;
            }
            if (this.intracellularK < 140) {
                this.intracellularK += pumpRate * 0.2;
            }
            // Calculate membrane potential using simplified Nernst equation
            const gradientQuality = (140 - this.intracellularNa) / 140;
            this.membranePotential = -64 * gradientQuality;
            // Strong depolarization from damage/misfold/DNA damage/oxidative damage
            const depolScale = this.type === 'heterotrophic' ? 0.7 : 1.0;
            const depolFromDamage = (((this.misfoldedProteins * 0.03 * this.damageSensitivity)
                                    + (this.dnaDamage * 0.5 * this.damageSensitivity)
                                    + this.stressLevel * 0.06
                                    + this.oxidativeDamage * 0.02) * depolScale) * dt;
            this.membranePotential += depolFromDamage;
        }
        // Clamp values
        this.intracellularNa = Math.max(10, Math.min(145, this.intracellularNa));
        this.intracellularK = Math.max(5, Math.min(145, this.intracellularK));
        this.membranePotential = Math.max(-80, Math.min(0, this.membranePotential));
    }
    
    transportAcrossMembrane(dt, environment, x, y) {
        if (!environment) return;
        
        // Passive diffusion through membrane (Fick's first law)
        // Rate = permeability × area × concentration difference
        // FUTURE IMPROVEMENT: Use real membrane permeability coefficients
        
        const permeability = 0.1 * this.membraneIntegrity;
        const area = 2 * Math.PI * this.radius; // Cell surface area (2D)
        
        // Oxygen diffusion (reduced permeability)
        const extO2 = environment.getFieldValue(environment.oxygen, x, y);
        // Reduce oxygen flux into cells by ~3x to make oxygen consumption much lower
        const heteroBoost = this.type === 'heterotrophic' ? 1.8 : 1.0;
        const o2Flux = permeability * area * (extO2 - this.oxygen) * dt * 0.533 * (this.type === 'decomposer' ? 1/3 : 1.0) * heteroBoost;
        // Cells take up oxygen but draw far less from the environment
        this.oxygen += o2Flux;
        environment.modifyFieldValue(environment.oxygen, x, y, -o2Flux * 0.03 * (this.type === 'decomposer' ? 1/3 : 1.0) * heteroBoost); // environmental drain scaled
        // Heterotrophs slightly deplete O2 in a wider ring around each cell
        if (this.type === 'heterotrophic') {
            const ringR = this.radius * 2.5;
            for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
                environment.modifyFieldValue(environment.oxygen, x + Math.cos(a) * ringR, y + Math.sin(a) * ringR, -Math.max(0, o2Flux) * 0.005);
            }
        }
        
        // Glucose transport (via GLUT transporters)
        const extGlucose = environment.getFieldValue(environment.nutrients, x, y);
        const glucoseFlux = permeability * area * (extGlucose - this.glucose) * dt * 0.5;
        this.glucose += glucoseFlux;
        environment.modifyFieldValue(environment.nutrients, x, y, -glucoseFlux * 0.5);
        
        // NEW: Movement-proportional bonus uptake when moving over nutrients
        if (glucoseFlux > 0 && extGlucose > 0.05 && this.organism) {
            const speed = Math.hypot(this.organism.vx || 0, this.organism.vy || 0);
            const maxSpeed = Math.max(1, this.organism.getEffectiveMaxSpeed ? this.organism.getEffectiveMaxSpeed() : 50);
            const moveFactor = Math.min(1, speed / maxSpeed);
            // Bonus uptake scaled by movement and local nutrient availability
            const bonusUptake = glucoseFlux * 0.3 * moveFactor;
            if (bonusUptake > 0) {
                this.glucose += bonusUptake;
                environment.modifyFieldValue(environment.nutrients, x, y, -bonusUptake);
            }
        }
        
        // Update hunger based on absorption and energy state
        const intake = Math.max(0, glucoseFlux);
        const hungerDecayScale = this.type === 'decomposer' ? 0.08 : 0.15;
        this.hunger += 0.008 * dt;
        this.hunger -= intake * 0.05 * hungerDecayScale;
        this.hunger += (this.atp < 30 ? 0.01 : (this.atp > 90 ? -0.04 : 0)) * hungerDecayScale * dt;
        const envNutrientEase = Math.min(0.05, extGlucose * 0.02);
        this.hunger -= envNutrientEase * hungerDecayScale * dt;
        this.hunger = Math.max(0, Math.min(1, this.hunger));
        
        // CO2 diffusion out
        // FUTURE IMPROVEMENT: Track internal CO2 levels
        const co2Production = 0.1 * dt;
        environment.modifyFieldValue(environment.co2, x, y, co2Production);
    }
    
    metabolizeInternally(dt) {
        // Glycolysis: glucose → pyruvate + 2 ATP
        // Krebs cycle: pyruvate + O2 → CO2 + H2O + 30 ATP
        // FUTURE IMPROVEMENT: Explicit modeling of metabolic pathways
        // FUTURE IMPROVEMENT: Enzyme kinetics
        // FUTURE IMPROVEMENT: Allosteric regulation
        
        // NEW: Metabolic pathway selection
        this.selectMetabolicPathway(dt);
        
        // NEW: Low oxygen penalty - affects cell health and efficiency
        // Relax oxygen requirements so cells are healthier at lower O2:
        const oxygenLevel = Math.max(0, Math.min(1, this.oxygen));
        const oxygenDeficiency = Math.max(0, 1 - oxygenLevel * 1.2); // reduced multiplier => less deficiency at same O2
        
        // Type-specific oxygen sensitivity
        let oxygenPenalty = 1.0;
        if (this.type === 'heterotrophic') {
            oxygenPenalty = 1 + (oxygenDeficiency * 0.8); // stronger hypoxia penalty
        } else if (this.type === 'photosynthetic') {
            oxygenPenalty = 1 + (oxygenDeficiency * 0.3); // average effect
        } else if (this.type === 'decomposer') {
            oxygenPenalty = 1 + (oxygenDeficiency * 0.15); // least affected
        }
        
        // Apply oxygen deficiency effects
        if (oxygenDeficiency > 0.2) {
            // Reduce ATP generation efficiency
            this.metabolicEfficiency *= Math.pow(0.98, oxygenDeficiency * oxygenPenalty * dt);
            
            // Increase stress and ROS in low oxygen (ironically)
            this.stressLevel += oxygenDeficiency * oxygenPenalty * 3 * dt;
            this.rosLevel += oxygenDeficiency * oxygenPenalty * 1 * dt;
            
            // Membrane integrity suffers in hypoxia
            this.membraneIntegrity -= oxygenDeficiency * oxygenPenalty * 0.005 * dt;
            
            // Anti-health effects
            this.antioxidants -= oxygenDeficiency * oxygenPenalty * 0.5 * dt;
            this.heatShockProteins *= Math.pow(0.99, oxygenDeficiency * oxygenPenalty * dt);
            
            // Hunger increases faster without oxygen
            this.hunger += oxygenDeficiency * oxygenPenalty * 0.008 * dt;
            
            // Extra heterotroph-specific hypoxia damage and mild stress
            if (this.type === 'heterotrophic') {
                this.misfoldedProteins += oxygenDeficiency * 2.0 * dt;
                this.dnaDamage += oxygenDeficiency * 1.2 * dt;
                this.stressLevel += oxygenDeficiency * 0.8 * dt;
            }
        }
        
        if (this.glucose > 0.1 && this.oxygen > 0.01) {
            // Apply metabolic efficiency from aging and damage
            const efficiencyFactor = this.metabolicEfficiency;
            
            // Damaged organelles reduce mitochondrial function
            const mitochondrialEfficiency = Math.max(0.3, 1.0 - this.damagedOrganelles * 0.02);
            
            let rate = Math.min(this.glucose, this.oxygen * 0.5) * 0.1 * dt * efficiencyFactor * mitochondrialEfficiency;
            
            // Warburg effect or forced glycolysis
            if (this.metabolicMode === 'glycolytic' || this.warburgEffect) {
                // Use glycolysis even with oxygen (less efficient)
                rate = this.glucose * 0.08 * dt * efficiencyFactor;
                this.glucose -= rate;
                this.atp += rate * 4; // Less ATP than full oxidation
                this.rosLevel += rate * 0.02; // Less ROS than mitochondrial
            } else {
                // Normal oxidative phosphorylation
                this.glucose -= rate;
                this.oxygen -= rate * 0.5;
                this.atp += rate * 32 * mitochondrialEfficiency;
                
                // NEW: ROS generation affected by mitochondrial health
                this.rosLevel += rate * 0.05 * (1.2 - mitochondrialEfficiency);
            }
        } else if (this.glucose > 0.1) {
            // Anaerobic glycolysis (fermentation)
            const rate = this.glucose * 0.05 * dt * this.metabolicEfficiency;
            this.glucose -= rate;
            this.atp += rate * 2; // Much less efficient
            // FUTURE IMPROVEMENT: Produce lactate/ethanol as waste
        }
        
        // ATP consumption for cellular work
        const atpUsage = 5 * dt * this.membraneIntegrity;
        this.atp -= atpUsage;
        
        // ATP cannot be negative
        this.atp = Math.max(0, this.atp);
        
        // Maintain reasonable internal concentrations
        this.glucose = Math.max(0, Math.min(10, this.glucose));
        this.oxygen = Math.max(0, Math.min(1, this.oxygen));
        this.atp = Math.max(0, Math.min(200, this.atp));
    }
    
    // NEW: Dynamic metabolic pathway switching
    selectMetabolicPathway(dt) {
        // Switch based on oxygen availability and cellular state
        const oxygenLevel = this.oxygen;
        
        // Be less likely to force glycolysis - lower hypoxia threshold
        if (oxygenLevel < 0.02) {
            // Hypoxic - forced glycolysis
            this.metabolicMode = 'glycolytic';
        } else if (oxygenLevel > 0.2) {
            // Normal oxygen - oxidative phosphorylation
            if (this.metabolicMode === 'glycolytic' && !this.warburgEffect) {
                this.metabolicMode = 'oxidative';
            }
        }
        
        // Warburg effect can occur in rapidly dividing cells
        if (this.cyclePhase === 'S' || this.cyclePhase === 'M') {
            // Rapidly dividing cells may prefer glycolysis for biosynthesis
            if (Math.random() < 0.001 * dt && this.cyclinsLevel > 0.8) {
                this.warburgEffect = true;
            }
        } else {
            // Revert to normal metabolism in G1
            if (this.warburgEffect && this.cyclinsLevel < 0.3) {
                this.warburgEffect = false;
            }
        }
        
        // Damaged mitochondria force glycolytic mode
        if (this.damagedOrganelles > 15) {
            this.metabolicMode = 'glycolytic';
        }
    }
    
    // NEW: Handle reactive oxygen species and oxidative stress
    handleOxidativeStress(dt) {
        // Antioxidant defense (catalase, superoxide dismutase, glutathione)
        if (this.antioxidants > 0 && this.atp > 5) {
            const detoxRate = Math.min(this.rosLevel, this.antioxidants * 0.1 * dt);
            this.rosLevel -= detoxRate;
            this.atp -= detoxRate * 0.5; // ATP cost for antioxidant synthesis
        }
        
        // ROS causes oxidative damage
        if (this.rosLevel > 10) {
            const damageRate = (this.rosLevel - 10) * 0.01 * dt;
            this.oxidativeDamage += damageRate;
            this.membraneIntegrity -= damageRate * 0.1;
            this.apoptoticSignals += damageRate * 2; // Damage triggers apoptosis
        }
        
        // Antioxidant regeneration (requires ATP and nutrients)
        if (this.atp > 20 && this.antioxidants < 50) {
            this.antioxidants += 1 * dt;
            this.atp -= 0.5 * dt;
        }
        
        // Natural ROS decay
        this.rosLevel *= Math.pow(0.95, dt);
        
        // Clamp values
        this.rosLevel = Math.max(0, this.rosLevel);
        this.antioxidants = Math.max(0, Math.min(50, this.antioxidants));
    }
    
    updateMembrane(dt) {
        // Membrane degrades slowly (lipid peroxidation, etc.)
        this.membraneIntegrity -= 0.001 * dt;
        // Faster degradation at low ATP
        if (this.atp < 10) {
            this.membraneIntegrity -= 0.005 * dt;
        }
        // NEW: ROS accelerates membrane damage (lipid peroxidation)
        if (this.rosLevel > 5) {
            this.membraneIntegrity -= this.rosLevel * 0.0002 * dt;
        }
        // Misfolded proteins and DNA damage further compromise membrane (heterotrophs take half)
        this.membraneIntegrity -= (this.misfoldedProteins * 0.0003 + this.dnaDamage * 0.0002) * this.damageSensitivity * dt;
        // Enhanced repair: depends on ATP, antioxidants, heat shock proteins and local ECM
        // Base repair rate
        let repairRate = 0.01; // per second base
        if (this.type === 'heterotrophic') {
            repairRate += 0.008; // bonus baseline repair
        }
        // Antioxidants help repair machinery availability
        repairRate += Math.min(0.02, this.antioxidants * 0.0004);
        // Heat shock proteins (chaperones) accelerate membrane repair machinery
        repairRate += Math.min(0.03, (this.heatShockProteins - 20) * 0.0006);
        // ECM presence stabilizes membrane and assists repair
        repairRate += Math.min(0.02, this.ecmAround * 0.0006);
        // If cell is part of an organism with reserves, organism can contribute a small repair boost
        if (this.organism && this.organism.energyReserves > 10) {
            repairRate += Math.min(0.02, this.organism.energyReserves * 0.0002);
        }
        // Repair consumes ATP — scaled to repair intensity
        if (this.atp > 5 && this.membraneIntegrity < 1.0) {
            const repair = repairRate * dt;
            // consume ATP proportional to repair
            const atpCost = repair * 6;
            // Ensure we don't spend more ATP than available
            const actualRepair = this.atp > atpCost ? repair : (this.atp / 6);
            this.membraneIntegrity += actualRepair;
            this.atp -= actualRepair * 6;
        }
        // Passive slow self-repair even with very low ATP (maintenance)
        if (this.atp <= 5 && this.membraneIntegrity < 1.0) {
            this.membraneIntegrity += 0.002 * dt;
        }
        this.membraneIntegrity = Math.max(0, Math.min(1, this.membraneIntegrity));
        // Immediate death if membrane integrity hits 0%
        if (this.membraneIntegrity <= 0) {
            this.isDead = true;
            this.isApoptotic = false;
            this.atp = 0;
            // Immediately remove the cell from the organism
            if (this.organism && typeof this.organism.removeCell === 'function') {
                this.organism.removeCell(this);
            }
            return;
        }
        // IMPROVEMENT: Membrane rupture causes rapid ATP loss
        if (this.membraneIntegrity < 0.2) {
            this.atp -= (this.type === 'heterotrophic' ? 7 : 10) * dt; // less leakage for heterotrophs
            this.apoptoticSignals += (this.type === 'heterotrophic' ? 3.5 : 5) * dt; // reduced trigger
        }
    }
    
    updateCellCycle(dt) {
        // IMPROVED: Full cell cycle with G1, S, G2, M phases
        // Optimized for faster and more reliable multicellular growth
        
        if (this.atp < 15) { // Further lowered energy requirement
            // Cell cycle arrest at low energy
            return;
        }
        
        // NEW: Contact inhibition blocks cell cycle
        if (this.contactInhibited && this.cyclePhase === 'G1') {
            this.cycleProgress = 0;
            return;
        }
        
        // NEW: Senescent cells cannot divide
        if (this.isSenescent) {
            this.cycleProgress = 0;
            this.cyclinsLevel = 0;
            return;
        }
        
        // NEW: DNA damage checkpoint is more strict
        if (this.dnaDamage > 20 && (this.cyclePhase === 'S' || this.cyclePhase === 'G2')) {
            // Arrest cycle for repair
            this.cycleProgress *= 0.95;
            this.cyclinsLevel *= 0.9;
            return;
        }
        
        // NEW: reproduction slowdown modifiers (older organism, damage, photosynthetic)
        const orgAge = this.organism ? (this.organism.cells.reduce((s, c) => s + c.age, 0) / Math.max(1, this.organism.cells.length)) : this.age;
        const ageSlow = 1 - Math.min(0.5, orgAge / 200);
        const damageSlow = 1 - Math.min(0.5, (this.misfoldedProteins * 0.02 + this.dnaDamage * 0.03));
        const typeSlow = (this.organism && this.organism.type === 'photosynthetic') ? 0.8 : (this.organism && this.organism.type === 'heterotrophic' ? 1.1 : 0.5);
        let reproductionModifier = Math.max(0.2, ageSlow * damageSlow * ((this.organism && this.organism.type === 'photosynthetic') ? 0.8 : (this.organism && this.organism.type === 'heterotrophic' ? 1.1 : 0.35)));
        if (this.organism?.type === 'photosynthetic' && this.age > 50 && this.misfoldedProteins > 200 && this.dnaDamage > 10) {
            reproductionModifier *= 0.5; // strong slowdown under specified conditions
        }
        
        // Cyclin accumulation drives cell cycle (faster rate)
        if (this.cyclePhase !== 'M') {
            this.cyclinsLevel += dt * 0.05 * reproductionModifier; // Increased from 0.04
        }
        
        switch (this.cyclePhase) {
            case 'G1': // Growth phase 1
                this.cycleProgress += dt * 0.0225 * reproductionModifier; // slower progression
                
                 // G1 checkpoint: check for sufficient size and nutrients (very lenient)
                if (this.cycleProgress > 1.0 && this.atp > 38 && this.cyclinsLevel > (this.organism?.type === 'heterotrophic' ? 0.35 : 0.40)) {
                     this.cyclePhase = 'S';
                     this.cycleProgress = 0;
                 }
                break;
                
            case 'S': // DNA synthesis phase
                this.cycleProgress += dt * 0.015 * reproductionModifier; // slower
                
                // DNA replication requires ATP
                this.atp -= 1.0 * dt; // Further reduced cost
                
                // DNA content increases
                this.dnaContent = 1 + this.cycleProgress;
                
                if (this.cycleProgress > 1.0) {
                    this.cyclePhase = 'G2';
                    this.cycleProgress = 0;
                    this.dnaContent = 2; // Full replication complete
                }
                break;
                
            case 'G2': // Growth phase 2
                this.cycleProgress += dt * 0.01875 * reproductionModifier; // slower
                
                 // G2 checkpoint: check for DNA damage (more lenient)
                 const hasSignificantDamage = this.oxidativeDamage > 40 || this.membraneIntegrity < 0.25; // More tolerant
                
                 if (this.cycleProgress > 1.0 && !hasSignificantDamage && this.cyclinsLevel > (this.organism?.type === 'heterotrophic' ? 0.70 : 0.75)) {
                     this.cyclePhase = 'M';
                     this.cycleProgress = 0;
                 } else if (hasSignificantDamage) {
                     // Damage triggers apoptosis instead of division
                     this.apoptoticSignals += this.dnaDamage * 0.1 * dt;
                     this.cyclePhase = 'G1';
                     this.cycleProgress = 0;
                 }
                break;
                
            case 'M': // Mitosis
                this.cycleProgress += dt * 0.03 * reproductionModifier; // slower mitosis
                this.atp -= 1.5 * dt; // Reduced from 2
                
                if (this.cycleProgress > 1.0) {
                    // Ready for division (handled at organism level)
                    this.readyForDivision = true;
                    this.cyclePhase = 'G1';
                    this.cycleProgress = 0;
                    this.cyclinsLevel = 0; // Cyclins degraded after division
                    this.dnaContent = 1;
                    
                    // NEW: Track division count and shorten telomeres
                    this.divisionCount++;
                    this.telomereLength -= 1; // Telomere attrition per division
                    
                    // NEW: Replication errors
                    if (Math.random() < 0.1) {
                        this.dnaDamage += 5;
                    }
                }
                break;
        }
    }
    
    // NEW: Cellular aging through telomere shortening
    updateCellularAging(dt) {
        // Telomeres naturally shorten over time
        this.telomereLength -= 0.01 * dt;
        // NEW: extra shortening scales slightly with age
        this.telomereLength -= Math.min(0.03, this.age * 0.0002) * dt;
        // Oxidative stress accelerates telomere shortening
        if (this.rosLevel > 10) {
            this.telomereLength -= this.rosLevel * 0.002 * dt;
        }
        // NEW: DNA damage causes additional telomere loss
        this.telomereLength -= this.dnaDamage * 0.001 * dt;
        // Short telomeres reduce DNA repair capacity
        if (this.telomereLength < 50) {
            this.dnaRepairCapacity = this.telomereLength / 50;
        }
        // Mitochondrial dysfunction increases with age
        const ageingRate = (100 - this.telomereLength) * 0.0005 * dt;
        this.damagedOrganelles += ageingRate;
        // Protein homeostasis declines with age
        this.proteasomeActivity = Math.max(0.25, 1.0 - (100 - this.telomereLength) * 0.005);
        this.telomereLength = Math.max(0, this.telomereLength);
        // Age-driven MV rise: older cells depolarize progressively (slightly stronger)
        const ageMV = Math.min(1, this.age / 100);
        this.membranePotential += (2 * ageMV * this.ageSensitivity) * dt; // further reduced for heterotrophs
        // NEW: Age-driven health decline (membrane drops slightly faster)
        const ageFactor = Math.min(1, this.age / 100); // scales up with age; 100s is old
        this.membraneIntegrity -= (0.03 * ageFactor * this.ageSensitivity) * dt;
        this.metabolicEfficiency = Math.max(0.4, this.metabolicEfficiency - (0.01 * ageFactor * this.ageSensitivity) * dt);
        this.stressLevel += (1.5 * ageFactor * this.ageSensitivity) * dt;
        this.rosLevel += (0.4 * ageFactor * this.ageSensitivity) * dt;
        this.proteasomeActivity = Math.max(0.2, this.proteasomeActivity - (0.01 * ageFactor * this.ageSensitivity) * dt);
        // NEW: Accelerated decline after 100s — critical survival stats decay fast
        if (this.age >= 100) {
            const accel = Math.min(2, 0.5 + (this.age - 100) * 0.02), k = accel * dt;
            const ks = k * this.ageSensitivity;
            this.atp -= 8*ks; this.membraneIntegrity -= 0.05*ks; this.metabolicEfficiency = Math.max(0.3, this.metabolicEfficiency - 0.03*ks);
            this.antioxidants = Math.max(0, this.antioxidants - 2*ks); this.heatShockProteins = Math.max(0, this.heatShockProteins - 2.5*ks); this.chaperoneProteins = Math.max(0, this.chaperoneProteins - 2.0*ks);
            this.proteasomeActivity = Math.max(0.2, this.proteasomeActivity - 0.02*ks); this.adhesionStrength = Math.max(0, this.adhesionStrength - 0.02*ks); this.ecmAround = Math.max(0, this.ecmAround - 0.5*ks);
            this.membranePotential = Math.min(0, this.membranePotential + 4*ks); // further reduced for heterotrophs
            this.dnaDamage += 2.5*ks; this.misfoldedProteins += 3.0*ks; this.damagedOrganelles += 1.5*ks; this.apoptoticSignals += 5.0*ks;
        }
        
        // NEW: Decomposer age-growth and fortification
        if (this.type === 'decomposer') {
            const maxGrowth = this.baseRadius * 0.6;
            const t = Math.min(1, this.age / 120);
            const targetR = this.baseRadius + maxGrowth * t;
            this.radius += (targetR - this.radius) * 0.2 * dt;
            this.radius = Math.min(this.baseRadius * 1.6, this.radius);
            // Age-buffed resilience (stronger scaling)
            this.adhesionStrength = Math.min(1.0, this.adhesionStrength + 0.02 * dt);
            this.stressResistance = Math.min(3.0, this.stressResistance + 0.02 * dt);
            this.antioxidants = Math.min(70, this.antioxidants + 1.0 * dt);
            this.membraneIntegrity = Math.min(1.0, this.membraneIntegrity + 0.01 * dt);
        }
    }
    
    // NEW: DNA damage accumulation and repair
    updateDNAIntegrity(dt) {
        // Sources of DNA damage
        this.dnaDamage += this.rosLevel * 0.01 * dt;
        this.dnaDamage += 0.05 * dt;
        if (this.cyclePhase === 'S') {
            this.dnaDamage += 0.5 * dt;
        }
        // DNA repair (costs ATP)
        if (this.atp > 20 && this.dnaDamage > 1) {
            const repairRate = 2.0 * this.dnaRepairCapacity * dt;
            const repairAmount = Math.min(this.dnaDamage, repairRate);
            this.dnaDamage -= repairAmount;
            this.atp -= repairAmount * 0.5; // ATP cost
            if (Math.random() < 0.05) {
                this.mutationAccumulation += repairAmount * 0.1;
            }
        }
        // Accumulated mutations reduce cellular function
        if (this.mutationAccumulation > 10) {
            this.metabolicEfficiency = Math.max(0.5, 1.0 - this.mutationAccumulation * 0.01);
            this.membraneIntegrity -= this.mutationAccumulation * 0.0001 * this.damageSensitivity * dt;
        }
        // High DNA damage triggers cell cycle arrest or apoptosis
        if (this.dnaDamage > 30) {
            this.cyclinsLevel *= 0.9; // Slow cell cycle
            this.apoptoticSignals += this.dnaDamage * 0.1 * this.damageSensitivity * dt;
        }
        // Catastrophic DNA damage
        if (this.dnaDamage > 100 || this.mutationAccumulation > 50) {
            this.apoptoticSignals += 20 * this.damageSensitivity;
        }
        // Clamp values
        this.dnaDamage = Math.max(0, this.dnaDamage);
        this.mutationAccumulation = Math.max(0, this.mutationAccumulation);
    }
    
    // NEW: Protein misfolding and quality control
    updateProteinQuality(dt) {
        // Protein misfolding increases with ROS, heat stress, age-related decline
        this.misfoldedProteins += this.rosLevel * 0.02 * dt;
        if (this.stressLevel > 30) {
            this.misfoldedProteins += this.stressLevel * 0.01 * dt;
        }
        this.misfoldedProteins += (100 - this.telomereLength) * 0.01 * dt;
        // Chaperone and proteasome handling...
        // Proteasome degrades misfolded proteins (costs ATP)
        if (this.atp > 10 && this.misfoldedProteins > 2) {
            const degradationRate = this.proteasomeActivity * 1.0 * dt;
            const degraded = Math.min(this.misfoldedProteins, degradationRate);
            this.misfoldedProteins -= degraded;
            this.atp -= degraded * 0.3;
        }
        // HSPs are induced by stress (become chaperones)
        if (this.heatShockProteins > 30) {
            this.chaperoneProteins += (this.heatShockProteins - 30) * 0.02 * dt;
        }
        // Chaperones naturally degrade
        this.chaperoneProteins *= Math.pow(0.98, dt);
        // Protein aggregates reduce cellular function
        if (this.misfoldedProteins > 20) {
            this.metabolicEfficiency *= 0.99;
            this.membraneIntegrity -= this.misfoldedProteins * 0.0002 * this.damageSensitivity * dt;
            // Aggregates trigger autophagy
            this.autophagyLevel += this.misfoldedProteins * 0.01 * dt;
        }
        // Severe aggregation is toxic
        if (this.misfoldedProteins > 100) {
            this.apoptoticSignals += (this.misfoldedProteins - 100) * 0.1 * this.damageSensitivity * dt;
        }
        // Clamp values
        this.misfoldedProteins = Math.max(0, this.misfoldedProteins);
        this.chaperoneProteins = Math.max(0, Math.min(100, this.chaperoneProteins));
    }
    
    // NEW: Autophagy - cellular self-eating for recycling
    performAutophagy(dt) {
        // Autophagy is triggered by:
        // 1. Low energy
        if (this.atp < 40) {
            this.autophagyLevel += (40 - this.atp) * 0.02 * dt;
        }
        // 2. Damaged organelles
        if (this.damagedOrganelles > 5) {
            this.autophagyLevel += this.damagedOrganelles * 0.05 * dt;
        }
        // 3. Protein aggregates
        if (this.misfoldedProteins > 30) {
            this.autophagyLevel += (this.misfoldedProteins - 30) * 0.03 * dt;
        }
        // Perform autophagy (costs ATP initially but recycles materials)
        if (this.autophagyLevel > 10 && this.atp > 5) {
            const autophagyRate = 1.5 * dt;
            // Create autophagosomes
            this.autophagosomes += autophagyRate;
            this.atp -= autophagyRate * 0.3;
            // Degrade damaged components
            if (this.autophagosomes > 5) {
                const recycleRate = this.autophagosomes * 0.2 * dt;
                const organellesRecycled = Math.min(this.damagedOrganelles, recycleRate);
                this.damagedOrganelles -= organellesRecycled;
                const proteinsRecycled = Math.min(this.misfoldedProteins, recycleRate * 2);
                this.misfoldedProteins -= proteinsRecycled;
                // Get energy back (60% efficiency)
                this.atp += (organellesRecycled + proteinsRecycled * 0.5) * 0.6;
                this.glucose += (organellesRecycled + proteinsRecycled * 0.5) * 0.1;
                // Consume autophagosomes
                this.autophagosomes -= recycleRate;
            }
        }
        // Autophagy level decays when conditions improve
        if (this.atp > 60 && this.damagedOrganelles < 5) {
            this.autophagyLevel *= Math.pow(0.95, dt);
        }
        // Damaged organelles accumulate without autophagy
        if (this.autophagyLevel < 5 && this.damagedOrganelles > 10) {
            // Accumulating damage reduces ATP production
            this.metabolicEfficiency = Math.max(0.4, 1.0 - this.damagedOrganelles * 0.02);
        }
        // Clamp values
        this.autophagyLevel = Math.max(0, this.autophagyLevel);
        this.autophagosomes = Math.max(0, this.autophagosomes);
        this.damagedOrganelles = Math.max(0, this.damagedOrganelles);
    }
    
    // NEW: Check for cellular senescence
    checkSenescence() {
        // Replicative senescence (Hayflick limit)
        if (this.divisionCount >= this.hayflickLimit || this.telomereLength < 10) {
            this.isSenescent = true;
        }
        // Stress-induced premature senescence
        if (this.dnaDamage > 50 || this.oxidativeDamage > 60) {
            this.isSenescent = true;
        }
        // Senescent cells stop dividing but remain metabolically active
        if (this.isSenescent) {
            this.readyForDivision = false;
            this.cyclinsLevel = 0;
            this.cyclePhase = 'G1';
            // Senescent cells secrete inflammatory signals (SASP)
            this.signalingMolecules += 0.5;
            // Eventually trigger apoptosis
            this.apoptoticSignals += 0.1;
            // NEW: allow graceful old-age apoptosis without harming organism
            if (!this.isApoptotic && (this.telomereLength < 8 || this.divisionCount >= this.hayflickLimit) && this.age > 90) {
                if (Math.random() < 0.004) { // low chance per tick
                    this.isApoptotic = true;
                    this.apoptosisType = 'old_age';
                }
            }
        }
    }
    
    // NEW: Check if cell should undergo apoptosis
    checkApoptosis() {
        // Triggers for apoptosis:
        // 1. High oxidative damage
        // 2. Severe membrane damage
        // 3. Accumulated apoptotic signals
        // 4. Low ATP for extended period (cellular stress)
        const oxThresh = (this.type === 'heterotrophic') ? 60 : 50;
        const memThresh = (this.type === 'heterotrophic') ? 0.12 : 0.15;
        const apoThresh = (this.type === 'heterotrophic') ? 130 : 100;
        if (this.oxidativeDamage > oxThresh || 
            this.membraneIntegrity < memThresh || 
            this.apoptoticSignals > apoThresh) {
            this.isApoptotic = true;
            // Only log apoptosis for cells in large multicellular organisms (significant event)
            if (this.organism && this.organism.environment && this.organism.cells.length >= 8) {
                const reason = this.oxidativeDamage > oxThresh ? 'oxidative damage' :
                             this.membraneIntegrity < memThresh ? 'membrane failure' :
                             'accumulated stress';
                this.organism.environment.logEvent('apoptosis', `Cell apoptosis in ${this.organism.cells.length}-cell organism (${reason})`);
            }
        }
    }
    
    // NEW: Execute programmed cell death
    executeApoptosis(dt) {
        // Apoptosis is an orderly process
        // - Chromatin condensation
        // - Cell shrinkage
        // - Membrane blebbing
        // - Controlled release of contents
        this.atp -= 10 * dt;
        this.membraneIntegrity -= 0.1 * dt;
        // NEW: Create apoptosis particle effects
        if (this.organism && this.organism.environment && this.organism.environment.renderer) {
            if (Math.random() < 0.1 && this.membraneIntegrity > 0.1) {
                const pxX = this.organism.x + this.relX;
                const pxY = this.organism.y + this.relY;
                const angle = Math.random() * Math.PI * 2;
                const speed = 10 + Math.random() * 15;
                this.organism.environment.renderer.addParticle(
                    pxX, pxY,
                    'apoptosis',
                    {
                        velocity: {
                            x: Math.cos(angle) * speed,
                            y: Math.sin(angle) * speed
                        },
                        size: 3,
                        maxLife: 0.8
                    }
                );
            }
        }
        // Cell is marked for removal when small enough
        if (this.membraneIntegrity < 0.05) {
            // Mark as dead but keep the cell object for scavengers
            this.membraneIntegrity = 0;
            this.isApoptotic = false;
            this.isDead = true;
            // Trigger organism-wide healing response from this cell's death
            if (this.organism && typeof this.organism.applyCellDeathHealing === 'function') {
                this.organism.applyCellDeathHealing(this);
            }
            // Freeze metabolic activity
            this.atp = 0;
            this.glucose = 0;
            this.apoptosisType = null; // NEW: clear type on completion
        }
    }
}