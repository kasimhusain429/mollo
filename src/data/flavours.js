/**
 * SAMPLE — the flavour list for the Mollo concept. Names, ingredients, allergens and
 * prices are illustrative; replace with the shop's real recipes and allergen sheet.
 *
 * `field` is the three-colour palette the WebGL cream field moves to when the flavour
 * is in view. `ink` is the text colour that stays readable on top of that field.
 */
export const flavours = [
  {
    id: 'strawberry',
    name: 'Strawberry Buttermilk',
    short: 'Strawberry',
    note: 'Bright, jammy, a little sour',
    description:
      'Strawberries roasted until jammy, folded through a tangy buttermilk base. It tastes like the first warm week of the year.',
    ingredients: ['Roasted strawberries', 'Buttermilk', 'Cream', 'Cane sugar', 'Lemon'],
    allergens: ['Milk'],
    dietary: ['Vegetarian'],
    field: ['#FF8FA9', '#FFD0DA', '#F2546E'],
    ink: '#3A0F1A',
    image: '/renders/scoop-strawberry.webp',
  },
  {
    id: 'pistachio',
    name: 'Sicilian Pistachio',
    short: 'Pistachio',
    note: 'Nutty, savoury, deeply green',
    description:
      'Stone-ground pistachio paste, a little sea salt and chopped kernels for crunch. Savoury enough to finish in one sitting.',
    ingredients: ['Pistachio paste', 'Whole milk', 'Cream', 'Cane sugar', 'Sea salt'],
    allergens: ['Milk', 'Tree nuts'],
    dietary: ['Vegetarian', 'Gluten-free'],
    field: ['#B9D38B', '#E6F0C8', '#86A957'],
    ink: '#1F2A0C',
    image: '/renders/scoop-pistachio.webp',
  },
  {
    id: 'chocolate',
    name: 'Dark Chocolate & Sea Salt',
    short: 'Dark chocolate',
    note: 'Bitter-sweet, dense, salty finish',
    description:
      'Seventy percent dark chocolate, cocoa nibs and flaky salt on top. Dense enough to hold a spoon upright.',
    ingredients: ['70% dark chocolate', 'Whole milk', 'Cocoa nibs', 'Cane sugar', 'Flaky sea salt'],
    allergens: ['Milk', 'Soy'],
    dietary: ['Vegetarian', 'Gluten-free'],
    field: ['#8A5640', '#C39276', '#4E2C1F'],
    ink: '#FFF1E6',
    image: '/renders/scoop-chocolate.webp',
  },
  {
    id: 'vanilla',
    name: 'Vanilla Bean',
    short: 'Vanilla',
    note: 'Floral, custardy, freckled',
    description:
      'Whole vanilla pods split and steeped overnight in a custard base. The specks are the point.',
    ingredients: ['Vanilla pods', 'Whole milk', 'Cream', 'Egg yolk', 'Cane sugar'],
    allergens: ['Milk', 'Egg'],
    dietary: ['Vegetarian', 'Gluten-free'],
    field: ['#F6E2B0', '#FFF5DC', '#E6C383'],
    ink: '#3A2A10',
    image: '/renders/scoop-vanilla.webp',
  },
  {
    id: 'caramel',
    name: 'Burnt Caramel Ripple',
    short: 'Burnt caramel',
    note: 'Toasty, salty, glossy ribbons',
    description:
      'Caramel taken almost too far, then rippled through salted cream. Every scoop gets a ribbon.',
    ingredients: ['Burnt caramel', 'Whole milk', 'Cream', 'Butter', 'Sea salt'],
    allergens: ['Milk'],
    dietary: ['Vegetarian', 'Gluten-free'],
    field: ['#EDA862', '#F8D9AE', '#C66F2B'],
    ink: '#3A1E07',
    image: '/renders/scoop-caramel.webp',
  },
  {
    id: 'mango',
    name: 'Alphonso Mango Sorbet',
    short: 'Mango sorbet',
    note: 'Juicy, sharp, entirely dairy-free',
    description:
      'Ripe mango, a squeeze of lime and nothing else worth mentioning. Vegan, and the brightest thing in the case.',
    ingredients: ['Alphonso mango', 'Cane sugar', 'Lime', 'Water'],
    allergens: [],
    dietary: ['Vegan', 'Dairy-free', 'Gluten-free'],
    field: ['#FFC23D', '#FFE6A0', '#FF9416'],
    ink: '#3A2200',
    image: '/renders/scoop-mango.webp',
  },
  {
    id: 'blueberry',
    name: 'Blueberry Cheesecake',
    short: 'Blueberry cheesecake',
    note: 'Tangy, rippled, buttery crumb',
    description:
      'Cream-cheese ice cream with a wild blueberry ripple and a buttery biscuit crumb folded through.',
    ingredients: ['Cream cheese', 'Wild blueberries', 'Whole milk', 'Biscuit crumb', 'Cane sugar'],
    allergens: ['Milk', 'Gluten', 'Egg'],
    dietary: ['Vegetarian'],
    field: ['#BBA6EA', '#E4DAF8', '#7F63CB'],
    ink: '#1E1238',
    image: '/renders/scoop-blueberry.webp',
  },
  {
    id: 'sesame',
    name: 'Black Sesame & Honey',
    short: 'Black sesame',
    note: 'Toasty, smoky, grown-up',
    description:
      'Black sesame toasted until it smokes a little, sweetened with wildflower honey. The one regulars order twice.',
    ingredients: ['Toasted black sesame', 'Wildflower honey', 'Whole milk', 'Cream'],
    allergens: ['Milk', 'Sesame'],
    dietary: ['Vegetarian', 'Gluten-free'],
    field: ['#A39C95', '#DAD4CD', '#625C56'],
    ink: '#16130F',
    image: '/renders/scoop-sesame.webp',
  },
];

export const flavourById = Object.fromEntries(flavours.map((f) => [f.id, f]));

/** The tutti-frutti palette the field rests on when no single flavour is in view. */
export const restingField = ['#FF9DB5', '#FFD27A', '#C9B5F2'];
