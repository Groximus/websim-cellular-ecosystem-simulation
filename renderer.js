export class Renderer {
    constructor(canvas, ctx, environment) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.environment = environment;
        
        // Camera
        this.cameraX = environment.width / 2;
        this.cameraY = environment.height / 2;
        this.zoomLevel = 0.5;
        
        // NEW: Smooth camera interpolation
        this.targetCameraX = this.cameraX;
        this.targetCameraY = this.cameraY;
        this.targetZoom = this.zoomLevel;
        this.cameraSmoothing = 0.15;
        
        // IMPROVEMENT: Visualization modes
        this.visualizationMode = 'normal';
        
        // IMPROVEMENT: Minimap
        this.minimapSize = 150;
        this.showMinimap = true;
        
        // NEW: Particle effects system
        this.particles = [];
        
        // NEW: Performance optimization
        this.lastFrameTime = performance.now();
        this.fps = 60;
        
        // NEW: Gradient flow visualization
        this.showFlowArrows = false;
        this.flowArrowTimer = 0;
    }
    
    screenToWorld(screenX, screenY) {
        const worldX = (screenX - this.canvas.width / 2) / this.zoomLevel + this.cameraX;
        const worldY = (screenY - this.canvas.height / 2) / this.zoomLevel + this.cameraY;
        return { x: worldX, y: worldY };
    }
    
    worldToScreen(worldX, worldY) {
        const screenX = (worldX - this.cameraX) * this.zoomLevel + this.canvas.width / 2;
        const screenY = (worldY - this.cameraY) * this.zoomLevel + this.canvas.height / 2;
        return { x: screenX, y: screenY };
    }
    
    pan(dx, dy) {
        this.targetCameraX -= dx / this.zoomLevel;
        this.targetCameraY -= dy / this.zoomLevel;
        this.clampCamera();
    }
    
    zoom(factor) {
        this.targetZoom *= factor;
        this.targetZoom = Math.max(0.1, Math.min(3, this.targetZoom));
    }
    
    clampCamera() {
        const margin = 100;
        this.targetCameraX = Math.max(-margin, Math.min(this.environment.width + margin, this.targetCameraX));
        this.targetCameraY = Math.max(-margin, Math.min(this.environment.height + margin, this.targetCameraY));
    }
    
    resetView() {
        this.targetCameraX = this.environment.width / 2;
        this.targetCameraY = this.environment.height / 2;
        this.targetZoom = 0.5;
    }
    
    // NEW: Update camera with smooth interpolation
    updateCamera() {
        this.cameraX += (this.targetCameraX - this.cameraX) * this.cameraSmoothing;
        this.cameraY += (this.targetCameraY - this.cameraY) * this.cameraSmoothing;
        this.zoomLevel += (this.targetZoom - this.zoomLevel) * this.cameraSmoothing;
    }
    
    // NEW: Add particle effect
    addParticle(x, y, type, data = {}) {
        this.particles.push({
            x, y, type,
            life: 1.0,
            maxLife: data.maxLife || 1.0,
            velocity: data.velocity || { x: 0, y: 0 },
            color: data.color || 'rgba(255, 255, 255, 0.8)',
            size: data.size || 3,
            ...data
        });
    }
    
    // NEW: Update and render particles
    updateParticles(dt) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];
            
            // Update life
            particle.life -= dt / particle.maxLife;
            
            // Update position
            particle.x += particle.velocity.x * dt;
            particle.y += particle.velocity.y * dt;
            
            // Apply drag
            particle.velocity.x *= 0.98;
            particle.velocity.y *= 0.98;
            
            // Remove dead particles
            if (particle.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }
    
    // NEW: Render particles
    renderParticles() {
        const ctx = this.ctx;
        
        for (const particle of this.particles) {
            const alpha = particle.life;
            
            if (particle.type === 'division') {
                // Cell division sparkle
                ctx.globalAlpha = alpha * 0.8;
                ctx.beginPath();
                ctx.arc(particle.x, particle.y, particle.size / this.zoomLevel, 0, Math.PI * 2);
                const gradient = ctx.createRadialGradient(
                    particle.x, particle.y, 0,
                    particle.x, particle.y, particle.size / this.zoomLevel
                );
                gradient.addColorStop(0, 'rgba(255, 255, 200, 1)');
                gradient.addColorStop(1, 'rgba(150, 255, 150, 0)');
                ctx.fillStyle = gradient;
                ctx.fill();
                
            } else if (particle.type === 'energy') {
                // Energy transfer particle
                ctx.globalAlpha = alpha * 0.6;
                ctx.beginPath();
                ctx.arc(particle.x, particle.y, particle.size / this.zoomLevel, 0, Math.PI * 2);
                ctx.fillStyle = particle.color;
                ctx.fill();
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
                ctx.lineWidth = 0.5 / this.zoomLevel;
                ctx.stroke();
                
            } else if (particle.type === 'stress') {
                // Stress indicator
                ctx.globalAlpha = alpha * 0.5;
                ctx.beginPath();
                ctx.arc(particle.x, particle.y, particle.size / this.zoomLevel, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(255, 150, 0, 0.8)';
                ctx.fill();
                
            } else if (particle.type === 'apoptosis') {
                // Cell death fragments
                ctx.globalAlpha = alpha * 0.7;
                ctx.fillStyle = 'rgba(150, 50, 50, 0.8)';
                ctx.fillRect(
                    particle.x - particle.size / (2 * this.zoomLevel),
                    particle.y - particle.size / (2 * this.zoomLevel),
                    particle.size / this.zoomLevel,
                    particle.size / this.zoomLevel
                );
            } else if (particle.type === 'photosynthesis') {
                // Photosynthesis glow
                ctx.globalAlpha = alpha * 0.5;
                ctx.beginPath();
                ctx.arc(particle.x, particle.y, particle.size / this.zoomLevel, 0, Math.PI * 2);
                const gradient = ctx.createRadialGradient(
                    particle.x, particle.y, 0,
                    particle.x, particle.y, particle.size / this.zoomLevel
                );
                gradient.addColorStop(0, 'rgba(150, 255, 100, 1)');
                gradient.addColorStop(1, 'rgba(50, 200, 50, 0)');
                ctx.fillStyle = gradient;
                ctx.fill();
                
            } else if (particle.type === 'consumption') {
                // Nutrient consumption
                ctx.globalAlpha = alpha * 0.4;
                ctx.beginPath();
                ctx.arc(particle.x, particle.y, particle.size / this.zoomLevel, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(100, 200, 255, 0.8)';
                ctx.fill();
                
            } else if (particle.type === 'death') {
                // Death explosion
                ctx.globalAlpha = alpha * 0.6;
                ctx.beginPath();
                ctx.arc(particle.x, particle.y, particle.size / this.zoomLevel, 0, Math.PI * 2);
                const gradient = ctx.createRadialGradient(
                    particle.x, particle.y, 0,
                    particle.x, particle.y, particle.size / this.zoomLevel
                );
                gradient.addColorStop(0, 'rgba(255, 100, 100, 1)');
                gradient.addColorStop(1, 'rgba(100, 50, 50, 0)');
                ctx.fillStyle = gradient;
                ctx.fill();
            }
        }
        
        ctx.globalAlpha = 1.0;
    }
    
    render() {
        const ctx = this.ctx;
        const currentTime = performance.now();
        const dt = (currentTime - this.lastFrameTime) / 1000;
        this.lastFrameTime = currentTime;
        this.fps = 1 / dt;
        
        // Update particles
        this.updateParticles(dt);
        
        // Update smooth camera
        this.updateCamera();
        
        // Update flow arrow timer
        this.flowArrowTimer += dt;
        
        // Clear
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Save state
        ctx.save();
        
        // Apply camera transform
        ctx.translate(this.canvas.width / 2, this.canvas.height / 2);
        ctx.scale(this.zoomLevel, this.zoomLevel);
        ctx.translate(-this.cameraX, -this.cameraY);
        
        // Calculate view bounds for culling
        const viewBounds = this.getViewBounds();
        
        // Render based on visualization mode
        if (this.visualizationMode === 'normal') {
            this.renderChemicalField();
        } else if (this.visualizationMode === 'nutrients') {
            this.renderFieldVisualization(this.environment.nutrients, 'green');
        } else if (this.visualizationMode === 'oxygen') {
            this.renderFieldVisualization(this.environment.oxygen, 'cyan');
        } else if (this.visualizationMode === 'energy') {
            this.renderEnergyVisualization();
        }
        
        // NEW: Render gradient flow arrows if enabled
        if (this.showFlowArrows && this.zoomLevel > 0.4) {
            this.renderGradientFlows();
        }
        
        // NEW: Render toxin warnings
        this.renderToxinWarnings();
        
        // Render organisms (with culling)
        for (const organism of this.environment.organisms) {
            // Performance: Only render organisms in view
            if (this.isInView(organism, viewBounds)) {
                this.renderOrganism(organism);
            }
        }
        
        // Render particles
        this.renderParticles();
        
        // Render selection
        if (this.environment.selectedOrganism) {
            this.renderSelection(this.environment.selectedOrganism);
        }
        
        ctx.restore();
        
        // IMPROVEMENT: Render minimap
        if (this.showMinimap) {
            this.renderMinimap();
        }
        
        // Render mode indicator
        this.renderModeIndicator();
        
        // NEW: Render FPS counter
        if (this.zoomLevel > 1.5) {
            this.renderFPS();
        }
    }
    
    // NEW: Calculate view bounds for culling
    getViewBounds() {
        const margin = 100; // Extra margin for smooth transitions
        return {
            minX: this.cameraX - (this.canvas.width / (2 * this.zoomLevel)) - margin,
            maxX: this.cameraX + (this.canvas.width / (2 * this.zoomLevel)) + margin,
            minY: this.cameraY - (this.canvas.height / (2 * this.zoomLevel)) - margin,
            maxY: this.cameraY + (this.canvas.height / (2 * this.zoomLevel)) + margin
        };
    }
    
    // NEW: Check if organism is in view
    isInView(organism, bounds) {
        const margin = organism.radius * 2;
        return organism.x + margin > bounds.minX &&
               organism.x - margin < bounds.maxX &&
               organism.y + margin > bounds.minY &&
               organism.y - margin < bounds.maxY;
    }
    
    // NEW: Render FPS counter
    renderFPS() {
        const ctx = this.ctx;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.font = '10px Space Mono, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`${Math.round(this.fps)} FPS`, this.canvas.width - 10, this.canvas.height - 10);
    }
    
    renderFieldVisualization(field, color) {
        const ctx = this.ctx;
        ctx.globalAlpha = 0.4;
        
        for (let y = 0; y < field.height; y++) {
            for (let x = 0; x < field.width; x++) {
                const value = field.data[y * field.width + x];
                const intensity = Math.min(255, value * 30);
                
                if (color === 'green') {
                    ctx.fillStyle = `rgb(0, ${intensity}, 0)`;
                } else if (color === 'cyan') {
                    ctx.fillStyle = `rgb(0, ${intensity}, ${intensity})`;
                }
                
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
    
    renderEnergyVisualization() {
        const ctx = this.ctx;
        
        // Create heat map of organism energy
        for (const organism of this.environment.organisms) {
            const energyRatio = Math.min(1, organism.energy / 200);
            ctx.globalAlpha = 0.3;
            ctx.beginPath();
            ctx.arc(organism.x, organism.y, organism.radius * 2, 0, Math.PI * 2);
            ctx.fillStyle = `rgb(${255 * energyRatio}, ${100 * (1 - energyRatio)}, 0)`;
            ctx.fill();
        }
        
        ctx.globalAlpha = 1.0;
    }
    
    // NEW: Render gradient flow arrows
    renderGradientFlows() {
        const ctx = this.ctx;
        const field = this.visualizationMode === 'oxygen' ? this.environment.oxygen : this.environment.nutrients;
        const spacing = field.resolution * 3;
        const arrowPhase = (this.flowArrowTimer * 2) % 1;
        
        ctx.globalAlpha = 0.4;
        
        for (let y = 0; y < field.height; y += 3) {
            for (let x = 0; x < field.width; x += 3) {
                const worldX = x * field.resolution + field.resolution / 2;
                const worldY = y * field.resolution + field.resolution / 2;
                
                // Calculate gradient
                const center = field.data[y * field.width + x];
                const right = x < field.width - 1 ? field.data[y * field.width + (x + 1)] : center;
                const down = y < field.height - 1 ? field.data[(y + 1) * field.width + x] : center;
                
                const gradX = (right - center) / field.resolution;
                const gradY = (down - center) / field.resolution;
                const gradMag = Math.sqrt(gradX * gradX + gradY * gradY);
                
                if (gradMag > 0.01) {
                    const arrowLen = Math.min(20, gradMag * 100);
                    const angle = Math.atan2(gradY, gradX);
                    
                    // Animated arrow
                    const offset = arrowPhase * arrowLen * 0.5;
                    const startX = worldX + Math.cos(angle) * offset;
                    const startY = worldY + Math.sin(angle) * offset;
                    const endX = startX + Math.cos(angle) * arrowLen * 0.5;
                    const endY = startY + Math.sin(angle) * arrowLen * 0.5;
                    
                    ctx.strokeStyle = this.visualizationMode === 'oxygen' ? 
                        'rgba(0, 255, 255, 0.6)' : 'rgba(0, 255, 0, 0.6)';
                    ctx.lineWidth = 1 / this.zoomLevel;
                    ctx.beginPath();
                    ctx.moveTo(startX, startY);
                    ctx.lineTo(endX, endY);
                    ctx.stroke();
                    
                    // Arrow head
                    const headLen = 3 / this.zoomLevel;
                    const headAngle = Math.PI / 6;
                    ctx.beginPath();
                    ctx.moveTo(endX, endY);
                    ctx.lineTo(
                        endX - headLen * Math.cos(angle - headAngle),
                        endY - headLen * Math.sin(angle - headAngle)
                    );
                    ctx.moveTo(endX, endY);
                    ctx.lineTo(
                        endX - headLen * Math.cos(angle + headAngle),
                        endY - headLen * Math.sin(angle + headAngle)
                    );
                    ctx.stroke();
                }
            }
        }
        
        ctx.globalAlpha = 1.0;
    }
    
    // NEW: Render warning indicators for toxin zones
    renderToxinWarnings() {
        const ctx = this.ctx;
        const field = this.environment.toxins;
        const pulsePhase = Math.sin(Date.now() / 300) * 0.5 + 0.5;
        
        ctx.globalAlpha = 0.3 + pulsePhase * 0.3;
        
        for (let y = 0; y < field.height; y++) {
            for (let x = 0; x < field.width; x++) {
                const value = field.data[y * field.width + x];
                
                if (value > 0.5) {
                    const worldX = x * field.resolution + field.resolution / 2;
                    const worldY = y * field.resolution + field.resolution / 2;
                    
                    // Pulsing warning circle
                    const radius = (field.resolution / 2) * (1 + pulsePhase * 0.3);
                    ctx.strokeStyle = `rgba(255, ${Math.floor(100 * (1 - value))}, 0, 0.8)`;
                    ctx.lineWidth = 2 / this.zoomLevel;
                    ctx.beginPath();
                    ctx.arc(worldX, worldY, radius, 0, Math.PI * 2);
                    ctx.stroke();
                    
                    // Warning symbol for high toxin areas
                    if (value > 2 && this.zoomLevel > 0.5) {
                        ctx.fillStyle = 'rgba(255, 200, 0, 0.9)';
                        ctx.font = `${16 / this.zoomLevel}px monospace`;
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.fillText('⚠', worldX, worldY);
                    }
                }
            }
        }
        
        ctx.globalAlpha = 1.0;
    }
    
    renderMinimap() {
        const ctx = this.ctx;
        const size = this.minimapSize;
        const padding = 10;
        const x = this.canvas.width - size - padding;
        const y = padding;
        
        // Background
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(x, y, size, size);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, size, size);
        
        // Scale
        const scaleX = size / this.environment.width;
        const scaleY = size / this.environment.height;
        
        // NEW: Draw toxin zones
        const toxinField = this.environment.toxins;
        for (let ty = 0; ty < toxinField.height; ty += 2) {
            for (let tx = 0; tx < toxinField.width; tx += 2) {
                const value = toxinField.data[ty * toxinField.width + tx];
                if (value > 0.5) {
                    const worldX = tx * toxinField.resolution;
                    const worldY = ty * toxinField.resolution;
                    const px = x + worldX * scaleX;
                    const py = y + worldY * scaleY;
                    
                    ctx.fillStyle = `rgba(255, 50, 0, ${Math.min(0.7, value / 3)})`;
                    ctx.fillRect(px - 1, py - 1, 3, 3);
                }
            }
        }
        
        // NEW: Draw nutrient hotspots
        const nutrientField = this.environment.nutrients;
        for (let ny = 0; ny < nutrientField.height; ny += 3) {
            for (let nx = 0; nx < nutrientField.width; nx += 3) {
                const value = nutrientField.data[ny * nutrientField.width + nx];
                if (value > 8) {
                    const worldX = nx * nutrientField.resolution;
                    const worldY = ny * nutrientField.resolution;
                    const px = x + worldX * scaleX;
                    const py = y + worldY * scaleY;
                    
                    ctx.fillStyle = 'rgba(0, 255, 100, 0.4)';
                    ctx.fillRect(px, py, 2, 2);
                }
            }
        }
        
        // Draw organisms
        for (const organism of this.environment.organisms) {
            const px = x + organism.x * scaleX;
            const py = y + organism.y * scaleY;
            
            let color;
            if (organism.type === 'photosynthetic') {
                color = 'rgba(0, 255, 0, 0.8)';
            } else if (organism.type === 'decomposer') {
                color = 'rgba(150, 120, 60, 0.8)';
            } else {
                color = 'rgba(255, 100, 100, 0.8)';
            }
            
            // Larger dot for multicellular
            const dotSize = organism.cells.length > 1 ? 3 : 2;
            
            ctx.fillStyle = color;
            ctx.fillRect(px - dotSize/2, py - dotSize/2, dotSize, dotSize);
        }
        
        // Camera viewport
        const viewWidth = (this.canvas.width / this.zoomLevel) * scaleX;
        const viewHeight = (this.canvas.height / this.zoomLevel) * scaleY;
        const viewX = x + (this.cameraX - this.canvas.width / (2 * this.zoomLevel)) * scaleX;
        const viewY = y + (this.cameraY - this.canvas.height / (2 * this.zoomLevel)) * scaleY;
        
        ctx.strokeStyle = 'rgba(255, 255, 0, 0.8)';
        ctx.lineWidth = 1;
        ctx.strokeRect(viewX, viewY, viewWidth, viewHeight);
    }
    
    renderModeIndicator() {
        const ctx = this.ctx;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.font = '12px Space Mono, monospace';
        ctx.textAlign = 'left';
        let modeText = `Mode: ${this.visualizationMode}`;
        if (this.showFlowArrows) modeText += ' [Flow]';
        ctx.fillText(modeText, 10, 20);
    }
    
    // NEW: Render unified membrane outline for organism
    renderOrganismMembrane(organism) {
        const ctx = this.ctx;
        
        if (organism.cells.length === 0) return;
        
        // Calculate metaball-style smooth outline around all cells
        const membranePoints = this.calculateMembraneOutline(organism);
        
        if (membranePoints.length < 3) return;
        
        // Determine membrane color and properties based on organism stats
        const healthRatio = Math.min(1, organism.energy / organism.reproductionThreshold);
        const avgIntegrity = organism.cells.reduce((sum, cell) => sum + cell.membraneIntegrity, 0) / organism.cells.length;
        
        // Color based on organism type
        let baseColor;
        if (organism.type === 'photosynthetic') {
            baseColor = [0, 200, 100];
        } else if (organism.type === 'decomposer') {
            baseColor = [150, 120, 60];
        } else {
            baseColor = [200, 80, 80];
        }
        
        // Adjust opacity based on health and integrity
        const opacity = 0.3 + (healthRatio * 0.3) + (avgIntegrity * 0.2);
        
        // Check for membrane collisions with other organisms
        const nearbyOrganisms = this.environment.organisms.filter(other => 
            other !== organism && !other.isDead &&
            Math.hypot(other.x - organism.x, other.y - organism.y) < (organism.radius + other.radius) * 2.5
        );
        
        // Draw membrane outline
        ctx.save();
        
        // Outer glow for collision visualization
        if (nearbyOrganisms.length > 0) {
            ctx.shadowColor = `rgba(${baseColor[0]}, ${baseColor[1]}, ${baseColor[2]}, 0.6)`;
            ctx.shadowBlur = 10 / this.zoomLevel;
        }
        
        // Draw smooth outline
        ctx.beginPath();
        ctx.moveTo(membranePoints[0].x, membranePoints[0].y);
        
        // Use quadratic curves for smooth organic look
        for (let i = 0; i < membranePoints.length; i++) {
            const current = membranePoints[i];
            const next = membranePoints[(i + 1) % membranePoints.length];
            const nextNext = membranePoints[(i + 2) % membranePoints.length];
            
            // Control point between current and next
            const cpx = (next.x + nextNext.x) / 2;
            const cpy = (next.y + nextNext.y) / 2;
            
            ctx.quadraticCurveTo(next.x, next.y, cpx, cpy);
        }
        
        ctx.closePath();
        
        // Fill with semi-transparent color
        ctx.fillStyle = `rgba(${baseColor[0]}, ${baseColor[1]}, ${baseColor[2]}, ${opacity * 0.15})`;
        ctx.fill();
        
        // Stroke membrane outline
        const lineWidth = (2 + healthRatio * 2) / this.zoomLevel;
        ctx.lineWidth = lineWidth;
        ctx.strokeStyle = `rgba(${baseColor[0]}, ${baseColor[1]}, ${baseColor[2]}, ${opacity})`;
        ctx.stroke();
        
        // Draw collision effects between membranes
        for (const other of nearbyOrganisms) {
            this.renderMembraneCollision(organism, other, membranePoints);
        }
        
        ctx.restore();
    }
    
    // NEW: Calculate smooth outline around organism's cells using metaball-inspired approach
    calculateMembraneOutline(organism) {
        const points = [];
        const sampleCount = Math.min(32, 12 + organism.cells.length * 4); // More points for larger organisms
        const membraneDistance = 1.4; // Distance multiplier from cell centers
        
        // For single cell, just create circle
        if (organism.cells.length === 1) {
            const cell = organism.cells[0];
            const radius = cell.radius * membraneDistance;
            for (let i = 0; i < sampleCount; i++) {
                const angle = (i / sampleCount) * Math.PI * 2;
                points.push({
                    x: organism.x + cell.relX + Math.cos(angle) * radius,
                    y: organism.y + cell.relY + Math.sin(angle) * radius
                });
            }
            return points;
        }
        
        // For multicellular, create smooth hull around all cells
        // Sample points around the entire organism
        for (let i = 0; i < sampleCount; i++) {
            const angle = (i / sampleCount) * Math.PI * 2;
            const direction = { x: Math.cos(angle), y: Math.sin(angle) };
            
            // Find the furthest cell in this direction
            let maxDist = 0;
            let furthestPoint = { x: organism.x, y: organism.y };
            
            for (const cell of organism.cells) {
                const cellX = organism.x + cell.relX;
                const cellY = organism.y + cell.relY;
                
                // Project cell onto direction vector
                const dx = cellX - organism.x;
                const dy = cellY - organism.y;
                const projection = dx * direction.x + dy * direction.y;
                
                // Distance including cell radius
                const dist = projection + cell.radius * membraneDistance;
                
                if (dist > maxDist) {
                    maxDist = dist;
                    furthestPoint = {
                        x: organism.x + direction.x * dist,
                        y: organism.y + direction.y * dist
                    };
                }
            }
            
            points.push(furthestPoint);
        }
        
        // Smooth the points
        return this.smoothMembranePoints(points, 2);
    }
    
    // NEW: Smooth membrane points for organic appearance
    smoothMembranePoints(points, iterations) {
        let smoothed = [...points];
        
        for (let iter = 0; iter < iterations; iter++) {
            const newPoints = [];
            
            for (let i = 0; i < smoothed.length; i++) {
                const prev = smoothed[(i - 1 + smoothed.length) % smoothed.length];
                const current = smoothed[i];
                const next = smoothed[(i + 1) % smoothed.length];
                
                // Average with neighbors
                newPoints.push({
                    x: (prev.x + current.x * 2 + next.x) / 4,
                    y: (prev.y + current.y * 2 + next.y) / 4
                });
            }
            
            smoothed = newPoints;
        }
        
        return smoothed;
    }
    
    // NEW: Render collision effect between two organism membranes
    renderMembraneCollision(organism1, organism2, membrane1Points) {
        const ctx = this.ctx;
        
        // Find intersection/collision zone
        const dx = organism2.x - organism1.x;
        const dy = organism2.y - organism1.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const combinedRadius = organism1.radius + organism2.radius;
        
        if (dist >= combinedRadius * 2) return; // Too far for visible collision
        
        // Calculate collision point (midpoint weighted by mass/size)
        const ratio = organism1.radius / combinedRadius;
        const collisionX = organism1.x + dx * ratio;
        const collisionY = organism1.y + dy * ratio;
        
        // Collision intensity based on distance and relative energy
        const collisionIntensity = Math.max(0, 1 - dist / (combinedRadius * 2));
        const energyRatio = organism1.energy / Math.max(1, organism1.energy + organism2.energy);
        
        // Draw collision ripple effect
        ctx.globalAlpha = collisionIntensity * 0.4;
        
        // Color indicates which organism is "winning" the collision
        if (energyRatio > 0.6) {
            // Organism1 dominant
            ctx.strokeStyle = organism1.type === 'photosynthetic' ? 
                'rgba(0, 255, 100, 0.8)' : 'rgba(255, 100, 100, 0.8)';
        } else if (energyRatio < 0.4) {
            // Organism2 dominant
            ctx.strokeStyle = organism2.type === 'photosynthetic' ? 
                'rgba(0, 255, 100, 0.8)' : 'rgba(255, 100, 100, 0.8)';
        } else {
            // Balanced
            ctx.strokeStyle = 'rgba(255, 255, 100, 0.8)';
        }
        
        // Draw pressure wave at collision point
        const waveRadius = (organism1.radius + organism2.radius) * 0.3 * collisionIntensity;
        const pulsePhase = (Date.now() / 300) % 1;
        
        for (let i = 0; i < 3; i++) {
            const phase = (pulsePhase + i * 0.33) % 1;
            const radius = waveRadius * (0.5 + phase * 0.5);
            const alpha = (1 - phase) * collisionIntensity;
            
            ctx.globalAlpha = alpha * 0.5;
            ctx.lineWidth = (3 - i) / this.zoomLevel;
            ctx.beginPath();
            ctx.arc(collisionX, collisionY, radius, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        ctx.globalAlpha = 1.0;
    }
    
    setVisualizationMode(mode) {
        this.visualizationMode = mode;
    }
    
    toggleMinimap() {
        this.showMinimap = !this.showMinimap;
    }
    
    toggleFlowArrows() {
        this.showFlowArrows = !this.showFlowArrows;
    }
    
    renderChemicalField() {
        // Render nutrient field as subtle background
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
        
        // NEW: Render toxin zones as red overlay
        const toxins = this.environment.toxins;
        ctx.globalAlpha = 0.3;
        
        for (let y = 0; y < toxins.height; y++) {
            for (let x = 0; x < toxins.width; x++) {
                const value = toxins.data[y * toxins.width + x];
                if (value > 0.1) {
                    const intensity = Math.min(255, value * 50);
                    ctx.fillStyle = `rgb(${intensity}, 0, 0)`;
                    ctx.fillRect(
                        x * toxins.resolution,
                        y * toxins.resolution,
                        toxins.resolution,
                        toxins.resolution
                    );
                }
            }
        }
        
        ctx.globalAlpha = 1.0;
    }
    
    renderOrganism(organism) {
        const ctx = this.ctx;
        
        // NEW: Check if organism recently divided (visual feedback)
        if (organism.timeSinceLastDivision < 2 && organism.cells.length > 1) {
            // Glow effect for recent division
            const glowIntensity = 1 - (organism.timeSinceLastDivision / 2);
            ctx.globalAlpha = glowIntensity * 0.3;
            ctx.beginPath();
            ctx.arc(organism.x, organism.y, organism.radius * 1.5, 0, Math.PI * 2);
            const gradient = ctx.createRadialGradient(
                organism.x, organism.y, organism.radius * 0.8,
                organism.x, organism.y, organism.radius * 1.5
            );
            gradient.addColorStop(0, 'rgba(150, 255, 150, 0)');
            gradient.addColorStop(1, 'rgba(150, 255, 150, 0.8)');
            ctx.fillStyle = gradient;
            ctx.fill();
            ctx.globalAlpha = 1.0;
        }
        
        // NEW: Draw dynamic membrane outline for organism
        if (organism.cells.length > 0) {
            this.renderOrganismMembrane(organism);
        }
        
        // NEW: Show hunting target line
        if (organism.huntingTarget && !organism.huntingTarget.isDead) {
            ctx.globalAlpha = 0.4;
            ctx.strokeStyle = 'rgba(255, 100, 100, 0.6)';
            ctx.lineWidth = 1 / this.zoomLevel;
            ctx.setLineDash([5 / this.zoomLevel, 5 / this.zoomLevel]);
            ctx.beginPath();
            ctx.moveTo(organism.x, organism.y);
            ctx.lineTo(organism.huntingTarget.x, organism.huntingTarget.y);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.globalAlpha = 1.0;
        }
        
        // NEW: Show symbiotic connections
        if (organism.symbioticPartners.length > 0 && this.zoomLevel > 0.5) {
            ctx.globalAlpha = 0.3;
            ctx.strokeStyle = 'rgba(100, 255, 100, 0.5)';
            ctx.lineWidth = 1.5 / this.zoomLevel;
            ctx.setLineDash([3 / this.zoomLevel, 3 / this.zoomLevel]);
            
            for (const partner of organism.symbioticPartners) {
                if (!partner.isDead) {
                    ctx.beginPath();
                    ctx.moveTo(organism.x, organism.y);
                    ctx.lineTo(partner.x, partner.y);
                    ctx.stroke();
                }
            }
            
            ctx.setLineDash([]);
            ctx.globalAlpha = 1.0;
        }
        
        // NEW: Draw organism boundary for multicellular organisms
        if (organism.cells.length > 1) {
            let maxDist = 0;
            for (const cell of organism.cells) {
                const dist = Math.sqrt(cell.relX * cell.relX + cell.relY * cell.relY) + cell.radius;
                maxDist = Math.max(maxDist, dist);
            }
            
            ctx.globalAlpha = 0.15;
            ctx.beginPath();
            ctx.arc(organism.x, organism.y, maxDist * 1.1, 0, Math.PI * 2);
            const gradient = ctx.createRadialGradient(organism.x, organism.y, maxDist * 0.8, organism.x, organism.y, maxDist * 1.1);
            gradient.addColorStop(0, 'rgba(100, 150, 255, 0)');
            gradient.addColorStop(1, 'rgba(100, 150, 255, 0.3)');
            ctx.fillStyle = gradient;
            ctx.fill();
            ctx.globalAlpha = 1.0;
        }
        
        // NEW: Draw ECM (extracellular matrix) for multicellular organisms
        if (organism.cells.length > 1) {
            // Draw ECM as a web-like structure
            for (const cell of organism.cells) {
                if (cell.ecmAround > 2) {
                    const x = organism.x + cell.relX;
                    const y = organism.y + cell.relY;
                    
                    // ECM appears as a translucent blue-ish halo
                    const ecmRadius = cell.radius * (1.3 + cell.ecmAround * 0.02);
                    ctx.globalAlpha = Math.min(0.3, cell.ecmAround * 0.01);
                    ctx.beginPath();
                    ctx.arc(x, y, ecmRadius, 0, Math.PI * 2);
                    ctx.fillStyle = 'rgba(100, 150, 255, 0.2)';
                    ctx.fill();
                    ctx.globalAlpha = 1.0;
                }
            }
        }
        
        // NEW: Draw cell connections with enhanced activity visualization
        if (organism.cells.length > 1) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
            ctx.lineWidth = 1.5 / this.zoomLevel;
            
            for (let i = 0; i < organism.cells.length; i++) {
                const cell1 = organism.cells[i];
                const x1 = organism.x + cell1.relX;
                const y1 = organism.y + cell1.relY;
                
                for (let j = i + 1; j < organism.cells.length; j++) {
                    const cell2 = organism.cells[j];
                    const x2 = organism.x + cell2.relX;
                    const y2 = organism.y + cell2.relY;
                    
                    const dist = Math.hypot(x2 - x1, y2 - y1);
                    if (dist < (cell1.radius + cell2.radius) * 2) {
                        const adhesion = Math.min(cell1.adhesionStrength, cell2.adhesionStrength);
                        ctx.lineWidth = (1 + adhesion) / this.zoomLevel;
                        ctx.globalAlpha = 0.1 + adhesion * 0.3;
                        
                        ctx.beginPath();
                        ctx.moveTo(x1, y1);
                        ctx.lineTo(x2, y2);
                        ctx.stroke();
                        
                        // NEW: Enhanced gap junction activity visualization
                        if (this.zoomLevel > 0.7) {
                            const atpGradient = Math.abs(cell1.atp - cell2.atp);
                            if (atpGradient > 20) {
                                const flowIntensity = Math.min(1, atpGradient / 100);
                                const flowDirection = cell1.atp > cell2.atp ? 1 : -1;
                                
                                // Multiple flowing particles for stronger gradients
                                const particleCount = Math.ceil(flowIntensity * 3);
                                for (let p = 0; p < particleCount; p++) {
                                    const phase = ((Date.now() / 500) + (p * 0.33)) % 1;
                                    const t = flowDirection > 0 ? phase : (1 - phase);
                                    const particleX = x1 + (x2 - x1) * t;
                                    const particleY = y1 + (y2 - y1) * t;
                                    
                                    ctx.globalAlpha = 0.4 * flowIntensity;
                                    ctx.beginPath();
                                    ctx.arc(particleX, particleY, 2 / this.zoomLevel, 0, Math.PI * 2);
                                    ctx.fillStyle = 'rgba(100, 220, 255, 0.9)';
                                    ctx.fill();
                                }
                            }
                        }
                    }
                }
            }
            ctx.globalAlpha = 1.0;
        }
        
        // Render cells
        for (const cell of organism.cells) {
            const x = organism.x + cell.relX;
            const y = organism.y + cell.relY;
            
            // NEW: Pulse effect during mitosis
            let radiusMultiplier = 1.0;
            if (cell.cyclePhase === 'M') {
                const pulsePhase = cell.cycleProgress;
                radiusMultiplier = 1.0 + Math.sin(pulsePhase * Math.PI) * 0.15;
            }
            
            // NEW: Visual indicator for apoptotic cells
            if (cell.isApoptotic) {
                ctx.globalAlpha = 0.5;
                ctx.beginPath();
                ctx.arc(x, y, cell.radius * 1.5, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(255, 50, 50, 0.3)';
                ctx.fill();
                ctx.globalAlpha = 1.0;
            }
            
            // Cell membrane
            ctx.beginPath();
            ctx.arc(x, y, cell.radius * radiusMultiplier, 0, Math.PI * 2);
            
            // NEW: Enhanced color based on differentiation role and health
            const healthFactor = Math.min(1, cell.atp / 100);
            
            if (organism.type === 'photosynthetic') {
                const greenness = Math.min(255, 100 + healthFactor * 155);
                ctx.fillStyle = `rgba(0, ${greenness}, 50, 0.8)`;
            } else if (organism.type === 'decomposer') {
                const brownness = Math.min(180, 80 + healthFactor * 100);
                ctx.fillStyle = `rgba(${brownness}, ${brownness * 0.7}, 50, 0.8)`;
            } else {
                const redness = Math.min(255, 100 + healthFactor * 155);
                ctx.fillStyle = `rgba(${redness}, 100, 100, 0.8)`;
            }
            
            // NEW: Modify color based on cell role with better visual distinction
            if (cell.cellRole === 'protective' && cell.differentiationLevel > 0.2) {
                ctx.fillStyle = ctx.fillStyle.replace('0.8)', '0.95)');
                // Add darker border for protective cells
                ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
                ctx.shadowBlur = 2 / this.zoomLevel;
            } else if (cell.cellRole === 'metabolic' && cell.differentiationLevel > 0.2) {
                const currentColor = ctx.fillStyle;
                const brightness = 1.3;
                ctx.fillStyle = currentColor.replace(/rgba\((\d+),\s*(\d+),/, 
                    (match, r, g) => `rgba(${Math.min(255, r * brightness)}, ${Math.min(255, g * brightness)},`);
                // Add warm glow for metabolic cells
                ctx.shadowColor = 'rgba(255, 200, 100, 0.3)';
                ctx.shadowBlur = 4 / this.zoomLevel;
            }
            
            ctx.fill();
            ctx.shadowBlur = 0;
            
            // NEW: Stress indicator - yellow glow for stressed cells
            if (cell.stressLevel > 20 && this.zoomLevel > 0.5) {
                ctx.globalAlpha = Math.min(0.5, cell.stressLevel / 50);
                ctx.beginPath();
                ctx.arc(x, y, cell.radius * 1.3, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(255, 255, 0, 0.3)';
                ctx.fill();
                ctx.globalAlpha = 1.0;
            }
            
            // NEW: HSP indicator - blue shimmer for protected cells
            if (cell.heatShockProteins > 40 && this.zoomLevel > 0.5) {
                const shimmerPhase = (Date.now() / 1000) % 1;
                ctx.globalAlpha = 0.3 + shimmerPhase * 0.2;
                ctx.beginPath();
                ctx.arc(x, y, cell.radius * (1.1 + shimmerPhase * 0.1), 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(100, 200, 255, 0.6)';
                ctx.lineWidth = 2 / this.zoomLevel;
                ctx.stroke();
                ctx.globalAlpha = 1.0;
            }
            
            // NEW: Enhanced membrane health and electrical activity indicator
            const healthRatio = cell.membraneIntegrity;
            const electricalActivity = (cell.membranePotential + 70) / 70;
            
            // Pulsing effect for high electrical activity
            const electricPulse = electricalActivity > 0.9 ? (1 + Math.sin(Date.now() / 200) * 0.1) : 1;
            
            ctx.strokeStyle = `rgba(${255 * (1 - electricalActivity)}, ${255 * healthRatio}, ${255 * electricalActivity}, ${0.3 + healthRatio * 0.4})`;
            ctx.lineWidth = (1.5 * electricPulse) / this.zoomLevel;
            ctx.stroke();
            
            // Nucleus (simplified)
            ctx.beginPath();
            ctx.arc(x, y, cell.radius * 0.3, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.fill();
            
            // NEW: Show cell cycle phase with enhanced colored ring
            if (this.zoomLevel > 0.6 && cell.cyclePhase !== 'G1') {
                const phaseColors = {
                    'S': 'rgba(100, 150, 255, 0.8)',
                    'G2': 'rgba(150, 100, 255, 0.8)',
                    'M': 'rgba(255, 150, 100, 0.9)'
                };
                
                ctx.strokeStyle = phaseColors[cell.cyclePhase] || 'rgba(255, 255, 255, 0.6)';
                ctx.lineWidth = 2.5 / this.zoomLevel;
                ctx.beginPath();
                ctx.arc(x, y, cell.radius * 1.2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cell.cycleProgress);
                ctx.stroke();
                
                // Add glow during mitosis
                if (cell.cyclePhase === 'M' && cell.cycleProgress > 0.7) {
                    ctx.globalAlpha = (cell.cycleProgress - 0.7) / 0.3;
                    ctx.beginPath();
                    ctx.arc(x, y, cell.radius * 1.4, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(255, 255, 150, 0.8)';
                    ctx.lineWidth = 3 / this.zoomLevel;
                    ctx.stroke();
                    ctx.globalAlpha = 1.0;
                }
            }
            
            // NEW: Show ROS level as animated red glow when high
            if (cell.rosLevel > 10 && this.zoomLevel > 0.5) {
                const rosPulse = Math.sin(Date.now() / 300 + cell.relX) * 0.5 + 0.5;
                ctx.globalAlpha = Math.min(0.4, cell.rosLevel / 50) * (0.5 + rosPulse * 0.5);
                ctx.beginPath();
                ctx.arc(x, y, cell.radius * (1.5 + rosPulse * 0.2), 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(255, 100, 0, 0.5)';
                ctx.fill();
                ctx.globalAlpha = 1.0;
            }
            
            // NEW: Show differentiation marker
            if (this.zoomLevel > 0.8 && cell.differentiationLevel > 0.2) {
                const roleSymbols = {
                    'protective': 'P',
                    'metabolic': 'M',
                    'structural': 'S'
                };
                
                if (roleSymbols[cell.cellRole]) {
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
                    ctx.font = `${8 / this.zoomLevel}px monospace`;
                    ctx.textAlign = 'center';
                    ctx.fillText(roleSymbols[cell.cellRole], x, y + 2);
                }
            }
            
            // NEW: Enhanced signaling molecule visualization
            if (cell.signalingMolecules > 5 && this.zoomLevel > 0.6) {
                const signalIntensity = Math.min(1, cell.signalingMolecules / 20);
                
                // Multiple pulsing rings
                for (let ring = 0; ring < 3; ring++) {
                    const ringPhase = ((Date.now() / 800) + (ring * 0.33)) % 1;
                    const ringRadius = cell.radius * (2 + ringPhase * 1.5);
                    const ringAlpha = (1 - ringPhase) * 0.3 * signalIntensity;
                    
                    ctx.globalAlpha = ringAlpha;
                    ctx.beginPath();
                    ctx.arc(x, y, ringRadius, 0, Math.PI * 2);
                    
                    if (cell.isApoptotic) {
                        ctx.strokeStyle = 'rgba(255, 150, 0, 0.8)';
                    } else {
                        ctx.strokeStyle = 'rgba(150, 255, 150, 0.8)';
                    }
                    ctx.lineWidth = (2 - ring * 0.5) / this.zoomLevel;
                    ctx.stroke();
                }
                
                ctx.globalAlpha = 1.0;
            }
            
            // NEW: Visualize gap junction connections with nearby cells
            if (this.zoomLevel > 0.8 && organism.cells.length > 1) {
                for (const otherCell of organism.cells) {
                    if (otherCell === cell) continue;
                    
                    const dx = otherCell.relX - cell.relX;
                    const dy = otherCell.relY - cell.relY;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    
                    if (dist < cell.radius * 2.5) {
                        const communicationActivity = Math.abs(cell.atp - otherCell.atp) / 100;
                        if (communicationActivity > 0.2) {
                            ctx.globalAlpha = 0.3 * communicationActivity;
                            ctx.strokeStyle = 'rgba(100, 200, 255, 0.8)';
                            ctx.lineWidth = 1 / this.zoomLevel;
                            
                            const ox = organism.x + otherCell.relX;
                            const oy = organism.y + otherCell.relY;
                            
                            ctx.beginPath();
                            ctx.moveTo(x, y);
                            ctx.lineTo(ox, oy);
                            ctx.stroke();
                            ctx.globalAlpha = 1.0;
                        }
                    }
                }
            }
        }
        
        // Energy indicator with reserves
        if (this.zoomLevel > 0.5) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
            ctx.font = `${12 / this.zoomLevel}px monospace`;
            ctx.textAlign = 'center';
            ctx.fillText(
                Math.floor(organism.energy),
                organism.x,
                organism.y - organism.radius - 5
            );
            
            // NEW: Show energy reserves bar if present
            if (organism.energyReserves > 0) {
                const barWidth = organism.radius * 2;
                const barHeight = 3 / this.zoomLevel;
                const reserveRatio = organism.energyReserves / organism.maxEnergyReserves;
                
                ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
                ctx.fillRect(organism.x - barWidth / 2, organism.y - organism.radius - 12, barWidth, barHeight);
                
                ctx.fillStyle = 'rgba(255, 200, 50, 0.8)';
                ctx.fillRect(organism.x - barWidth / 2, organism.y - organism.radius - 12, barWidth * reserveRatio, barHeight);
            }
        }
    }
    
    renderSelection(organism) {
        const ctx = this.ctx;
        
        // NEW: For multicellular organisms, draw boundary around entire organism
        if (organism.cells.length > 1) {
            // Calculate bounding circle
            let maxDist = 0;
            for (const cell of organism.cells) {
                const dist = Math.sqrt(cell.relX * cell.relX + cell.relY * cell.relY) + cell.radius;
                maxDist = Math.max(maxDist, dist);
            }
            
            // Pulsing selection indicator with health-based color
            const pulseScale = 1 + Math.sin(Date.now() / 200) * 0.05;
            const selectionRadius = maxDist * 1.15 * pulseScale;
            
            // Color based on organism health
            const healthRatio = organism.energy / organism.reproductionThreshold;
            const red = 255;
            const green = 255 * Math.min(1, healthRatio);
            const blue = 100;
            
            ctx.beginPath();
            ctx.arc(organism.x, organism.y, selectionRadius, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(${red}, ${green}, ${blue}, 0.9)`;
            ctx.lineWidth = 3 / this.zoomLevel;
            ctx.stroke();
            
            // Inner glow
            ctx.globalAlpha = 0.25;
            ctx.beginPath();
            ctx.arc(organism.x, organism.y, selectionRadius, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(${red}, ${green}, ${blue}, 1)`;
            ctx.lineWidth = 8 / this.zoomLevel;
            ctx.stroke();
            ctx.globalAlpha = 1.0;
            
            // NEW: Draw selection info indicator
            if (this.zoomLevel > 0.4) {
                const infoY = organism.y - selectionRadius - 10;
                ctx.fillStyle = `rgba(${red}, ${green}, ${blue}, 0.9)`;
                ctx.font = `${11 / this.zoomLevel}px Space Mono, monospace`;
                ctx.textAlign = 'center';
                ctx.fillText(`Gen ${organism.generation} | ${organism.cells.length} cells`, organism.x, infoY);
            }
        } else {
            // Single cell selection with enhanced feedback
            const pulseScale = 1 + Math.sin(Date.now() / 200) * 0.08;
            
            ctx.beginPath();
            ctx.arc(organism.x, organism.y, (organism.radius + 5) * pulseScale, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255, 255, 100, 0.9)';
            ctx.lineWidth = 2.5 / this.zoomLevel;
            ctx.stroke();
            
            // Corner indicators
            const angles = [0, Math.PI / 2, Math.PI, Math.PI * 3 / 2];
            const cornerDist = organism.radius + 8;
            
            for (const angle of angles) {
                const x = organism.x + Math.cos(angle) * cornerDist;
                const y = organism.y + Math.sin(angle) * cornerDist;
                
                ctx.beginPath();
                ctx.arc(x, y, 2 / this.zoomLevel, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(255, 255, 100, 0.8)';
                ctx.fill();
            }
        }
    }
}