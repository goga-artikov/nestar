import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Member } from '../../nestar-api/src/libs/dto/member/member';
import { Property } from '../../nestar-api/src/libs/dto/property/property';
import { MemberStatus, MemberType } from '../../nestar-api/src/libs/enums/member.enum';
import { PropertyStatus } from '../../nestar-api/src/libs/enums/property.enum';

@Injectable()
export class BatchService {
	constructor(
		@InjectModel('Property') private readonly propertyModel: Model<Property>,
		@InjectModel('Member') private readonly memberModel: Model<Member>,
	) {}

	// 1) ROLLBACK — kechagi reytingni o'chirib, hammani 0 dan boshlaymiz
	public async batchRollback(): Promise<void> {
		// updateMany(shart, yangi qiymat) — shartga tushgan HAMMA hujjatni bitta so'rovda yangilaydi
		await this.propertyModel.updateMany({ propertyStatus: PropertyStatus.ACTIVE }, { propertyRank: 0 }).exec();

		await this.memberModel
			.updateMany({ memberStatus: MemberStatus.ACTIVE, memberType: MemberType.AGENT }, { memberRank: 0 })
			.exec();
	}

	// 2) TOP PROPERTIES — har bir uyning reytingini hisoblaymiz
	public async batchTopProperties(): Promise<void> {
		const properties: Property[] = await this.propertyModel
			.find({ propertyStatus: PropertyStatus.ACTIVE, propertyRank: 0 }) // hali hisoblanmaganlari
			.exec();

		// Har bir uyning bali HAR XIL → updateMany yaramaydi, har birini alohida yangilaymiz.
		// map ichidagi async funksiya natija emas, Promise ("va'da") qaytaradi → promisedList = va'dalar ro'yxati
		const promisedList = properties.map(async (ele: Property) => {
			const { _id, propertyLikes, propertyViews } = ele;
			// like (2 ball) ko'rishdan (1 ball) qimmatroq: like bosish — ongli tanlov
			const rank = propertyLikes * 2 + propertyViews * 1;
			return await this.propertyModel.findByIdAndUpdate(_id, { propertyRank: rank }).exec();
		});

		// hamma va'da bajarilishini BIRGA kutamiz (birma-bir kutishdan ancha tez)
		await Promise.all(promisedList);
	}

	// 3) TOP AGENTS — agentlar reytingi
	public async batchTopAgents(): Promise<void> {
		const agents: Member[] = await this.memberModel
			.find({ memberType: MemberType.AGENT, memberStatus: MemberStatus.ACTIVE, memberRank: 0 })
			.exec();

		const promisedList = agents.map(async (ele: Member) => {
			const { _id, memberProperties, memberArticles, memberLikes, memberViews } = ele;
			// uy joylash eng qimmat (5), keyin maqola (3), like (2), ko'rish (1)
			const rank = memberProperties * 5 + memberArticles * 3 + memberLikes * 2 + memberViews * 1;
			return await this.memberModel.findByIdAndUpdate(_id, { memberRank: rank }).exec();
		});

		await Promise.all(promisedList);
	}

	public getHello(): string {
		return 'Welcome to Nestar BATCH Server!';
	}
}
