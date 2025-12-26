
export interface OrchestrationKeyValueStore {
    id: string;
    categoryId: string;
    keyName: string;
    code:string;
    parentKeyId?: string | null;
    metadata: Record<string, any>;
    isActive: boolean;
    isDeleted: boolean;
    createdAt: Date;
    updatedAt: Date;
    deletedAt:Date;
    createdBy:string;
    updatedBy:string;
    deletedBy:string;
}
