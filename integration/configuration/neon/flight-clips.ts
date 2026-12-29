// Original Sound effects, trimmed, layered and level-matched in one mono 24 kHz PCM file.
// Cue boundaries in milliseconds in flight-effects.wav. Each adjacent pair is one sound.
export const flightClips = {
  bump: [0, 144, 261, 434, 552, 696, 817, 964, 1146, 1310, 1524, 1682, 1936, 2145, 2404, 2673, 2889, 3117, 3326, 3630, 3904],
  wall: [3904, 4053, 4247, 4477, 4646, 4940, 5186, 5485, 5749, 6112, 6536],
  throw: [6536, 6715, 6884, 7142, 7466, 7666, 8045, 8469, 8813],
  grab: [8813, 9047, 9241, 9439, 9615, 9776],
  drop: [9776, 9920, 10109, 10283, 10439, 10618],
  pet: [10618, 10927, 11391, 11595, 12074, 12693, 12992],
  spark: [12992, 13270, 13489, 13825, 13992, 14218],
  split: [14218, 14822, 15108]
} as const;
