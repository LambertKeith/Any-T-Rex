import type { EffectInstance } from './effects';
import type { AssetSlot, VisualTransform } from './types';

export interface RuntimeImageAsset {
  slot: AssetSlot;
  image: HTMLImageElement;
  transform: VisualTransform;
}

export interface RuntimeTheme {
  images: Partial<Record<AssetSlot, RuntimeImageAsset>>;
  effectImages: Record<string, HTMLImageElement>;
  effects: EffectInstance[];
}

export function drawFittedImage(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
  transform: VisualTransform,
): void {
  ctx.save();
  ctx.globalAlpha *= transform.opacity;
  const drawWidth = width * transform.scale;
  const drawHeight = height * transform.scale;
  const drawX = x + transform.offsetX + (width - drawWidth) / 2;
  const drawY = y + transform.offsetY + (height - drawHeight) / 2;
  ctx.drawImage(image, drawX, drawY, drawWidth, drawHeight);
  ctx.restore();
}
