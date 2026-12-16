import {useEffect, useRef, useState} from 'react';
import {CHATLD_MATRIX_IMAGE_URL} from '../data/mediaAssets.ts';
import {
  DEFAULT_NEON_BG_THEME,
  type NeonBackgroundThemeId,
} from '../utils/backgroundThemes.ts';
import {createMatrixColumns, pickMatrixGlyph} from '../utils/matrixRainLogic.ts';
import {StarSparkle} from './BrandLogos.tsx';

const STAR_SPARKLE_POINTS = [
  {top: '9%', left: '14%', size: 14, color: '#67E8F9', delay: '0s'},
  {top: '16%', left: '78%', size: 16, color: '#39FF14', delay: '0.6s'},
  {top: '28%', left: '42%', size: 12, color: '#FDE047', delay: '1.1s'},
  {top: '39%', left: '88%', size: 14, color: '#00E5FF', delay: '1.7s'},
  {top: '52%', left: '22%', size: 15, color: '#39FF14', delay: '0.9s'},
  {top: '64%', left: '65%', size: 13, color: '#FDE047', delay: '1.4s'},
  {top: '76%', left: '34%', size: 16, color: '#00E5FF', delay: '0.3s'},
  {top: '84%', left: '82%', size: 14, color: '#FF8A00', delay: '1.9s'},
  {top: '90%', left: '12%', size: 12, color: '#67E8F9', delay: '0.8s'},
];

interface MatrixBackgroundProps {
  theme?: NeonBackgroundThemeId;
}

