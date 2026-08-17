/**
 * TEMPORARY PLACEHOLDER IMAGERY — none of these are real Lux Trip Motors fleet photos.
 *
 * They're a stock batch that ended up in the repo unrelated to any actual vehicle we own —
 * a mix of vintage/exotic collector cars (Mercedes 300SL, Porsche 356, Shelby GT500, Cadillac
 * Eldorado, etc.) in moody forest settings, and manufacturer ad-poster graphics with real
 * trademarked logos/wordmarks baked into the pixels (Mercedes-Benz/AMG, Porsche, Jaguar,
 * Brabus — one even carries a "Pictorem" stock-site watermark).
 *
 * TODO before this ships publicly: replace every entry below with real photography of Lux Trip
 * Motors' actual fleet. The branded/trademarked ones in particular must not go live — using
 * another manufacturer's logo here reads as a false endorsement claim, not just an off-brand
 * placeholder.
 */

export const heroImage = {
  src: '/images/f2ee687a2942046cba80191d81114a56.jpg',
  alt: 'Placeholder hero photo — a car parked in a sunlit forest clearing',
};

export const detailHero = {
  wide: {
    src: '/images/c13bfcd1c450b767a53dd756ff60c847.jpg',
    alt: 'Placeholder wide exterior photo of the featured car at golden hour',
  },
  detail: {
    src: '/images/ce6ea0815dd21888f95a7025025dfedd.jpg',
    alt: 'Placeholder close-up of a car interior and steering wheel',
  },
};

export const featureBlocks = [
  {
    src: '/images/66ed6219ce04c0dabac072a6e857a411.jpg',
    alt: 'Placeholder photo of a car parked among autumn trees',
  },
  {
    src: '/images/b98be40e6e6765a9970412cc068eed5d.jpg',
    alt: 'Placeholder photo of a car parked in a sunlit meadow',
  },
  {
    src: '/images/b773bbdf44936b2507f0eee9c4d93b52.jpg',
    alt: 'Placeholder top-down photo of a car exterior',
  },
];

/** The Corolla (and any future vehicle without real photos) falls back to this for its card thumbnail. */
export const fleetCardFallback = {
  src: '/images/c13bfcd1c450b767a53dd756ff60c847.jpg',
  alt: 'Placeholder photo of the vehicle',
};
