import React, { useEffect, useRef, useState } from 'react';

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  maxTiltDeg?: number;
}

export function TiltCard({
  children,
  className = '',
  maxTiltDeg = 4.5,
}: TiltCardProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [canTilt, setCanTilt] = useState(false);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, glowX: 50, glowY: 50, active: false });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const updateCapability = () => {
      setCanTilt(finePointer.matches && !reducedMotion.matches);
    };

    updateCapability();
    finePointer.addEventListener('change', updateCapability);
    reducedMotion.addEventListener('change', updateCapability);
    return () => {
      finePointer.removeEventListener('change', updateCapability);
      reducedMotion.removeEventListener('change', updateCapability);
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canTilt || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotateY = (px - 0.5) * 2 * maxTiltDeg;
    const rotateX = (0.5 - py) * 2 * maxTiltDeg;
    setTilt({
      rotateX,
      rotateY,
      glowX: px * 100,
      glowY: py * 100,
      active: true,
    });
  };

  const handlePointerLeave = () => {
    if (!canTilt) return;
    setTilt((prev) => ({
      ...prev,
      rotateX: 0,
      rotateY: 0,
      active: false,
    }));
  };

  return (
    <div className="perspective-scene">
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={
          canTilt
            ? {
                transform: `rotateX(${tilt.rotateX.toFixed(2)}deg) rotateY(${tilt.rotateY.toFixed(
                  2,
                )}deg) translateZ(0)`,
                transition: tilt.active
                  ? 'transform 120ms cubic-bezier(0.16, 1, 0.3, 1)'
                  : 'transform 380ms cubic-bezier(0.16, 1, 0.3, 1)',
              }
            : undefined
        }
        className={`relative preserve-3d ${className}`}
      >
        {canTilt && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[inherit] z-10 transition-opacity duration-200"
            style={{
              opacity: tilt.active ? 1 : 0,
              background: `radial-gradient(440px circle at ${tilt.glowX}% ${tilt.glowY}%, rgba(59, 130, 246, 0.2), rgba(239, 68, 68, 0.1) 46%, transparent 74%)`,
            }}
          />
        )}
        {children}
      </div>
    </div>
  );
}
