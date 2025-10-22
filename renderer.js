export class Renderer {
    constructor(canvas, ctx, environment) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.environment = environment;
        
        // Camera
        this.cameraX = environment.width / 2;
        this.cameraY = environment.height / 2;
        this.zoom = 0.5;
        
        // FUTURE IMPROVEMENT: Add minimap
        // FUTURE IMPROVEMENT: Multiple visualization modes (heat maps, chemical gradients)
        // FUTURE IMPROVEMENT: Particle effects for chemical diffusion
        // FUTURE IMPROVEMENT: Cell membrane animation
    }
    
    screenToWorld(screenX, screenY) {
        const worldX = (screenX - this.canvas.width / 2) / this.zoom + this.cameraX;
        const worldY = (screenY - this.canvas.height / 2) / this.zoom + this.cameraY;
        return { x: worldX, y: worldY };
    }
    
    worldToScreen(worldX, worldY) {
        const screenX = (worldX - this.cameraX) * this.zoom + this.canvas.width / 2;
        const screenY = (worldY - this.cameraY) * this.zoom + this.canvas.height / 2;
        return { x: screenX, y: screenY };
    }
    
    pan(dx, dy) {
        this.cameraX -= dx / this.zoom;
        this.cameraY -= dy / this.zoom;
        this.clampCamera();
    }
    
    zoom(factor) {
        this.zoom *= factor;
        this.zoom = Math.max(0.1, Math.min(3, this.zoom));
    }
    
    clampCamera() {
        const margin = 100;
        this.cameraX = Math.max(-margin, Math.min(this.environment.width + margin, this.cameraX));
        this.cameraY = Math.max(-margin, Math.min(this.environment.height + margin, this.cameraY));
    }
    
    resetView() {
        this.cameraX = this.environment.width / 2;
        this.cameraY = this.environment.height / 2;
        this.zoom = 0.5;
    }
    
    render() {
        const ctx = this.ctx;
        
        // Clear
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Save state
        ctx.save();
        
        // Apply camera transform
        ctx.translate(this.canvas.width / 2, this.canvas.height / 2);
        ctx.scale(this.zoom, this.zoom);
        ctx.translate(-this.cameraX, -this.cameraY);
        
        // Render chemical fields as background
        // FUTURE IMPROVEMENT: Shader-based rendering for smooth gradients
        this.renderChemicalField();
        
        // Render organisms
        for (const organism of this.environment.organisms) {
            this.renderOrganism(organism);
        }
        
        // Render selection
        if (this.environment.selectedOrganism) {
            this.renderSelection(this.environment.selectedOrganism);
        }
        
        ctx.restore();
    }
    
    renderChemicalField() {
        // Render nutrient field as subtle background
        // FUTURE IMPROVEMENT: Multiple layers for different chemicals
        // FUTURE IMPROVEMENT: WebGL for performance
        
        const field = this.environment.nutrients;
        const ctx = this.ctx;
        
        ctx.globalAlpha = 0.15;
        
        for (let y = 0; y < field.height; y++) {
            for (let x = 0; x < field.width; x++) {
                const value = field.data[y * field.width + x];
                const intensity = Math.min(255, value * 30);
                
                ctx.fillStyle = `rgb(0, ${intensity}, 0)`;
                ctx.fillRect(
                    x * field.resolution,
                    y * field.resolution,
                    field.resolution,
                    field.resolution
                );
            }
        }
        
        ctx.globalAlpha = 1.0;
    }
    
    renderOrganism(organism) {
        const ctx = this.ctx;
        
        // Render cells
        for (const cell of organism.cells) {
            const x = organism.x + cell.relX;
            const y = organism.y + cell.relY;
            
            // Cell membrane
            ctx.beginPath();
            ctx.arc(x, y, cell.radius, 0, Math.PI * 2);
            
            // Color based on type and energy
            if (organism.type === 'photosynthetic') {
                const greenness = Math.min(255, organism.energy * 2);
                ctx.fillStyle = `rgba(0, ${greenness}, 50, 0.8)`;
            } else {
                const redness = Math.min(255, organism.energy * 2);
                ctx.fillStyle = `rgba(${redness}, 100, 100, 0.8)`;
            }
            
            ctx.fill();
            
            // Membrane border
            ctx.strokeStyle = `rgba(255, 255, 255, ${cell.membraneIntegrity * 0.5})`;
            ctx.lineWidth = 1.5 / this.zoom;
            ctx.stroke();
            
            // Nucleus (simplified)
            ctx.beginPath();
            ctx.arc(x, y, cell.radius * 0.3, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.fill();
            
            // FUTURE IMPROVEMENT: Render individual organelles
            // FUTURE IMPROVEMENT: Animate cytoplasmic streaming
            // FUTURE IMPROVEMENT: Show membrane proteins
        }
        
        // Energy indicator
        if (this.zoom > 0.5) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
            ctx.font = `${12 / this.zoom}px monospace`;
            ctx.textAlign = 'center';
            ctx.fillText(
                Math.floor(organism.energy),
                organism.x,
                organism.y - organism.radius - 5
            );
        }
    }
    
    renderSelection(organism) {
        const ctx = this.ctx;
        
        // Selection circle
        ctx.beginPath();
        ctx.arc(organism.x, organism.y, organism.radius + 5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 0, 0.8)';
        ctx.lineWidth = 2 / this.zoom;
        ctx.stroke();
        
        // Info box
        // FUTURE IMPROVEMENT: Prettier info display
        // FUTURE IMPROVEMENT: Show metabolism diagram
    }
}

