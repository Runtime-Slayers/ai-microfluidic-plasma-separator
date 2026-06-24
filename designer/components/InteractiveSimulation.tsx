import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Card } from './common/Card';
import { DesignParameters, PerformanceMetrics } from '../types';
import { PlayIcon, SettingsIcon, BellIcon, PatientIcon, HistoryIcon, PowerIcon, CubeIcon, RestartIcon, SlidersIcon } from './common/Icons';
import { designParameterBounds } from '../services/optimizationService';

// --- PROPS ---
interface InteractiveSimulationProps {
  params: DesignParameters | null;
  performance: PerformanceMetrics | null;
}

type Particle = { id: number; x: number; y: number; vx: number; vy: number; type: 'rbc' | 'plasma'; };
type Pillar = { x: number; y: number; radius: number; };

// --- SUB-COMPONENTS ---

const StandbyScreen: React.FC = () => (
  <Card title="Device Standby" className="h-full w-full flex flex-col items-center justify-center bg-slate-800/80">
    <CubeIcon className="w-24 h-24 text-slate-600 mb-4" />
    <h3 className="text-xl font-bold text-slate-400">Awaiting Optimized Design</h3>
    <p className="text-slate-500 mt-2">Please run the optimizer to begin simulation.</p>
  </Card>
);

