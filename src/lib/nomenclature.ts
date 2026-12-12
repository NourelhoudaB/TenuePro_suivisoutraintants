import type { DeliveryCondition } from '@prisma/client';

export interface NomenclatureItem {
  component: string;
  category: string;
  quantityPerPiece: number;
  unit: string;
  suppliedBy: 'TENUE_PRO' | 'SUBCONTRACTOR';
  notes?: string;
}

export interface PieceOperationItem {
  step: number;
  name: string;
  assignedTo: 'SUBCONTRACTOR' | 'TENUE_PRO';
  description?: string;
}

export interface MissingDeliveryItem {
  item: string;
  missingQty: number;
  notes?: string;
}

export const DELIVERY_CONDITION_LABELS_FR: Record<DeliveryCondition, string> = {
  PACKED_READY: 'Emballées et finies (prêtes à livrer au client)',
  NEEDS_PACKAGING: 'Finies & repassées (emballage à faire chez Tenue Pro)',
  NEEDS_FINITION: 'Assemblées (finition, boutons/coupe-fils à faire chez Tenue Pro)',
  SEMI_FINISHED: 'Semi-finies (assemblage partiel uniquement)',
  INCOMPLETE_MISSING_PARTS: 'Incomplètes (éléments / accessoires manquants)',
};

export const DELIVERY_CONDITION_BADGE: Record<
  DeliveryCondition,
  'success' | 'warning' | 'danger' | 'info' | 'neutral'
> = {
  PACKED_READY: 'success',
  NEEDS_PACKAGING: 'info',
  NEEDS_FINITION: 'warning',
  SEMI_FINISHED: 'neutral',
  INCOMPLETE_MISSING_PARTS: 'danger',
};

export const CONSEQUENCE_LABELS_FR: Record<string, string> = {
  NONE: 'Aucune pénalité (livraison conforme)',
  RETURN_FOR_REWORK: 'Retour atelier pour reprise à la charge du sous-traitant (48h)',
  INTERNAL_FINITION_DEDUCTION: 'Finition réalisée par Tenue Pro + déduction sur facture',
  INTERNAL_PACKAGING_DEDUCTION: 'Emballage réalisé par Tenue Pro + déduction sur facture',
  MISSING_PARTS_CHARGEBACK: 'Facturation / déduction des accessoires manquants (boutons, zip, étiquettes)',
};

export const DEFAULT_CONSEQUENCE_BY_CONDITION: Record<DeliveryCondition, string> = {
  PACKED_READY:
    'Si les pièces arrivent sans emballage individuel, avec boutons/accessoires manquants ou fils non coupés : reprise obligatoire sous 48h aux frais de l’atelier OU déduction de 2,50 TND/pièce (finition/emballage interne Tenue Pro) + coût des fournitures manquantes.',
  NEEDS_PACKAGING:
    'L’atelier livre les pièces repassées et finies (boutons posés, fils coupés). Si la finition ou des accessoires manquent : reprise sous 48h ou déduction de 1,80 TND/pièce + coût des accessoires manquants.',
  NEEDS_FINITION:
    'L’atelier livre les pièces assemblées propres. La pose des boutons, coupe-fils et emballage sont assurés par Tenue Pro. Tout défaut d’assemblage ou pièce incomplète entraîne une reprise ou déduction proportionnelle.',
  SEMI_FINISHED:
    'Livraison semi-finie selon gamme opératoire convenue. Toute opération assignée non exécutée entraînera une retenue équivalente au coût de reprise interne.',
  INCOMPLETE_MISSING_PARTS:
    'Toute pièce livrée avec élément manquant fera l’objet d’une retenue sur facture.',
};
