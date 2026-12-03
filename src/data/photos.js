/**
 * Lifestyle, shop and menu photography — free-licence images from Unsplash
 * (https://unsplash.com/license), served through next/image.
 * These stand in for the shop's own photography; swap `src` when real shoots exist.
 */
const u = (id, extra = '') => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1600&q=80${extra}`;

export const photos = {
  // moments — people with ice cream
  threeCones: { src: u('1502174832274-bc176e52765a'), alt: 'Three friends holding ice cream cones together' },
  stripes: { src: u('1564436618811-bf8301d967f8'), alt: 'A woman in a striped top smiling with an ice cream cone' },
  firstLick: { src: u('1596640834513-edbdf4da537a'), alt: 'A woman licking a scoop of ice cream on a cone' },
  goldenHour: { src: u('1795777555006-fbc4c1b11115'), alt: 'A woman in sunglasses eating ice cream outdoors at golden hour' },
  pinkCone: { src: u('1497034825429-c343d7c6a68f'), alt: 'A hand holding a strawberry ice cream cone against a yellow wall' },
  tripleCone: { src: u('1477505982272-ead89926a577'), alt: 'A hand holding a three-scoop cone against a pink wall' },
  skyCone: { src: u('1686922172452-65f39c99ea6a'), alt: 'An ice cream cone held up against a clear blue sky' },
  streetCone: { src: u('1715194803865-54f4358f87ef'), alt: 'A hand holding a chocolate-dipped cone on a city street' },

  // craft and shop
  scooping: { src: u('1628815870980-f416105d89b3'), alt: 'A metal scoop drawing a curl of vanilla ice cream from a tray' },
  counterPans: { src: u('1752962638851-b5be4a3565a1'), alt: 'Pans of freshly churned ice cream in the counter' },
  rippleTray: { src: u('1775582324868-777c9df1fa1e'), alt: 'Scooping blueberry ripple ice cream from a loaf tin' },
  parlour: { src: u('1668742777532-020e0a942538'), alt: 'A bright parlour with orange stools along a white counter' },

  // menu
  strawberryShake: { src: u('1579954115545-a95591f28bfc'), alt: 'A strawberry milkshake in a tall glass with fresh strawberries' },
  vanillaShake: { src: u('1568901839119-631418a3910d'), alt: 'A vanilla milkshake topped with whipped cream on a pink table' },
  chocolateShake: { src: u('1553787499-6f9133860278'), alt: 'A chocolate milkshake with cream in a footed glass' },
  fudgeSundae: { src: u('1579954115563-e72bf1381629'), alt: 'A hot fudge sundae in a clear glass' },
  strawberrySundae: { src: u('1776127095568-6e7d16698f89'), alt: 'A strawberry sundae with berry sauce in a tall glass' },
  berryCoupe: { src: u('1597249536924-b226b1a1259d'), alt: 'Two scoops of vanilla with a berry swirl in a glass coupe' },
  sliceCake: { src: u('1761296152332-88ada22be48a'), alt: 'A pastel ice cream cake cut into eight slices' },
  crunchCake: { src: u('1757519740947-eef07a74c4ab'), alt: 'A slice of frozen chocolate and nut cake' },
};

export const photoCredit = { label: 'Photography via Unsplash', href: 'https://unsplash.com/license' };
