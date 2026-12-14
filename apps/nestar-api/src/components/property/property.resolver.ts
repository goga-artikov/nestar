import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { ObjectId } from 'mongoose';
import { PropertyService } from './property.service';
import { Property } from '../../libs/dto/property/property';
import { PropertyInput } from '../../libs/dto/property/property.input';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AuthMember } from '../auth/decorators/authMember.decorator';
import { MemberType } from '../../libs/enums/member.enum';

// @Resolver decorator — bu class GraphQL so'rovlarini (Query/Mutation) qabul qiladi
@Resolver()
export class PropertyResolver {
	// constructor — PropertyService inject qilinadi (Nest o'zi yaratib beradi)
	constructor(private readonly propertyService: PropertyService) {}

	// Roles decorator (funksiya), argumenti — MemberType.AGENT: faqat AGENT kira oladi
	@Roles(MemberType.AGENT)
	// UseGuards decorator, argumenti — RolesGuard: token tekshiriladi va rol solishtiriladi
	@UseGuards(RolesGuard)
	// Mutation decorator, argumenti — () => Property: javob turi Property (ObjectType)
	@Mutation(() => Property)
	public async createProperty(
		// Args decorator, argumenti — 'input': klient yuborgan PropertyInput (ValidationPipe tekshiradi)
		@Args('input') input: PropertyInput,
		// AuthMember decorator, argumenti — '_id': RolesGuard request'ga qo'ygan member'ning _id'si
		@AuthMember('_id') memberId: ObjectId,
	): Promise<Property> {
		console.log('Mutation: createProperty');
		// memberId klientdan emas, tokendan olinadi — boshqa birov nomidan yaratib bo'lmaydi
		input.memberId = memberId;

		// propertyService'ning createProperty metodi, argumenti — input (PropertyInput)
		return await this.propertyService.createProperty(input);
	}
}
