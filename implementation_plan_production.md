# Production Readiness: Firestore Optimization Plan

The current architecture is prone to hitting Firestore quota limits as the number of users and content items grows. This plan outlines optimizations to ensure the application can scale to 1000+ daily users within reasonable resource limits.

## Identified Bottlenecks

### 1. High Read Count on Content List
The `LimudiyotList` currently fetches the entire `stories` collection to display titles and calculate progress.
- **Current**: 1000 users * (10 Limudiyot + 100 Stories) = 110,000 reads/day.
- **Limit**: 50,000 free reads/day.

### 2. Redundant Fetches
Multiple components may fetch the same data if not carefully managed.

## Proposed Changes

### 1. [OPTIMIZE] Data Denormalization
We will update the `limudiyot` document structure to include a `stories` array (summaries only).
- **Field**: `storySummaries: { id: string, title: string, reference: string, order: number }[]`
- **Result**: `LimudiyotList` will only need to fetch the `limudiyot` collection.
- **Estimated Reads**: 1000 users * 10 Limudiyot = 10,000 reads/day (90% reduction).

### 2. [NEW] Firestore Persistence
Enable standard Firestore offline persistence. This allows users to revisit the site without re-downloading data if it hasn't changed.
- **Action**: Update `firebase.ts` to include `enableWebPersistence`.

### 3. [MODIFY] [firebase.ts](file:///Users/ohadlanger/Projects/eretz-hatanach/src/firebase.ts)
- Implement `enableFirestorePersistence`.

### 4. [MODIFY] [LimudiyotList.tsx](file:///Users/ohadlanger/Projects/eretz-hatanach/src/pages/LimudiyotList.tsx)
- Stop listening to the `stories` collection.
- Use the `stories` field from the `limudiyot` documents.

### 5. [MODIFY] [StoryEditor.tsx](file:///Users/ohadlanger/Projects/eretz-hatanach/src/pages/admin/StoryEditor.tsx)
- Update the parent `limudiya` document whenever a story is saved to keep the embedded list in sync.

## Verification Plan

### Automated Testing
- Monitor Firestore read counts in the Firebase console during simulated navigation.

### Manual Verification
- Verify that the progress bar and story list still function correctly after denormalization.
- Verify offline availability by disabling the network in DevTools.
