import { useSyncExternalStore } from "react";
import { installState, subscribeInstall } from "../game/install";
import { game } from "../game/store";

export const useGame = () => useSyncExternalStore(game.subscribe, game.getSnapshot);
export const useInstall = () => useSyncExternalStore(subscribeInstall, installState);
