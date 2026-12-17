import type { AcousticFeatures } from "../audio/features.ts";
import type { DogCalibration } from "./feedback.ts";
import type { BarkClassifier, BarkMood, ClassificationResult } from "./types.ts";

/**
 * v2 swap. Not wired to a runtime in v1 — there is no model file and no
 * onnxruntime-web dependency. When a model is trained, implement `classify`
 * and return the same `ClassificationResult` the heuristic returns.
 *
 * Train on public sets, then map their labels onto the five UI moods:
 *
 * Barkopedia Dog Act/Env (`ArlingtonCL2/Barkopedia_Dog_Act_Env`)
 * - alerting to sounds, near door, near window → alert
 * - playing with human / other animals / toy → playful
 * - seeking attention, begging for food → attention
 *
 * Barkopedia emotion (`BarkopediaDogEmotionClassification_Data`)
 * - high arousal + negative valence → anxious
 * - low arousal + negative valence, or a long tonal clip → lonely
 * - high arousal + positive valence → playful
 *
 * DogEmotionSound (Kaggle) uses the same adapter table: the dataset label
 * goes in, a `BarkMood` comes out, and the screen does not change.
 *
 * Per-dog "Spot on" weights stay in `DogCalibration` and are passed in here,
 * so a model can blend its softmax with the learned centroids the same way
 * the heuristic does.
 */
export class OnnxBarkClassifier implements BarkClassifier {
  classify(_features: AcousticFeatures, _calibration: DogCalibration): ClassificationResult {
    const mood: BarkMood = "alert";
    void mood;
    throw new Error(
      "OnnxBarkClassifier is the v2 seam. Call createClassifier('heuristic') until a model is bundled.",
    );
  }
}
