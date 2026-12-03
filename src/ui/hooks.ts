import { useSyncExternalStore } from "react";
import { game } from "../game/store";

export const useGame = () => useSyncExternalStore(game.subscribe, game.getSnapshot);
