        // NEW: Cell differentiation state
        this.differentiationLevel = 0; // 0 = stem-like, 1 = fully differentiated
        this.cellRole = 'general'; // 'general', 'structural', 'metabolic', 'protective'
        
        // Small resilience boosts for photosynthetic cells
        if (this.type === 'photosynthetic') {
            this.antioxidants = Math.min(60, this.antioxidants + 10);
            this.membraneIntegrity = Math.min(1.0, this.membraneIntegrity + 0.05);
            this.adhesionStrength = Math.min(1.0, this.adhesionStrength + 0.05);
            this.stressResistance = Math.min(3.0, (this.stressResistance || 1.0) + 0.2);
        }
        // Type-specific resilience boosts for heterotrophs
        if (this.type === 'heterotrophic') {
            this.antioxidants = Math.min(80, this.antioxidants + 20);
            this.proteasomeActivity = Math.min(1.3, this.proteasomeActivity + 0.2);

