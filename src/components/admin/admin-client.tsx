'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Settings, Users, Shirt, History, Plus } from 'lucide-react';
import type { UserRole } from '@prisma/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Select } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ROLE_LABELS_FR } from '@/lib/permissions';
import { formatCurrency, formatDateTime } from '@/lib/utils';

interface AdminProps {
  users: {
    id: string;
    email: string;
    name: string;
    role: UserRole;
    isActive: boolean;
    lastLoginAt: string | null;
    subcontractor: { companyName: string } | null;
  }[];
  models: {
    id: string;
    code: string;
    name: string;
    category: string;
    defaultUnitPrice: number;
    hasEmbroidery: boolean;
    hasPrinting: boolean;
    sizes: string[];
    colors: string[];
    defaultNomenclature?: { component: string }[] | null;
    defaultOperations?: { name: string }[] | null;
  }[];
  auditLogs: {
    id: string;
    action: string;
    entityType: string;
    entityId: string | null;
    createdAt: string;
    user: { name: string; email: string } | null;
  }[];
  subcontractors: { id: string; companyName: string }[];
  companySettings: {
    name: string;
    announcementBar: string;
    email: string;
    phone: string;
    whatsapp: string;
    address: string;
    matriculeFiscal?: string;
    defaultLocale: 'fr' | 'ar';
  };
}

