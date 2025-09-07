import { Injectable } from '@nestjs/common';

@Injectable()
export class UsersService {
  private users = new Map([
    ['1', { id: '1', name: 'John Doe', email: 'john@example.com' }],
    ['2', { id: '2', name: 'Jane Smith', email: 'jane@example.com' }],
    ['3', { id: '3', name: 'Jane Smith', email: 'jane@example.com' }],
  ]);

  async getUser(id: string) {
    return this.users.get(id) || { id: '', name: '', email: '' };
  }
}
