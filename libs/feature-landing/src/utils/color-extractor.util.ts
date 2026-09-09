export interface DominantColors {
  base: string;
  gradient: string;
}

const FALLBACK_GRADIENT = 'linear-gradient(to bottom right, var(--p-primary-entidad-600), var(--p-primary-entidad-500))';

export function extractDominantColor(url: string): Promise<DominantColors | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'Anonymous';

    img.onload = () => resolve(extractColorsFromImage(img));
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function extractColorsFromImage(img: HTMLImageElement): DominantColors | null {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  canvas.width = 10;
  canvas.height = 10;
  ctx.drawImage(img, 0, 0, 10, 10);

  const data = ctx.getImageData(0, 0, 10, 10).data;
  const { r, g, b } = calculateAverageColor(data);

  if (r === 0 && g === 0 && b === 0) return null;

  const base = `rgb(${r}, ${g}, ${b})`;
  const darker = `rgb(${Math.max(0, r - 30)}, ${Math.max(0, g - 30)}, ${Math.max(0, b - 30)})`;

  return {
    base,
    gradient: `linear-gradient(to bottom right, ${base}, ${darker})`
  };
}

function calculateAverageColor(data: Uint8ClampedArray): { r: number; g: number; b: number } {
  let r = 0, g = 0, b = 0, count = 0;

  for (let i = 0; i < data.length; i += 4) {
    if (data[i] < 245 || data[i + 1] < 245 || data[i + 2] < 245) {
      r += data[i];
      g += data[i + 1];
      b += data[i + 2];
      count++;
    }
  }

  if (count === 0) return { r: 0, g: 0, b: 0 };

  return {
    r: Math.floor(r / count),
    g: Math.floor(g / count),
    b: Math.floor(b / count)
  };
}
