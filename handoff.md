# Project Handoff: Eretz HaTanach

## 🚀 Overview
A Bible-study content management system and portal built with React, Vite, and Firebase. The app is optimized for high traffic (1000+ daily users) while staying within Firestore free-tier quotas through advanced denormalization and offline persistence.

## 🏗️ Architecture & Core Features
- **Data Model**: Relies on `limudiyot` (units) and `stories` (content).
- **Denormalization Strategy**: `limudiyot` documents store embedded summaries of their child `stories`. 
  - *Why?* This allows the main list to load in a single read instead of dozens of nested fetch calls.
- **Auto-Sync Logic**: Any update or deletion in `StoryEditor.tsx` automatically triggers an update to the parent `limudiyot` record.
- **Role-Based Access**: Specialized Firestore Security Rules for `Admin`, `Editor`, and `User`.

## ⚡ Performance Optimizations
- **Modern Persistence**: Enabled via `initializeFirestore` + `persistentLocalCache`.
- **Efficient Reads**: `LimudiyotList.tsx` listens primarily to the pre-rendered snapshots in the unit documents.
- **Maintenance Tools**: `AdminDashboard.tsx` includes a "Sync Data" button that forces a full database re-denormalization (use this if data feels out of sync).

## 🛠️ Administrative Workflow
1. **Manage Content**: All content editing happens under `/admin/manage-content`.
2. **Company Manager**: Global management of organizations.
3. **User Management**: Admins can promote/demote users to 'Admin' or 'Editor'.

## ⚠️ Potential Issues & Things to Watch
- **Manual Data Edits**: If you edit a `story` directly in the Firebase Console (bypassing the app), the parent `limudiya` will NOT update automatically. You must run the **"Sync Data"** tool in the Admin Dashboard to refresh the cache.
- **Permission Errors**: If a new user encounters "Permission Denied", verify that their `users/{uid}` document exists and has a default `role: 'user'`.
- **Glossary State**: The `StoryEditor` manages glossary items as local state before pushing to Firestore; ensure complex objects are handled correctly during re-renders.

## 🔜 Future Roadmap
- **Media Storage**: The storage bucket is configured but could benefit from a more organized folder structure per company.
- **Advanced Analytics**: The `activities` collection is ready to receive more granular event data.
