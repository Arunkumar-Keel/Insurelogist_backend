import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';

@Injectable()
export class TransformFnDictionaryService {
  private readonly repo: RepositoryService;
  constructor(private readonly prisma: PrismaService,

  ) {
    this.repo = new RepositoryService(prisma);
  }

  async getTransformFnDictionary(id: string) {
    try {
      const record = await this.repo.findFirst<any>('transformFnDictionary', {
        id,
        isDeleted: false,
      });
      return record;

    } catch (error) {
      throw error;


    }
  }
}
