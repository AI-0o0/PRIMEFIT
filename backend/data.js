const categories = [
  { name: 'Supplements', label: 'supplements', image: 'assets/supplements.png', alt: 'PrimeFit supplement tubs', position: 1 },
  { name: 'Equipment', label: 'Equipments', image: 'assets/equipment.png', alt: 'PrimeFit weights and training equipment', position: 2 },
  { name: 'Apparel', label: 'Apparel', image: 'assets/apparel.png', alt: 'Folded PrimeFit training apparel', position: 3 },
  { name: 'Accessories', label: 'Accessories', image: 'assets/accessories.png', alt: 'PrimeFit workout accessories', position: 4 }
];

const products = [
  {
    "name": "Performance Protein Kit",
    "category": "Supplements",
    "price": 1199,
    "image": "assets/supplements.png",
    "description": "A whey protein blend, shaker, and scoop for your post-workout routine.",
    "stock": 20
  },
  {
    "name": "Home Training Set",
    "category": "Equipment",
    "price": 2799,
    "image": "assets/equipment.png",
    "description": "Dumbbells, a kettlebell, and a foam roller for strength and recovery at home.",
    "stock": 8
  },
  {
    "name": "Training Apparel Set",
    "category": "Apparel",
    "price": 1099,
    "image": "assets/apparel.png",
    "description": "A soft training hoodie and two tees for warm-ups and everyday wear.",
    "stock": 15
  },
  {
    "name": "Gym Essentials Kit",
    "category": "Accessories",
    "price": 1499,
    "image": "assets/accessories.png",
    "description": "A gym bag with a lifting belt, gloves, and straps for your next session.",
    "stock": 12
  },
  {
    "name": "Vanilla Whey Blend",
    "category": "Supplements",
    "price": 895,
    "image": "assets/supplements.png",
    "description": "A 500 g pouch of vanilla whey for smoothies, oats or a quick shake.",
    "stock": 25
  },
  {
    "name": "Cast Iron Kettlebell",
    "category": "Equipment",
    "price": 975,
    "image": "assets/equipment.png",
    "description": "An 8 kg kettlebell with a wide handle for swings and goblet squats.",
    "stock": 12
  },
  {
    "name": "Classic Training Tee",
    "category": "Apparel",
    "price": 349,
    "image": "assets/apparel.png",
    "description": "A breathable black crew neck with a relaxed cut for lifting.",
    "stock": 30
  },
  {
    "name": "Everyday Gym Bag",
    "category": "Accessories",
    "price": 725,
    "image": "assets/accessories.png",
    "description": "A 30 L gym bag with a separate shoe compartment and adjustable strap.",
    "stock": 16
  },
  {
    "name": "Creatine Monohydrate",
    "category": "Supplements",
    "price": 690,
    "image": "assets/supplements.png",
    "description": "Unflavoured creatine powder in a resealable 250 g tub.",
    "stock": 18
  },
  {
    "name": "Hex Dumbbell Pair",
    "category": "Equipment",
    "price": 1150,
    "image": "assets/equipment.png",
    "description": "Two 5 kg rubber-coated dumbbells with textured steel handles.",
    "stock": 9
  },
  {
    "name": "Warm-Up Hoodie",
    "category": "Apparel",
    "price": 749,
    "image": "assets/apparel.png",
    "description": "A fleece pullover with a drawstring hood and a roomy front pocket.",
    "stock": 14
  },
  {
    "name": "Cotton Lifting Straps",
    "category": "Accessories",
    "price": 220,
    "image": "assets/accessories.png",
    "description": "A pair of padded cotton straps for rows and deadlifts.",
    "stock": 32
  }
];

// Defaults match the contact information hardcoded on the landing page.
const settings = {
  storeName: 'PrimeFit',
  email: 'info@primefit.com',
  phone: '570 055777',
  address: 'Alexandria, Egypt'
};

module.exports = { categories, products, settings };
