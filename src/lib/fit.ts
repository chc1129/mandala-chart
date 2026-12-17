/** 元の大きさに対して、どこまで文字を縮めてよいか */
export const MIN_SCALE = 0.55
/** これより小さい文字にはしない（読めなくなるため） */
export const MIN_FONT_PX = 7

/**
 * fits(px) が true になる一番大きいフォントサイズを base から少しずつ小さくして探す。
 * 下限まで縮めても収まらなければ overflow: true（下限のサイズを返す）。
 */
export function fitFontSize(base: number, fits: (px: number) => boolean): { size: number; overflow: boolean } {
  const min = Math.min(base, Math.max(MIN_FONT_PX, base * MIN_SCALE))
  for (let size = base; size > min; size = Math.round(size * 0.9 * 10) / 10) {
    if (fits(size)) return { size, overflow: false }
  }
  return { size: min, overflow: !fits(min) }
}
