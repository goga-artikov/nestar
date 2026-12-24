import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ScheduleModule } from '@nestjs/schedule';
import { DatabaseModule } from './database/database.module';
import { BatchController } from './batch.controller';
import { BatchService } from './batch.service';
// Schema'lar qayta yozilmaydi — nestar-api'dagisi ishlatiladi (monorepo'ning foydasi)
import PropertySchema from '../../nestar-api/src/schemas/Property.model';
import MemberSchema from '../../nestar-api/src/schemas/Member.models';

// BATCH SERVER — alohida server. Foydalanuvchi unga murojaat qilmaydi:
// u o'zi jadval bo'yicha uyg'onib, og'ir hisob-kitobni (reyting) bajaradi.
// Shuning uchun asosiy API server bunga band bo'lib, sekinlashib qolmaydi.
@Module({
	imports: [
		ConfigModule.forRoot(),
		DatabaseModule,
		ScheduleModule.forRoot(), // @Cron, @Interval, @Timeout ishlashi uchun SHART
		MongooseModule.forFeature([{ name: 'Property', schema: PropertySchema }]),
		MongooseModule.forFeature([{ name: 'Member', schema: MemberSchema }]),
	],
	controllers: [BatchController],
	providers: [BatchService],
})
export class BatchModule {}
