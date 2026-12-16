export const MATRIX_GLYPHS =
  '01アイウエオカキクケコサシスセソタチツテトナニヌネノTDLIB01<>/{}[]*+#';

export function createMatrixColumns(width: number, fontSize: number): number[] {
  const count = Math.max(1, Math.floor(width / fontSize));
  return Array.from({length: count}, (_, idx) => -((idx * 7) % 24));
}

export function pickMatrixGlyph(seed: number): string {
  const index = Math.abs(Math.floor(seed)) % MATRIX_GLYPHS.length;
  return MATRIX_GLYPHS[index] ?? '0';
}
