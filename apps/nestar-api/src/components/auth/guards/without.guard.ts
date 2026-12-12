import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { AuthService } from '../auth.service';

@Injectable()
export class WithoutGuard implements CanActivate {
	constructor(private authService: AuthService) {}

	// canActivate — har doim true qaytaradi; faqat member'ni aniqlashga urinadi
	async canActivate(context: ExecutionContext | any): Promise<boolean> {
		console.info('--- @guard() Authentication [WithoutGuard] ---');

		if (context.contextType === 'graphql') {
			const request = context.getArgByIndex(2).req,
				bearerToken = request.headers.authorization;

			if (bearerToken) {
				// try ichida: verifyToken muvaffaqiyatli bo'lsa — member; xato bo'lsa catch'da null
				try {
					const token = bearerToken.split(' ')[1],
						authMember = await this.authService.verifyToken(token);
					request.body.authMember = authMember;
				} catch (err) {
					request.body.authMember = null;
				}
			// Token yo'q — authMember null (mehmon)
			} else request.body.authMember = null;

			// ?. — null bo'lsa xato bermaydi, ?? — null/undefined bo'lsa 'none'
			console.log('memberNick[without] =>', request.body.authMember?.memberNick ?? 'none');
			return true;
		}

		// description => http, rpc, gprs and etc are ignored
	}
}
