import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { HttpModule } from '@nestjs/axios';
import { JwtModule } from '@nestjs/jwt';

@Module({
	imports: [
		HttpModule,
		// registerAsync + useFactory: secret modul ishga tushayotganda (.env o'qilgandan KEYIN) olinadi.
		// Oddiy register() fayl import qilinishi bilan ishlaydi — u paytda .env hali o'qilmagan, secret "undefined" bo'lib qolardi
		JwtModule.registerAsync({
			useFactory: () => ({
				secret: process.env.SECRET_TOKEN,
				signOptions: { expiresIn: '30d' },
			}),
		}),
	],
	providers: [AuthService],
	exports: [AuthService],
})
export class AuthModule {}
