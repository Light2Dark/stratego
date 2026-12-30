import midnight from "./scenes/midnight-atlas.webp";
import landscape from "./scenes/living-landscape.webp";
import warRoom from "./scenes/modern-war-room.webp";

export const scenes = [
  { id: "midnight", name: "Midnight Atlas", image: midnight },
  { id: "landscape", name: "Living Landscape", image: landscape },
  { id: "war-room", name: "Modern War Room", image: warRoom },
] as const;

export type Scene = (typeof scenes)[number];

const storageKey = "stratego.scene";

export function preferredScene(): Scene {
  try {
    const id = localStorage.getItem(storageKey);
    return scenes.find((scene) => scene.id === id) ?? scenes[0];
  } catch {
    return scenes[0];
  }
}

export function rememberScene(scene: Scene) {
  try {
    localStorage.setItem(storageKey, scene.id);
  } catch {
    // The selection still applies for this session when storage is blocked.
  }
}
