import React, { useRef, useEffect, useState } from 'react';
import './App.css';

// Main App Component
function App() {
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [selectedPlanet, setSelectedPlanet] = useState(null);
  const [showControls, setShowControls] = useState(true);
  const canvasRef = useRef(null);
  const animationRef = useRef(null);
  const timeRef = useRef(0);

  // Enhanced planet data with real eccentricities for elliptical orbits
  const planets = [
    { name: 'Mercury', radius: 3, semiMajorAxis: 80, eccentricity: 0.2056, period: 88, color: '#8c7853', moons: 0, diameter: '4,879 km', facts: 'Closest to the Sun, extreme temperatures. Eccentricity: 0.21' },
    { name: 'Venus', radius: 5, semiMajorAxis: 120, eccentricity: 0.0068, period: 225, color: '#ffc649', moons: 0, diameter: '12,104 km', facts: 'Hottest planet, thick atmosphere. Eccentricity: 0.01' },
    { name: 'Earth', radius: 6, semiMajorAxis: 160, eccentricity: 0.0167, period: 365, color: '#6b93d6', moons: 1, diameter: '12,756 km', facts: 'Only known planet with life. Eccentricity: 0.02' },
    { name: 'Mars', radius: 4, semiMajorAxis: 200, eccentricity: 0.0934, period: 687, color: '#c1440e', moons: 2, diameter: '6,792 km', facts: 'Red planet with polar ice caps. Eccentricity: 0.09' },
    { name: 'Jupiter', radius: 20, semiMajorAxis: 300, eccentricity: 0.0489, period: 4333, color: '#d8ca9d', moons: 95, diameter: '142,984 km', facts: 'Largest planet, Great Red Spot. Eccentricity: 0.05' },
    { name: 'Saturn', radius: 18, semiMajorAxis: 400, eccentricity: 0.0557, period: 10759, color: '#fad5a5', moons: 146, diameter: '120,536 km', facts: 'Famous for its rings. Eccentricity: 0.06' },
    { name: 'Uranus', radius: 12, semiMajorAxis: 500, eccentricity: 0.0472, period: 30687, color: '#4fd0e7', moons: 27, diameter: '51,118 km', facts: 'Rotates on its side. Eccentricity: 0.05' },
    { name: 'Neptune', radius: 11, semiMajorAxis: 600, eccentricity: 0.0086, period: 60190, color: '#4b70dd', moons: 16, diameter: '49,528 km', facts: 'Strongest winds in the solar system. Eccentricity: 0.01' }
  ];
  const sun = { radius: 15, color: '#ffdd44' };

  // Asteroid belt for realism (between Mars and Jupiter)
  const asteroids = Array.from({ length: 50 }, () => ({
    x: Math.random() * 100 + 220, // Between 220-320 (scaled)
    y: Math.random() * 100 + 220,
    size: Math.random() * 1 + 0.5
  }));

  // Denser starfield for immersion
  const stars = Array.from({ length: 300 }, () => ({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    size: Math.random() * 2 + 1
  }));

  // Resize canvas to full viewport (prevents clipping)
  useEffect(() => {
    const resizeCanvas = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, []);

  // Enhanced animation with elliptical orbits
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(zoom, zoom);

      // Draw starfield
      stars.forEach(star => {
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
      });

      // Draw Sun with glow
      ctx.shadowBlur = 20;
      ctx.shadowColor = sun.color;
      ctx.beginPath();
      ctx.arc(centerX, centerY, sun.radius, 0, Math.PI * 2);
      ctx.fillStyle = sun.color;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Draw asteroid belt
      asteroids.forEach(asteroid => {
        ctx.beginPath();
        ctx.arc(centerX + asteroid.x - 270, centerY + asteroid.y - 270, asteroid.size, 0, Math.PI * 2);
        ctx.fillStyle = '#666';
        ctx.fill();
      });

      // Draw planets with elliptical orbits
      planets.forEach(planet => {
        const meanAnomaly = (timeRef.current / planet.period) * Math.PI * 2;
        const eccentricAnomaly = solveKepler(meanAnomaly, planet.eccentricity);
        const trueAnomaly = 2 * Math.atan(Math.sqrt((1 + planet.eccentricity) / (1 - planet.eccentricity)) * Math.tan(eccentricAnomaly / 2));
        const distance = planet.semiMajorAxis * (1 - planet.eccentricity * Math.cos(eccentricAnomaly));
        const x = centerX + distance * Math.cos(trueAnomaly);
        const y = centerY + distance * Math.sin(trueAnomaly);

        // Planet with glow
        ctx.shadowBlur = 10;
        ctx.shadowColor = planet.color;
        ctx.beginPath();
        ctx.arc(x, y, planet.radius, 0, Math.PI * 2);
        ctx.fillStyle = planet.color;
        ctx.fill();
        ctx.shadowBlur = 0;

        // Orbit ellipse (subtle)
        ctx.beginPath();
        ctx.ellipse(centerX, centerY, planet.semiMajorAxis, planet.semiMajorAxis * Math.sqrt(1 - planet.eccentricity ** 2), 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.1)';
        ctx.stroke();
      });
      ctx.restore();
    };

    const animate = () => {
      if (isPlaying) {
        timeRef.current += speed;
      }
      draw();
      animationRef.current = requestAnimationFrame(animate);
    };
    animate();

    return () => cancelAnimationFrame(animationRef.current);
  }, [isPlaying, speed, zoom, offsetX, offsetY, stars, planets, sun, asteroids]);

  // Kepler solver for elliptical orbits
  const solveKepler = (M, e) => {
    let E = M;
    for (let i = 0; i < 10; i++) {
      E = M + e * Math.sin(E);
    }
    return E;
  };

  // Event handlers (same as before)
  const handlePlayPause = () => setIsPlaying(!isPlaying);
  const handleSpeedChange = (e) => setSpeed(parseFloat(e.target.value));
  const handleZoomIn = () => setZoom(zoom * 1.2);
  const handleZoomOut = () => setZoom(zoom / 1.2);
  const handleResetView = () => {
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
  };
  const handleCanvasClick = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = (e.clientX - rect.left - offsetX) / zoom;
    const clickY = (e.clientY - rect.top - offsetY) / zoom;
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    planets.forEach(planet => {
      const meanAnomaly = (timeRef.current / planet.period) * Math.PI * 2;
      const eccentricAnomaly = solveKepler(meanAnomaly, planet.eccentricity);
      const trueAnomaly = 2 * Math.atan(Math.sqrt((1 + planet.eccentricity) / (1 - planet.eccentricity)) * Math.tan(eccentricAnomaly / 2));
      const distance = planet.semiMajorAxis * (1 - planet.eccentricity * Math.cos(eccentricAnomaly));
      const x = centerX + distance * Math.cos(trueAnomaly);
      const y = centerY + distance * Math.sin(trueAnomaly);
      if (Math.sqrt((clickX - x) ** 2 + (clickY - y) ** 2) < planet.radius) {
        setSelectedPlanet(planet);
      }
    });
  };

  // Pan handling
  useEffect(() => {
    let isDragging = false;
    let lastX, lastY;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleMouseDown = (e) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const handleMouseMove = (e) => {
      if (isDragging) {
        setOffsetX(prev => prev + e.clientX - lastX);
        setOffsetY(prev => prev + e.clientY - lastY);
        lastX = e.clientX;
        lastY = e.clientY;
      }
    };
    const handleMouseUp = () => (isDragging = false);

    canvas.addEventListener('mousedown', handleMouseDown);
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mouseup', handleMouseUp);

    return () => {
      canvas.removeEventListener('mousedown', handleMouseDown);
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('mouseup', handleMouseUp);
    };
  }, [offsetX, offsetY]);

  return (
    <div className="app">
      <button id="menu-toggle" onClick={() => setShowControls(!showControls)}>☰ Menu</button>
      <Controls
        show={showControls}
        isPlaying={isPlaying}
        speed={speed}
        onPlayPause={handlePlayPause}
        onSpeedChange={handleSpeedChange}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onResetView={handleResetView}
      />
      <Canvas ref={canvasRef} onClick={handleCanvasClick} />
      <InfoPanel planet={selectedPlanet} />
    </div>
  );
}

