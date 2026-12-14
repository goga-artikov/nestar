import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Property } from '../../libs/dto/property/property';
import { PropertyInput } from '../../libs/dto/property/property.input';
import { Message } from '../../libs/enums/common.enum';
import { MemberService } from '../member/member.service';

// @Injectable — bu class boshqa class'larga inject qilinishi mumkin (provider)
@Injectable()
export class PropertyService {
	constructor(
		// InjectModel decorator, argumenti — 'Property': property.module'dagi forFeature nomi bilan bir xil
		@InjectModel('Property') private readonly propertyModel: Model<Property>,
		// MemberService — MemberModule export qilgani uchun bu yerda ishlatsa bo'ladi
		private readonly memberService: MemberService,
	) {}

	// createProperty metodi, argumenti — input (PropertyInput); qaytaradi — Promise<Property>
	public async createProperty(input: PropertyInput): Promise<Property> {
		try {
			// propertyModel'ning create metodi, argumenti — input: bazaga yangi document yozadi
			// (Mongoose sxemasi shu yerda tekshiradi: required, enum, unique index)
			const result = await this.propertyModel.create(input);

			// memberService'ning memberStatsEditor metodi, argumenti — obyekt:
			// _id — property egasi, targetKey — qaysi maydon, modifier — qanchaga (+1)
			await this.memberService.memberStatsEditor({
				_id: result.memberId,
				targetKey: 'memberProperties',
				modifier: 1,
			});

			return result;
		} catch (err) {
			// xato bo'lsa (masalan unique index takrorlansa) — konsolga yozib, CREATE_FAILED qaytaramiz
			console.log('Error, Service.model:', err.message);
			throw new BadRequestException(Message.CREATE_FAILED);
		}
	}
}
