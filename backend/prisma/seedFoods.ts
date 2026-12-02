import dotenv from 'dotenv';
dotenv.config();

import { prisma } from '../src/lib/prisma';

const FOODS = [
  { name: 'Oats (Cooked)', calories: 150, proteinG: 5, carbsG: 27, fatG: 3, fiberG: 4, unit: '1 bowl' },
  { name: 'Whole Eggs (Boiled)', calories: 72, proteinG: 6, carbsG: 0.6, fatG: 5, fiberG: 0, unit: '1 egg' },
  { name: 'Egg Whites', calories: 17, proteinG: 3.6, carbsG: 0.2, fatG: 0, fiberG: 0, unit: '1 egg' },
  { name: 'Banana', calories: 89, proteinG: 1.1, carbsG: 23, fatG: 0.3, fiberG: 2.6, unit: '1 medium' },
  { name: 'Brown Rice (Cooked)', calories: 215, proteinG: 5, carbsG: 45, fatG: 1.8, fiberG: 3.5, unit: '1 cup' },
  { name: 'Chicken Breast (Grilled)', calories: 165, proteinG: 31, carbsG: 0, fatG: 3.6, fiberG: 0, unit: '100g' },
  { name: 'Paneer', calories: 265, proteinG: 18, carbsG: 3.4, fatG: 20, fiberG: 0, unit: '100g' },
  { name: 'Dal (Cooked)', calories: 116, proteinG: 9, carbsG: 20, fatG: 0.4, fiberG: 7.9, unit: '1 cup' },
  { name: 'Roti (Chapati)', calories: 71, proteinG: 2.7, carbsG: 15, fatG: 0.4, fiberG: 1.9, unit: '1 piece' },
  { name: 'Greek Yogurt', calories: 100, proteinG: 17, carbsG: 6, fatG: 0.7, fiberG: 0, unit: '1 cup' },
  { name: 'Almonds', calories: 164, proteinG: 6, carbsG: 6, fatG: 14, fiberG: 3.5, unit: '28g' },
  { name: 'Sweet Potato (Boiled)', calories: 103, proteinG: 2.3, carbsG: 24, fatG: 0.1, fiberG: 3.8, unit: '1 medium' },
  { name: 'Milk (Full Fat)', calories: 150, proteinG: 8, carbsG: 12, fatG: 8, fiberG: 0, unit: '1 glass' },
  { name: 'Protein Shake (Whey)', calories: 120, proteinG: 25, carbsG: 3, fatG: 1.5, fiberG: 0, unit: '1 scoop' },
  { name: 'Rice (White, Cooked)', calories: 200, proteinG: 4, carbsG: 44, fatG: 0.4, fiberG: 0.6, unit: '1 cup' },
  { name: 'Tuna (Canned)', calories: 116, proteinG: 25, carbsG: 0, fatG: 1, fiberG: 0, unit: '100g' },
  { name: 'Peanut Butter', calories: 188, proteinG: 8, carbsG: 6, fatG: 16, fiberG: 2, unit: '2 tbsp' },
  { name: 'Apple', calories: 72, proteinG: 0.4, carbsG: 19, fatG: 0.2, fiberG: 2.4, unit: '1 medium' },
  { name: 'Broccoli (Steamed)', calories: 55, proteinG: 3.7, carbsG: 11, fatG: 0.6, fiberG: 5.1, unit: '1 cup' },
  { name: 'Salmon (Grilled)', calories: 208, proteinG: 28, carbsG: 0, fatG: 10, fiberG: 0, unit: '100g' },
];

async function seedFoods() {
  console.log('🥗 Seeding FoodItem catalog...');
  const prismaAny = prisma as any;
  for (const food of FOODS) {
    await prismaAny.foodItem.upsert({
      where: { name: food.name },
      update: food,
      create: food,
    });
  }
  console.log(`✅ Seeded ${FOODS.length} FoodItem records.`);
}

seedFoods()
  .catch((err) => {
    console.error('❌ Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
