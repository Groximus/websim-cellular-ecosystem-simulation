export class UI {
    constructor(simulation) {
        this.simulation = simulation;
        this.setupControls();
        this.updateInterval = setInterval(() => {
            if (this.simulation.isRunning) {
                this.updateStats();
            }
        }, 100);
    }
    
    setupControls() {
        // Play/Pause
        document.getElementById('playPause').addEventListener('click', () => {
            const isRunning = this.simulation.togglePause();
            document.getElementById('playPause').textContent = isRunning ? 'Pause' : 'Play';
        });
        
        // Reset
        document.getElementById('reset').addEventListener('click', () => {
            this.simulation.reset();
        });
        
        // Speed
        const speedSlider = document.getElementById('speedSlider');
        const speedValue = document.getElementById('speedValue');
        speedSlider.addEventListener('input', () => {
            const speed = parseFloat(speedSlider.value);
            this.simulation.setSpeed(speed);
            speedValue.textContent = speed.toFixed(1) + 'x';
        });
        
        // Environment controls
        const lightSlider = document.getElementById('lightSlider');
        const lightValue = document.getElementById('lightValue');
        lightSlider.addEventListener('input', () => {
            const light = parseInt(lightSlider.value) / 100;
            this.simulation.environment.setLightIntensity(light);
            lightValue.textContent = lightSlider.value + '%';
        });
        
        const tempSlider = document.getElementById('tempSlider');
        const tempValue = document.getElementById('tempValue');
        tempSlider.addEventListener('input', () => {
            const temp = parseInt(tempSlider.value);
            this.simulation.environment.setTemperature(temp);
            tempValue.textContent = temp + '°C';
        });
        
        const nutrientSlider = document.getElementById('nutrientSlider');
        const nutrientValue = document.getElementById('nutrientValue');
        nutrientSlider.addEventListener('input', () => {
            const nutrients = parseInt(nutrientSlider.value) / 100;
            this.simulation.environment.setNutrientDensity(nutrients);
            nutrientValue.textContent = nutrientSlider.value + '%';
        });
        
        // Camera controls
        document.getElementById('zoomIn').addEventListener('click', () => {
            this.simulation.renderer.zoom(1.2);
        });
        
        document.getElementById('zoomOut').addEventListener('click', () => {
            this.simulation.renderer.zoom(0.8);
        });
        
        document.getElementById('resetView').addEventListener('click', () => {
            this.simulation.renderer.resetView();
        });
        
        // IMPROVEMENT: Visualization mode controls
        document.addEventListener('keydown', (e) => {
            if (e.key === '1') this.simulation.renderer.setVisualizationMode('normal');
            if (e.key === '2') this.simulation.renderer.setVisualizationMode('nutrients');
            if (e.key === '3') this.simulation.renderer.setVisualizationMode('oxygen');
            if (e.key === '4') this.simulation.renderer.setVisualizationMode('energy');
            if (e.key === 'm') this.simulation.renderer.toggleMinimap();
            if (e.key === 'f') this.simulation.renderer.toggleFlowArrows();
        });
        
        // Event Log Toggle
        const eventLogHeader = document.getElementById('eventLogHeader');
        const eventLogToggle = document.getElementById('eventLogToggle');
        const eventLog = document.getElementById('eventLog');
        
        eventLogHeader.addEventListener('click', () => {
            eventLog.classList.toggle('collapsed');
            eventLogToggle.classList.toggle('collapsed');
        });
        
        // Start with log expanded
        eventLog.classList.remove('collapsed');
        
        // Help Modal
        const modal = document.getElementById('helpModal');
        const helpBtn = document.getElementById('helpButton');
        const closeBtn = document.getElementsByClassName('close')[0];
        
        helpBtn.addEventListener('click', () => {
            modal.style.display = 'block';
        });
        
        closeBtn.addEventListener('click', () => {
            modal.style.display = 'none';
        });
        
        window.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });
        
        // Close modal with Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal.style.display === 'block') {
                modal.style.display = 'none';
            }
        });
    }
    
    updateStats() {
        const stats = this.simulation.environment.getStats();
        
        // Update event log
        this.updateEventLog();
        
        const html = `
            <div><span class="stat-label">Total Organisms:</span> <span class="stat-value">${stats.totalOrganisms}</span></div>
            <div><span class="stat-label">Photosynthetic:</span> <span class="stat-value">${stats.photosynthetic}</span></div>
            <div><span class="stat-label">Heterotrophic:</span> <span class="stat-value">${stats.heterotrophic}</span></div>
            <div><span class="stat-label">Decomposers:</span> <span class="stat-value">${stats.decomposer}</span></div>
            <div><span class="stat-label">Multicellular:</span> <span class="stat-value">${stats.multicellular}</span></div>
            <div><span class="stat-label">Total Cells:</span> <span class="stat-value">${stats.totalCells}</span></div>
            <div><span class="stat-label">Apoptotic Cells:</span> <span class="stat-value">${stats.apoptoticCells}</span></div>
            <div><span class="stat-label">Avg Energy:</span> <span class="stat-value">${stats.avgEnergy.toFixed(1)}</span></div>
            <div><span class="stat-label">Avg Nutrients:</span> <span class="stat-value">${stats.avgNutrients.toFixed(2)} mM</span></div>
            <div><span class="stat-label">Avg Oxygen:</span> <span class="stat-value">${stats.avgOxygen.toFixed(2)} mM</span></div>
            <div><span class="stat-label">Avg Waste:</span> <span class="stat-value">${stats.avgWaste.toFixed(2)} mM</span></div>
            <div><span class="stat-label">Avg pH:</span> <span class="stat-value">${stats.avgpH.toFixed(2)}</span></div>
        `;
        
        document.getElementById('stats').innerHTML = html;
        
        // NEW: Render population history chart
        this.renderPopulationChart(stats.populationHistory);
    }
    
    updateEventLog() {
        const events = this.simulation.environment.getRecentEvents(20);
        const html = events.map(event => {
            const timeStr = event.time.toFixed(1) + 's';
            return `<div class="event-item event-${event.type}">
                <span class="timestamp">[${timeStr}]</span> ${event.message}
            </div>`;
        }).join('');
        
        document.getElementById('eventLog').innerHTML = html || '<div class="event-item" style="opacity: 0.5;">No events yet...</div>';
    }
    
    updateOrganismInfo() {
        const organism = this.simulation.environment.selectedOrganism;
        
        if (!organism) {
            document.getElementById('organismInfo').innerHTML = 'Click an organism to see details<br><br><small>Press 1-4 to change view<br>Press M to toggle minimap</small>';
            return;
        }
        
        const info = organism.getInfo();
        
        // Cell details
        let cellDetails = '';
        if (organism.cells.length > 0) {
            const cell = organism.cells[0];
            cellDetails = `
                <div style="margin-top: 8px; padding-top: 8px; border-top: 1px solid rgba(255,255,255,0.1);">
                    <strong>Cell Details:</strong><br>
                    <small>
                    Cycle: ${cell.cyclePhase} (${(cell.cycleProgress * 100).toFixed(0)}%)<br>
                    Membrane: ${(cell.membraneIntegrity * 100).toFixed(0)}% | ${cell.membranePotential.toFixed(0)} mV<br>
                    ROS: ${cell.rosLevel.toFixed(1)} | Damage: ${cell.oxidativeDamage.toFixed(1)}<br>
                    Stress: ${cell.stressLevel.toFixed(1)} | HSPs: ${cell.heatShockProteins.toFixed(0)}<br>
                    Role: ${cell.cellRole} (${(cell.differentiationLevel * 100).toFixed(0)}%)<br>
                    ECM: ${cell.ecmAround.toFixed(1)}<br>
                    ${cell.isApoptotic ? '<span style="color: #ff6666;">⚠ APOPTOTIC</span>' : ''}
                    </small>
                </div>
            `;
        }
        
        const html = `
            <div><strong>Type:</strong> ${info.type}</div>
            <div><strong>Cells:</strong> ${info.cells}</div>
            <div><strong>Energy:</strong> ${info.energy} ATP</div>
            <div><strong>Reserves:</strong> ${info.reserves}</div>
            <div><strong>Age:</strong> ${info.age}s</div>
            <div><strong>Generation:</strong> ${info.generation}</div>
            <div><strong>Speed:</strong> ${info.speed}μm/s</div>
            <div><strong>Hunting:</strong> ${info.hunting}</div>
            <div><strong>Symbionts:</strong> ${info.symbionts}</div>
            ${cellDetails}
            <div style="margin-top: 8px; padding-top: 8px; border-top: 1px solid rgba(255,255,255,0.1);">
                <strong>Genome:</strong><br>
                <small>
                Metabolic: ${organism.genome.metabolicRate.toFixed(2)}<br>
                Efficiency: ${organism.genome.nutrientEfficiency.toFixed(2)}<br>
                Max Speed: ${organism.genome.maxSpeed.toFixed(1)}<br>
                Lifespan: ${organism.genome.lifespan.toFixed(0)}s
                </small>
            </div>
        `;
        
        document.getElementById('organismInfo').innerHTML = html;
    }
    
    // NEW: Render population history chart
    renderPopulationChart(history) {
        if (history.time.length < 2) return;
        
        const canvas = document.getElementById('populationChart');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;
        
        // Clear
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, 0, width, height);
        
        // Find max value for scaling
        const maxPop = Math.max(
            ...history.photosynthetic,
            ...history.heterotrophic,
            ...history.decomposer,
            10 // Minimum scale
        );
        
        const padding = 20;
        const graphWidth = width - padding * 2;
        const graphHeight = height - padding * 2;
        
        // Draw grid
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
            const y = padding + (i / 4) * graphHeight;
            ctx.beginPath();
            ctx.moveTo(padding, y);
            ctx.lineTo(width - padding, y);
            ctx.stroke();
        }
        
        // Draw lines
        const drawLine = (data, color) => {
            if (data.length < 2) return;
            
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            
            for (let i = 0; i < data.length; i++) {
                const x = padding + (i / (data.length - 1)) * graphWidth;
                const y = height - padding - (data[i] / maxPop) * graphHeight;
                
                if (i === 0) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            }
            
            ctx.stroke();
        };
        
        drawLine(history.photosynthetic, 'rgba(0, 255, 100, 0.8)');
        drawLine(history.heterotrophic, 'rgba(255, 100, 100, 0.8)');
        drawLine(history.decomposer, 'rgba(150, 120, 60, 0.8)');
        drawLine(history.multicellular, 'rgba(100, 150, 255, 0.8)');
        
        // Draw axis labels
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.font = '10px Space Mono, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(Math.floor(maxPop), padding - 5, padding + 5);
        ctx.fillText('0', padding - 5, height - padding + 5);
    }
}