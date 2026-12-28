import { useEffect, useId, useState } from "react";

import type { GlassProps } from "./Glass";

import { GlassLook } from "./GlassLook";

export const useGlassState = ({ look, ...rest }: GlassProps) => {
  const id = `glass-${useId().replaceAll(`:`, ``)}`;
  const [relief, setRelief] = useState(1);

  useEffect(() => {
    setRelief(window.devicePixelRatio * window.devicePixelRatio);
  }, []);

  const { blur, roughness, tint } = GlassLook[look];

  return { ...rest, blur, grain: roughness, id, relief, tint };
};
