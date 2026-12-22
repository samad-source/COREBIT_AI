export type IntroductionScene =
  | "opening"
  | "concrete"
  | "blueprint"
  | "inspection"
  | "reveal";

export interface CorebitIntroductionProps {
  /** Called when the user selects Enter COREBIT AI. */
  onEnter: () => void;
  /** Called when the user skips the introduction. */
  onSkip?: () => void;
  /** Optional brand name override. */
  brandName?: string;
}