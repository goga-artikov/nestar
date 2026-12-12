import { SetMetadata } from '@nestjs/common';

// Roles — arrow function, argumenti — ...roles (rest: string[]);
// SetMetadata funksiyasi, argumentlari: 'roles' kaliti va roles massivi → metodga metadata yozadi
export const Roles = (...roles: string[]) => SetMetadata('roles', roles);
