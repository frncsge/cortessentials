export type BlockColorSwatch = {
  dot: string;
  pill: string;
  text: string;
};

export const BLOCK_COLOR_SWATCHES: readonly BlockColorSwatch[] = [
  {
    dot: "bg-block-amber",
    pill: "bg-block-amber",
    text: "text-light",
  },
  {
    dot: "bg-block-sky",
    pill: "bg-block-sky",
    text: "text-light",
  },
  {
    dot: "bg-block-violet",
    pill: "bg-block-violet",
    text: "text-light",
  },
  {
    dot: "bg-block-emerald",
    pill: "bg-block-emerald",
    text: "text-light",
  },
  {
    dot: "bg-block-orange",
    pill: "bg-block-orange",
    text: "text-light",
  },
] as const;

export function getBlockColorSwatch(index: number): BlockColorSwatch {
  return BLOCK_COLOR_SWATCHES[index % BLOCK_COLOR_SWATCHES.length];
}
