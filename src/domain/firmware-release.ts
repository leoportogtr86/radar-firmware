export interface FirmwareRelease {
  sourceId: string;
  product: string;
  version: string;
  releasedAt?: string;
  url?: string;
  notes?: string;
}

export const releaseKey = ({ sourceId, version }: FirmwareRelease): string =>
  `${sourceId}@${version}`;
