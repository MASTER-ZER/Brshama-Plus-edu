import { useEffect, useRef } from "react";

export default function StarBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    let width = 0, height = 0;

    type Star = { x: number; y: number; r: number; speed: number; opacity: number; twinkleSpeed: number; twinkleOffset: number };
    type Orb = { x: number; y: number; r: number; dx: number; dy: number; color: string; alpha: number };

    let stars: Star[] = [];
    let orbs: Orb[] = [];

    const resize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      initStars();
    };

    const initStars = () => {
      const count = Math.floor((width * height) / 3000);
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.4 + 0.3,
        speed: Math.random() * 0.15 + 0.02,
        opacity: Math.random() * 0.7 + 0.2,
        twinkleSpeed: Math.random() * 0.02 + 0.005,
        twinkleOffset: Math.random() * Math.PI * 2,
      }));

      orbs = [
        { x: width * 0.15, y: height * 0.2,  r: 220, dx: 0.12, dy: 0.08,  color: "124,58,237",  alpha: 0.13 },
        { x: width * 0.8,  y: height * 0.75, r: 200, dx: -0.1, dy: -0.06, color: "14,165,233",  alpha: 0.11 },
        { x: width * 0.5,  y: height * 0.5,  r: 160, dx: 0.07, dy: 0.1,   color: "245,158,11",  alpha: 0.07 },
        { x: width * 0.9,  y: height * 0.15, r: 140, dx: -0.09,dy: 0.12,  color: "168,85,247",  alpha: 0.09 },
      ];
    };

    let t = 0;
    const draw = () => {
      t += 1;
      ctx.clearRect(0, 0, width, height);

      // deep space bg
      const bg = ctx.createLinearGradient(0, 0, width * 0.5, height);
      bg.addColorStop(0, "#04061a");
      bg.addColorStop(0.5, "#060b22");
      bg.addColorStop(1, "#04061a");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // floating glowing orbs
      orbs.forEach(o => {
        o.x += o.dx;
        o.y += o.dy;
        if (o.x < -o.r) o.x = width + o.r;
        if (o.x > width + o.r) o.x = -o.r;
        if (o.y < -o.r) o.y = height + o.r;
        if (o.y > height + o.r) o.y = -o.r;

        const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
        g.addColorStop(0, `rgba(${o.color}, ${o.alpha})`);
        g.addColorStop(1, "transparent");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // stars with twinkle
      stars.forEach(s => {
        s.y += s.speed;
        if (s.y > height + 2) { s.y = -2; s.x = Math.random() * width; }

        const twinkle = Math.sin(t * s.twinkleSpeed + s.twinkleOffset) * 0.35 + 0.65;
        const alpha = s.opacity * twinkle;

        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${alpha})`;
        ctx.fill();

        // glow on bigger stars
        if (s.r > 1.2) {
          const glow = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 4);
          glow.addColorStop(0, `rgba(200,210,255,${alpha * 0.4})`);
          glow.addColorStop(1, "transparent");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * 4, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // subtle shooting star every ~6s
      if (t % 360 === 0) {
        spawnShootingStar();
      }

      animationId = requestAnimationFrame(draw);
    };

    type ShootingStar = { x: number; y: number; len: number; speed: number; life: number; maxLife: number };
    let shooting: ShootingStar | null = null;

    const spawnShootingStar = () => {
      shooting = {
        x: Math.random() * width * 0.6 + width * 0.1,
        y: Math.random() * height * 0.3,
        len: Math.random() * 120 + 80,
        speed: Math.random() * 8 + 10,
        life: 0,
        maxLife: 40,
      };
    };

    const origDraw = draw;
    const drawWithShooting = () => {
      origDraw();
      if (shooting) {
        shooting.x += shooting.speed;
        shooting.y += shooting.speed * 0.5;
        shooting.life++;
        const progress = shooting.life / shooting.maxLife;
        const alpha = progress < 0.5 ? progress * 2 : (1 - progress) * 2;
        ctx.save();
        ctx.strokeStyle = `rgba(255,255,240,${alpha * 0.9})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(shooting.x, shooting.y);
        ctx.lineTo(shooting.x - shooting.len * 0.7, shooting.y - shooting.len * 0.35);
        ctx.stroke();
        ctx.restore();
        if (shooting.life >= shooting.maxLife) shooting = null;
      }
    };

    cancelAnimationFrame(animationId);
    window.addEventListener("resize", resize);
    resize();

    const loop = () => {
      t++;
      ctx.clearRect(0, 0, width, height);

      const bg2 = ctx.createLinearGradient(0, 0, width * 0.5, height);
      bg2.addColorStop(0, "#04061a");
      bg2.addColorStop(0.5, "#060b22");
      bg2.addColorStop(1, "#04061a");
      ctx.fillStyle = bg2;
      ctx.fillRect(0, 0, width, height);

      orbs.forEach(o => {
        o.x += o.dx;
        o.y += o.dy;
        if (o.x < -o.r) o.x = width + o.r;
        if (o.x > width + o.r) o.x = -o.r;
        if (o.y < -o.r) o.y = height + o.r;
        if (o.y > height + o.r) o.y = -o.r;
        const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
        g.addColorStop(0, `rgba(${o.color}, ${o.alpha})`);
        g.addColorStop(1, "transparent");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx.fill();
      });

      stars.forEach(s => {
        s.y += s.speed;
        if (s.y > height + 2) { s.y = -2; s.x = Math.random() * width; }
        const twinkle = Math.sin(t * s.twinkleSpeed + s.twinkleOffset) * 0.35 + 0.65;
        const alpha = s.opacity * twinkle;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${alpha})`;
        ctx.fill();
        if (s.r > 1.2) {
          const glow = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 4);
          glow.addColorStop(0, `rgba(200,210,255,${alpha * 0.4})`);
          glow.addColorStop(1, "transparent");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * 4, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      if (t % 360 === 0) spawnShootingStar();

      if (shooting) {
        shooting.x += shooting.speed;
        shooting.y += shooting.speed * 0.5;
        shooting.life++;
        const progress = shooting.life / shooting.maxLife;
        const alpha = progress < 0.5 ? progress * 2 : (1 - progress) * 2;
        ctx.save();
        ctx.strokeStyle = `rgba(255,255,240,${alpha * 0.9})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(shooting.x, shooting.y);
        ctx.lineTo(shooting.x - shooting.len * 0.7, shooting.y - shooting.len * 0.35);
        ctx.stroke();
        ctx.restore();
        if (shooting.life >= shooting.maxLife) shooting = null;
      }

      animationId = requestAnimationFrame(loop);
    };

    loop();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        zIndex: 0,
        pointerEvents: "none",
      }}
    />
  );
}
