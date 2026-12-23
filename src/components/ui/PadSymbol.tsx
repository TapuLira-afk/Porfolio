const SYMBOLS = {
  x: ["X.....X", ".X...X.", "..X.X..", "...X...", "..X.X..", ".X...X.", "X.....X"],
  triangle: ["...X...", "..X.X..", "..X.X..", ".X...X.", ".X...X.", "X.....X", "XXXXXXX"],
  square: ["XXXXXXX", "X.....X", "X.....X", "X.....X", "X.....X", "X.....X", "XXXXXXX"],
} as const;

export type PadSymbolKind = keyof typeof SYMBOLS;

export default function PadSymbol({ kind }: { kind: PadSymbolKind }) {
  const MAP = SYMBOLS[kind];
  return (
    <svg className="pad-symbol" viewBox="0 0 7 7" aria-hidden="true" shapeRendering="crispEdges">
      {MAP.flatMap((row, y) =>
        row
          .split("")
          .map((c, x) =>
            c === "." ? null : (
              <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="currentColor" />
            ),
          ),
      )}
    </svg>
  );
}
