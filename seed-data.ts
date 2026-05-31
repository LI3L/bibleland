import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc } from 'firebase/firestore';
import { mockCompanies, mockLimudiyot } from './src/data/mockData';

const firebaseConfig = {
  projectId: "eretz-hatanach-prod-12345",
  appId: "1:665204750647:web:61a913860d91bdb8e282b2",
  storageBucket: "eretz-hatanach-prod-12345.firebasestorage.app",
  apiKey: "AIzaSyAyFn2hvWjVTE9xFl5PXszX2QznxE_7_Bk",
  authDomain: "eretz-hatanach-prod-12345.firebaseapp.com",
  messagingSenderId: "665204750647"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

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
      order: 0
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
