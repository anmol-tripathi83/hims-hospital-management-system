import { Model } from 'mongoose';

/**
 * Generates sequential codes like UHID-2026-0005, APT-2026-0004, IPD-2026-0002
 */
export const generateSequenceCode = async (
  prefix: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  model: Model<any>,
  fieldName: string
): Promise<string> => {
  const year = new Date().getFullYear();
  const basePrefix = `${prefix}-${year}-`;

  const lastDoc = await model
    .findOne({ [fieldName]: { $regex: `^${basePrefix}` } })
    .sort({ [fieldName]: -1 })
    .select(fieldName)
    .lean();

  let nextNumber = 1;
  if (lastDoc && typeof lastDoc[fieldName] === 'string') {
    const parts = lastDoc[fieldName].split('-');
    const lastSeq = parseInt(parts[parts.length - 1], 10);
    if (!Number.isNaN(lastSeq)) {
      nextNumber = lastSeq + 1;
    }
  }

  return `${basePrefix}${String(nextNumber).padStart(4, '0')}`;
};