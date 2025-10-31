import { Prisma } from "@prisma/client-api-engine";

export interface ApiEngineKeyValueStore {
    id: string;
    categoryId: string;
    keyName: string;
    parentKeyId?: string | null;
    metadata: Prisma.JsonValue;
    isActive: boolean;
    isDeleted: boolean;
    createdAt: Date;
    updatedAt: Date;
}
