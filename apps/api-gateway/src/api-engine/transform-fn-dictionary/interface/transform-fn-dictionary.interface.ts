export interface transformFnDictionary {
    id: string;
    code: string;
    name: string;
    description?: string;
    category: string;
    sampleInput: Record<string, any>;
    sampleOutput: Record<string, any>;
    configSchema: Record<string, any>;
    isActive: boolean;
    createdBy?: string;
    createdAt?: Date;
    updatedAt?: Date;
}