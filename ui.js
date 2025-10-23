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
    }
    
    updateEventLog() {
        const events = this.simulation.environment.getRecentEvents(20);
        const html = events.map(event => {
            const timeStr = event.time.toFixed(1) + 's';
            const btn = event.organismName ? ` <button class="event-focus" data-name="${event.organismName}" data-x="${event.x ?? ''}" data-y="${event.y ?? ''}">${event.organismName}</button>` : '';
            return `<div class="event-item event-${event.type}">
                <span class="timestamp">[${timeStr}]</span> ${event.message}${btn}
            </div>`;
        }).join('');
        document.getElementById('eventLog').innerHTML = html || '<div class="event-item" style="opacity: 0.5;">No events yet...</div>';
        document.querySelectorAll('.event-focus').forEach(btn => {
            btn.addEventListener('click', () => {
                const name = btn.dataset.name;
                const xAttr = btn.dataset.x;
                const yAttr = btn.dataset.y;
                const org = this.simulation.environment.organisms.find(o => o.name === name);
                const targetX = org ? org.x : (xAttr ? parseFloat(xAttr) : null);
                const targetY = org ? org.y : (yAttr ? parseFloat(yAttr) : null);
                if (targetX != null && targetY != null) {
                    this.simulation.environment.selectedOrganism = org || null;
                    this.simulation.renderer.targetCameraX = targetX;
                    this.simulation.renderer.targetCameraY = targetY;
                    this.simulation.renderer.targetZoom = Math.max(1.2, this.simulation.renderer.targetZoom);
                    this.simulation.renderer.clampCamera();
                    this.updateOrganismInfo();
                }
            });
        });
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
                    Telomere: ${cell.telomereLength.toFixed(1)} | Divisions: ${cell.divisionCount}/${cell.hayflickLimit}<br>
                    DNA Damage: ${cell.dnaDamage.toFixed(1)} | Mutations: ${cell.mutationAccumulation.toFixed(1)}<br>
                    Misfolded: ${cell.misfoldedProteins.toFixed(1)} | Autophagy: ${cell.autophagyLevel.toFixed(1)}<br>
                    Metabolism: ${cell.metabolicMode} | Eff: ${(cell.metabolicEfficiency * 100).toFixed(0)}%<br>
                    ${cell.isSenescent ? '<span style="color: #ffaa66;">⚠ SENESCENT</span><br>' : ''}
                    ${cell.isApoptotic ? '<span style="color: #ff6666;">⚠ APOPTOTIC</span>' : ''}
                    </small>
                </div>
            `;
        }
        
        const html = `
            <div><strong>Name:</strong> ${info.name}</div>
            <div><strong>Type:</strong> ${info.type}</div>
            <div><strong>Cells:</strong> ${info.cells} ${info.senescent > 0 ? `(${info.senescent} senescent)` : ''}</div>
            <div><strong>Energy:</strong> ${info.energy} ATP</div>
            <div><strong>Reserves:</strong> ${info.reserves}</div>
            <div><strong>Age:</strong> ${info.age}s</div>
            <div><strong>Generation:</strong> ${info.generation}</div>
            <div><strong>Speed:</strong> ${info.speed}μm/s</div>
            <div><strong>Hunting:</strong> ${info.hunting}</div>
            <div><strong>Symbionts:</strong> ${info.symbionts}</div>
            <div><strong>Gene Transfers:</strong> ${info.geneTransfers}</div>
            <div><strong>Avg Telomere:</strong> ${info.avgTelomere}</div>
            <div><strong>DNA Damage:</strong> ${info.dnaDamage}</div>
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
            <div style="margin-top: 4px;">
                <small>
                <strong>Niche:</strong> ${organism.nicheAdaptation.temperature.toFixed(1)}°C, pH ${organism.nicheAdaptation.pH.toFixed(2)}
                </small>
            </div>
        `;
        
        document.getElementById('organismInfo').innerHTML = html;
    }
}