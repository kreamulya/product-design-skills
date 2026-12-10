// Templates: the 12 product moments, each built only from the Foundations principles and tokens.
// Same page shell as Foundations; mood and speed come from the top bar.

import type { TileDef } from "./Foundations";
import { AiThinkingDemo, MoneySentDemo, NumberTickerDemo, SkeletonToContentDemo } from "./templates/moments-a";
import { BottomSheetDemo, OnboardingStepsDemo, OptimisticListDemo, ToastWithUndoDemo } from "./templates/moments-b";
import { EmptyStateDemo, ErrorRecoverDemo, TabIndicatorDemo } from "./templates/moments-c";

/** The Templates tiles, in order. The showcase side nav lists these titles. */
export const TEMPLATE_TILES: TileDef[] = [
  { title: "AI thinking", render: () => <AiThinkingDemo /> },
  { title: "Skeleton to content", render: () => <SkeletonToContentDemo /> },
  { title: "Money sent", render: () => <MoneySentDemo /> },
  { title: "Number ticker", render: () => <NumberTickerDemo /> },
  { title: "Onboarding steps", render: () => <OnboardingStepsDemo /> },
  { title: "Bottom sheet", render: () => <BottomSheetDemo /> },
  { title: "Toast with undo", render: () => <ToastWithUndoDemo /> },
  { title: "Instant save", render: () => <OptimisticListDemo /> },
  { title: "Tab bar", render: () => <TabIndicatorDemo /> },
  { title: "Error and recover", render: () => <ErrorRecoverDemo /> },
  { title: "Empty state", render: () => <EmptyStateDemo /> },
];

