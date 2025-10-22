export class Physics {
    // Physical constants (SI units where applicable)
    static BOLTZMANN = 1.38e-23; // J/K
    static AVOGADRO = 6.022e23; // mol^-1
    static GAS_CONSTANT = 8.314; // J/(mol·K)
    
    // FUTURE IMPROVEMENT: Use these constants for realistic calculations
    // FUTURE IMPROVEMENT: Implement Brownian motion from kinetic theory
    // FUTURE IMPROVEMENT: Van der Waals forces between molecules
    // FUTURE IMPROVEMENT: Electrostatic interactions
    
    static calculateOsmoticPressure(concentration, temperature) {
        // Van 't Hoff equation: π = iCRT
        // π = osmotic pressure
        // i = van 't Hoff factor (for glucose = 1)
        // C = molar concentration
        // R = gas constant
        // T = temperature (Kelvin)
        
        const T = temperature + 273.15; // Convert to Kelvin
        return concentration * this.GAS_CONSTANT * T;
        
        // FUTURE IMPROVEMENT: Apply osmotic pressure to membrane
        // FUTURE IMPROVEMENT: Cell swelling/shrinking in hypo/hypertonic solutions
    }
    
    static calculateDiffusionCoefficient(radius, temperature, viscosity) {
        // Stokes-Einstein equation: D = kT / (6πηr)
        // D = diffusion coefficient
        // k = Boltzmann constant
        // T = temperature
        // η = viscosity
        // r = particle radius
        
        const T = temperature + 273.15;
        return (this.BOLTZMANN * T) / (6 * Math.PI * viscosity * radius * 1e-6);
        
        // FUTURE IMPROVEMENT: Use this for accurate molecular diffusion
    }
    
    static calculateReynoldsNumber(velocity, length, kinematicViscosity) {
        // Re = vL / ν
        // At cellular scales, Re << 1 (Stokes flow regime)
        
        return (velocity * length) / kinematicViscosity;
        
        // FUTURE IMPROVEMENT: Adjust drag based on Reynolds number
    }
    
    static calculateMembraneFlux(permeability, area, concentrationDiff) {
        // Fick's first law: J = -P × A × ΔC
        // J = flux (mol/s)
        // P = permeability coefficient (cm/s)
        // A = area (cm²)
        // ΔC = concentration difference (mol/cm³)
        
        return permeability * area * concentrationDiff;
        
        // FUTURE IMPROVEMENT: Different permeabilities for different molecules
        // FUTURE IMPROVEMENT: Temperature dependence (Arrhenius equation)
    }
}

