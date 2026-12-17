import { HeuristicBarkClassifier } from "./heuristicClassifier.ts";
import { OnnxBarkClassifier } from "./onnxBarkClassifier.ts";
import type { BarkClassifier } from "./types.ts";

export type ClassifierKind = "heuristic" | "onnx";

export function createClassifier(kind: ClassifierKind = "heuristic"): BarkClassifier {
  if (kind === "onnx") return new OnnxBarkClassifier();
  return new HeuristicBarkClassifier();
}
