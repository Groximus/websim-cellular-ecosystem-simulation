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
    
    render() {
        const ctx = this.ctx;
        
        // Update smooth camera
        this.updateCamera();
        
        // Clear
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Save state
        ctx.save();
        
        // Apply camera transform
        ctx.translate(this.canvas.width / 2, this.canvas.height / 2);
        ctx.scale(this.zoomLevel, this.zoomLevel);
        ctx.translate(-this.cameraX, -this.cameraY);
        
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
        
        // Render organisms
        for (const organism of this.environment.organisms) {
            this.renderOrganism(organism);
        }
        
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
        
        // Draw organisms
        for (const organism of this.environment.organisms) {
            const px = x + organism.x * scaleX;
            const py = y + organism.y * scaleY;
            
            ctx.fillStyle = organism.type === 'photosynthetic' ? 
                'rgba(0, 255, 0, 0.6)' : 'rgba(255, 100, 100, 0.6)';
            ctx.fillRect(px - 1, py - 1, 2, 2);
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
        ctx.fillText(`Mode: ${this.visualizationMode}`, 10, 20);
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
    
    // NEW: Calculate smooth outline around organism's cells using field-based approach
    calculateMembraneOutline(organism) {
        const points = [];
        const sampleCount = Math.min(64, 24 + organism.cells.length * 8); // More samples for complex shapes
        
        // For single cell, just create circle
        if (organism.cells.length === 1) {
            const cell = organism.cells[0];
            const radius = cell.radius * 1.4;
            for (let i = 0; i < sampleCount; i++) {
                const angle = (i / sampleCount) * Math.PI * 2;
                points.push({
                    x: organism.x + cell.relX + Math.cos(angle) * radius,
                    y: organism.y + cell.relY + Math.sin(angle) * radius
                });
            }
            return points;
        }
        
        // For multicellular, use proper metaball field approach
        // Metaballs: field(p) = Σ(r_i / distance_i)^2, membrane at threshold
        const membraneThreshold = 0.5; // Critical field strength for membrane boundary
        
        // Calculate center of mass and max extent
        let centerX = 0, centerY = 0;
        for (const cell of organism.cells) {
            centerX += cell.relX;
            centerY += cell.relY;
        }
        centerX /= organism.cells.length;
        centerY /= organism.cells.length;
        
        // Find maximum extent to set search bounds
        let maxExtent = 0;
        for (const cell of organism.cells) {
            const dist = Math.sqrt(
                Math.pow(cell.relX - centerX, 2) + 
                Math.pow(cell.relY - centerY, 2)
            ) + cell.radius * 2;
            maxExtent = Math.max(maxExtent, dist);
        }
        
        // Sample points around the organism
        for (let i = 0; i < sampleCount; i++) {
            const angle = (i / sampleCount) * Math.PI * 2;
            const direction = { x: Math.cos(angle), y: Math.sin(angle) };
            
            // Binary search to find membrane boundary
            let minDist = 0;
            let maxDist = maxExtent * 1.8;
            let bestDist = maxDist;
            
            // More iterations for better accuracy
            for (let iteration = 0; iteration < 15; iteration++) {
                const testDist = (minDist + maxDist) / 2;
                const testX = organism.x + centerX + direction.x * testDist;
                const testY = organism.y + centerY + direction.y * testDist;
                
                // Calculate metaball field: sum of (r/d)^2 for all cells
                let fieldStrength = 0;
                for (const cell of organism.cells) {
                    const cellX = organism.x + cell.relX;
                    const cellY = organism.y + cell.relY;
                    const dx = testX - cellX;
                    const dy = testY - cellY;
                    const distance = Math.sqrt(dx * dx + dy * dy);
                    
                    // Avoid division by zero
                    if (distance < 0.1) {
                        fieldStrength = 10; // Inside cell
                        break;
                    }
                    
                    // Metaball contribution: (radius/distance)^2
                    // Each cell projects a field that falls off with distance
                    const influence = Math.pow(cell.radius * 1.3 / distance, 2);
                    fieldStrength += influence;
                }
                
                // Search for the point where field strength equals threshold
                if (fieldStrength > membraneThreshold) {
                    maxDist = testDist; // Inside membrane, move out
                } else {
                    minDist = testDist; // Outside membrane, move in
                }
                
                bestDist = testDist;
            }
            
            points.push({
                x: organism.x + centerX + direction.x * bestDist,
                y: organism.y + centerY + direction.y * bestDist
            });
        }
        
        // Smooth the points for organic appearance
        return this.smoothMembranePoints(points, 3);
    }
    
    // NEW: Smooth membrane points for organic appearance
    smoothMembranePoints(points, iterations) {
        if (points.length < 3) return points;
        
        let smoothed = [...points];
        
        for (let iter = 0; iter < iterations; iter++) {
            const newPoints = [];
            
            for (let i = 0; i < smoothed.length; i++) {
                const prev = smoothed[(i - 1 + smoothed.length) % smoothed.length];
                const current = smoothed[i];
                const next = smoothed[(i + 1) % smoothed.length];
                
                // Weighted average with more weight on current point to preserve shape
                newPoints.push({
                    x: (prev.x + current.x * 4 + next.x) / 6,
                    y: (prev.y + current.y * 4 + next.y) / 6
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
        
        // NEW: Draw cell connections with activity visualization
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
                        
                        // NEW: Visualize gap junction activity (ATP sharing)
                        if (this.zoomLevel > 0.7) {
                            const atpGradient = Math.abs(cell1.atp - cell2.atp);
                            if (atpGradient > 20) {
                                // Show ATP flow direction
                                const flowIntensity = Math.min(1, atpGradient / 100);
                                ctx.globalAlpha = 0.3 * flowIntensity;
                                
                                // Animated particles flowing
                                const phase = (Date.now() / 500) % 1;
                                const particleX = x1 + (x2 - x1) * phase;
                                const particleY = y1 + (y2 - y1) * phase;
                                
                                ctx.beginPath();
                                ctx.arc(particleX, particleY, 2 / this.zoomLevel, 0, Math.PI * 2);
                                ctx.fillStyle = 'rgba(100, 200, 255, 0.8)';
                                ctx.fill();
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
            ctx.arc(x, y, cell.radius, 0, Math.PI * 2);
            
            // NEW: Color based on differentiation role
            if (organism.type === 'photosynthetic') {
                const greenness = Math.min(255, organism.energy * 2);
                ctx.fillStyle = `rgba(0, ${greenness}, 50, 0.8)`;
            } else if (organism.type === 'decomposer') {
                const brownness = Math.min(180, organism.energy * 1.5);
                ctx.fillStyle = `rgba(${brownness}, ${brownness * 0.7}, 50, 0.8)`;
            } else {
                const redness = Math.min(255, organism.energy * 2);
                ctx.fillStyle = `rgba(${redness}, 100, 100, 0.8)`;
            }
            
            // NEW: Modify color based on cell role
            if (cell.cellRole === 'protective' && cell.differentiationLevel > 0.2) {
                // Protective cells are darker (more pigmented)
                ctx.fillStyle = ctx.fillStyle.replace('0.8)', '0.9)');
            } else if (cell.cellRole === 'metabolic' && cell.differentiationLevel > 0.2) {
                // Metabolic cells are brighter (more active)
                const currentColor = ctx.fillStyle;
                const brightness = 1.2;
                ctx.fillStyle = currentColor.replace(/rgba\((\d+),\s*(\d+),/, 
                    (match, r, g) => `rgba(${Math.min(255, r * brightness)}, ${Math.min(255, g * brightness)},`);
            }
            
            ctx.fill();
            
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
                ctx.globalAlpha = 0.3;
                ctx.beginPath();
                ctx.arc(x, y, cell.radius * 1.1, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(100, 200, 255, 0.6)';
                ctx.lineWidth = 2 / this.zoomLevel;
                ctx.stroke();
                ctx.globalAlpha = 1.0;
            }
            
            // NEW: Membrane health and electrical activity indicator
            const healthRatio = cell.membraneIntegrity;
            const electricalActivity = (cell.membranePotential + 70) / 70; // 0-1 scale
            ctx.strokeStyle = `rgba(${255 * (1 - electricalActivity)}, ${255 * healthRatio}, ${255 * electricalActivity}, ${0.3 + healthRatio * 0.4})`;
            ctx.lineWidth = 1.5 / this.zoomLevel;
            ctx.stroke();
            
            // Nucleus (simplified)
            ctx.beginPath();
            ctx.arc(x, y, cell.radius * 0.3, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.fill();
            
            // NEW: Show cell cycle phase with colored ring
            if (this.zoomLevel > 0.6 && cell.cyclePhase !== 'G1') {
                const phaseColors = {
                    'S': 'rgba(100, 150, 255, 0.6)',
                    'G2': 'rgba(150, 100, 255, 0.6)',
                    'M': 'rgba(255, 150, 100, 0.6)'
                };
                
                ctx.strokeStyle = phaseColors[cell.cyclePhase] || 'rgba(255, 255, 255, 0.6)';
                ctx.lineWidth = 2 / this.zoomLevel;
                ctx.beginPath();
                ctx.arc(x, y, cell.radius * 1.2, 0, Math.PI * 2 * cell.cycleProgress);
                ctx.stroke();
            }
            
            // NEW: Show ROS level as red glow when high
            if (cell.rosLevel > 10 && this.zoomLevel > 0.5) {
                ctx.globalAlpha = Math.min(0.4, cell.rosLevel / 50);
                ctx.beginPath();
                ctx.arc(x, y, cell.radius * 1.5, 0, Math.PI * 2);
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
            
            // NEW: Visualize signaling molecule release
            if (cell.signalingMolecules > 5 && this.zoomLevel > 0.6) {
                const signalIntensity = Math.min(1, cell.signalingMolecules / 20);
                ctx.globalAlpha = 0.2 * signalIntensity;
                
                // Pulsing glow
                const pulseScale = 1 + Math.sin(Date.now() / 300) * 0.2;
                ctx.beginPath();
                ctx.arc(x, y, cell.radius * 2 * pulseScale, 0, Math.PI * 2);
                
                if (cell.isApoptotic) {
                    ctx.fillStyle = 'rgba(255, 150, 0, 0.3)';
                } else {
                    ctx.fillStyle = 'rgba(150, 255, 150, 0.3)';
                }
                ctx.fill();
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
                        // Show active communication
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
            
            // Pulsing selection indicator
            const pulseScale = 1 + Math.sin(Date.now() / 200) * 0.05;
            const selectionRadius = maxDist * 1.15 * pulseScale;
            
            ctx.beginPath();
            ctx.arc(organism.x, organism.y, selectionRadius, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255, 255, 100, 0.8)';
            ctx.lineWidth = 3 / this.zoomLevel;
            ctx.stroke();
            
            // Inner glow
            ctx.globalAlpha = 0.2;
            ctx.beginPath();
            ctx.arc(organism.x, organism.y, selectionRadius, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255, 255, 100, 1)';
            ctx.lineWidth = 8 / this.zoomLevel;
            ctx.stroke();
            ctx.globalAlpha = 1.0;
        } else {
            // Single cell selection
            ctx.beginPath();
            ctx.arc(organism.x, organism.y, organism.radius + 5, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255, 255, 0, 0.8)';
            ctx.lineWidth = 2 / this.zoomLevel;
            ctx.stroke();
        }
    }
}