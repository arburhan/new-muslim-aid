import type { Model } from 'mongoose';
import NikahApplication from '@/models/NikahApplication';
import NafApplication from '@/models/NafApplication';

/**
 * Admin form registry — admin API গুলো (list / detail / docx) এখান থেকেই
 * model, sortable column ও docx নাম নেয়। নতুন form যোগ করলে শুধু এখানে
 * (এবং form-configs.ts এ) এন্ট্রি দিলেই হবে।
 */
interface FormRegistryEntry {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  model: Model<any>;
  /** list column + createdAt/status — শুধু এই field গুলোতেই sort allowed */
  sortable: string[];
  /** docx ফাইলের নামের base */
  docxBase: string;
}

const nikah: FormRegistryEntry = {
  model: NikahApplication,
  sortable: ['candidateName', 'lookingFor', 'guardianPhone', 'createdAt', 'status'],
  docxBase: 'nikah-aid',
};

const naf: FormRegistryEntry = {
  model: NafApplication,
  sortable: ['newNameBn', 'phone', 'birthDate', 'createdAt', 'status'],
  docxBase: 'birthCerReform',
};

const REGISTRY: Record<string, FormRegistryEntry> = {
  'nikah-aid': nikah,
  // একই form এর পুরনো/বিকল্প slug গুলো
  naf,
  'birth-CertificateReform': naf,
  birthCertificateReform: naf,
};

export function getFormEntry(slug: string): FormRegistryEntry | undefined {
  return Object.prototype.hasOwnProperty.call(REGISTRY, slug) ? REGISTRY[slug] : undefined;
}

export const APPLICATION_STATUSES = ['new', 'reviewed', 'contacted', 'archived'] as const;
