export class Biology {
    // Biological constants
    static ATP_FROM_GLUCOSE_AEROBIC = 32; // Net ATP from aerobic respiration
    static ATP_FROM_GLUCOSE_ANAEROBIC = 2; // Net ATP from glycolysis only
    
    // FUTURE IMPROVEMENT: Add more biochemical pathways
    // FUTURE IMPROVEMENT: Pentose phosphate pathway
    // FUTURE IMPROVEMENT: Fatty acid oxidation (beta-oxidation)
    // FUTURE IMPROVEMENT: Amino acid metabolism
    
    static calculatePhotosynthesisRate(lightIntensity, co2Concentration, temperature) {
        // Simplified photosynthesis model
        // Real photosynthesis follows complex kinetics
        
        // Light saturation curve (Michaelis-Menten-like)
        const Km_light = 100; // Half-saturation constant
        const lightFactor = lightIntensity / (Km_light + lightIntensity);
        
        // CO2 limitation
        const Km_co2 = 0.5;
        const co2Factor = co2Concentration / (Km_co2 + co2Concentration);
        
        // Temperature effect (Q10 = 2 for biological processes)
        const T_opt = 25; // Optimal temperature (°C)
        const tempFactor = Math.exp(-Math.pow((temperature - T_opt) / 10, 2));
        
        return lightFactor * co2Factor * tempFactor;
        
        // FUTURE IMPROVEMENT: Model PSI and PSII separately
        // FUTURE IMPROVEMENT: Calvin cycle limitations
        // FUTURE IMPROVEMENT: Photorespiration
    }
    
    static calculateEnzyme kinetics(substrate, Km, Vmax) {
        // Michaelis-Menten equation
        // v = (Vmax × [S]) / (Km + [S])
        
        return (Vmax * substrate) / (Km + substrate);
        
        // FUTURE IMPROVEMENT: Cooperative binding (Hill equation)
        // FUTURE IMPROVEMENT: Competitive/non-competitive inhibition
        // FUTURE IMPROVEMENT: Allosteric regulation
    }
    
    static calculateGrowthRate(energy, optimalEnergy, maintenanceCost) {
        // Logistic-like growth based on energy availability
        
        const netEnergy = energy - maintenanceCost;
        if (netEnergy <= 0) return 0;
        
        const growthRate = netEnergy / optimalEnergy;
        return Math.min(1, growthRate);
        
        // FUTURE IMPROVEMENT: Monod equation for nutrient-limited growth
        // FUTURE IMPROVEMENT: Death rate increases with age
    }
}

