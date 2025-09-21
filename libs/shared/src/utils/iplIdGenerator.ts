interface GenerateIplIdOptions {
  prefixSource: string;        // e.g., dto.categoryName or dto.code
  model: any;                  // Prisma model, e.g., prisma.motorKeyValueCategory
  fieldName: string;           // Field to auto-increment, e.g., 'iplIdFormat'
  padLength?: number;          // optional padding length, default 4
}

export async function generateIplId({
  prefixSource,
  model,
  fieldName,
  padLength = 4,
}: GenerateIplIdOptions): Promise<string> {
  // Always start with "IPL"
  const basePrefix = 'IPL';

  // Optional: include initials from source
  const words = prefixSource.trim().split(/\s+/);
  const initials = words.map(w => w[0].toUpperCase()).join('');

  const prefix = `${basePrefix}${initials}`;

  // Get last record
  const lastRecord = await model.findFirst({
    orderBy: { createdAt: 'desc' },
    select: { [fieldName]: true },
  });

  // Compute next number
  let nextNumber = 1;
  const lastValue = lastRecord?.[fieldName];
  if (lastValue) {
    const numberPart = parseInt(String(lastValue).replace(/\D/g, ''), 10);
    if (!isNaN(numberPart)) nextNumber = numberPart + 1;
  }

  return `${prefix}${nextNumber.toString().padStart(padLength, '0')}`;
}
