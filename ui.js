export class UI {
    constructor(simulation) {
        this.simulation = simulation;
        this.setupControls();
        this.updateInterval = setInterval(() => {
            if (this.simulation.isRunning) {
                this.updateStats();
            }
        }, 100);
        
        // Auto-update selected organism panel regularly
        this.updateOrganismInterval = setInterval(() => {
            // Update organism info even when paused to reflect current selection state
            this.updateOrganismInfo();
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
            if (e.key === '5') this.simulation.renderer.setVisualizationMode('toxins'); // NEW
            if (e.key === '0') this.simulation.renderer.setVisualizationMode('minimal'); // NEW
        });
        
        // NEW: WASD player movement input
        const setInput = (e, isDown) => {
            const k = e.key.toLowerCase();
            const input = this.simulation.environment.playerInput;
            if (k === 'w') input.up = isDown;
            else if (k === 's') input.down = isDown;
            else if (k === 'a') input.left = isDown;
            else if (k === 'd') input.right = isDown;
        };
        document.addEventListener('keydown', (e) => {
            setInput(e, true);
        });
        document.addEventListener('keyup', (e) => {
            setInput(e, false);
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
        
        // NEW: Obituary Modal
        const obituaryModal = document.getElementById('obituaryModal');
        const obituaryBtn = document.getElementById('obituaryButton');
        const obituaryCloseBtn = document.getElementById('obituaryClose');
        
        obituaryBtn.addEventListener('click', () => {
            this.updateObituaryList();
            obituaryModal.style.display = 'block';
        });
        
        obituaryCloseBtn.addEventListener('click', () => {
            obituaryModal.style.display = 'none';
        });
        
        window.addEventListener('click', (e) => {
            if (e.target === obituaryModal) {
                obituaryModal.style.display = 'none';
            }
        });
        
        // Close modal with Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal.style.display === 'block') {
                modal.style.display = 'none';
            }
            if (e.key === 'Escape' && obituaryModal.style.display === 'block') {
                obituaryModal.style.display = 'none';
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
            return `<div class="event-item event-${event.type}">
                <span class="timestamp">[${timeStr}]</span> ${event.message}
            </div>`;
        }).join('');
        
        document.getElementById('eventLog').innerHTML = html || '<div class="event-item" style="opacity: 0.5;">No events yet...</div>';
    }
    
    updateOrganismInfo() {
        const organism = this.simulation.environment.selectedOrganism;
        const selectedCell = this.simulation.environment.selectedCell;
        
        if (!organism) {
            document.getElementById('organismInfo').innerHTML = 'Click an organism to see details<br><br><small>Press 1-4 to change view<br>Press M to toggle minimap</small>';
            return;
        }
        
        const info = organism.getInfo();
        
        // Cell details
        let cellDetails = '';
        const cell = selectedCell || organism.cells[0];
        if (cell) {
            const cellOxygenPercent = Math.min(100, cell.oxygen * 100);
            cellDetails = `
                <div style="margin-top: 8px; padding-top: 8px; border-top: 1px solid rgba(255,255,255,0.1);">
                    <strong>Cell Details ${selectedCell ? '(Selected)' : ''}:</strong><br>
                    <small>
                    Cycle: ${cell.cyclePhase} (${(cell.cycleProgress * 100).toFixed(0)}%)<br>
                    Membrane: ${(cell.membraneIntegrity * 100).toFixed(0)}% | ${cell.membranePotential.toFixed(0)} mV<br>
                    O₂: ${cellOxygenPercent.toFixed(1)}% | ROS: ${cell.rosLevel.toFixed(1)} | Damage: ${cell.oxidativeDamage.toFixed(1)}<br>
                    Stress: ${cell.stressLevel.toFixed(1)} | HSPs: ${cell.heatShockProteins.toFixed(0)}<br>
                    Hunger: ${(cell.hunger * 100).toFixed(0)}%<br>
                    Role: ${cell.cellRole} (${(cell.differentiationLevel * 100).toFixed(0)}%)<br>
                    ECM: ${cell.ecmAround.toFixed(1)}<br>
                    Age: ${cell.age.toFixed(1)}s ${cell.age >= 100 ? '<span style="color:#cccccc;">OLD</span>' : ''}<br>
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
            <div><strong>Name:</strong> ${organism.name}</div>
            <div><strong>Type:</strong> ${info.type}</div>
            <div><strong>Avg Hunger:</strong> ${ (parseFloat(info.avgHunger) * 100).toFixed(0) }%</div>
            <div><strong>Avg Oxygen:</strong> ${info.avgOxygen}%</div>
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
    
    // NEW: Update obituary list display
    updateObituaryList() {
        const obituaries = this.simulation.environment.getObituaries();
        const listContainer = document.getElementById('obituaryList');
        
        if (obituaries.length === 0) {
            listContainer.innerHTML = '<div style="opacity: 0.5; text-align: center; padding: 2rem;">No deceased organisms yet...</div>';
            return;
        }
        
        // Reverse to show most recent deaths first
        const html = obituaries.slice().reverse().map((obit, index) => {
            const typeColor = obit.type === 'photosynthetic' ? '#88ff88' : 
                             obit.type === 'decomposer' ? '#ddaa88' : '#ff8888';
            
            return `
                <div class="obituary-entry" data-index="${obituaries.length - 1 - index}">
                    <div class="obituary-entry-name" style="color: ${typeColor};">${obit.name}</div>
                    <div class="obituary-entry-info">
                        Age: ${obit.age.toFixed(1)}s | Gen: ${obit.generation} | Cells: ${obit.cellCount} | ${obit.deathCause}
                    </div>
                </div>
            `;
        }).join('');
        
        listContainer.innerHTML = html;
        
        // Add click handlers to each entry
        const entries = listContainer.querySelectorAll('.obituary-entry');
        entries.forEach(entry => {
            entry.addEventListener('click', () => {
                // Remove previous selection
                entries.forEach(e => e.classList.remove('selected'));
                entry.classList.add('selected');
                
                const index = parseInt(entry.dataset.index);
                this.showObituaryDetail(obituaries[index]);
            });
        });
    }
    
    // NEW: Show detailed stats for selected organism
    showObituaryDetail(obituary) {
        const detailContainer = document.getElementById('obituaryDetail');
        const contentContainer = document.getElementById('obituaryDetailContent');
        
        // Guard missing fields to avoid TypeError
        obituary.stats = obituary.stats || {};
        obituary.environmentAtDeath = obituary.environmentAtDeath || {};
        obituary.genome = obituary.genome || {};
        obituary.nicheAdaptation = obituary.nicheAdaptation || {};
        obituary.velocity = obituary.velocity || { vx: 0, vy: 0 };
        obituary.position = obituary.position || { x: 0, y: 0 };
        obituary.achievements = obituary.achievements || [];
        obituary.cellDetails = obituary.cellDetails || [];
        
        const achievementsHtml = obituary.achievements.length > 0 
            ? `<div style="margin-top: 1rem; padding: 0.75rem; background: rgba(255, 215, 0, 0.1); border: 1px solid rgba(255, 215, 0, 0.3); border-radius: 4px;">
            <strong>🏆 Achievements:</strong> ${obituary.achievements.join(', ')}
           </div>`
            : '';
        
        const html = `
            <div style="margin-bottom: 1rem;">
                <strong>Name:</strong> ${obituary.name}<br>
                <strong>Type:</strong> ${obituary.type}<br>
                <strong>Cause of Death:</strong> ${obituary.deathCause}<br>
                <strong>Time of Death:</strong> ${obituary.timeOfDeath.toFixed(1)}s<br>
                <strong>Position:</strong> (${obituary.position.x.toFixed(1)}, ${obituary.position.y.toFixed(1)})<br>
                <strong>Velocity:</strong> (${obituary.velocity.vx.toFixed(1)}, ${obituary.velocity.vy.toFixed(1)}) μm/s
            </div>
            
            ${achievementsHtml}
            
            <h4 style="margin-top: 1.5rem; margin-bottom: 0.75rem; font-size: 0.9rem; opacity: 0.9;">Life Statistics</h4>
            <div class="obituary-stat-grid">
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Age at Death</div>
                    <div class="obituary-stat-value">${obituary.age.toFixed(1)}s</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Generation</div>
                    <div class="obituary-stat-value">${obituary.generation}</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Final Cell Count</div>
                    <div class="obituary-stat-value">${obituary.cellCount}</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Final Energy</div>
                    <div class="obituary-stat-value">${obituary.finalEnergy.toFixed(1)} ATP</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Energy Reserves</div>
                    <div class="obituary-stat-value">${obituary.energyReserves.toFixed(1)} / ${obituary.maxEnergyReserves}</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Final Size</div>
                    <div class="obituary-stat-value">${obituary.finalRadius.toFixed(1)}μm</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Final Mass</div>
                    <div class="obituary-stat-value">${((obituary.stats.finalMass ?? 0)).toFixed(3)}</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Time Since Division</div>
                    <div class="obituary-stat-value">${((obituary.stats.timeSinceLastDivision ?? 0)).toFixed(1)}s</div>
                </div>
            </div>
            
            <h4 style="margin-top: 1.5rem; margin-bottom: 0.75rem; font-size: 0.9rem; opacity: 0.9;">Cellular Health Averages</h4>
            <div class="obituary-stat-grid">
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Total Cell Divisions</div>
                    <div class="obituary-stat-value">${obituary.stats.totalDivisions}</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Avg Telomere Length</div>
                    <div class="obituary-stat-value">${obituary.stats.avgTelomere.toFixed(1)}</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Avg DNA Damage</div>
                    <div class="obituary-stat-value">${obituary.stats.avgDNADamage.toFixed(1)}</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Avg Membrane Integrity</div>
                    <div class="obituary-stat-value">${(obituary.stats.avgMembraneIntegrity * 100).toFixed(1)}%</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Avg Oxidative Damage</div>
                    <div class="obituary-stat-value">${obituary.stats.avgOxidativeDamage.toFixed(1)}</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Avg Stress Level</div>
                    <div class="obituary-stat-value">${obituary.stats.avgStressLevel.toFixed(1)}</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Senescent Cells</div>
                    <div class="obituary-stat-value">${obituary.stats.senescentCells}</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Apoptotic Cells</div>
                    <div class="obituary-stat-value">${obituary.stats.apoptoticCells}</div>
                </div>
            </div>
            
            <h4 style="margin-top: 1.5rem; margin-bottom: 0.75rem; font-size: 0.9rem; opacity: 0.9;">Environmental Conditions at Death</h4>
            <div class="obituary-stat-grid">
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Temperature</div>
                    <div class="obituary-stat-value">${obituary.environmentAtDeath.temperature.toFixed(1)}°C</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Light Intensity</div>
                    <div class="obituary-stat-value">${(obituary.environmentAtDeath.lightIntensity * 100).toFixed(0)}%</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Local Nutrients</div>
                    <div class="obituary-stat-value">${obituary.environmentAtDeath.localNutrients.toFixed(2)} mM</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Local Oxygen</div>
                    <div class="obituary-stat-value">${obituary.environmentAtDeath.localOxygen.toFixed(2)} mM</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Local CO₂</div>
                    <div class="obituary-stat-value">${obituary.environmentAtDeath.localCO2.toFixed(2)} mM</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Local pH</div>
                    <div class="obituary-stat-value">${obituary.environmentAtDeath.localpH.toFixed(2)}</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Local Waste</div>
                    <div class="obituary-stat-value">${obituary.environmentAtDeath.localWaste.toFixed(2)} mM</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Local Toxins</div>
                    <div class="obituary-stat-value">${obituary.environmentAtDeath.localToxins.toFixed(2)}</div>
                </div>
            </div>
            
            <h4 style="margin-top: 1.5rem; margin-bottom: 0.75rem; font-size: 0.9rem; opacity: 0.9;">Niche Adaptation</h4>
            <div class="obituary-stat-grid">
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Optimal Temperature</div>
                    <div class="obituary-stat-value">${obituary.nicheAdaptation.temperature.toFixed(1)}°C</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Optimal pH</div>
                    <div class="obituary-stat-value">${obituary.nicheAdaptation.pH.toFixed(2)}</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Nutrient Type</div>
                    <div class="obituary-stat-value">${obituary.nicheAdaptation.nutrientType}</div>
                </div>
            </div>
            
            <h4 style="margin-top: 1.5rem; margin-bottom: 0.75rem; font-size: 0.9rem; opacity: 0.9;">Interactions</h4>
            <div class="obituary-stat-grid">
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Gene Transfers</div>
                    <div class="obituary-stat-value">${obituary.stats.geneTransfers}</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Symbiotic Partners</div>
                    <div class="obituary-stat-value">${obituary.stats.symbionts}</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Hunting Status</div>
                    <div class="obituary-stat-value">${obituary.stats.huntingSuccess}</div>
                </div>
            </div>
            
            <h4 style="margin-top: 1.5rem; margin-bottom: 0.75rem; font-size: 0.9rem; opacity: 0.9;">Genome</h4>
            <div class="obituary-stat-grid">
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Metabolic Rate</div>
                    <div class="obituary-stat-value">${obituary.genome.metabolicRate.toFixed(3)}</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Nutrient Efficiency</div>
                    <div class="obituary-stat-value">${obituary.genome.nutrientEfficiency.toFixed(3)}</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Max Speed</div>
                    <div class="obituary-stat-value">${obituary.genome.maxSpeed.toFixed(1)}μm/s</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Lifespan</div>
                    <div class="obituary-stat-value">${obituary.genome.lifespan.toFixed(0)}s</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Max Cells</div>
                    <div class="obituary-stat-value">${obituary.genome.maxCells}</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Cell Division Threshold</div>
                    <div class="obituary-stat-value">${obituary.genome.cellDivisionThreshold.toFixed(1)}</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Reproduction Threshold</div>
                    <div class="obituary-stat-value">${obituary.genome.reproductionThreshold.toFixed(1)}</div>
                </div>
                <div class="obituary-stat">
                    <div class="obituary-stat-label">Mutation Rate</div>
                    <div class="obituary-stat-value">${(obituary.genome.mutationRate * 100).toFixed(1)}%</div>
                </div>
            </div>
            
            <h4 style="margin-top: 1.5rem; margin-bottom: 0.75rem; font-size: 0.9rem; opacity: 0.9;">Individual Cell Details (${obituary.cellDetails.length} cells)</h4>
            <div style="max-height: 400px; overflow-y: auto; border: 1px solid rgba(255,255,255,0.1); padding: 0.75rem; background: rgba(0,0,0,0.2);">
                ${obituary.cellDetails.map(cell => `
                    <div style="margin-bottom: 1rem; padding: 0.5rem; background: rgba(255,255,255,0.03); border-left: 3px solid ${
                        cell.isDead ? '#ff4444' : 
                        cell.isApoptotic ? '#ff8844' : 
                        cell.isSenescent ? '#ffaa44' : '#44ff44'
                    };">
                        <div style="font-weight: bold; margin-bottom: 0.5rem;">Cell ${cell.index + 1} ${
                            cell.isDead ? '[DEAD]' : 
                            cell.isApoptotic ? '[APOPTOTIC]' : 
                            cell.isSenescent ? '[SENESCENT]' : ''
                        }</div>
                        <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.25rem; font-size: 0.75rem;">
                            <div>ATP: ${cell.atp.toFixed(1)}</div>
                            <div>Glucose: ${cell.glucose.toFixed(2)}</div>
                            <div>O₂: ${cell.oxygen.toFixed(3)}</div>
                            <div>Membrane: ${(cell.membraneIntegrity * 100).toFixed(1)}%</div>
                            <div>Potential: ${cell.membranePotential.toFixed(1)} mV</div>
                            <div>Cycle: ${cell.cyclePhase} (${(cell.cycleProgress * 100).toFixed(0)}%)</div>
                            <div>ROS: ${cell.rosLevel.toFixed(1)}</div>
                            <div>Antioxidants: ${cell.antioxidants.toFixed(1)}</div>
                            <div>Ox. Damage: ${cell.oxidativeDamage.toFixed(1)}</div>
                            <div>Stress: ${cell.stressLevel.toFixed(1)}</div>
                            <div>HSPs: ${cell.heatShockProteins.toFixed(1)}</div>
                            <div>Adhesion: ${(cell.adhesionStrength * 100).toFixed(0)}%</div>
                            <div>ECM: ${cell.ecmAround.toFixed(1)}</div>
                            <div>Role: ${cell.cellRole}</div>
                            <div>Differ.: ${(cell.differentiationLevel * 100).toFixed(0)}%</div>
                            <div>Telomere: ${cell.telomereLength.toFixed(1)}</div>
                            <div>Divisions: ${cell.divisionCount}/${cell.hayflickLimit}</div>
                            <div>DNA Dmg: ${cell.dnaDamage.toFixed(1)}</div>
                            <div>DNA Repair: ${(cell.dnaRepairCapacity * 100).toFixed(0)}%</div>
                            <div>Mutations: ${cell.mutationAccumulation.toFixed(1)}</div>
                            <div>Misfolded: ${cell.misfoldedProteins.toFixed(1)}</div>
                            <div>Chaperones: ${cell.chaperoneProteins.toFixed(1)}</div>
                            <div>Proteasome: ${(cell.proteasomeActivity * 100).toFixed(0)}%</div>
                            <div>Autophagy: ${cell.autophagyLevel.toFixed(1)}</div>
                            <div>Dmg. Org.: ${cell.damagedOrganelles.toFixed(1)}</div>
                            <div>Metabolism: ${cell.metabolicMode}</div>
                            <div>Met. Eff.: ${(cell.metabolicEfficiency * 100).toFixed(0)}%</div>
                            <div>Signals: ${cell.signalingMolecules.toFixed(1)}</div>
                            <div>Radius: ${cell.radius.toFixed(1)}μm</div>
                            <div>Mass: ${cell.mass.toFixed(4)}</div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
        
        contentContainer.innerHTML = html;
        detailContainer.style.display = 'block';
    }
}