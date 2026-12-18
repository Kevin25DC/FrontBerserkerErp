import { PageHeader } from '@/components/ui';
import { CollectionForm } from '../collection-form';

export const metadata = { title: 'Nueva cuenta de cobro' };

export default function NuevaCuentaCobroPage() {
  return (
    <>
      <PageHeader back={{ href: '/cuentas-cobro', label: 'Cuentas de cobro' }} title="Nueva cuenta de cobro"
        subtitle="Para cobrarle a una empresa o a una persona por un servicio o un trabajo." />
      <CollectionForm />
    </>
  );
}