export function MatrixBackground({
  theme = DEFAULT_NEON_BG_THEME,
}: MatrixBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [matrixImageFailed, setMatrixImageFailed] = useState(false);

  // Canvas animation for Matrix Neon Core and Galaxy/Ocean starfield
  useEffect(() => {
    if (theme !== 'matrix' && theme !== 'galaxy-ocean') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;

    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (theme === 'matrix') {
      const fontSize = 15;
      let drops = createMatrixColumns(width, fontSize);
      let frameTick = 0;

      const resize = () => {
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = width;
        canvas.height = height;
        drops = createMatrixColumns(width, fontSize);
      };
      resize();

      const renderStep = () => {
        frameTick += 1;
        ctx.fillStyle = 'rgba(4, 10, 18, 0.14)';
        ctx.fillRect(0, 0, width, height);
        ctx.font = `600 ${fontSize}px "JetBrains Mono", monospace`;

        for (let i = 0; i < drops.length; i++) {
          const y = drops[i] * fontSize;
          if (y >= 0 && y < height + fontSize) {
            const glyph = pickMatrixGlyph(frameTick + i * 13 + drops[i]);
            const isHighlight = (i + frameTick) % 19 === 0;
            ctx.fillStyle = isHighlight
              ? 'rgba(0, 229, 255, 0.84)'
              : 'rgba(57, 255, 20, 0.6)';
            ctx.fillText(glyph, i * fontSize, y);
          }

          if (y > height && Math.random() > 0.965) {
            drops[i] = 0;
          } else {
            drops[i] += 1;
          }
        }
      };

      for (let k = 0; k < 28; k++) {
        renderStep();
      }

      let intervalId: number | null = null;
      if (!prefersReducedMotion) {
        intervalId = window.setInterval(renderStep, 65);
      }

      window.addEventListener('resize', resize);
      return () => {
        window.removeEventListener('resize', resize);
        if (intervalId !== null) window.clearInterval(intervalId);
      };
    }

    // Galaxy / Ocean lightweight drifting star & bioluminescent particle field
    interface OceanParticle {
      x: number;
      y: number;
      r: number;
      vx: number;
      vy: number;
      color: string;
      phase: number;
    }

    const palette = ['#00E5FF', '#34D399', '#67E8F9', '#38BDF8', '#A78BFA'];
    let particles: OceanParticle[] = [];

    const initParticles = () => {
      const count = Math.min(95, Math.max(40, Math.floor((width * height) / 18000)));
      particles = Array.from({length: count}, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.9 + (i % 3) * 0.75,
        vx: (0.12 + (i % 5) * 0.06) * (i % 2 === 0 ? 1 : -0.6),
        vy: -0.14 - (i % 4) * 0.05,
        color: palette[i % palette.length],
        phase: i * 0.7,
      }));
    };

    const resizeOcean = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
      initParticles();
    };
    resizeOcean();

    let tick = 0;
    const renderOcean = () => {
      tick += 0.04;
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -6) p.y = height + 6;
        if (p.x < -6) p.x = width + 6;
        if (p.x > width + 6) p.x = -6;

        const alpha = 0.35 + 0.5 * (0.5 + 0.5 * Math.sin(tick + p.phase));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    renderOcean();
    let oceanTimer: number | null = null;
    if (!prefersReducedMotion) {
      oceanTimer = window.setInterval(renderOcean, 55);
    }

    window.addEventListener('resize', resizeOcean);
    return () => {
      window.removeEventListener('resize', resizeOcean);
      if (oceanTimer !== null) window.clearInterval(oceanTimer);
    };
  }, [theme]);

  return (
    <div
      data-testid="matrix-background"
      data-theme={theme}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#040911]"
    >
      {theme === 'matrix' && (
        <>
          {!matrixImageFailed && (
            <img
              src={CHATLD_MATRIX_IMAGE_URL}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setMatrixImageFailed(true)}
              className="w-full h-full object-cover object-center opacity-55"
            />
          )}
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full opacity-75"
          />
        </>
      )}

      {theme === 'aurora' && (
        <div className="absolute inset-0 overflow-hidden bg-gradient-to-b from-[#030B14] via-[#041824] to-[#06091A]">
          <div
            className="neon-aurora-wave-a absolute -top-1/4 -left-1/4 w-[140%] h-[75%] rounded-[100%] blur-3xl"
            style={{
              background:
                'radial-gradient(ellipse at 35% 45%, rgba(57, 255, 20, 0.34) 0%, rgba(0, 229, 255, 0.28) 42%, transparent 72%)',
            }}
          />
          <div
            className="neon-aurora-wave-b absolute top-1/4 -right-1/4 w-[135%] h-[75%] rounded-[100%] blur-3xl"
            style={{
              background:
                'radial-gradient(ellipse at 65% 55%, rgba(0, 229, 255, 0.34) 0%, rgba(168, 85, 247, 0.26) 45%, transparent 74%)',
            }}
          />
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(rgba(103, 232, 249, 0.35) 1px, transparent 1px)',
              backgroundSize: '32px 32px',
            }}
          />
        </div>
      )}

      {theme === 'synthwave' && (
        <div className="absolute inset-0 overflow-hidden bg-gradient-to-b from-[#0C041A] via-[#1C0A38] to-[#050B18]">
          {/* Glowing Neon Horizon Sun */}
          <div
            className="absolute left-1/2 top-[34%] -translate-x-1/2 -translate-y-1/2 w-56 h-56 sm:w-72 sm:h-72 rounded-full opacity-75 blur-[1px]"
            style={{
              background:
                'linear-gradient(180deg, #FDE047 0%, #FF7A00 45%, #FF2A85 100%)',
              boxShadow:
                '0 0 60px rgba(255, 42, 133, 0.45), 0 0 110px rgba(0, 229, 255, 0.28)',
              maskImage:
                'repeating-linear-gradient(180deg, #000 0px, #000 14px, transparent 14px, transparent 18px)',
              WebkitMaskImage:
                'repeating-linear-gradient(180deg, #000 0px, #000 14px, transparent 14px, transparent 18px)',
            }}
          />
          {/* Horizon Neon Glow Line */}
          <div className="absolute left-0 right-0 top-[48%] h-[2px] bg-gradient-to-r from-transparent via-[#00E5FF] to-transparent shadow-[0_0_24px_#00E5FF]" />
          {/* Perspective Scrolling Neon Grid */}
          <div className="absolute left-[-25%] right-[-25%] top-[48%] bottom-[-25%] overflow-hidden">
            <div className="neon-synthwave-grid w-full h-[180%] origin-top" />
          </div>
        </div>
      )}

      {theme === 'galaxy-ocean' && (
        <div className="absolute inset-0 overflow-hidden bg-gradient-to-b from-[#020816] via-[#041833] to-[#031F24]">
          <div
            className="neon-ocean-current absolute -top-20 left-0 right-0 h-[70%] blur-3xl"
            style={{
              background:
                'radial-gradient(ellipse at 25% 35%, rgba(56, 189, 248, 0.28) 0%, transparent 60%), radial-gradient(ellipse at 75% 65%, rgba(52, 211, 153, 0.26) 0%, transparent 62%)',
            }}
          />
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full opacity-90"
          />
        </div>
      )}

      {/* Twinkling Neon Star Sparkles */}
      {STAR_SPARKLE_POINTS.map((pt, idx) => (
        <span
          key={idx}
          style={{
            top: pt.top,
            left: pt.left,
            animationDelay: pt.delay,
          }}
          className="absolute star-sparkle drop-shadow-[0_0_8px_rgba(0,229,255,0.75)]"
        >
          <StarSparkle size={pt.size} color={pt.color} />
        </span>
      ))}
      <div className="absolute inset-0 bg-gradient-to-b from-[#040911]/45 via-[#040911]/30 to-[#040911]/70" />
    </div>
  );
}
