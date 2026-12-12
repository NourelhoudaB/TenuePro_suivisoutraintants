import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Tenue Pro – Suivi Sous-traitants database...');

  const passwordHash = await bcrypt.hash('TenuePro2026!', 10);

  // 1. Subcontractors (8 realistic Tunisian ateliers)
  const subcontractorsData = [
    {
      code: 'ST-001',
      companyName: 'Atelier El Amen Confection',
      specialties: ['Confection', 'Blouses médicales', 'Tenues de chef'],
      matriculeFiscal: '1482910/A/M/000',
      rne: 'B1120184521',
      contactName: 'Kamel Ben Salem',
      contactPhone: '+216 73 460 120',
      whatsappPhone: '21698460120',
      contactEmail: 'contact@elamen-confection.tn',
      address: 'Zone Industrielle Route de Jemmal',
      governorate: 'Monastir',
      rib: '08 042 0120400045123 77',
      bankName: 'BIAT Monastir',
      machinesCount: 28,
      workersCount: 34,
      dailyCapacityPieces: 240,
      status: 'ACTIVE' as const,
      score: 92.5,
      qualityScore: 94.0,
      deliveryScore: 90.7,
      onboardingChecklist: {
        rneVerified: true,
        patenteVerified: true,
        cnssVerified: true,
        ribVerified: true,
        contractSigned: true,
        sampleApproved: true,
      },
      notes: 'Atelier fiable pour les blouses médicales et vestes de chef.',
    },
    {
      code: 'ST-002',
      companyName: 'Ksar Hellal Textile & Uniformes',
      specialties: ['Confection', 'Tenues industrielles', 'Agriculture'],
      matriculeFiscal: '1329405/B/M/000',
      rne: 'B1120159823',
      contactName: 'Hatem Bouslama',
      contactPhone: '+216 73 475 890',
      whatsappPhone: '21652475890',
      contactEmail: 'direction@khtextile.tn',
      address: 'Avenue Habib Bourguiba, Ksar Hellal',
      governorate: 'Monastir',
      rib: '07 110 0045120089412 15',
      bankName: 'Amen Bank Ksar Hellal',
      machinesCount: 42,
      workersCount: 55,
      dailyCapacityPieces: 380,
      status: 'ACTIVE' as const,
      score: 88.2,
      qualityScore: 89.5,
      deliveryScore: 86.6,
      onboardingChecklist: {
        rneVerified: true,
        patenteVerified: true,
        cnssVerified: true,
        ribVerified: true,
        contractSigned: true,
        sampleApproved: true,
      },
      notes: 'Spécialiste gros volumes industriels et combinaisons de travail.',
    },
    {
      code: 'ST-003',
      companyName: 'Sfax Broderie Moderne',
      specialties: ['Broderie', 'Impression DTF', 'Finition'],
      matriculeFiscal: '1650231/C/M/000',
      rne: 'B0820193340',
      contactName: 'Sonia Triki',
      contactPhone: '+216 74 228 410',
      whatsappPhone: '21622228410',
      contactEmail: 'sonia@sfaxbroderie.tn',
      address: 'Route de Gabès Km 3, Sfax',
      governorate: 'Sfax',
      rib: '10 003 0541200078911 42',
      bankName: 'STB Sfax',
      machinesCount: 12,
      workersCount: 16,
      dailyCapacityPieces: 450,
      status: 'ACTIVE' as const,
      score: 95.1,
      qualityScore: 96.2,
      deliveryScore: 93.8,
      onboardingChecklist: {
        rneVerified: true,
        patenteVerified: true,
        cnssVerified: true,
        ribVerified: true,
        contractSigned: true,
        sampleApproved: true,
      },
      notes: 'Broderie multi-têtes haute précision pour logos hôtels et cliniques.',
    },
    {
      code: 'ST-004',
      companyName: 'Sousse Sérigraphie & Print',
      specialties: ['Sérigraphie', 'Impression DTF', 'T-shirts & Pulls'],
      matriculeFiscal: '1540882/D/M/000',
      rne: 'B0920176612',
      contactName: 'Nizar Gharbi',
      contactPhone: '+216 73 241 500',
      whatsappPhone: '21697241500',
      contactEmail: 'nizar@sousseprint.tn',
      address: 'Zone Industrielle Sidi Abdelhamid, Sousse',
      governorate: 'Sousse',
      rib: '04 019 0088123456789 21',
      bankName: 'Attijari Bank Sousse',
      machinesCount: 8,
      workersCount: 12,
      dailyCapacityPieces: 500,
      status: 'ACTIVE' as const,
      score: 84.0,
      qualityScore: 85.0,
      deliveryScore: 82.8,
      onboardingChecklist: {
        rneVerified: true,
        patenteVerified: true,
        cnssVerified: false,
        ribVerified: true,
        contractSigned: true,
        sampleApproved: true,
      },
      notes: 'Sérigraphie rapide sur t-shirts, polos et tabliers.',
    },
    {
      code: 'ST-005',
      companyName: 'Atelier Carthage Couture',
      specialties: ['Confection', 'Tabliers & Coiffure', 'Finition'],
      matriculeFiscal: '1298744/E/M/000',
      rne: 'B0120141122',
      contactName: 'Amel Jaziri',
      contactPhone: '+216 71 780 340',
      whatsappPhone: '21655780340',
      contactEmail: 'amel@carthagecouture.tn',
      address: 'Charguia 2, Tunis',
      governorate: 'Tunis',
      rib: '14 005 0011223344556 88',
      bankName: 'BH Bank Charguia',
      machinesCount: 18,
      workersCount: 22,
      dailyCapacityPieces: 150,
      status: 'ACTIVE' as const,
      score: 90.3,
      qualityScore: 91.0,
      deliveryScore: 89.4,
      onboardingChecklist: {
        rneVerified: true,
        patenteVerified: true,
        cnssVerified: true,
        ribVerified: true,
        contractSigned: true,
        sampleApproved: true,
      },
      notes: 'Proximité Tunis, idéal pour commandes urgentes et petites séries.',
    },
    {
      code: 'ST-006',
      companyName: 'Cap Bon Confection Pro',
      specialties: ['Confection', 'Blouses médicales', 'Femme de service'],
      matriculeFiscal: '1712399/F/M/000',
      rne: 'B0520208844',
      contactName: 'Walid Maalej',
      contactPhone: '+216 72 286 900',
      whatsappPhone: '21699286900',
      contactEmail: 'walid@capbonpro.tn',
      address: 'Zone Industrielle Nabeul',
      governorate: 'Nabeul',
      rib: '01 032 0077889900112 34',
      bankName: 'ATB Nabeul',
      machinesCount: 24,
      workersCount: 29,
      dailyCapacityPieces: 200,
      status: 'ACTIVE' as const,
      score: 77.6,
      qualityScore: 79.0,
      deliveryScore: 75.9,
      onboardingChecklist: {
        rneVerified: true,
        patenteVerified: true,
        cnssVerified: true,
        ribVerified: true,
        contractSigned: false,
        sampleApproved: true,
      },
      notes: 'Bon rapport qualité/prix, surveiller les délais en haute saison.',
    },
    {
      code: 'ST-007',
      companyName: 'Ben Arous Finition & Repassage',
      specialties: ['Finition', 'Confection', 'Tabliers & Coiffure'],
      matriculeFiscal: '1589012/G/M/000',
      rne: 'B0220185510',
      contactName: 'Fethi Oueslati',
      contactPhone: '+216 71 384 210',
      whatsappPhone: '21629384210',
      contactEmail: 'fethi@bafinition.tn',
      address: 'Zone Industrielle Mégrine, Ben Arous',
      governorate: 'Ben Arous',
      rib: '08 011 0066554433221 09',
      bankName: 'BIAT Mégrine',
      machinesCount: 15,
      workersCount: 19,
      dailyCapacityPieces: 180,
      status: 'SUSPENDED' as const,
      score: 62.4,
      qualityScore: 65.0,
      deliveryScore: 59.2,
      onboardingChecklist: {
        rneVerified: true,
        patenteVerified: false,
        cnssVerified: false,
        ribVerified: true,
        contractSigned: true,
        sampleApproved: true,
      },
      notes: 'Suspendu temporairement suite à deux retards consécutifs et attestation CNSS expirée.',
    },
    {
      code: 'ST-008',
      companyName: 'Mahdia Maille & Pulls',
      specialties: ['T-shirts & Pulls', 'Confection', 'Broderie'],
      matriculeFiscal: '1405623/H/M/000',
      rne: 'B1220167799',
      contactName: 'Mourad Khelifi',
      contactPhone: '+216 73 694 115',
      whatsappPhone: '21650694115',
      contactEmail: 'mourad@mahdiamaille.tn',
      address: 'Route de Sfax, Mahdia',
      governorate: 'Mahdia',
      rib: '03 045 0099887766554 63',
      bankName: 'BNA Mahdia',
      machinesCount: 30,
      workersCount: 38,
      dailyCapacityPieces: 300,
      status: 'ACTIVE' as const,
      score: 86.5,
      qualityScore: 88.0,
      deliveryScore: 84.7,
      onboardingChecklist: {
        rneVerified: true,
        patenteVerified: true,
        cnssVerified: true,
        ribVerified: true,
        contractSigned: true,
        sampleApproved: true,
      },
      notes: 'Spécialiste maille, polos et pulls polaires pour entreprises.',
    },
  ];

  const subcontractors = [];
  for (const sc of subcontractorsData) {
    const record = await prisma.subcontractor.upsert({
      where: { code: sc.code },
      update: sc,
      create: sc,
    });
    subcontractors.push(record);
  }

  // 2. Users (1 Admin, 1 per internal role, 2 Subcontractor portal users)
  const usersData = [
    {
      email: 'admin@tenuepro.tn',
      name: 'Youssef Ben Ali',
      role: 'ADMIN' as const,
      phone: '+216 71 100 001',
      passwordHash,
    },
    {
      email: 'production@tenuepro.tn',
      name: 'Meriem Mansour',
      role: 'PRODUCTION_MANAGER' as const,
      phone: '+216 71 100 002',
      passwordHash,
    },
    {
      email: 'qualite@tenuepro.tn',
      name: 'Sami Khadraoui',
      role: 'QUALITY_CONTROLLER' as const,
      phone: '+216 71 100 003',
      passwordHash,
    },
    {
      email: 'magasin@tenuepro.tn',
      name: 'Rami Trabelsi',
      role: 'STOREKEEPER' as const,
      phone: '+216 71 100 004',
      passwordHash,
    },
    {
      email: 'compta@tenuepro.tn',
      name: 'Ines Chaabane',
      role: 'ACCOUNTANT' as const,
      phone: '+216 71 100 005',
      passwordHash,
    },
    {
      email: 'atelier.elamen@tenuepro.tn',
      name: 'Kamel Ben Salem (El Amen)',
      role: 'SUBCONTRACTOR' as const,
      phone: '+216 98 460 120',
      subcontractorId: subcontractors[0].id,
      passwordHash,
    },
    {
      email: 'atelier.sfax@tenuepro.tn',
      name: 'Sonia Triki (Sfax Broderie)',
      role: 'SUBCONTRACTOR' as const,
      phone: '+216 22 228 410',
      subcontractorId: subcontractors[2].id,
      passwordHash,
    },
  ];

  const users: Record<string, { id: string; email: string }> = {};
  for (const u of usersData) {
    const rec = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        name: u.name,
        role: u.role,
        phone: u.phone,
        subcontractorId: u.subcontractorId ?? null,
      },
      create: u,
    });
    users[u.email] = rec;
  }

  // 3. Subcontractor Documents (including expiring within 30 days)
  const now = new Date();
  const in12Days = new Date(now.getTime() + 12 * 86400000);
  const in25Days = new Date(now.getTime() + 25 * 86400000);
  const in180Days = new Date(now.getTime() + 180 * 86400000);
  const past5Days = new Date(now.getTime() - 5 * 86400000);

  const existingDocsCount = await prisma.subcontractorDocument.count();
  if (existingDocsCount === 0) {
    await prisma.subcontractorDocument.createMany({
      data: [
        {
          subcontractorId: subcontractors[0].id,
          type: 'RNE',
          title: 'Extrait RNE 2026 - El Amen',
          filePath: 'subcontractors/st-001/rne-2026.pdf',
          mimeType: 'application/pdf',
          expiryDate: in180Days,
          verified: true,
        },
        {
          subcontractorId: subcontractors[0].id,
          type: 'CNSS',
          title: 'Attestation CNSS Trimestrielle',
          filePath: 'subcontractors/st-001/cnss-q4.pdf',
          mimeType: 'application/pdf',
          expiryDate: in12Days,
          verified: true,
        },
        {
          subcontractorId: subcontractors[1].id,
          type: 'ASSURANCE',
          title: 'Police Assurance Atelier Ksar Hellal',
          filePath: 'subcontractors/st-002/assurance.pdf',
          mimeType: 'application/pdf',
          expiryDate: in25Days,
          verified: true,
        },
        {
          subcontractorId: subcontractors[6].id,
          type: 'CNSS',
          title: 'Attestation CNSS (Expirée)',
          filePath: 'subcontractors/st-007/cnss-expired.pdf',
          mimeType: 'application/pdf',
          expiryDate: past5Days,
          verified: false,
        },
      ],
    });
  }

  // 4. Materials
  const materialsData = [
    { code: 'MAT-GAB-BL', name: 'Gabardine 240g/m² Blanc', category: 'FABRIC' as const, unit: 'METER' as const, color: 'Blanc', currentStock: 1250, minStock: 300, unitCost: 12.5, supplier: 'SITEX Ksar Hellal' },
    { code: 'MAT-GAB-NR', name: 'Gabardine 240g/m² Noir', category: 'FABRIC' as const, unit: 'METER' as const, color: 'Noir', currentStock: 980, minStock: 250, unitCost: 13.0, supplier: 'SITEX Ksar Hellal' },
    { code: 'MAT-GAB-BM', name: 'Gabardine 260g/m² Bleu Marine', category: 'FABRIC' as const, unit: 'METER' as const, color: 'Bleu Marine', currentStock: 1420, minStock: 300, unitCost: 13.8, supplier: 'SITEX Ksar Hellal' },
    { code: 'MAT-POP-BL', name: 'Popeline Polycoton Médical Bleu Ciel', category: 'FABRIC' as const, unit: 'METER' as const, color: 'Bleu Ciel', currentStock: 640, minStock: 200, unitCost: 9.5, supplier: 'Tissu Tunisie Sousse' },
    { code: 'MAT-PIQ-RD', name: 'Maille Piquée 210g Rouge Tenue Pro', category: 'FABRIC' as const, unit: 'KG' as const, color: 'Rouge', currentStock: 185, minStock: 60, unitCost: 26.0, supplier: 'Maille Sahel' },
    { code: 'MAT-ZIP-60', name: 'Fermeture Éclair YKK 60cm Renforcée', category: 'ZIPPER' as const, unit: 'PIECE' as const, color: 'Noir', currentStock: 1500, minStock: 300, unitCost: 1.8, supplier: 'Mercerie Centrale Tunis' },
    { code: 'MAT-BTN-PR', name: 'Boutons Pression Inox 12mm', category: 'BUTTON' as const, unit: 'PIECE' as const, color: 'Argent', currentStock: 8500, minStock: 1500, unitCost: 0.25, supplier: 'Mercerie Centrale Tunis' },
    { code: 'MAT-ETQ-TP', name: 'Étiquettes Tissées Logo Tenue Pro', category: 'LABEL' as const, unit: 'PIECE' as const, color: 'Rouge/Blanc', currentStock: 12000, minStock: 2000, unitCost: 0.15, supplier: 'LabelPro Tunis' },
    { code: 'MAT-FIL-BR', name: 'Fil à Broder Polyester 5000m', category: 'THREAD' as const, unit: 'SPOOL' as const, color: 'Assorti', currentStock: 140, minStock: 30, unitCost: 8.5, supplier: 'Mercerie Sfax' },
  ];

  const materials = [];
  for (const m of materialsData) {
    const rec = await prisma.material.upsert({
      where: { code: m.code },
      update: m,
      create: m,
    });
    materials.push(rec);
  }

  // 5. Product Models + BOM + Nomenclature & Operations
  const defaultOpsStandard = [
    { step: 1, name: 'Coupe & thermocollage col/parementures', assignedTo: 'SUBCONTRACTOR', description: 'Selon patron Tenue Pro et tolérance ±0.5cm' },
    { step: 2, name: 'Assemblage corps, manches & poches', assignedTo: 'SUBCONTRACTOR', description: 'Surjet 5 fils + piqûre double renforcée' },
    { step: 3, name: 'Pose boutons / fermetures & étiquettes', assignedTo: 'SUBCONTRACTOR', description: 'Étiquette marque Tenue Pro centrée au col' },
    { step: 4, name: 'Broderie / Impression logo', assignedTo: 'SUBCONTRACTOR', description: 'Gabarit poitrine gauche selon BAT' },
    { step: 5, name: 'Finition & coupe-fils', assignedTo: 'SUBCONTRACTOR', description: 'Nettoyage complet sans fils apparents' },
    { step: 6, name: 'Repassage vapeur', assignedTo: 'SUBCONTRACTOR', description: 'Pliage propre par taille' },
    { step: 7, name: 'Emballage individuel sous sachet', assignedTo: 'SUBCONTRACTOR', description: 'Sachet polyéthylène + sticker taille' },
  ];

  const modelsData = [
    {
      code: 'MOD-MED-01',
      name: 'Blouse Médicale Unisexe Col V',
      category: 'MEDICAL' as const,
      description: 'Blouse médicale respirante avec 3 poches et broderie logo clinique.',
      hasEmbroidery: true,
      hasPrinting: false,
      defaultUnitPrice: 14.5,
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      colors: ['Blanc', 'Bleu Ciel', 'Vert Bloc'],
      defaultNomenclature: [
        { component: 'Popeline Polycoton Médical (devant, dos, manches, 3 poches)', category: 'Tissu', quantityPerPiece: 1.65, unit: 'mètre', suppliedBy: 'TENUE_PRO', notes: 'Coupe selon patronage fourni' },
        { component: 'Thermocollant encolure Col V', category: 'Entoilage', quantityPerPiece: 0.15, unit: 'mètre', suppliedBy: 'TENUE_PRO' },
        { component: 'Étiquette tissée Tenue Pro + puce taille', category: 'Étiquetage', quantityPerPiece: 2, unit: 'pièce', suppliedBy: 'TENUE_PRO' },
        { component: 'Fil couture & broderie assorti', category: 'Mercerie', quantityPerPiece: 1, unit: 'lot', suppliedBy: 'SUBCONTRACTOR' },
        { component: 'Sachet individuel + sticker code-barres', category: 'Emballage', quantityPerPiece: 1, unit: 'pièce', suppliedBy: 'TENUE_PRO' },
      ],
      defaultOperations: defaultOpsStandard,
    },
    {
      code: 'MOD-CHF-01',
      name: 'Veste de Chef Double Boutonnage',
      category: 'CHEF' as const,
      description: 'Veste de cuisine professionnelle manches longues, boutons pression cachés.',
      hasEmbroidery: true,
      hasPrinting: false,
      defaultUnitPrice: 18.0,
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      colors: ['Blanc', 'Noir'],
      defaultNomenclature: [
        { component: 'Gabardine 240g/m² (corps double pan, col officier, manches)', category: 'Tissu', quantityPerPiece: 1.85, unit: 'mètre', suppliedBy: 'TENUE_PRO' },
        { component: 'Boutons pression Inox 12mm (double rangée)', category: 'Boutons', quantityPerPiece: 10, unit: 'pièce', suppliedBy: 'TENUE_PRO', notes: 'Vérifier alignement et sertissage ferme' },
        { component: 'Thermocollant col officier & patte boutonnage', category: 'Entoilage', quantityPerPiece: 0.25, unit: 'mètre', suppliedBy: 'TENUE_PRO' },
        { component: 'Étiquette marque Tenue Pro + taille', category: 'Étiquetage', quantityPerPiece: 2, unit: 'pièce', suppliedBy: 'TENUE_PRO' },
        { component: 'Sachet individuel d’emballage', category: 'Emballage', quantityPerPiece: 1, unit: 'pièce', suppliedBy: 'TENUE_PRO' },
      ],
      defaultOperations: defaultOpsStandard,
    },
    {
      code: 'MOD-TAB-01',
      name: 'Tablier Coiffure & Esthétique Imperméable',
      category: 'COIFFURE' as const,
      description: 'Tablier coupe moderne avec boucle réglable et impression logo.',
      hasEmbroidery: false,
      hasPrinting: true,
      defaultUnitPrice: 9.0,
      sizes: ['TU'],
      colors: ['Noir', 'Bordeaux'],
      defaultNomenclature: [
        { component: 'Gabardine traitée déperlante (tablier + poche centrale)', category: 'Tissu', quantityPerPiece: 0.95, unit: 'mètre', suppliedBy: 'TENUE_PRO' },
        { component: 'Boucle métal réglable tour de cou + œillets', category: 'Accessoire', quantityPerPiece: 2, unit: 'pièce', suppliedBy: 'TENUE_PRO' },
        { component: 'Étiquette tissée Tenue Pro', category: 'Étiquetage', quantityPerPiece: 1, unit: 'pièce', suppliedBy: 'TENUE_PRO' },
        { component: 'Sachet individuel', category: 'Emballage', quantityPerPiece: 1, unit: 'pièce', suppliedBy: 'TENUE_PRO' },
      ],
      defaultOperations: defaultOpsStandard.map((op) =>
        op.step === 7 ? { ...op, assignedTo: 'TENUE_PRO', description: 'Emballage effectué en interne chez Tenue Pro après contrôle' } : op
      ),
    },
    {
      code: 'MOD-IND-01',
      name: 'Combinaison Industrielle Haute Résistance',
      category: 'INDUSTRIEL' as const,
      description: 'Combinaison intégrale gabardine 260g, double zip et bandes réfléchissantes.',
      hasEmbroidery: true,
      hasPrinting: true,
      defaultUnitPrice: 24.0,
      sizes: ['M', 'L', 'XL', 'XXL', '3XL'],
      colors: ['Bleu Marine', 'Gris Anthracite'],
      defaultNomenclature: [
        { component: 'Gabardine 260g/m² haute résistance', category: 'Tissu', quantityPerPiece: 2.8, unit: 'mètre', suppliedBy: 'TENUE_PRO' },
        { component: 'Fermeture éclair YKK 60cm double curseur', category: 'Fermeture', quantityPerPiece: 1, unit: 'pièce', suppliedBy: 'TENUE_PRO' },
        { component: 'Bande réfléchissante 5cm (bras & jambes)', category: 'Accessoire', quantityPerPiece: 2.4, unit: 'mètre', suppliedBy: 'TENUE_PRO' },
        { component: 'Boutons pression cachés (poignets & poches)', category: 'Boutons', quantityPerPiece: 6, unit: 'pièce', suppliedBy: 'TENUE_PRO' },
        { component: 'Étiquette tissée Tenue Pro + taille', category: 'Étiquetage', quantityPerPiece: 2, unit: 'pièce', suppliedBy: 'TENUE_PRO' },
      ],
      defaultOperations: defaultOpsStandard,
    },
    {
      code: 'MOD-POL-01',
      name: 'Polo Piqué Travail Brodé',
      category: 'TSHIRT_PULL' as const,
      description: 'Polo 210g maille piquée avec broderie cœur et dos.',
      hasEmbroidery: true,
      hasPrinting: false,
      defaultUnitPrice: 11.5,
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      colors: ['Rouge', 'Noir', 'Bleu Marine'],
      defaultNomenclature: [
        { component: 'Maille Piquée 210g/m²', category: 'Tissu', quantityPerPiece: 0.35, unit: 'kg', suppliedBy: 'TENUE_PRO' },
        { component: 'Col & bord-côte manches tricotés', category: 'Accessoire', quantityPerPiece: 1, unit: 'jeu', suppliedBy: 'TENUE_PRO' },
        { component: 'Boutons polo 2 trous assortis', category: 'Boutons', quantityPerPiece: 3, unit: 'pièce', suppliedBy: 'TENUE_PRO' },
        { component: 'Étiquette tissée Tenue Pro', category: 'Étiquetage', quantityPerPiece: 1, unit: 'pièce', suppliedBy: 'TENUE_PRO' },
      ],
      defaultOperations: defaultOpsStandard,
    },
    {
      code: 'MOD-FDS-01',
      name: 'Tunique Femme de Service Hôtellerie',
      category: 'FEMME_DE_SERVICE' as const,
      description: 'Tunique cintrée facile d’entretien avec passepoil contrasté.',
      hasEmbroidery: true,
      hasPrinting: false,
      defaultUnitPrice: 13.0,
      sizes: ['S', 'M', 'L', 'XL'],
      colors: ['Bleu Marine', 'Bordeaux', 'Blanc'],
      defaultNomenclature: [
        { component: 'Tissu Polycoton sergé léger', category: 'Tissu', quantityPerPiece: 1.5, unit: 'mètre', suppliedBy: 'TENUE_PRO' },
        { component: 'Passepoil satiné contrasté', category: 'Mercerie', quantityPerPiece: 1.2, unit: 'mètre', suppliedBy: 'TENUE_PRO' },
        { component: 'Boutons pression ou zip dos invisible', category: 'Fermeture', quantityPerPiece: 1, unit: 'pièce', suppliedBy: 'TENUE_PRO' },
        { component: 'Étiquette tissée Tenue Pro', category: 'Étiquetage', quantityPerPiece: 1, unit: 'pièce', suppliedBy: 'TENUE_PRO' },
      ],
      defaultOperations: defaultOpsStandard,
    },
  ];

  const productModels = [];
  for (const pm of modelsData) {
    const rec = await prisma.productModel.upsert({
      where: { code: pm.code },
      update: pm,
      create: pm,
    });
    productModels.push(rec);
  }

  // BOM Items
  const bomPairs = [
    { modelIdx: 0, matIdx: 3, qty: 1.65, waste: 5 },
    { modelIdx: 0, matIdx: 7, qty: 1, waste: 2 },
    { modelIdx: 1, matIdx: 0, qty: 1.85, waste: 6 },
    { modelIdx: 1, matIdx: 6, qty: 10, waste: 2 },
    { modelIdx: 1, matIdx: 7, qty: 1, waste: 2 },
    { modelIdx: 2, matIdx: 1, qty: 0.95, waste: 5 },
    { modelIdx: 2, matIdx: 7, qty: 1, waste: 2 },
    { modelIdx: 3, matIdx: 2, qty: 2.8, waste: 7 },
    { modelIdx: 3, matIdx: 5, qty: 1, waste: 2 },
    { modelIdx: 3, matIdx: 7, qty: 1, waste: 2 },
    { modelIdx: 4, matIdx: 4, qty: 0.35, waste: 6 },
    { modelIdx: 4, matIdx: 7, qty: 1, waste: 2 },
  ];

  for (const b of bomPairs) {
    await prisma.bomItem.upsert({
      where: {
        productModelId_materialId: {
          productModelId: productModels[b.modelIdx].id,
          materialId: materials[b.matIdx].id,
        },
      },
      update: { quantityPerPiece: b.qty, wastePercent: b.waste },
      create: {
        productModelId: productModels[b.modelIdx].id,
        materialId: materials[b.matIdx].id,
        quantityPerPiece: b.qty,
        wastePercent: b.waste,
      },
    });
  }

  // 6. Client Orders
  const clientOrdersData = [
    { reference: 'CLI-2026-041', clientName: 'Clinique Les Jasmins Tunis', clientPhone: '+216 71 940 000', totalQuantity: 450, deadline: new Date(now.getTime() + 18 * 86400000) },
    { reference: 'CLI-2026-042', clientName: 'Hôtel La Cigale Tabarka', clientPhone: '+216 78 670 000', totalQuantity: 320, deadline: new Date(now.getTime() + 10 * 86400000) },
    { reference: 'CLI-2026-043', clientName: 'STEG Maintenance Industrielle', clientPhone: '+216 71 341 311', totalQuantity: 600, deadline: new Date(now.getTime() + 25 * 86400000) },
  ];
  const clientOrders = [];
  for (const co of clientOrdersData) {
    const rec = await prisma.clientOrder.upsert({
      where: { reference: co.reference },
      update: co,
      create: co,
    });
    clientOrders.push(rec);
  }

  // 7. 15 Subcontract Orders across various statuses
  const existingOrdersCount = await prisma.subcontractOrder.count();
  if (existingOrdersCount === 0) {
    const adminId = users['admin@tenuepro.tn'].id;
    const prodId = users['production@tenuepro.tn'].id;
    const qcId = users['qualite@tenuepro.tn'].id;
    const storeId = users['magasin@tenuepro.tn'].id;
    const accId = users['compta@tenuepro.tn'].id;

    const ordersSpec = [
      { num: 'CMD-2026-001', scIdx: 0, modIdx: 0, coIdx: 0, status: 'PAID' as const, qty: 200, delivered: 200, price: 14.5, offsetDays: -25, completedOffset: -27, priority: 'NORMAL' as const },
      { num: 'CMD-2026-002', scIdx: 1, modIdx: 3, coIdx: 2, status: 'INVOICED' as const, qty: 300, delivered: 300, price: 24.0, offsetDays: -12, completedOffset: -14, priority: 'HIGH' as const },
      { num: 'CMD-2026-003', scIdx: 2, modIdx: 4, coIdx: 1, status: 'DELIVERED' as const, qty: 180, delivered: 180, price: 11.5, offsetDays: -5, completedOffset: -6, priority: 'NORMAL' as const },
      { num: 'CMD-2026-004', scIdx: 0, modIdx: 1, coIdx: 1, status: 'INSPECTED' as const, qty: 150, delivered: 0, price: 18.0, offsetDays: 2, completedOffset: null, priority: 'HIGH' as const },
      { num: 'CMD-2026-005', scIdx: 4, modIdx: 2, coIdx: 1, status: 'READY_FOR_INSPECTION' as const, qty: 120, delivered: 0, price: 9.0, offsetDays: 3, completedOffset: null, priority: 'NORMAL' as const },
      { num: 'CMD-2026-006', scIdx: 0, modIdx: 0, coIdx: 0, status: 'IN_PRODUCTION' as const, qty: 250, delivered: 0, price: 14.5, offsetDays: -3, completedOffset: null, priority: 'URGENT' as const }, // LATE!
      { num: 'CMD-2026-007', scIdx: 1, modIdx: 3, coIdx: 2, status: 'IN_PRODUCTION' as const, qty: 300, delivered: 0, price: 24.0, offsetDays: 5, completedOffset: null, priority: 'HIGH' as const },
      { num: 'CMD-2026-008', scIdx: 5, modIdx: 5, coIdx: 1, status: 'IN_PRODUCTION' as const, qty: 160, delivered: 0, price: 13.0, offsetDays: -2, completedOffset: null, priority: 'URGENT' as const }, // LATE!
      { num: 'CMD-2026-009', scIdx: 7, modIdx: 4, coIdx: 2, status: 'MATERIAL_DELIVERED' as const, qty: 220, delivered: 0, price: 11.5, offsetDays: 8, completedOffset: null, priority: 'NORMAL' as const },
      { num: 'CMD-2026-010', scIdx: 2, modIdx: 1, coIdx: 1, status: 'ACCEPTED' as const, qty: 100, delivered: 0, price: 18.0, offsetDays: 11, completedOffset: null, priority: 'NORMAL' as const },
      { num: 'CMD-2026-011', scIdx: 3, modIdx: 2, coIdx: 1, status: 'SENT' as const, qty: 200, delivered: 0, price: 9.0, offsetDays: 14, completedOffset: null, priority: 'NORMAL' as const },
      { num: 'CMD-2026-012', scIdx: 0, modIdx: 5, coIdx: 0, status: 'SENT' as const, qty: 140, delivered: 0, price: 13.0, offsetDays: 16, completedOffset: null, priority: 'LOW' as const },
      { num: 'CMD-2026-013', scIdx: 4, modIdx: 0, coIdx: 0, status: 'DRAFT' as const, qty: 90, delivered: 0, price: 14.5, offsetDays: 20, completedOffset: null, priority: 'NORMAL' as const },
      { num: 'CMD-2026-014', scIdx: 5, modIdx: 4, coIdx: 2, status: 'REFUSED' as const, qty: 400, delivered: 0, price: 11.0, offsetDays: 9, completedOffset: null, priority: 'HIGH' as const },
      { num: 'CMD-2026-015', scIdx: 7, modIdx: 1, coIdx: 1, status: 'IN_PRODUCTION' as const, qty: 180, delivered: 60, price: 18.0, offsetDays: 4, completedOffset: null, priority: 'HIGH' as const },
    ];

    const createdOrders = [];
    for (const o of ordersSpec) {
      const deadline = new Date(now.getTime() + o.offsetDays * 86400000);
      const completedAt = o.completedOffset !== null ? new Date(now.getTime() + o.completedOffset * 86400000) : null;
      const matrix = {
        Blanc: { S: Math.round(o.qty * 0.15), M: Math.round(o.qty * 0.35), L: Math.round(o.qty * 0.3), XL: o.qty - Math.round(o.qty * 0.15) - Math.round(o.qty * 0.35) - Math.round(o.qty * 0.3) },
      };

      const mod = productModels[o.modIdx];
      const expectedCond =
        o.modIdx === 2
          ? ('NEEDS_PACKAGING' as const)
          : o.num === 'CMD-2026-008'
            ? ('NEEDS_FINITION' as const)
            : ('PACKED_READY' as const);

      const order = await prisma.subcontractOrder.create({
        data: {
          orderNumber: o.num,
          clientOrderId: clientOrders[o.coIdx].id,
          productModelId: mod.id,
          subcontractorId: subcontractors[o.scIdx].id,
          status: o.status,
          priority: o.priority,
          quantityMatrix: matrix,
          totalQuantity: o.qty,
          deliveredQuantity: o.delivered,
          unitPrice: o.price,
          totalAmount: o.qty * o.price,
          deadline,
          sentAt: o.status !== 'DRAFT' ? new Date(now.getTime() - 15 * 86400000) : null,
          acceptedAt: !['DRAFT', 'SENT', 'REFUSED'].includes(o.status) ? new Date(now.getTime() - 14 * 86400000) : null,
          completedAt,
          instructions: 'Respecter les tolérances de coupe et apposer l’étiquette tissée Tenue Pro au col.',
          expectedDeliveryCondition: expectedCond,
          orderNomenclature: mod.defaultNomenclature ?? undefined,
          assignedOperations: mod.defaultOperations ?? undefined,
          deliveryConditions:
            expectedCond === 'PACKED_READY'
              ? 'Livrer les pièces repassées, boutons posés, fils coupés et emballées individuellement par taille.'
              : expectedCond === 'NEEDS_PACKAGING'
                ? 'Livrer les pièces finies et repassées en vrac par taille (emballage assuré par Tenue Pro).'
                : 'Livrer les pièces assemblées ; pose des boutons pression et finition assurées par Tenue Pro.',
          nonComplianceConsequences:
            'En cas de pièces livrées sans emballage requis, avec boutons/accessoires manquants ou finition incomplète : retour atelier sous 48h aux frais du sous-traitant OU déduction de 2,50 TND/pièce + coût des accessoires manquants.',
          createdById: prodId,
          statusHistory: {
            create: [
              { fromStatus: null, toStatus: 'DRAFT', reason: 'Création de la commande', changedById: prodId },
              ...(o.status !== 'DRAFT'
                ? [{ fromStatus: 'DRAFT' as const, toStatus: o.status, reason: 'Mise à jour statut initial', changedById: prodId }]
                : []),
            ],
          },
          stages: {
            create: [
              {
                stage: 'COUPE',
                targetQuantity: o.qty,
                completedQuantity: ['IN_PRODUCTION', 'READY_FOR_INSPECTION', 'INSPECTED', 'DELIVERED', 'INVOICED', 'PAID'].includes(o.status) ? o.qty : 0,
                status: ['IN_PRODUCTION', 'READY_FOR_INSPECTION', 'INSPECTED', 'DELIVERED', 'INVOICED', 'PAID'].includes(o.status) ? 'COMPLETED' : 'PENDING',
              },
              {
                stage: 'ASSEMBLAGE',
                targetQuantity: o.qty,
                completedQuantity: ['READY_FOR_INSPECTION', 'INSPECTED', 'DELIVERED', 'INVOICED', 'PAID'].includes(o.status)
                  ? o.qty
                  : o.status === 'IN_PRODUCTION'
                    ? Math.round(o.qty * 0.65)
                    : 0,
                status: ['READY_FOR_INSPECTION', 'INSPECTED', 'DELIVERED', 'INVOICED', 'PAID'].includes(o.status)
                  ? 'COMPLETED'
                  : o.status === 'IN_PRODUCTION'
                    ? 'IN_PROGRESS'
                    : 'PENDING',
              },
              {
                stage: 'FINITION',
                targetQuantity: o.qty,
                completedQuantity: ['READY_FOR_INSPECTION', 'INSPECTED', 'DELIVERED', 'INVOICED', 'PAID'].includes(o.status) ? o.qty : 0,
                status: ['READY_FOR_INSPECTION', 'INSPECTED', 'DELIVERED', 'INVOICED', 'PAID'].includes(o.status) ? 'COMPLETED' : 'PENDING',
              },
              {
                stage: 'REPASSAGE',
                targetQuantity: o.qty,
                completedQuantity: ['INSPECTED', 'DELIVERED', 'INVOICED', 'PAID'].includes(o.status) ? o.qty : 0,
                status: ['INSPECTED', 'DELIVERED', 'INVOICED', 'PAID'].includes(o.status) ? 'COMPLETED' : 'PENDING',
              },
              {
                stage: 'EMBALLAGE',
                targetQuantity: o.qty,
                completedQuantity: ['DELIVERED', 'INVOICED', 'PAID'].includes(o.status) ? o.qty : 0,
                status: ['DELIVERED', 'INVOICED', 'PAID'].includes(o.status) ? 'COMPLETED' : 'PENDING',
              },
            ],
          },
        },
      });
      createdOrders.push(order);
    }

    // Material Movements
    await prisma.materialMovement.createMany({
      data: [
        { materialId: materials[3].id, subcontractorId: subcontractors[0].id, orderId: createdOrders[5].id, type: 'SENT', quantity: 430, confirmedBySubcontractor: true, confirmedAt: now, notes: 'Livraison tissu Popeline pour CMD-2026-006', createdById: storeId },
        { materialId: materials[2].id, subcontractorId: subcontractors[1].id, orderId: createdOrders[6].id, type: 'SENT', quantity: 900, confirmedBySubcontractor: true, confirmedAt: now, notes: 'Gabardine Bleu Marine pour CMD-2026-007', createdById: storeId },
        { materialId: materials[5].id, subcontractorId: subcontractors[1].id, orderId: createdOrders[6].id, type: 'SENT', quantity: 310, confirmedBySubcontractor: false, notes: 'Fermetures éclair YKK', createdById: storeId },
        { materialId: materials[3].id, subcontractorId: subcontractors[0].id, orderId: createdOrders[0].id, type: 'SENT', quantity: 350, confirmedBySubcontractor: true, confirmedAt: now, createdById: storeId },
        { materialId: materials[3].id, subcontractorId: subcontractors[0].id, orderId: createdOrders[0].id, type: 'CONSUMED', quantity: 338, confirmedBySubcontractor: true, createdById: storeId },
        { materialId: materials[3].id, subcontractorId: subcontractors[0].id, orderId: createdOrders[0].id, type: 'RETURNED', quantity: 10, confirmedBySubcontractor: true, createdById: storeId },
        { materialId: materials[3].id, subcontractorId: subcontractors[0].id, orderId: createdOrders[0].id, type: 'WASTE', quantity: 2, confirmedBySubcontractor: true, createdById: storeId },
      ],
    });

    // Quality Inspections
    await prisma.qualityInspection.createMany({
      data: [
        {
          inspectionNumber: 'QC-2026-001',
          orderId: createdOrders[0].id,
          subcontractorId: subcontractors[0].id,
          inspectorId: qcId,
          lotSize: 200,
          sampleSize: 32,
          aqlLevel: '2.5',
          maxAllowedDefects: 2,
          criticalDefects: 0,
          majorDefects: 0,
          minorDefects: 1,
          checklist: { coutures: true, mesures: true, broderie: true, etiquettes: true, repassage: true, emballage: true },
          defects: [{ type: 'Fil non coupé', severity: 'MINOR', count: 1 }],
          photoPaths: [],
          decision: 'ACCEPTED',
          inspectedAt: new Date(now.getTime() - 26 * 86400000),
        },
        {
          inspectionNumber: 'QC-2026-002',
          orderId: createdOrders[3].id,
          subcontractorId: subcontractors[0].id,
          inspectorId: qcId,
          lotSize: 150,
          sampleSize: 20,
          aqlLevel: '2.5',
          maxAllowedDefects: 1,
          criticalDefects: 0,
          majorDefects: 1,
          minorDefects: 2,
          checklist: { coutures: true, mesures: true, broderie: true, etiquettes: true, repassage: true, emballage: true },
          defects: [{ type: 'Bouton pression mal aligné', severity: 'MAJOR', count: 1 }],
          photoPaths: [],
          decision: 'ACCEPTED',
          inspectedAt: new Date(now.getTime() - 2 * 86400000),
        },
        {
          inspectionNumber: 'QC-2026-003',
          orderId: createdOrders[7].id,
          subcontractorId: subcontractors[5].id,
          inspectorId: qcId,
          lotSize: 160,
          sampleSize: 32,
          aqlLevel: '2.5',
          maxAllowedDefects: 2,
          criticalDefects: 0,
          majorDefects: 4,
          minorDefects: 3,
          checklist: { coutures: false, mesures: true, broderie: false, etiquettes: true, repassage: false, emballage: true },
          defects: [
            { type: 'Broderie décalée', severity: 'MAJOR', count: 3 },
            { type: 'Couture latérale décousue', severity: 'MAJOR', count: 1 },
          ],
          photoPaths: [],
          decision: 'REWORK',
          nonConformityReport: 'Décalage de broderie constaté sur 3 pièces et défaut de surjet latéral.',
          correctiveAction: 'Reprise des coutures et vérification du gabarit de broderie avant re-contrôle.',
          inspectedAt: new Date(now.getTime() - 1 * 86400000),
        },
      ],
    });

    // Price Lists
    await prisma.subcontractorPriceList.createMany({
      data: [
        { subcontractorId: subcontractors[0].id, productModelId: productModels[0].id, operation: 'Confection complète + finition', unitPrice: 14.5 },
        { subcontractorId: subcontractors[0].id, productModelId: productModels[1].id, operation: 'Confection veste chef', unitPrice: 18.0 },
        { subcontractorId: subcontractors[1].id, productModelId: productModels[3].id, operation: 'Confection combinaison industrielle', unitPrice: 24.0 },
        { subcontractorId: subcontractors[2].id, productModelId: productModels[4].id, operation: 'Broderie logo cœur + dos', unitPrice: 3.2 },
        { subcontractorId: subcontractors[3].id, productModelId: productModels[2].id, operation: 'Sérigraphie 2 couleurs', unitPrice: 2.5 },
      ],
    });

    // Invoices, Payments, Deductions
    const inv1 = await prisma.invoice.create({
      data: {
        invoiceNumber: 'FAC-2026-001',
        subcontractorId: subcontractors[0].id,
        orderId: createdOrders[0].id,
        issueDate: new Date(now.getTime() - 24 * 86400000),
        dueDate: new Date(now.getTime() - 5 * 86400000),
        subtotal: 2900,
        taxRate: 19,
        taxAmount: 551,
        deductionsTotal: 0,
        totalAmount: 3451,
        paidAmount: 3451,
        status: 'PAID',
      },
    });

    await prisma.payment.create({
      data: {
        invoiceId: inv1.id,
        subcontractorId: subcontractors[0].id,
        amount: 3451,
        paymentDate: new Date(now.getTime() - 10 * 86400000),
        method: 'VIREMENT',
        reference: 'VIR-BIAT-20260412',
        recordedById: accId,
      },
    });

    const inv2 = await prisma.invoice.create({
      data: {
        invoiceNumber: 'FAC-2026-002',
        subcontractorId: subcontractors[1].id,
        orderId: createdOrders[1].id,
        issueDate: new Date(now.getTime() - 10 * 86400000),
        dueDate: new Date(now.getTime() + 5 * 86400000),
        subtotal: 7200,
        taxRate: 19,
        taxAmount: 1368,
        deductionsTotal: 150,
        totalAmount: 8418,
        paidAmount: 4000,
        status: 'PARTIALLY_PAID',
      },
    });

    await prisma.payment.create({
      data: {
        invoiceId: inv2.id,
        subcontractorId: subcontractors[1].id,
        amount: 4000,
        paymentDate: new Date(now.getTime() - 3 * 86400000),
        method: 'CHEQUE',
        reference: 'CHQ-AMEN-88412',
        recordedById: accId,
      },
    });

    await prisma.deduction.create({
      data: {
        invoiceId: inv2.id,
        orderId: createdOrders[1].id,
        subcontractorId: subcontractors[1].id,
        reason: 'LOST_MATERIAL',
        amount: 150,
        description: 'Perte non justifiée de 11m de gabardine Bleu Marine',
        createdById: accId,
      },
    });

    await prisma.invoice.create({
      data: {
        invoiceNumber: 'FAC-2026-003',
        subcontractorId: subcontractors[2].id,
        orderId: createdOrders[2].id,
        issueDate: new Date(now.getTime() - 4 * 86400000),
        dueDate: new Date(now.getTime() + 26 * 86400000),
        subtotal: 2070,
        taxRate: 19,
        taxAmount: 393.3,
        deductionsTotal: 0,
        totalAmount: 2463.3,
        paidAmount: 0,
        status: 'PENDING',
      },
    });

    // Comments
    await prisma.comment.createMany({
      data: [
        { orderId: createdOrders[5].id, authorId: prodId, content: 'Bonjour Kamel, pouvez-vous confirmer l’avancement de l’assemblage pour la clinique Les Jasmins ?', isInternal: false },
        { orderId: createdOrders[5].id, authorId: users['atelier.elamen@tenuepro.tn'].id, content: 'Bonjour Meriem, 165 pièces assemblées ce matin, nous terminons les finitions demain.', isInternal: false },
        { orderId: createdOrders[7].id, authorId: qcId, content: 'Reprise demandée sur 4 pièces suite au contrôle AQL.', isInternal: false },
      ],
    });

    // Notifications
    await prisma.notification.createMany({
      data: [
        { userId: adminId, type: 'LATE_ORDER', title: 'Commande en retard : CMD-2026-006', message: 'La commande CMD-2026-006 (Atelier El Amen) a dépassé sa date limite.', link: `/orders/${createdOrders[5].id}` },
        { userId: prodId, type: 'LATE_ORDER', title: 'Commande en retard : CMD-2026-008', message: 'La commande CMD-2026-008 (Cap Bon Confection) est en retard de 2 jours.', link: `/orders/${createdOrders[7].id}` },
        { userId: adminId, type: 'EXPIRING_DOC', title: 'Document expirant bientôt', message: 'L’attestation CNSS de Atelier El Amen expire dans 12 jours.', link: `/subcontractors/${subcontractors[0].id}` },
        { userId: prodId, type: 'QUALITY_ISSUE', title: 'Reprise qualité demandée (QC-2026-003)', message: 'Inspection QC-2026-003 sur CMD-2026-008 : décision REWORK.', link: `/quality` },
        { userId: accId, type: 'PAYMENT_DUE', title: 'Échéance facture FAC-2026-002', message: 'Solde de 4 418,00 TND dû dans 5 jours à Ksar Hellal Textile.', link: `/finances` },
      ],
    });
  }

  // Backfill nomenclature, operations, and delivery conditions on existing seeded orders
  const allOrders = await prisma.subcontractOrder.findMany({
    include: { productModel: true, deliveries: true },
  });
  for (const ord of allOrders) {
    if (!ord.orderNomenclature || !ord.assignedOperations) {
      const cond =
        ord.productModel.code === 'MOD-TAB-01'
          ? ('NEEDS_PACKAGING' as const)
          : ord.orderNumber === 'CMD-2026-008'
            ? ('NEEDS_FINITION' as const)
            : ('PACKED_READY' as const);
      await prisma.subcontractOrder.update({
        where: { id: ord.id },
        data: {
          expectedDeliveryCondition: cond,
          orderNomenclature: ord.productModel.defaultNomenclature ?? undefined,
          assignedOperations: ord.productModel.defaultOperations ?? undefined,
          deliveryConditions:
            cond === 'PACKED_READY'
              ? 'Livrer les pièces repassées, boutons posés, fils coupés et emballées individuellement par taille.'
              : cond === 'NEEDS_PACKAGING'
                ? 'Livrer les pièces finies et repassées en vrac par taille (emballage assuré par Tenue Pro).'
                : 'Livrer les pièces assemblées ; pose des boutons et finition assurées par Tenue Pro.',
          nonComplianceConsequences:
            'En cas de pièces livrées sans emballage requis, avec boutons/accessoires manquants ou finition incomplète : retour atelier sous 48h aux frais du sous-traitant OU déduction de 2,50 TND/pièce + coût des accessoires manquants.',
        },
      });
    }
    if (ord.orderNumber === 'CMD-2026-015' && ord.deliveries.length === 0) {
      await prisma.deliveryRecord.create({
        data: {
          orderId: ord.id,
          deliveryNumber: 'BL-2026-0001',
          quantity: 60,
          isPartial: true,
          receivedCondition: 'INCOMPLETE_MISSING_PARTS',
          isConditionCompliant: false,
          missingDetails: [
            { item: 'Boutons pression Inox 12mm', missingQty: 18, notes: 'Manquants sur 6 vestes (3 boutons/pièce)' },
            { item: 'Emballage sachet individuel', missingQty: 60, notes: 'Lot livré en vrac sans sachets' },
          ],
          consequenceApplied: 'INTERNAL_FINITION_DEDUCTION',
          deductionAmount: 90,
          notes: '1er lot reçu partiellement non conforme : boutons posés et emballage effectués en interne Tenue Pro.',
        },
      });
    }
  }

  // App Settings
  await prisma.appSetting.upsert({
    where: { key: 'company' },
    update: {},
    create: {
      key: 'company',
      value: {
        name: 'Tenue Pro',
        tagline: 'Impression Logo disponible — Tenues professionnelles & uniformes en Tunisie',
        announcementBar: 'Impression Logo disponible • Suivi Sous-traitants Tenue Pro',
        email: 'contact@tenuepro.tn',
        phone: '+216 71 000 000',
        whatsapp: '21671000000',
        address: 'Tunis, Tunisie',
        matriculeFiscal: '1234567/A/M/000',
        defaultLocale: 'fr',
        logoPath: '/tenuepro-logo.svg',
      },
    },
  });

  console.log('Seed completed successfully!');
  console.log('Demo accounts (password: TenuePro2026!):');
  console.log('  ADMIN:              admin@tenuepro.tn');
  console.log('  PRODUCTION_MANAGER: production@tenuepro.tn');
  console.log('  QUALITY_CONTROLLER: qualite@tenuepro.tn');
  console.log('  STOREKEEPER:        magasin@tenuepro.tn');
  console.log('  ACCOUNTANT:         compta@tenuepro.tn');
  console.log('  SUBCONTRACTOR 1:    atelier.elamen@tenuepro.tn');
  console.log('  SUBCONTRACTOR 2:    atelier.sfax@tenuepro.tn');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
