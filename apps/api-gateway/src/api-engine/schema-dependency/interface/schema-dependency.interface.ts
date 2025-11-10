export interface SchemaDependency {
  id: string;
  schemaId: string;
  dependsOnSchemaId: string;
  dependencyType: string;
  versionConstraint?: string;
  isRequired: boolean;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}