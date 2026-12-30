import { Moon, Sun, Sunset } from "lucide-react";
import { useState } from "react";

const scenes = [
  { Icon: Sun, id: `day` },
  { Icon: Sunset, id: `dusk` },
  { Icon: Moon, id: `night` },
] as const;

export const useConceptState = () => {
  const [scene, setScene] = useState<(typeof scenes)[number][`id`]>(`day`);

  return { scene, scenes, setScene };
};
