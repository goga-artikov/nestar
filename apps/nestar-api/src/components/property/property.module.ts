import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import PropertySchema from '../../schemas/Property.model';
import { PropertyResolver } from './property.resolver';
import { PropertyService } from './property.service';
import { AuthModule } from '../auth/auth.module';
import { ViewModule } from '../view/view.module';
import { MemberModule } from '../member/member.module';

@Module({
	imports: [
		// MongooseModule'ning forFeature metodi, argumenti — [{ name, schema }]: 'Property' modelini ro'yxatga oladi
		MongooseModule.forFeature([{ name: 'Property', schema: PropertySchema }]),
		AuthModule,
		// ViewModule — keyingi darslarda property ko'rishlarini yozish uchun
		ViewModule,
		// MemberModule — MemberService'dan (memberStatsEditor) foydalanish uchun
		MemberModule,
	],
	// providers — shu modul ichida ishlaydigan resolver va service
	providers: [PropertyResolver, PropertyService],
})
export class PropertyModule {}
