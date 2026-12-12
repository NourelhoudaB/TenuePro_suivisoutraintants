'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function PortalMaterialConfirmButton({ movementId }: { movementId: string }) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  const confirm = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/materials/movements', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ movementId }),
      });
      if (!res.ok) {
        toast.error('Erreur confirmation réception');
        return;
      }
      toast.success('Réception matière confirmée');
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button size="sm" onClick={confirm} disabled={loading}>
      <CheckCircle2 className="h-4 w-4" />
      {loading ? 'Confirmation...' : 'Confirmer réception'}
    </Button>
  );
}
