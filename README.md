# Tenue Pro – Suivi Sous-traitants

Application web interne complète pour **Tenue Pro Tunisie** (blouses, chef, coiffure, tabliers, femme de service, t-shirts/pulls, uniformes médicaux, industriel, agriculture, broderie et impression logo) permettant le pilotage des ateliers sous-traitants, commandes, production, matières premières, contrôle qualité AQL, finances et portail mobile sous-traitant (PWA FR/AR RTL).

---

## Sommaire / Table of Contents
1. [Stack Technique / Tech Stack](#1-stack-technique--tech-stack)
2. [Développement Local / Local Development](#2-développement-local--local-development)
3. [Configuration Supabase (Base de données & Stockage)](#3-configuration-supabase-base-de-données--stockage)
4. [Déploiement sur Render (100% Gratuit)](#4-déploiement-sur-render-100-gratuit)
5. [Keep-Alive & Alertes Quotidiennes](#5-keep-alive--alertes-quotidiennes)
6. [Sauvegardes & Restauration / Backups & Restore](#6-sauvegardes--restauration--backups--restore)
7. [Mise à jour & Limites du Plan Gratuit](#7-mise-à-jour--limites-du-plan-gratuit)

---

## 1. Stack Technique / Tech Stack

- **Framework**: Next.js 14 (App Router, TypeScript)
- **UI**: Tailwind CSS, composants style shadcn/ui, `lucide-react`, Recharts, TanStack Table
- **ORM & DB**: Prisma ORM + PostgreSQL (Supabase pooled `6543` + direct `5432`)
- **Auth & RBAC**: Auth.js (NextAuth v5) credentials + `bcryptjs` + 6 rôles (`ADMIN`, `PRODUCTION_MANAGER`, `QUALITY_CONTROLLER`, `STOREKEEPER`, `ACCOUNTANT`, `SUBCONTRACTOR`)
- **i18n**: `next-intl` Français (`fr`, défaut) & Arabe (`ar`, support RTL complet)
- **PDF & Export**: `@react-pdf/renderer` (Bons de commande, Bons de livraison, Rapports) + Export CSV UTF-8 BOM
- **Stockage fichiers**: Abstraction `StorageProvider` -> Supabase Storage (4 buckets privés avec URLs signées)
- **Emails**: Resend HTTP API (plan gratuit) + repli Nodemailer SMTP (ports 587/465 uniquement)
- **PWA**: `manifest.json` + Service Worker (`public/sw.js`) + compression d'images côté client

---

## 2. Développement Local / Local Development

### Option A : Avec Docker Compose (recommandé en local)
```bash
cp .env.example .env
# Démarre PostgreSQL 16 local sur le port 5432
docker compose up -d postgres

npm install
npx prisma generate
npx prisma migrate deploy
npm run db:seed
npm run dev
```

### Option B : Avec votre propre PostgreSQL ou Supabase
```bash
cp .env.example .env
# Renseignez DATABASE_URL, DIRECT_URL, AUTH_SECRET, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
npm install
npx prisma generate
npx prisma migrate deploy
npm run db:seed
npm run dev
```

### Comptes de démonstration (mot de passe : `TenuePro2026!`)
| Rôle | Email |
|---|---|
| Administrateur | `admin@tenuepro.tn` |
| Responsable Production | `production@tenuepro.tn` |
| Contrôleur Qualité | `qualite@tenuepro.tn` |
| Magasinier | `magasin@tenuepro.tn` |
| Comptable | `compta@tenuepro.tn` |
| Sous-traitant (Portail PWA) | `atelier.elamen@tenuepro.tn` |
| Sous-traitant (Portail PWA) | `atelier.sfax@tenuepro.tn` |

---

## 3. Configuration Supabase (Base de données & Stockage)

1. Créez un compte gratuit sur [supabase.com](https://supabase.com) et cliquez sur **New Project** (région conseillée : `Frankfurt (eu-central-1)` pour être proche de la Tunisie et de Render Frankfurt).
2. Allez dans **Project Settings → Database → Connection string** :
   - Copiez l'URL **Transaction pooler (port 6543)** avec `?pgbouncer=true&connection_limit=5` dans `DATABASE_URL`.
   - Copiez l'URL **Session / Direct connection (port 5432)** dans `DIRECT_URL`.
3. Allez dans **Storage → New bucket** et créez ces **4 buckets PRIVÉS** (*Public bucket = OFF*) :
   - `tech-packs`
   - `quality-photos`
   - `subcontractor-documents`
   - `production-photos`
4. Allez dans **Project Settings → API** et copiez :
   - `Project URL` → `SUPABASE_URL`
   - `service_role` secret key → `SUPABASE_SERVICE_ROLE_KEY`

---

## 4. Déploiement sur Render (100% Gratuit)

1. Poussez ce dépôt sur GitHub (`main`).
2. Sur [render.com](https://render.com), cliquez sur **New + → Blueprint**, connectez votre dépôt GitHub : Render détecte automatiquement `render.yaml`.
3. Renseignez les variables d'environnement demandées (`DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `AUTH_URL` = `https://votre-app.onrender.com`, `APP_URL` = `https://votre-app.onrender.com`, et `RESEND_API_KEY` optionnel).
4. Cliquez sur **Apply**. Render exécute automatiquement :
   ```bash
   npm install && npx prisma generate && npx prisma migrate deploy && npm run build
   ```
5. Une fois déployé, ouvrez le **Render Shell** (ou exécutez depuis votre poste avec `DATABASE_URL` pointant sur Supabase) pour initialiser les données de démo :
   ```bash
   npm run db:seed
   ```

---

## 5. Keep-Alive & Alertes Quotidiennes

Sur le plan gratuit Render, un service s'endort après 15 min d'inactivité (~50–60 s de réveil), et Supabase met en pause un projet après 7 jours sans requête.

### A. Keep-Alive toutes les 10 minutes (`/api/health`)
- **Via cron-job.org (recommandé, gratuit)** : créez un job HTTP `GET` toutes les **10 minutes** vers :
  `https://votre-app.onrender.com/api/health`
- **Ou via GitHub Actions** : ajoutez le secret `APP_URL` dans *Settings → Secrets and variables → Actions* ; le workflow `.github/workflows/keepalive.yml` appellera `/api/health` automatiquement.

### B. Alertes quotidiennes par email (`/api/cron/daily`)
Configurez un job quotidien (ex. à 08:00 Tunis sur cron-job.org) :
- Méthode : `POST`
- URL : `https://votre-app.onrender.com/api/cron/daily`
- Header : `Authorization: Bearer <VOTRE_CRON_SECRET>`

---

## 6. Sauvegardes & Restauration / Backups & Restore

Les plans gratuits ne proposent pas de sauvegardes automatiques fiables. Ce dépôt inclut `.github/workflows/backup-db.yml` qui exécute `pg_dump` chaque dimanche à 02:00 UTC et conserve l'archive `.dump` en artefact privé pendant 90 jours.

1. Ajoutez le secret GitHub `DIRECT_URL` (port 5432 Supabase) dans *Settings → Secrets → Actions*.
2. **Restauration** : téléchargez l'artefact `.dump` depuis l'onglet *Actions* de GitHub, puis exécutez :
   ```bash
   pg_restore --clean --if-exists --no-owner --no-privileges -d "$DIRECT_URL" tenuepro-backup-YYYY-MM-DD.dump
   ```

---

## 7. Mise à jour & Limites du Plan Gratuit

### Mettre à jour l'application
Poussez simplement sur `main` : Render redéploie et applique les nouvelles migrations (`prisma migrate deploy`) automatiquement.

### Limites connues du Free Tier
- **Render Free** : démarrage à froid (~45-60 secondes) après 15 min sans trafic (atténué par le keep-alive).
- **Supabase Free** : 500 Mo de base PostgreSQL, 1 Go de stockage fichiers (images compressées côté client), pause automatique après 7 jours sans requête (évitée via `/api/health`).
- **Quand passer au plan payant ?** Dès que la base dépasse ~350 Mo, le stockage ~800 Mo, ou si vous souhaitez zéro cold-start garanti (Render Starter ~$7/mois + Supabase Pro $25/mois).

---

## English Quick Guide

1. **Local Setup**:
   ```bash
   cp .env.example .env
   docker compose up -d postgres
   npm install && npx prisma generate && npx prisma migrate deploy && npm run db:seed && npm run dev
   ```
2. **Supabase Setup**: Create a free project, copy Pooled URL (`6543`, `?pgbouncer=true`) to `DATABASE_URL` and Direct URL (`5432`) to `DIRECT_URL`. Create 4 private buckets: `tech-packs`, `quality-photos`, `subcontractor-documents`, `production-photos`.
3. **Render Deploy**: Use `render.yaml` Blueprint, set environment variables, deploy, and run `npm run db:seed` once.
4. **Tests & CI**:
   - Unit tests: `npm run test` (Vitest: state machine & subcontractor scoring)
   - Typecheck & Lint: `npm run typecheck && npm run lint`
   - E2E Smoke test: `npm run test:e2e` (Playwright)
