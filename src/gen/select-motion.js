/**
 * The timing of the select screen, one sample per film frame, measured from the clip it was made from.
 * Every arrive() counts from the same first frame, and so does every turn, so the pieces fit together when they start
 * together. Sizes are shares of the piece itself.
 */

/** Bars at the top and bottom edges: how far outside they still are, in px. */
export const TOP = [-90, -90, -90, -90, -74, -60, -44, -27, -13, -4, 0];
export const BOTTOM = [90, 85, 78, 70, 62, 53, 37, 22, 11, 3, 0];

/** The dial. A large sight comes up from below, turns upright, then shrinks into the dial as the dial grows. */
export const SIGHT_Y = [320, 289, 289, 247, 205, 163, 122, 80, 37, -5, -10, -14, -19, -23, -25, -19, -13, -8];
export const SIGHT_SIZE = [1.57, 1.48, 1.39, 1.3, 1.2, 1.11, 1.02]; // from frame 11
export const SIGHT_SHOW = [1, 0.85, 0.6, 0.35, 0.12, 0]; // from frame 13
export const DIAL_Y = [63, 47, 30, 15, 0]; // from frame 9
export const ARRIVE = 27;

/** One turn of the dial, in degrees, and the label leaving and coming back, in px. */
export const SPIN = [0, 0, 8, 31, 65.6, 107.6, 155.6, 204, 252, 294, 328, 351, 360];
export const LABEL_OUT = [0, 0, 4, 14, 28, 45, 62];
export const LABEL_IN = [60, 35, 18, 5, 0]; // from frame 12
export const TURN = 16;

/** The panel: how much of its way it has still to go, and how its sides move while it settles into its tilt. */
export const PANEL_ARRIVE = [1.06, 0.96, 0.88, 0.85, 0.8, 0.67, 0.5, 0.32, 0.16, 0.043, 0]; // from frame 5
export const PANEL_LEAVE = [0, 0, 0.28, 0.845, 1.62];
export const PANEL_RETURN = [1.004, 0.9, 0.853, 0.803, 0.677, 0.511, 0.331, 0.168, 0.048, 0]; // from frame 8
export const TILT_WIDTH = [1, 1.003, 1.013, 1.025, 1.028, 1.022, 1.01, 0.997, 0.992];
export const TILT_NEAR = [0, 0.0012, 0.0041, 0.0073, 0.0108, 0.0141, 0.0172, 0.0197, 0.0207];
export const TILT_FAR = [0, 0.0004, 0.0027, 0.0068, 0.01, 0.0131, 0.016, 0.0178, 0.0187];
export const SWAP = 26;
/** In a swap: the frames in which the pictures slide, and the one where the words change out of sight. */
export const SLIDE = [1, 10];
export const CHANGE = 7;
