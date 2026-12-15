'use client';

import { useParams } from 'next/navigation';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import VenueFinancesView from '@/components/venue/VenueFinancesView';

export default function VenueFinancesPage() {
  const params = useParams();
  const orgIdParam = (params?.orgId as string) || '';
  const { getActiveOrganization, organizations } = useWorkspaceStore();
  const activeOrg = getActiveOrganization();
  const org = activeOrg || organizations?.find((o) => o.id === orgIdParam);
  const orgUuid = (org?.id || orgIdParam) as string;

  return <VenueFinancesView orgUuid={orgUuid} orgName={org?.name || 'Court Venue'} />;
}
