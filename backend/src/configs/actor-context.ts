import { AsyncLocalStorage } from "async_hooks";
import type { IUser } from "../models/user.model";

export interface ActorContext {
  actor?: IUser;
  /** The "why" typed for this change, if the screen asked for one. */
  reason?: string | null;
}

/** Who is behind the current request, for code with no request at hand (model hooks). */
export const actorContext = new AsyncLocalStorage<ActorContext>();