const Chip3DView: React.FC<{ 
    params: DesignParameters; 
    flowRate: number; 
    hematocrit: number; 
    isRunning: boolean;
    maxParticles: number;
    resetKey: number;
}> = ({ params, flowRate, hematocrit, isRunning, maxParticles, resetKey }) => {
  const [rotation, setRotation] = useState({ x: -25, y: -35 });
  const [isDragging, setIsDragging] = useState(false);
  const lastMousePos = useRef({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const animationFrameId = useRef<number | null>(null);
  const [particleElements, setParticleElements] = useState<JSX.Element[]>([]);

  useEffect(() => {
    particlesRef.current = [];
  }, [resetKey]);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    lastMousePos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - lastMousePos.current.x;
    const dy = e.clientY - lastMousePos.current.y;
    setRotation(prev => ({
      x: prev.x - dy * 0.5,
      y: prev.y + dx * 0.5
    }));
    lastMousePos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = () => setIsDragging(false);

  const pillarData = useMemo<Pillar[]>(() => {
    if (!containerRef.current || !params) return [];
    const W = containerRef.current.clientWidth;
    const H = containerRef.current.clientHeight;

    const channelTopY = H * 0.1;
    const channelBottomY = H * 0.9;
    const pillarSectionStartX = W * 0.15;
    const pillarSectionEndX = W * 0.85;

    const { num_pillar_rows, num_pillar_cols, pillar_diameter, pillar_spacing_x, pillar_spacing_y } = params;
    const pillar_section_width = pillarSectionEndX - pillarSectionStartX;
    const pillar_section_height = channelBottomY - channelTopY;

    const total_conceptual_width = num_pillar_cols * pillar_spacing_x;
    const total_conceptual_height = num_pillar_rows * pillar_spacing_y;
    const scale = Math.min(pillar_section_width / total_conceptual_width, pillar_section_height / total_conceptual_height);

    const p_radius = (pillar_diameter / 2) * scale;
    const p_spacing_x_vis = pillar_spacing_x * scale;
    const p_spacing_y_vis = pillar_spacing_y * scale;

    const startX = pillarSectionStartX + p_spacing_x_vis / 2;
    const startY = channelTopY + p_spacing_y_vis / 2;

    const pillars: Pillar[] = [];
    for (let row = 0; row < num_pillar_rows; row++) {
      for (let col = 0; col < num_pillar_cols; col++) {
        const xOffset = (row % 2) * (p_spacing_x_vis / 2);
        const x = startX + col * p_spacing_x_vis + xOffset;
        const y = startY + row * p_spacing_y_vis;
        pillars.push({ x, y, radius: p_radius });
      }
    }
    return pillars;
  }, [params, containerRef.current?.clientWidth]);

  const runAnimation = useCallback(() => {
    if (!containerRef.current) return;
    const W = containerRef.current.clientWidth;
    const H = containerRef.current.clientHeight;

    const channelTopY = H * 0.1;
    const channelBottomY = H * 0.9;
    const inletYCenter = H / 2;
    const inletHeight = H * 0.4;
    const pillarSectionStartX = W * 0.15;
    const pillarSectionEndX = W * 0.85;

    // --- Physics Constants ---
    const BROWNIAN_PLASMA = 0.2;
    const BROWNIAN_RBC = 0.05;
    const WALL_DAMPING = -0.4;
    const DLD_SHIFT_FORCE = 0.15;
    const PARTICLE_DAMPING = 0.98;

    if (isRunning && particlesRef.current.length < maxParticles) {
      const isRBC = Math.random() < hematocrit;
      particlesRef.current.push({
        id: Math.random(),
        x: W * 0.10,
        y: inletYCenter + (Math.random() - 0.5) * (inletHeight * 0.5),
        vx: 0,
        vy: 0,
        type: isRBC ? 'rbc' : 'plasma'
      });
    }

    particlesRef.current = particlesRef.current.filter(p => p.x < W + 20);

    for (const p of particlesRef.current) {
        const p_radius = p.type === 'rbc' ? 3.5 : 2.0;

        // 1. Parabolic Flow Profile
        const channelHeight = channelBottomY - channelTopY;
        const channelCenterY = channelTopY + channelHeight / 2;
        const distFromCenter = Math.abs(p.y - channelCenterY);
        const flowFactor = 1 - (distFromCenter / (channelHeight / 2)) ** 2;
        let base_vx = (flowRate * 0.75) * Math.max(0.1, flowFactor);
        
        // 2. Brownian Motion
        const brownianFactor = p.type === 'rbc' ? BROWNIAN_RBC : BROWNIAN_PLASMA;
        p.vx += (Math.random() - 0.5) * brownianFactor;
        p.vy += (Math.random() - 0.5) * brownianFactor;
        p.vx = (p.vx + base_vx) / 2;

        // 3. Pillar Interaction
        if (p.x > pillarSectionStartX && p.x < pillarSectionEndX) {
            for (const pillar of pillarData) {
                const dx = p.x - pillar.x;
                const dy = p.y - pillar.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const minDist = p_radius + pillar.radius;

                if (dist < minDist) {
                    const overlap = minDist - dist;
                    const normalX = dx / dist;
                    const normalY = dy / dist;
                    p.vx += normalX * overlap * 0.5;
                    p.vy += normalY * overlap * 0.5;
                    if (p.type === 'rbc') p.vy += DLD_SHIFT_FORCE;
                }
            }
        }
        
        // 4. Wall Interaction
        if (p.y - p_radius < channelTopY) { p.y = channelTopY + p_radius; p.vy *= WALL_DAMPING; }
        if (p.y + p_radius > channelBottomY) { p.y = channelBottomY - p_radius; p.vy *= WALL_DAMPING; }

        // 5. Outlet guidance
        if (p.x >= pillarSectionEndX) {
            const targetY = p.type === 'plasma' ? H * 0.3 : H * 0.7;
            p.vy += (targetY - p.y) * 0.02;
            p.vy *= 0.95;
        }

        // 6. Update position
        p.x += p.vx;
        p.y += p.vy;

        // 7. Apply damping
        p.vx *= PARTICLE_DAMPING;
        p.vy *= PARTICLE_DAMPING;
    }

    setParticleElements(particlesRef.current.flatMap(p => {
        const isRBC = p.type === 'rbc';
        const elements: JSX.Element[] = [];
        const TRAIL_LENGTH = 3;

        for (let i = TRAIL_LENGTH; i > 0; i--) {
            const trailOpacity = 0.5 / (i + 1);
            const trailSize = (isRBC ? 7 : 4) - i * 1.2;
            const trailX = p.x - p.vx * i * 1.0;
            const trailY = p.y - p.vy * i * 1.0;
            if (trailSize > 0) {
                elements.push(
                    <div
                        key={`${p.id}-trail-${i}`}
                        className={isRBC ? 'rbc-particle' : 'plasma-particle'}
                        style={{ transform: `translate3d(${trailX}px, ${trailY}px, 2px)`, opacity: trailOpacity, width: `${trailSize}px`, height: `${trailSize}px` }}
                    ></div>
                );
            }
        }
        elements.push(<div key={p.id} className={isRBC ? 'rbc-particle' : 'plasma-particle'} style={{ transform: `translate3d(${p.x}px, ${p.y}px, 2px)` }}></div>);
        return elements;
    }));

    animationFrameId.current = requestAnimationFrame(runAnimation);
  }, [isRunning, flowRate, hematocrit, pillarData, maxParticles]);

  useEffect(() => {
    particlesRef.current = [];
    if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
    animationFrameId.current = requestAnimationFrame(runAnimation);
    return () => { if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current); };
  }, [runAnimation]);

  const pillarElements = useMemo(() => pillarData.map((p, i) => (
      <div key={i} className="pillar" style={{ width: `${p.radius * 2}px`, height: `${p.radius * 2}px`, transform: `translate3d(${p.x - p.radius}px, ${p.y - p.radius}px, 0px)` }}></div>
  )), [pillarData]);

  return (
    <div
      ref={containerRef}
      onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}
      className="w-full h-full bg-slate-900 rounded-md overflow-hidden relative border-2 border-cyan-300/50 shadow-inner shadow-cyan-500/50 cursor-grab active:cursor-grabbing"
      style={{ perspective: '1200px' }}
    >
      <style>{`
        @keyframes shimmer { 
            0% { transform: translate(-50%, -50%) rotate(20deg) translateX(-150%); } 
            100% { transform: translate(-50%, -50%) rotate(20deg) translateX(150%); } 
        }
        @keyframes pulse-glow-plasma {
            0%, 100% { box-shadow: inset 0 0 8px rgba(253, 224, 71, 0.5), 0 0 10px rgba(253, 224, 71, 0.4); }
            50% { box-shadow: inset 0 0 12px rgba(250, 204, 21, 0.8), 0 0 20px rgba(250, 204, 21, 0.7); }
        }
        @keyframes pulse-glow-rbc {
            0%, 100% { box-shadow: inset 0 0 8px rgba(248, 113, 113, 0.5), 0 0 10px rgba(248, 113, 113, 0.4); }
            50% { box-shadow: inset 0 0 12px rgba(239, 68, 68, 0.8), 0 0 20px rgba(239, 68, 68, 0.7); }
        }
        .chip-base { background: #283344; box-shadow: inset 0 0 15px rgba(0,0,0,0.5); transform: translateZ(-3px); }
        .chip-top { background: rgba(100, 116, 139, 0.2); border: 1px solid rgba(148, 163, 184, 0.4); backdrop-filter: blur(2px); transform: translateZ(5px); box-shadow: inset 0 1px 2px rgba(255,255,255,0.2), 0 0 15px rgba(100, 116, 139, 0.3); overflow: hidden; }
        .chip-top::after {
            content: '';
            position: absolute;
            top: 50%;
            left: 50%;
            width: 200%;
            height: 30px;
            background: linear-gradient(to bottom, transparent, rgba(173, 216, 230, 0.15), transparent);
            animation: shimmer 3s ease-in-out infinite;
        }
        .pillar { position: absolute; border-radius: 50%; background-color: #4a5568; background-image: linear-gradient(to right, rgba(255,255,255,0.25), rgba(255,255,255,0.05) 30%, transparent 50%); box-shadow: 1px 1px 4px rgba(0,0,0,0.6), inset 0 0 2px rgba(0,0,0,0.5); }
        .rbc-particle { position: absolute; width: 7px; height: 7px; background: #dc2626; border-radius: 50%; box-shadow: 0 0 3px #f87171; }
        .plasma-particle { position: absolute; width: 4px; height: 4px; background: #fde047; border-radius: 50%; opacity: 0.8; box-shadow: 0 0 4px #facc15; }
        .inlet-port, .outlet-port { position: absolute; width: 24px; height: 24px; background-image: radial-gradient(circle at 70% 30%, #e5e7eb, #9ca3af); border-radius: 50%; border: 2px solid #4b5563; box-shadow: inset 0 0 5px rgba(0,0,0,0.5), 0 0 3px rgba(255,255,255,0.2); }
        .inlet-port { top: 50%; left: 5%; margin-top: -12px; margin-left: -12px; }
        .outlet-port.plasma { top: 30%; right: 5%; margin-top: -12px; margin-right: -12px; }
        .outlet-port.rbc { top: 70%; right: 5%; margin-top: -12px; margin-right: -12px; }
        .chip-channel-floor { position: absolute; top: 10%; left: 0; width: 100%; height: 80%; background: #1e293b; box-shadow: inset 0 0 8px rgba(0,0,0,0.6); transform: translateZ(-2.5px); }
        .backside-details { position: absolute; width: 100%; height: 100%; transform: rotateY(180deg) translateZ(3px); color: #475569; font-family: monospace; font-size: 10px; display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 4px; background-color: #2d3748; background-image: repeating-linear-gradient(135deg, transparent, transparent 5px, rgba(0,0,0,0.2) 5px, rgba(0,0,0,0.2) 10px); }
        .funnel { position: absolute; width: 50px; height: 50px; transform-style: preserve-3d; }
        .funnel.plasma { top: 25%; left: 15%; }
        .funnel.rbc { top: 60%; left: 15%; }
        .funnel-body { width: 100%; height: 100%; border-radius: 50%; background-image: radial-gradient(circle at center, #475569, #334155); transform-style: preserve-3d; }
        .funnel.plasma .funnel-body { animation: pulse-glow-plasma 2.5s ease-in-out infinite; }
        .funnel.rbc .funnel-body { animation: pulse-glow-rbc 2.5s ease-in-out infinite; }
        .funnel-lid { position: absolute; top: 5px; left: 5px; width: 40px; height: 40px; border-radius: 50%; background-image: radial-gradient(circle at 30% 30%, #9ca3af, #4b5563); box-shadow: inset 0 0 5px rgba(0,0,0,0.6); transform: translateZ(1px); }
      `}</style>
      <div className="absolute top-1 left-2 text-cyan-200 text-xs font-mono uppercase bg-slate-900/50 px-1 rounded z-30">3D Chip View [Draggable]</div>
      <div className="w-full h-full" style={{ transformStyle: 'preserve-3d', transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)` }}>
        <div className="absolute w-full h-full chip-base"></div>
        <div className="backside-details">
            <div>MODEL: PS-AI-v3.1</div>
            <div>S/N: 78B-451-OPT</div>
        </div>
        <div className="absolute w-full h-full" style={{ transform: 'rotateY(180deg) translateZ(3.1px)' }}>
            <div className="funnel plasma">
                <div className="funnel-body"><div className="funnel-lid"></div></div>
            </div>
            <div className="funnel rbc">
                <div className="funnel-body"><div className="funnel-lid"></div></div>
            </div>
        </div>
        <div className="absolute w-full h-full chip-channel-floor"></div>
        <div className="absolute w-full h-full"> {pillarElements} {particleElements} </div>
        <div className="absolute w-full h-full chip-top"> <div className="inlet-port"></div> <div className="outlet-port plasma"></div> <div className="outlet-port rbc"></div> </div>
      </div>
    </div>
  );
};


// --- MAIN COMPONENT ---
export const InteractiveSimulation: React.FC<InteractiveSimulationProps> = ({ params, performance }) => {
  const [isRunning, setIsRunning] = useState(false);
  const [flowRate, setFlowRate] = useState(params?.inlet_flow_rate ?? 2.03);
  const [hematocrit, setHematocrit] = useState(params?.blood_hematocrit ?? 0.34);
  const [treatmentTime, setTreatmentTime] = useState(0);
  const [particleDensity, setParticleDensity] = useState(0.5);
  const [resetKey, setResetKey] = useState(0);
  
  const handleResetSimulation = () => setResetKey(prev => prev + 1);

  useEffect(() => {
    if (params) {
      setFlowRate(params.inlet_flow_rate);
      setHematocrit(params.blood_hematocrit);
      setIsRunning(false);
      setTreatmentTime(0);
      handleResetSimulation();
    }
  }, [params]);
  
  useEffect(() => {
    let timer: number;
    if (isRunning) {
        timer = window.setInterval(() => setTreatmentTime(prev => prev + 1), 1000);
    }
    return () => clearInterval(timer);
  }, [isRunning])

  const formatTime = (seconds: number) => {
      const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
      const secs = (seconds % 60).toString().padStart(2, '0');
      return `${mins}:${secs}`;
  }

  if (!params || !performance) { return <StandbyScreen />; }
  
  const keyframes = `@keyframes pump-rotation { from { transform: rotate(0deg); } to { transform: rotate(360deg); } } @keyframes flow-animation-red { from { background-position: 0 0; } to { background-position: 50px 0; } } @keyframes flow-animation-yellow { from { background-position: 0 0; } to { background-position: -50px 0; } }`;
  const pumpAnimationDuration = Math.max(0.2, 3 / flowRate);
  const maxParticles = Math.floor(50 + particleDensity * 350);

  return (
    <Card className="h-full flex flex-col" title="Operational Device Simulation">
      <style>{keyframes}</style>
      <div className="flex-grow w-full bg-gradient-to-br from-slate-200 to-slate-400 rounded-lg p-4 grid grid-cols-5 gap-4 shadow-2xl border-4 border-slate-500 font-sans">
        
        <div className="col-span-3 bg-slate-900 rounded-md p-1.5 shadow-inner flex flex-col text-slate-100">
            <div className='bg-slate-800 rounded-sm flex-grow p-4 flex flex-col'>
                <div className="flex justify-between items-center border-b border-slate-700 pb-2">
                    <div className="flex items-center gap-2"> <PatientIcon className="w-6 h-6 text-cyan-400" /> <div> <div className="font-bold">PATIENT: 78B-451</div> <div className="text-xs text-slate-400">PROTOCOL: STANDARD PLASMA SEPARATION</div> </div> </div>
                    <div className="flex items-center gap-4"> <BellIcon className="w-6 h-6 text-slate-400 hover:text-yellow-400 cursor-pointer"/> <SettingsIcon className="w-6 h-6 text-slate-400 hover:text-cyan-400 cursor-pointer"/> </div>
                </div>

                <div className="flex-grow grid grid-cols-2 gap-4 py-4">
                    <div className='space-y-3'>
                        <h3 className="text-lg font-bold text-cyan-300 border-b border-cyan-300/20 pb-1">REAL-TIME PERFORMANCE</h3>
                        <div className="flex justify-between text-xl"><span className="text-slate-400">Plasma Purity:</span> <span className="font-mono font-bold text-green-400">{(performance.plasma_purity * 100).toFixed(1)}%</span></div>
                        <div className="flex justify-between text-xl"><span className="text-slate-400">Plasma Recovery:</span> <span className="font-mono font-bold text-green-400">{(performance.plasma_recovery * 100).toFixed(1)}%</span></div>
                        <div className="flex justify-between text-xl"><span className="text-slate-400">Pressure Drop:</span> <span className="font-mono font-bold text-green-400">{performance.pressure_drop_kPa.toFixed(2)} kPa</span></div>
                        <div className="flex justify-between text-xl"><span className="text-slate-400">Treatment Time:</span> <span className="font-mono font-bold">{formatTime(treatmentTime)}</span></div>
                    </div>
                     <div className='space-y-3'>
                        <h3 className="text-lg font-bold text-cyan-300 border-b border-cyan-300/20 pb-1">OPERATIONAL CONTROLS</h3>
                        <div>
                           <label htmlFor="flowRate" className="block text-sm font-medium text-slate-300">Flow Rate: {flowRate.toFixed(2)} mL/hr</label>
                           <input type="range" id="flowRate" min={designParameterBounds.inlet_flow_rate.min} max={designParameterBounds.inlet_flow_rate.max} step="0.1" value={flowRate} onChange={(e) => setFlowRate(parseFloat(e.target.value))} className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-400" />
                        </div>
                        <div>
                           <label htmlFor="hematocrit" className="block text-sm font-medium text-slate-300">Hematocrit: {(hematocrit * 100).toFixed(1)}%</label>
                           <input type="range" id="hematocrit" min={designParameterBounds.blood_hematocrit.min} max={designParameterBounds.blood_hematocrit.max} step="0.01" value={hematocrit} onChange={(e) => setHematocrit(parseFloat(e.target.value))} className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-400" />
                        </div>
                        <h3 className="text-lg font-bold text-cyan-300 border-b border-cyan-300/20 pb-1 pt-2">SIMULATION CONTROLS</h3>
                        <div>
                           <label htmlFor="particleDensity" className="block text-sm font-medium text-slate-300">Particle Density: {maxParticles}</label>
                           <input type="range" id="particleDensity" min="0" max="1" step="0.05" value={particleDensity} onChange={(e) => setParticleDensity(parseFloat(e.target.value))} className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-400" />
                        </div>
                         <button onClick={handleResetSimulation} className="w-full flex items-center justify-center gap-2 bg-slate-700 hover:bg-slate-600 text-white font-bold py-2 px-4 rounded-lg transition duration-300 ease-in-out !mt-4"> <RestartIcon className="w-5 h-5"/> Reset Simulation </button>
                     </div>
                </div>

                <div className="flex justify-between items-center border-t border-slate-700 pt-3">
                    <div className={`font-bold text-lg uppercase p-2 rounded-md ${isRunning ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}`}>{isRunning ? 'TREATMENT IN PROGRESS' : 'SYSTEM PAUSED'}</div>
                    <div className="flex gap-2">
                        <button className="flex items-center gap-2 font-bold p-2 rounded-md bg-slate-700 hover:bg-slate-600"><HistoryIcon className="w-5 h-5"/>History</button>
                        <button onClick={() => setIsRunning(!isRunning)} className={`flex items-center gap-2 font-bold text-xl px-6 py-3 rounded-md transition-all ${isRunning ? 'bg-yellow-500 hover:bg-yellow-400' : 'bg-green-500 hover:bg-green-400'}`}> {isRunning ? 'PAUSE' : 'START'} </button>
                    </div>
                </div>
            </div>
        </div>

        <div className="col-span-2 flex flex-col justify-between space-y-4">
             <div>
                <h3 className="text-center font-bold text-slate-700 uppercase tracking-wider text-sm">System Status</h3>
                <div className="flex justify-around items-center bg-slate-700/50 p-2 rounded-lg mt-1 border border-slate-500">
                    <div className="flex flex-col items-center"><div className={`w-5 h-5 rounded-full border-2 border-black ${isRunning ? 'bg-green-500 animate-pulse' : 'bg-green-800'}`}></div><span className="text-xs text-slate-600 font-bold">RUN</span></div>
                    <div className="flex flex-col items-center"><div className={`w-5 h-5 rounded-full border-2 border-black ${!isRunning && params ? 'bg-yellow-500 animate-pulse' : 'bg-yellow-800'}`}></div><span className="text-xs text-slate-600 font-bold">IDLE</span></div>
                    <div className="flex flex-col items-center"><div className="w-5 h-5 rounded-full bg-red-800 border-2 border-black"></div><span className="text-xs text-slate-600 font-bold">ALARM</span></div>
                </div>
            </div>

            <div className="bg-slate-800/20 p-2 rounded-lg border border-slate-500 flex-grow relative min-h-[250px]">
                 <Chip3DView params={params} flowRate={flowRate} hematocrit={hematocrit} isRunning={isRunning} maxParticles={maxParticles} resetKey={resetKey} />
            </div>
            
            <div className="bg-slate-700/50 p-3 rounded-lg border border-slate-500">
                <h3 className="text-center font-bold text-slate-700 uppercase tracking-wider text-sm mb-2">Fluidics</h3>
                <div className="grid grid-cols-3 gap-2 items-start">
                    <div className="flex flex-col items-center space-y-1">
                        <div className="w-full h-4 rounded-full border-2 border-red-800 bg-red-600/50 relative overflow-hidden">
                           <div className={`absolute top-0 left-0 w-full h-full bg-[linear-gradient(45deg,rgba(255,255,255,0.2)_25%,transparent_25%,transparent_50%,rgba(255,255,255,0.2)_50%,rgba(255,255,255,0.2)_75%,transparent_75%,transparent)] bg-[length:50px_50px]`} style={{ animation: isRunning ? 'flow-animation-red 2s infinite linear' : 'none'}}></div>
                        </div>
                        <span className="text-xs text-slate-800 font-bold">BLOOD IN</span>
                         <div className="text-center text-[10px] leading-tight text-slate-600 font-semibold">
                            <div>{(hematocrit * 100).toFixed(0)}% RBC</div>
                            <div>{(100 - hematocrit * 100).toFixed(0)}% Plasma</div>
                        </div>
                    </div>
                    <div className="relative w-16 h-16 mx-auto mt-1">
                        <div className="w-full h-full rounded-full bg-slate-500 border-4 border-slate-600"></div>
                        <div 
                            className="absolute inset-2 rounded-full bg-slate-800 flex items-center justify-center" 
                            style={{ animationName: 'pump-rotation', animationTimingFunction: 'linear', animationIterationCount: 'infinite', animationDuration: `${pumpAnimationDuration.toFixed(2)}s`, animationPlayState: isRunning ? 'running' : 'paused' }}>
                            <div className="w-2 h-2 bg-slate-400 rounded-full absolute top-1"></div>
                            <div className="w-2 h-2 bg-slate-400 rounded-full absolute bottom-1"></div>
                            <div className="w-2 h-2 bg-slate-400 rounded-full absolute left-1"></div>
                        </div>
                    </div>
                    <div className="flex flex-col items-center space-y-1">
                        <div className="w-full h-4 rounded-full border-2 border-yellow-600 bg-yellow-400/50 relative overflow-hidden">
                             <div className={`absolute top-0 left-0 w-full h-full bg-[linear-gradient(45deg,rgba(255,255,255,0.2)_25%,transparent_25%,transparent_50%,rgba(255,255,255,0.2)_50%,rgba(255,255,255,0.2)_75%,transparent_75%,transparent)] bg-[length:50px_50px]`} style={{ animation: isRunning ? 'flow-animation-yellow 2s infinite linear' : 'none'}}></div>
                        </div>
                        <span className="text-xs text-slate-800 font-bold">PLASMA OUT</span>
                         <div className="text-center text-[10px] leading-tight text-slate-600 font-semibold">
                            <div>{(performance.plasma_purity * 100).toFixed(1)}% Pure</div>
                            <div>&nbsp;</div>
                        </div>
                    </div>
                </div>
            </div>
            <button className='w-16 h-16 rounded-full bg-red-600 border-4 border-red-800 shadow-lg text-white font-bold text-xs self-center flex items-center justify-center text-center hover:bg-red-500 active:bg-red-700'>EMERG. STOP</button>
        </div>
      </div>
    </Card>
  );
};