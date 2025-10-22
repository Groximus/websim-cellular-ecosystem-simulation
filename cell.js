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
        if (this.isApoptotic) {
            this.executeApoptosis(dt);
            return;
        }
        
        // Absolute position in world
        const worldX = orgX + this.relX;
        const worldY = orgY + this.relY;
        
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
        
        // NEW: ROS production and damage
        this.handleOxidativeStress(dt);
        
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
                const gapJunctionPermeability = 0.1; // Fraction that can pass per second
                const flux = atpGradient * gapJunctionPermeability * dt;
                
                this.atp -= flux;
                otherCell.atp += flux;
                
                // Share ions (helps coordinate electrical activity)
                const naGradient = this.intracellularNa - otherCell.intracellularNa;
                const ionFlux = naGradient * 0.05 * dt;
                this.intracellularNa -= ionFlux;
                otherCell.intracellularNa += ionFlux;
                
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
            this.signalingMolecules += 5 * dt; // Strong signal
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
            this.cyclinsLevel += totalGrowthSignal * 0.01 * dt;
            this.atp += totalGrowthSignal * 0.5 * dt;
        }
        
        // Stress signals trigger defensive responses
        if (totalStressSignal > 2) {
            this.antioxidants += totalStressSignal * 0.2 * dt; // Boost antioxidants
            this.apoptoticSignals += totalStressSignal * 0.5; // Consider apoptosis if neighbors dying
        }
        
        // Quorum sensing - high density triggers different behaviors
        // FUTURE IMPROVEMENT: Biofilm formation at high density
        // FUTURE IMPROVEMENT: Coordinated gene expression changes
        // FUTURE IMPROVEMENT: Differentiation signals based on position
        if (neighborCount > organism.genome.maxCells * 0.7) {
            this.contactInhibited = true;
            // High density: reduce growth signals
            this.receptors.growthFactors *= 0.95;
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
            this.cyclinsLevel *= 0.9; // Reduce cell cycle progression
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
                // Restore adhesion with ATP
                this.adhesionStrength += 0.02 * dt;
                this.atp -= 0.2 * dt;
            }
            
            this.adhesionStrength = Math.max(0, Math.min(1, this.adhesionStrength));
        }
    }
    
    // NEW: Maintain membrane potential through ion pumps
    maintainIonGradients(dt) {
        if (!this.sodiumPumpsActive || this.atp < 5) {
            // Pumps fail without ATP - gradients collapse
            this.intracellularNa += 2 * dt;
            this.intracellularK -= 2 * dt;
            this.membranePotential += 10 * dt; // Depolarization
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
            // V = (RT/F) * ln([ion]out/[ion]in)
            // Simplified: more negative with good gradients
            const gradientQuality = (140 - this.intracellularNa) / 140;
            this.membranePotential = -70 * gradientQuality;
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
        
        // Oxygen diffusion (high permeability)
        const extO2 = environment.getFieldValue(environment.oxygen, x, y);
        const o2Flux = permeability * area * (extO2 - this.oxygen) * dt * 2.0;
        this.oxygen += o2Flux;
        environment.modifyFieldValue(environment.oxygen, x, y, -o2Flux * 0.5);
        
        // Glucose transport (via GLUT transporters)
        const extGlucose = environment.getFieldValue(environment.nutrients, x, y);
        const glucoseFlux = permeability * area * (extGlucose - this.glucose) * dt * 0.5;
        this.glucose += glucoseFlux;
        environment.modifyFieldValue(environment.nutrients, x, y, -glucoseFlux * 0.5);
        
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
        
        if (this.glucose > 0.1 && this.oxygen > 0.01) {
            const rate = Math.min(this.glucose, this.oxygen * 0.5) * 0.1 * dt;
            this.glucose -= rate;
            this.oxygen -= rate * 0.5;
            this.atp += rate * 32; // Full aerobic respiration yield
            
            // NEW: ROS generation from mitochondrial respiration
            this.rosLevel += rate * 0.05; // ~2% of oxygen becomes ROS
        } else if (this.glucose > 0.1) {
            // Anaerobic glycolysis (fermentation)
            const rate = this.glucose * 0.05 * dt;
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
        
        // Repair with ATP
        if (this.atp > 10 && this.membraneIntegrity < 1.0) {
            const repair = 0.01 * dt;
            this.membraneIntegrity += repair;
            this.atp -= repair * 5;
        }
        
        this.membraneIntegrity = Math.max(0, Math.min(1, this.membraneIntegrity));
        
        // IMPROVEMENT: Membrane rupture causes rapid ATP loss
        if (this.membraneIntegrity < 0.2) {
            this.atp -= 10 * dt; // Rapid ATP leakage through damaged membrane
            this.apoptoticSignals += 5 * dt; // Severe damage triggers apoptosis
        }
    }
    
    updateCellCycle(dt) {
        // IMPROVED: Full cell cycle with G1, S, G2, M phases
        // Made more permissive for faster multicellular growth
        
        if (this.atp < 20) { // Lowered from 30
            // Cell cycle arrest at low energy
            return;
        }
        
        // NEW: Contact inhibition blocks cell cycle
        if (this.contactInhibited && this.cyclePhase === 'G1') {
            this.cycleProgress = 0;
            return;
        }
        
        // Cyclin accumulation drives cell cycle (faster rate)
        if (this.cyclePhase !== 'M') {
            this.cyclinsLevel += dt * 0.04; // Increased from 0.02
        }
        
        switch (this.cyclePhase) {
            case 'G1': // Growth phase 1
                this.cycleProgress += dt * 0.025; // Faster progression
                
                // G1 checkpoint: check for sufficient size and nutrients (more lenient)
                if (this.cycleProgress > 1.0 && this.atp > 50 && this.cyclinsLevel > 0.3) { // Lowered requirements
                    this.cyclePhase = 'S';
                    this.cycleProgress = 0;
                }
                break;
                
            case 'S': // DNA synthesis phase
                this.cycleProgress += dt * 0.015; // Slightly faster
                
                // DNA replication requires ATP
                this.atp -= 1.5 * dt; // Reduced cost
                
                // DNA content increases
                this.dnaContent = 1 + this.cycleProgress;
                
                if (this.cycleProgress > 1.0) {
                    this.cyclePhase = 'G2';
                    this.cycleProgress = 0;
                    this.dnaContent = 2; // Full replication complete
                }
                break;
                
            case 'G2': // Growth phase 2
                this.cycleProgress += dt * 0.02; // Faster
                
                // G2 checkpoint: check for DNA damage (more lenient)
                const hasSignificantDamage = this.oxidativeDamage > 30 || this.membraneIntegrity < 0.3; // More tolerant
                
                if (this.cycleProgress > 1.0 && !hasSignificantDamage && this.cyclinsLevel > 0.7) { // Lower threshold
                    this.cyclePhase = 'M';
                    this.cycleProgress = 0;
                } else if (hasSignificantDamage) {
                    // Damage triggers apoptosis instead of division
                    this.apoptoticSignals += 10;
                    this.cyclePhase = 'G1';
                    this.cycleProgress = 0;
                }
                break;
                
            case 'M': // Mitosis
                this.cycleProgress += dt * 0.03; // Faster mitosis
                this.atp -= 2 * dt; // Reduced from 3
                
                if (this.cycleProgress > 1.0) {
                    // Ready for division (handled at organism level)
                    this.readyForDivision = true;
                    this.cyclePhase = 'G1';
                    this.cycleProgress = 0;
                    this.cyclinsLevel = 0; // Cyclins degraded after division
                    this.dnaContent = 1; // Split into two cells
                }
                break;
        }
    }
    
    // NEW: Check if cell should undergo apoptosis
    checkApoptosis() {
        // Triggers for apoptosis:
        // 1. High oxidative damage
        // 2. Severe membrane damage
        // 3. Accumulated apoptotic signals
        // 4. Low ATP for extended period (cellular stress)
        
        if (this.oxidativeDamage > 50 || 
            this.membraneIntegrity < 0.15 || 
            this.apoptoticSignals > 100) {
            this.isApoptotic = true;
        }
    }
    
    // NEW: Execute programmed cell death
    executeApoptosis(dt) {
        // Apoptosis is an orderly process
        // - Chromatin condensation
        // - Cell shrinkage
        // - Membrane blebbing
        // - Controlled release of contents
        
        this.radius *= Math.pow(0.95, dt); // Cell shrinkage
        this.atp -= 10 * dt; // Energy depletion
        this.membraneIntegrity -= 0.1 * dt; // Controlled membrane breakdown
        
        // Cell is marked for removal when small enough
        if (this.radius < 2 || this.membraneIntegrity < 0.05) {
            this.membraneIntegrity = 0; // Signals complete death
        }
    }
}