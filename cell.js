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
        // FUTURE IMPROVEMENT: Lipid bilayer with realistic permeability
        // FUTURE IMPROVEMENT: Ion channels and pumps (Na+/K+ ATPase)
        // FUTURE IMPROVEMENT: Membrane potential (-70 mV resting potential)
        this.membraneIntegrity = 1.0; // 0-1 scale
        
        // Organelles (simplified representation)
        // FUTURE IMPROVEMENT: Explicit mitochondria with cristae
        // FUTURE IMPROVEMENT: Endoplasmic reticulum and Golgi apparatus
        // FUTURE IMPROVEMENT: Lysosomes for digestion
        // FUTURE IMPROVEMENT: Nucleus with DNA and gene expression
        this.organelles = this.createOrganelles(type);
        
        // Cell cycle state
        // FUTURE IMPROVEMENT: Full cell cycle (G1, S, G2, M phases)
        this.cyclePhase = 'G1';
        this.cycleProgress = 0;
        
        // Internal chemistry (simplified)
        // FUTURE IMPROVEMENT: Track actual molecule counts
        // FUTURE IMPROVEMENT: Metabolic pathway networks
        this.atp = 100; // Local ATP store
        this.glucose = 0;
        this.oxygen = 0;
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
    
    update(dt, environment, orgX, orgY) {
        // Absolute position in world
        const worldX = orgX + this.relX;
        const worldY = orgY + this.relY;
        
        // Membrane transport
        // FUTURE IMPROVEMENT: Active vs passive transport
        // FUTURE IMPROVEMENT: Endocytosis and exocytosis
        this.transportAcrossMembrane(dt, environment, worldX, worldY);
        
        // Internal metabolism
        this.metabolizeInternally(dt);
        
        // Membrane maintenance and damage
        // FUTURE IMPROVEMENT: Oxidative stress from reactive oxygen species (ROS)
        // FUTURE IMPROVEMENT: Membrane repair mechanisms
        this.updateMembrane(dt);
        
        // Cell cycle progression
        // FUTURE IMPROVEMENT: Checkpoints controlled by cyclins and CDKs
        this.updateCellCycle(dt);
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
    
    updateMembrane(dt) {
        // Membrane degrades slowly (lipid peroxidation, etc.)
        this.membraneIntegrity -= 0.001 * dt;
        
        // Faster degradation at low ATP
        if (this.atp < 10) {
            this.membraneIntegrity -= 0.005 * dt;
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
        }
    }
    
    updateCellCycle(dt) {
        // Simplified cell cycle
        // FUTURE IMPROVEMENT: DNA replication in S phase
        // FUTURE IMPROVEMENT: Mitosis with spindle formation
        // FUTURE IMPROVEMENT: Cytokinesis
        
        if (this.atp > 50) {
            this.cycleProgress += dt * 0.01;
            
            if (this.cycleProgress > 1.0) {
                this.cycleProgress = 0;
                // Ready for division (handled at organism level)
            }
        }
    }
}