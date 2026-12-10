/**
 * Names the private standard-control fill variable. The theme stylesheet writes it in every mode
 * rule, because the compiler solves it per mode, and the shared button recipe reads it. It is an
 * implementation detail of one recipe, not a design role, so it is not part of the public `vars`
 * contract.
 *
 * This module must keep importing nothing, so the button recipe can use it without pulling in
 * theme generation.
 */

/** The private custom property holding a standard Button's resting fill, set by every theme mode rule. */
export const STANDARD_FILL_VAR_NAME = '--luke-internal-standard-fill';
