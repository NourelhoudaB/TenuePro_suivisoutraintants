import { Loader2 } from 'lucide-react';

export default function GlobalLoading() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white p-6 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/tenuepro-logo.svg" alt="Tenue Pro" className="h-10 w-auto mb-4" />
      <Loader2 className="h-7 w-7 animate-spin text-brand-red mb-2" />
      <p className="text-sm font-medium text-gray-700">
        Chargement de Tenue Pro – Suivi Sous-traitants...
      </p>
      <p className="text-xs text-gray-400 mt-1">
        Connexion à la base de données en cours (jusqu’à 30s lors d’un démarrage à froid)
      </p>
    </div>
  );
}
