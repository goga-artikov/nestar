import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { DatabaseModule } from './database/database.module';
import { BatchController } from './batch.controller';
import { BatchService } from './batch.service';

// BATCH SERVER — alohida server. Foydalanuvchi unga murojaat qilmaydi:
// u o'zi jadval bo'yicha uyg'onib, og'ir hisob-kitobni (reyting) bajaradi.
// Shuning uchun asosiy API server bunga band bo'lib, sekinlashib qolmaydi.
@Module({
	imports: [
		ConfigModule.forRoot(),
		DatabaseModule,
		ScheduleModule.forRoot(), // @Cron, @Interval, @Timeout ishlashi uchun SHART
	],
	controllers: [BatchController],
	providers: [BatchService],
})
export class BatchModule {}
