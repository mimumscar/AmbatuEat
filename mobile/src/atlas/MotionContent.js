import React from "react";
import Animated, {
  Easing,
  FadeIn,
  ReduceMotion,
  useReducedMotion,
} from "react-native-reanimated";

const reveal = FadeIn.duration(140)
  .easing(Easing.out(Easing.cubic))
  .reduceMotion(ReduceMotion.System);

export function MotionContent({ children }) {
  const reduced = useReducedMotion();
  return (
    <Animated.View entering={reduced ? undefined : reveal} style={{ gap: 12 }}>
      {children}
    </Animated.View>
  );
}
