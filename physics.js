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
    
    // NEW: Calculate elastic collision between two circular objects
    static resolveElasticCollision(obj1, obj2) {
        // obj1 and obj2 should have: x, y, vx, vy, mass, radius
        
        const dx = obj2.x - obj1.x;
        const dy = obj2.y - obj1.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const minDistance = obj1.radius + obj2.radius;
        
        // Check if collision occurred
        if (distance >= minDistance || distance === 0) {
            return false; // No collision
        }
        
        // Collision normal (unit vector from obj1 to obj2)
        const nx = dx / distance;
        const ny = dy / distance;
        
        // Relative velocity
        const dvx = obj2.vx - obj1.vx;
        const dvy = obj2.vy - obj1.vy;
        
        // Relative velocity along collision normal
        const dvn = dvx * nx + dvy * ny;
        
        // Objects moving apart - no collision response needed
        if (dvn > 0) return false;
        
        // Coefficient of restitution - photosynthetic organisms more bouncy (better combat)
        const isObj1Photo = obj1.type === 'photosynthetic';
        const isObj2Photo = obj2.type === 'photosynthetic';
        const restitution = (isObj1Photo || isObj2Photo) ? 0.75 : 0.7; // buffed bounce for photosynthetics
        
        // Collision impulse magnitude
        const impulseMagnitude = -(1 + restitution) * dvn / (1/obj1.mass + 1/obj2.mass);
        
        // Apply impulse to velocities
        const impulseX = impulseMagnitude * nx;
        const impulseY = impulseMagnitude * ny;
        
        obj1.vx -= impulseX / obj1.mass;
        obj1.vy -= impulseY / obj1.mass;
        obj2.vx += impulseX / obj2.mass;
        obj2.vy += impulseY / obj2.mass;
        
        // Separate overlapping objects
        const overlap = minDistance - distance;
        const separationRatio = 0.5; // Split separation equally
        const separationX = nx * overlap * separationRatio;
        const separationY = ny * overlap * separationRatio;
        
        obj1.x -= separationX;
        obj1.y -= separationY;
        obj2.x += separationX;
        obj2.y += separationY;
        
        return true; // Collision occurred
    }
    
    // NEW: Check if two circles are colliding
    static checkCircleCollision(x1, y1, r1, x2, y2, r2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const distance = Math.sqrt(dx * dx + dy * dy);
        return distance < (r1 + r2);
    }
    
    // NEW: Calculate collision force for soft-body response
    static calculateCollisionForce(obj1, obj2, stiffness = 1000) {
        const dx = obj2.x - obj1.x;
        const dy = obj2.y - obj1.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const minDistance = obj1.radius + obj2.radius;
        
        if (distance >= minDistance || distance === 0) {
            return { fx: 0, fy: 0 };
        }
        
        const overlap = minDistance - distance;
        const forceMagnitude = overlap * stiffness;
        
        // Force direction (from obj2 to obj1, pushing them apart)
        const nx = -dx / distance;
        const ny = -dy / distance;
        
        return {
            fx: nx * forceMagnitude,
            fy: ny * forceMagnitude
        };
    }
}