// Controls Component
function Controls({ show, isPlaying, speed, onPlayPause, onSpeedChange, onZoomIn, onZoomOut, onResetView }) {
  return (
    <div id="controls" className={show ? 'show' : ''}>
      <h2>Solar System Simulator</h2>
      <div className="control-group">
        <button onClick={onPlayPause}>{isPlaying ? 'Pause' : 'Play'}</button>
      </div>
      <div className="control-group">
        <label>Time Speed: <span>{speed}x</span></label>
        <input type="range" min="0.1" max="10" step="0.1" value={speed} onChange={onSpeedChange} />
      </div>
      <div className="control-group">
        <button onClick={onZoomIn}>Zoom In</button>
        <button onClick={onZoomOut}>Zoom Out</button>
      </div>
      <div className="control-group">
        <button onClick={onResetView}>Reset View</button>
      </div>
    </div>
  );
}

// Canvas Component
const Canvas = React.forwardRef((props, ref) => (
  <div id="canvas-container">
    <canvas ref={ref} {...props} />
  </div>
));

// InfoPanel Component
function InfoPanel({ planet }) {
  return (
    <div id="info-panel" className={planet ? 'show' : ''}>
      <h3>{planet ? planet.name : 'Select a Planet'}</h3>
      <p>
        {planet ? (
          <>
            Diameter: {planet.diameter}<br />
            Distance from Sun: ~{planet.semiMajorAxis * 10} million km (scaled)<br />
            Moons: {planet.moons}<br />
            Fun Fact: {planet.facts}
          </>
        ) : 'Click on a planet to view details.'}
      </p>
    </div>
  );
}

export default App;