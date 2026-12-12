import { Module } from '@nestjs/common';
import { MemberResolver } from './member.resolver';
import { MemberService } from './member.service';
import { MongooseModule } from '@nestjs/mongoose';
import MemberSchema from '../../schemas/Member.models';
import { AuthModule } from '../auth/auth.module';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

@Module({
	imports: [MongooseModule.forFeature([{ name: 'Member', schema: MemberSchema }]), AuthModule],
	// providers'ga AuthGuard va RolesGuard qo'shildi → Nest ularni yaratib, AuthService'ni inject qiladi
	providers: [MemberResolver, MemberService, AuthGuard, RolesGuard],
})
export class MemberModule {}
