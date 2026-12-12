import { BadRequestException, CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthService } from '../auth.service';
import { Message } from '../../../libs/enums/common.enum';

@Injectable()
export class AuthGuard implements CanActivate {
	// constructor: AuthService DI orqali inject qilinadi (private — klass ichida this.authService bo'lib ishlatiladi)
	constructor(private authService: AuthService) {}

	// canActivate metodi, argumenti — context (ExecutionContext | any), qaytaradi — Promise<boolean>
	async canActivate(context: ExecutionContext | any): Promise<boolean> {
		console.info('--- @guard() Authentication [AuthGuard] ---');

		if (context.contextType === 'graphql') {
			// context'ning getArgByIndex metodi, argumenti — 2 (GraphQL context), undan .req — request obyekti
			const request = context.getArgByIndex(2).req;

			// request'ning headers'idan authorization: 'Bearer <token>'
			const bearerToken = request.headers.authorization;
			// Token yo'q bo'lsa — BadRequestException klassidan xato, argumenti — Message.TOKEN_NOT_EXIST
			if (!bearerToken) throw new BadRequestException(Message.TOKEN_NOT_EXIST);

			// bearerToken'ning split metodi, argumenti — ' ' (bo'sh joy) → massiv, [1] — token
			// authService'ning verifyToken metodi, argumenti — token; await bilan member'ni kutib olamiz
			const token = bearerToken.split(' ')[1],
				authMember = await this.authService.verifyToken(token);
			if (!authMember) throw new UnauthorizedException(Message.NOT_AUTHENTICATED);

			console.log('memberNick[auth] =>', authMember.memberNick);
			// member'ni request.body'ga biriktiramiz → @AuthMember decorator shu yerdan o'qiydi
			request.body.authMember = authMember;

			return true;
		}

		// description => http, rpc, gprs and etc are ignored
	}
}
