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
  const basePrefix = 'IPL';

  // Take first + last character from the prefix source
  let initials = '';
  if (prefixSource) {
    const clean = prefixSource.trim().toUpperCase();
    initials = clean.length === 1 ? clean : clean[0] + clean[clean.length - 1];
  }

  const prefix = `${basePrefix}${initials}`;

  const lastRecord = await model.findFirst({
    orderBy: { createdAt: 'desc' },
    select: { [fieldName]: true },
  });

  let nextNumber = 1;
  const lastValue = lastRecord?.[fieldName];
  if (lastValue) {
    const numberPart = parseInt(String(lastValue).replace(/\D/g, ''), 10);
    if (!isNaN(numberPart)) nextNumber = numberPart + 1;
  }

  return `${prefix}${nextNumber.toString().padStart(padLength, '0')}`;
}
