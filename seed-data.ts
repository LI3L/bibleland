import { db } from './src/firebase';
import { collection, addDoc, doc, setDoc } from 'firebase/firestore';
import { mockCompanies, mockLimudiyot } from './src/data/mockData';

async function seed() {
  console.log('Starting seed...');

  // 1. Seed Companies
  console.log('Seeding companies...');
  for (const company of mockCompanies) {
    await setDoc(doc(db, 'companies', company.id), {
      name: company.name,
      rank: company.rank,
      averageScore: company.averageScore,
      completionRate: company.completionRate,
      fillingsCount: company.fillingsCount,
      successRate: company.successRate
    });
  }

  // 2. Seed Limudiyot and Stories
  console.log('Seeding limudiyot and stories...');
  for (const limudiya of mockLimudiyot) {
    const limudiyaRef = doc(db, 'limudiyot', limudiya.id);
    await setDoc(limudiyaRef, {
      title: limudiya.title,
      description: limudiya.description,
      isLocked: limudiya.isLocked,
      order: 0 // Default order
    });

    for (const story of limudiya.stories) {
      await setDoc(doc(db, 'stories', story.id), {
        limudiyaId: limudiya.id,
        title: story.title,
        reference: story.reference,
        text: story.text,
        summary: story.summary,
        glossary: story.glossary,
        background: story.background,
        extensions: story.extensions,
        mapLocation: story.mapLocation,
        order: 0
      });
    }
  }

  console.log('Seed completed successfully!');
}

seed().catch(console.error);
