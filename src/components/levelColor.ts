/** 進み具合の段階ごとの色（CSS 変数。ダークモードでは明るめになる） */
export const levelColor = (step: number) => `var(--p${step})`
