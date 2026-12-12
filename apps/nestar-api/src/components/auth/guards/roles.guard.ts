import { BadRequestException, CanActivate, ExecutionContext, Injectable, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthService } from '../auth.service';
import { Message } from '../../../libs/enums/common.enum';

@Injectable()
export class RolesGuard implements CanActivate {
	// constructor: Reflector (metadata o'quvchi) va AuthService inject qilinadi
	constructor(
		private reflector: Reflector,
		private authService: AuthService,
	) {}

	async canActivate(context: ExecutionContext | any): Promise<boolean> {
		// reflector'ning get metodi, generic turi string[], argumentlari: 'roles' (kalit) va context'ning getHandler metodi (hozirgi resolver metodi)
		const roles = this.reflector.get<string[]>('roles', context.getHandler());
		// @Roles qo'yilmagan bo'lsa — tekshiruvsiz o'tkazamiz
		if (!roles) return true;

		console.info(`--- @guard() Authentication [RolesGuard]: ${roles} ---`);

		if (context.contextType === 'graphql') {
			const request = context.getArgByIndex(2).req;
			const bearerToken = request.headers.authorization;
			if (!bearerToken) throw new BadRequestException(Message.TOKEN_NOT_EXIST);

			// token → verifyToken → member;
			// hasRole — arrow function: roles'ning indexOf metodi, argumenti — authMember.memberType; > -1 bo'lsa rol bor
			const token = bearerToken.split(' ')[1],
				authMember = await this.authService.verifyToken(token),
				hasRole = () => roles.includes(authMember.memberType),
				hasPermission: boolean = hasRole();

			// Ruxsat yo'q — ForbiddenException, argumenti — Message.ONLY_SPECIFIC_ROLES_ALLOWED
			if (!authMember || !hasPermission) throw new ForbiddenException(Message.ONLY_SPECIFIC_ROLES_ALLOWED);

			console.log('memberNick[roles] =>', authMember.memberNick);
			// Ruxsat bor — member'ni request'ga biriktirib, true qaytaramiz
			request.body.authMember = authMember;
			return true;
		}

		// description => http, rpc, gprs and etc are ignored
	}
}
