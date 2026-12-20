import "server-only";
import bcrypt from "bcryptjs";

const COST = 12; // ~250 ms on a laptop: slow for attackers, fine for one login

export const hashPassword = (plain: string) => bcrypt.hash(plain, COST);
export const verifyPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);

/** A real hash to compare against when the email is unknown, so timing doesn't reveal which emails exist. */
export const DUMMY_HASH = "$2b$12$WdbsPLv7PZk1F9WSNdo/Y.zCljmD3qv2Q0NCFXqUR6FWrXNsPF0d2";
