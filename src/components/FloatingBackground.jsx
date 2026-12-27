import React, { useEffect, useState } from 'react';

const PARTICLES = [
  { id: 1, symbol: '🌸', left: '6%',  duration: '22s', delay: '0s',  size: '1.1rem', opacity: 0.35 },
  { id: 2, symbol: '💖', left: '24%', duration: '26s', delay: '5s',  size: '0.9rem', opacity: 0.3 },
  { id: 3, symbol: '✨', left: '46%', duration: '20s', delay: '2s',  size: '0.85rem', opacity: 0.4 },
  { id: 4, symbol: '🌸', left: '74%', duration: '24s', delay: '7s',  size: '1.2rem', opacity: 0.3 },
  { id: 5, symbol: '💕', left: '91%', duration: '25s', delay: '3s',  size: '0.95rem', opacity: 0.35 },
];

// Clean crisp pixel-art cloud SVG
function PixelCloud({ className = '' }) {
  return (
    <svg
      viewBox="0 0 64 32"
      className={className}
      fill="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="16" y="4" width="20" height="4" fill="#FFFFFF" opacity="0.85" />
      <rect x="12" y="8" width="32" height="4" fill="#FFFFFF" opacity="0.85" />
      <rect x="8"  y="12" width="44" height="4" fill="#FFFFFF" opacity="0.9" />
      <rect x="4"  y="16" width="56" height="8" fill="#FFFFFF" opacity="0.95" />
      <rect x="8"  y="24" width="48" height="4" fill="#FFE3EC" opacity="0.8" />
    </svg>
  );
}

// Clean crisp pixel-art star SVG
function PixelStar({ className = '' }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={className}
      fill="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="7" y="1" width="2" height="14" fill="#FFB3C6" />
      <rect x="1" y="7" width="14" height="2" fill="#FFB3C6" />
      <rect x="5" y="5" width="6"  height="6"  fill="#FFD1DC" />
      <rect x="7" y="7" width="2"  height="2"  fill="#FFFFFF" />
    </svg>
  );
}

export default function FloatingBackground() {
  const [clickHearts, setClickHearts] = useState([]);

  useEffect(() => {
    const handleTap = (e) => {
      const x = e.clientX || (e.touches && e.touches[0] ? e.touches[0].clientX : null);
      const y = e.clientY || (e.touches && e.touches[0] ? e.touches[0].clientY : null);
      if (x === null || y === null) return;

      const id = Date.now() + Math.random();
      const symbols = ['💖', '🌸', '✨', '💕'];
      const symbol = symbols[Math.floor(Math.random() * symbols.length)];

      setClickHearts((prev) => [...prev.slice(-10), { id, x, y, symbol }]);

      setTimeout(() => {
        setClickHearts((prev) => prev.filter((h) => h.id !== id));
      }, 1300);
    };

    window.addEventListener('click', handleTap);
    return () => window.removeEventListener('click', handleTap);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
      {/* ── Subtle Pixel Clouds (Desktop Airy Ambience) ── */}
      <PixelCloud className="absolute top-16 left-[5%] w-28 sm:w-40 opacity-75 floating-element" />
      <PixelCloud className="hidden md:block absolute top-28 right-[7%] w-36 opacity-70 floating-element" />
      <PixelCloud className="hidden lg:block absolute bottom-24 left-[8%] w-32 opacity-65" />

      {/* ── Subtle Pixel Stars ── */}
      <PixelStar className="absolute top-24 left-[22%] w-4 h-4 opacity-70 animate-pulse" />
      <PixelStar className="absolute top-44 right-[18%] w-5 h-5 opacity-60 animate-pulse" />
      <PixelStar className="hidden sm:block absolute bottom-40 right-[12%] w-4 h-4 opacity-65 animate-pulse" />
      <PixelStar className="hidden md:block absolute top-[55%] left-[12%] w-5 h-5 opacity-55 animate-pulse" />

      {/* ── Ambient drifting petals ── */}
      {PARTICLES.map((p) => (
        <span
          key={p.id}
          className="absolute bottom-[-40px] select-none"
          style={{
            left: p.left,
            fontSize: p.size,
            opacity: p.opacity,
            animation: `ambientFloat ${p.duration} linear infinite`,
            animationDelay: p.delay,
          }}
        >
          {p.symbol}
        </span>
      ))}

      {/* ── Tap Burst Hearts ── */}
      {clickHearts.map((h) => (
        <span
          key={h.id}
          className="fixed select-none float-heart"
          style={{
            left: `${h.x - 12}px`,
            top: `${h.y - 15}px`,
          }}
        >
          {h.symbol}
        </span>
      ))}
    </div>
  );
}
