/**
 * Names the private standard Button fill variable. The theme stylesheet writes it in every mode rule
 * and the shared button recipe reads it. It is not a design role, so it stays out of the public
 * `vars` contract.
 *
 * Keep this module free of imports, so the button recipe can use it without pulling in theme
 * generation.
 */

/** The private custom property holding a standard Button's fill, set by every theme mode rule. */
export const STANDARD_FILL_VAR_NAME = '--luke-internal-standard-fill';