export function AdminClient({
  users,
  models,
  auditLogs,
  subcontractors,
  companySettings,
}: AdminProps) {
  const router = useRouter();
  const [tab, setTab] = React.useState<'users' | 'models' | 'audit' | 'settings'>('users');
  const [userModal, setUserModal] = React.useState(false);
  const [modelModal, setModelModal] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const [userForm, setUserForm] = React.useState({
    name: '',
    email: '',
    password: '',
    role: 'PRODUCTION_MANAGER' as UserRole,
    subcontractorId: subcontractors[0]?.id || '',
  });

  const [modelForm, setModelForm] = React.useState({
    code: '',
    name: '',
    category: 'BLOUSE',
    defaultUnitPrice: 15,
    hasEmbroidery: true,
    hasPrinting: false,
    sizesStr: 'S, M, L, XL, XXL',
    colorsStr: 'Blanc, Bleu Marine, Noir',
    nomenclatureStr: 'Tissu principal | 1.6 | mètre | TENUE_PRO\nBoutons / Fermeture | 6 | pièce | TENUE_PRO\nÉtiquette marque Tenue Pro | 1 | pièce | TENUE_PRO\nSachet individuel | 1 | pièce | TENUE_PRO',
    operationsStr: 'Coupe & thermocollage | SUBCONTRACTOR\nAssemblage & surjet | SUBCONTRACTOR\nPose boutons & étiquettes | SUBCONTRACTOR\nFinition & coupe-fils | SUBCONTRACTOR\nRepassage & emballage | SUBCONTRACTOR',
  });

  const [settingsForm, setSettingsForm] = React.useState(companySettings);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userForm),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Erreur création utilisateur');
        return;
      }
      toast.success(`Utilisateur ${json.email} créé`);
      setUserModal(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const toggleUserActive = async (id: string, current: boolean) => {
    const res = await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, isActive: !current }),
    });
    if (res.ok) {
      toast.success(!current ? 'Compte activé' : 'Compte désactivé');
      router.refresh();
    }
  };

  const handleCreateModel = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: modelForm.code,
          name: modelForm.name,
          category: modelForm.category,
          defaultUnitPrice: modelForm.defaultUnitPrice,
          hasEmbroidery: modelForm.hasEmbroidery,
          hasPrinting: modelForm.hasPrinting,
          sizes: modelForm.sizesStr.split(',').map((s) => s.trim()).filter(Boolean),
          colors: modelForm.colorsStr.split(',').map((s) => s.trim()).filter(Boolean),
          defaultNomenclature: modelForm.nomenclatureStr
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean)
            .map((line) => {
              const [component, qty, unit, suppliedBy] = line.split('|').map((s) => s.trim());
              return {
                component: component || 'Composant',
                category: 'Mercerie',
                quantityPerPiece: Number(qty) || 1,
                unit: unit || 'pièce',
                suppliedBy: suppliedBy === 'SUBCONTRACTOR' ? 'SUBCONTRACTOR' : 'TENUE_PRO',
              };
            }),
          defaultOperations: modelForm.operationsStr
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean)
            .map((line, i) => {
              const [name, assignedTo] = line.split('|').map((s) => s.trim());
              return {
                step: i + 1,
                name: name || `Opération ${i + 1}`,
                assignedTo: assignedTo === 'TENUE_PRO' ? 'TENUE_PRO' : 'SUBCONTRACTOR',
              };
            }),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Erreur création modèle');
        return;
      }
      toast.success(`Modèle ${json.name} ajouté`);
      setModelModal(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settingsForm),
      });
      if (!res.ok) {
        toast.error('Erreur sauvegarde paramètres');
        return;
      }
      toast.success('Paramètres Tenue Pro mis à jour');
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Settings className="h-6 w-6 text-brand-red" />
          Administration
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Utilisateurs, rôles, référentiel modèles, journal d’audit et paramètres de l’entreprise
        </p>
      </div>

      <div className="flex gap-1 overflow-x-auto border-b border-gray-200">
        {[
          { id: 'users', label: `Utilisateurs (${users.length})`, icon: Users },
          { id: 'models', label: `Modèles & Catalogue (${models.length})`, icon: Shirt },
          { id: 'audit', label: `Journal d'audit (${auditLogs.length})`, icon: History },
          { id: 'settings', label: 'Paramètres société', icon: Settings },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                tab === t.id
                  ? 'border-brand-red text-brand-red font-semibold'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'users' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Comptes utilisateurs &amp; accès ateliers</CardTitle>
            <Button size="sm" onClick={() => setUserModal(true)}>
              <Plus className="h-4 w-4" /> Nouvel utilisateur
            </Button>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-600">
                  <tr>
                    <th className="px-3 py-2.5 text-start">Nom</th>
                    <th className="px-3 py-2.5 text-start">Email</th>
                    <th className="px-3 py-2.5 text-start">Rôle</th>
                    <th className="px-3 py-2.5 text-start">Atelier lié</th>
                    <th className="px-3 py-2.5 text-start">Statut</th>
                    <th className="px-3 py-2.5 text-end">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="px-3 py-2.5 font-medium">{u.name}</td>
                      <td className="px-3 py-2.5 text-gray-600">{u.email}</td>
                      <td className="px-3 py-2.5">
                        <Badge variant="neutral">{ROLE_LABELS_FR[u.role]}</Badge>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-gray-600">
                        {u.subcontractor?.companyName || '—'}
                      </td>
                      <td className="px-3 py-2.5">
                        <Badge variant={u.isActive ? 'success' : 'danger'}>
                          {u.isActive ? 'Actif' : 'Inactif'}
                        </Badge>
                      </td>
                      <td className="px-3 py-2.5 text-end">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => toggleUserActive(u.id, u.isActive)}
                        >
                          {u.isActive ? 'Désactiver' : 'Activer'}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'models' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Catalogue modèles Tenue Pro</CardTitle>
            <Button size="sm" onClick={() => setModelModal(true)}>
              <Plus className="h-4 w-4" /> Nouveau modèle
            </Button>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-600">
                  <tr>
                    <th className="px-3 py-2.5 text-start">Code</th>
                    <th className="px-3 py-2.5 text-start">Modèle</th>
                    <th className="px-3 py-2.5 text-start">Catégorie</th>
                    <th className="px-3 py-2.5 text-start">Options</th>
                    <th className="px-3 py-2.5 text-start">Nomenclature &amp; Gamme</th>
                    <th className="px-3 py-2.5 text-end">P.U. Défaut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {models.map((m) => (
                    <tr key={m.id}>
                      <td className="px-3 py-2.5 font-mono text-xs">{m.code}</td>
                      <td className="px-3 py-2.5 font-medium">{m.name}</td>
                      <td className="px-3 py-2.5">{m.category}</td>
                      <td className="px-3 py-2.5 text-xs">
                        {m.hasEmbroidery && <Badge variant="info" className="me-1">Broderie</Badge>}
                        {m.hasPrinting && <Badge variant="warning">Impression</Badge>}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-gray-600">
                        {m.defaultNomenclature?.length ?? 0} composants • {m.defaultOperations?.length ?? 0} opérations
                      </td>
                      <td className="px-3 py-2.5 text-end font-semibold">
                        {formatCurrency(m.defaultUnitPrice)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'audit' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Journal d’audit (50 dernières actions)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-gray-100 text-xs">
              {auditLogs.map((log) => (
                <div key={log.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <span className="font-semibold text-gray-900">{log.action}</span>
                    <span className="text-gray-500">
                      {' '}
                      • {log.entityType} ({log.entityId || '—'})
                    </span>
                    <p className="text-gray-400">
                      Par : {log.user?.name || 'Système'} ({log.user?.email || 'cron'})
                    </p>
                  </div>
                  <span className="text-gray-500">{formatDateTime(log.createdAt)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'settings' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Paramètres Tenue Pro</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveSettings} className="space-y-4 max-w-2xl">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label>Nom société</Label>
                  <Input
                    value={settingsForm.name}
                    onChange={(e) => setSettingsForm({ ...settingsForm, name: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Matricule Fiscal</Label>
                  <Input
                    value={settingsForm.matriculeFiscal || ''}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, matriculeFiscal: e.target.value })
                    }
                  />
                </div>
                <div>
                  <Label>Email contact</Label>
                  <Input
                    type="email"
                    value={settingsForm.email}
                    onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Téléphone</Label>
                  <Input
                    value={settingsForm.phone}
                    onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                  />
                </div>
                <div>
                  <Label>WhatsApp (format 216...)</Label>
                  <Input
                    value={settingsForm.whatsapp}
                    onChange={(e) => setSettingsForm({ ...settingsForm, whatsapp: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Langue par défaut</Label>
                  <Select
                    value={settingsForm.defaultLocale}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        defaultLocale: e.target.value as 'fr' | 'ar',
                      })
                    }
                  >
                    <option value="fr">Français (FR)</option>
                    <option value="ar">Arabe (AR - RTL)</option>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Bandeau d’annonce rouge</Label>
                <Input
                  value={settingsForm.announcementBar}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, announcementBar: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>Adresse</Label>
                <Input
                  value={settingsForm.address}
                  onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
                />
              </div>
              <Button type="submit" disabled={saving}>
                {saving ? 'Sauvegarde...' : 'Enregistrer les paramètres'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* New User Modal */}
      <Modal open={userModal} onClose={() => setUserModal(false)} title="Créer un utilisateur">
        <form onSubmit={handleCreateUser} className="space-y-3">
          <div>
            <Label>Nom complet *</Label>
            <Input required value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} />
          </div>
          <div>
            <Label>Email *</Label>
            <Input type="email" required value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} />
          </div>
          <div>
            <Label>Mot de passe (min 8 caractères) *</Label>
            <Input type="password" minLength={8} required value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} />
          </div>
          <div>
            <Label>Rôle *</Label>
            <Select value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value as UserRole })}>
              {Object.entries(ROLE_LABELS_FR).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </Select>
          </div>
          {userForm.role === 'SUBCONTRACTOR' && (
            <div>
              <Label>Sous-traitant associé</Label>
              <Select value={userForm.subcontractorId} onChange={(e) => setUserForm({ ...userForm, subcontractorId: e.target.value })}>
                {subcontractors.map((s) => (
                  <option key={s.id} value={s.id}>{s.companyName}</option>
                ))}
              </Select>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setUserModal(false)}>Annuler</Button>
            <Button type="submit" disabled={saving}>Créer</Button>
          </div>
        </form>
      </Modal>

      {/* New Model Modal */}
      <Modal open={modelModal} onClose={() => setModelModal(false)} title="Ajouter un modèle produit">
        <form onSubmit={handleCreateModel} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Code *</Label>
              <Input required value={modelForm.code} onChange={(e) => setModelForm({ ...modelForm, code: e.target.value })} placeholder="MOD-AGR-01" />
            </div>
            <div>
              <Label>Catégorie</Label>
              <Select value={modelForm.category} onChange={(e) => setModelForm({ ...modelForm, category: e.target.value })}>
                <option value="BLOUSE">Blouse</option>
                <option value="CHEF">Chef</option>
                <option value="COIFFURE">Coiffure</option>
                <option value="TABLIER">Tablier</option>
                <option value="FEMME_DE_SERVICE">Femme de service</option>
                <option value="TSHIRT_PULL">T-shirt / Pull</option>
                <option value="MEDICAL">Médical</option>
                <option value="INDUSTRIEL">Industriel</option>
                <option value="AGRICULTURE">Agriculture</option>
              </Select>
            </div>
          </div>
          <div>
            <Label>Nom du modèle *</Label>
            <Input required value={modelForm.name} onChange={(e) => setModelForm({ ...modelForm, name: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Prix façon défaut (TND)</Label>
              <Input type="number" step="0.1" value={modelForm.defaultUnitPrice} onChange={(e) => setModelForm({ ...modelForm, defaultUnitPrice: Number(e.target.value) })} />
            </div>
            <div className="flex items-end gap-4 pb-2 text-xs">
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={modelForm.hasEmbroidery} onChange={(e) => setModelForm({ ...modelForm, hasEmbroidery: e.target.checked })} />
                Broderie
              </label>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={modelForm.hasPrinting} onChange={(e) => setModelForm({ ...modelForm, hasPrinting: e.target.checked })} />
                Impression
              </label>
            </div>
          </div>
          <div>
            <Label>Tailles (séparées par virgule)</Label>
            <Input value={modelForm.sizesStr} onChange={(e) => setModelForm({ ...modelForm, sizesStr: e.target.value })} />
          </div>
          <div>
            <Label>Couleurs (séparées par virgule)</Label>
            <Input value={modelForm.colorsStr} onChange={(e) => setModelForm({ ...modelForm, colorsStr: e.target.value })} />
          </div>
          <div>
            <Label>Nomenclature par défaut (Composant | Qté | Unité | TENUE_PRO/SUBCONTRACTOR)</Label>
            <textarea
              rows={3}
              value={modelForm.nomenclatureStr}
              onChange={(e) => setModelForm({ ...modelForm, nomenclatureStr: e.target.value })}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-xs font-mono"
            />
          </div>
          <div>
            <Label>Opérations de la pièce (Nom | SUBCONTRACTOR/TENUE_PRO)</Label>
            <textarea
              rows={3}
              value={modelForm.operationsStr}
              onChange={(e) => setModelForm({ ...modelForm, operationsStr: e.target.value })}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-xs font-mono"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModelModal(false)}>Annuler</Button>
            <Button type="submit" disabled={saving}>Créer</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
