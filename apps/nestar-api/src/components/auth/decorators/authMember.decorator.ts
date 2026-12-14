import { createParamDecorator, ExecutionContext } from '@nestjs/common';

// createParamDecorator — @nestjs/common'dan FUNKSIYA, argumenti — callback (data, context)
// data — decorator argumenti (masalan '_id'), context — ExecutionContext
export const AuthMember = createParamDecorator((data: string, context: ExecutionContext | any) => {
	let request: any;
	if (context.contextType === 'graphql') {
		// GraphQL bo'lsa: context'ning getArgByIndex(2) metodi → .req
		request = context.getArgByIndex(2).req;
		if (request.body.authMember) {
			// member obyektiga authorization (token) maydonini qo'shamiz
			request.body.authMember.authorization = request.headers?.authorization;
		}
		// Aks holda: context'ning switchToHttp metodi → getRequest metodi (REST uchun)
	} else request = context.switchToHttp().getRequest();

	const member = request.body.authMember;

	// data bor — member'ning o'sha maydoni (member?.[data]); yo'q — butun member; member yo'q — null
	if (member) return data ? member?.[data] : member;
	else return null;
});

//Umumiy mantiq: guard token'ni tekshirib, member'ni request.body.authMember ga qo'yadi, @AuthMember esa o'sha member'ni (yoki uning bitta maydonini) resolver argumentiga uzatadi.
