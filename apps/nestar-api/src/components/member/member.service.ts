import { BadRequestException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Member, Members } from '../../libs/dto/member/member';
import { AgentsInquiry, LoginInput, MemberInput, MembersInquiry } from '../../libs/dto/member/member.input';
import { Direction, Message } from '../../libs/enums/common.enum';
import { MemberStatus, MemberType } from '../../libs/enums/member.enum';
import { AuthService } from '../auth/auth.service';
import { MemberUpdate } from '../../libs/dto/member/member.update';
import { ObjectId } from 'mongoose';
import { StatisticModifier, T } from '../../libs/types/common';
import { ViewService } from '../view/view.service';
import { ViewGroup } from '../../libs/enums/view.enum';

@Injectable()
export class MemberService {
	constructor(
		@InjectModel('Member') private readonly memberModel: Model<Member>,
		private readonly authService: AuthService,
		private readonly viewService: ViewService,
	) {}

	public async signup(input: MemberInput): Promise<Member> {
		input.memberPassword = await this.authService.hashPassword(input.memberPassword);
		try {
			const result = await this.memberModel.create(input);
			result.accessToken = await this.authService.createToken(result);
			return result;
		} catch (err) {
			console.log('Error, Service.model:', err instanceof Error ? err.message : String(err));
			throw new BadRequestException(Message.USED_MEMBER_NICK_OR_PHONE);
		}
	}

	public async login(input: LoginInput): Promise<Member> {
		const { memberNick } = input;
		const response: Member | null = await this.memberModel.findOne({ memberNick }).select('+memberPassword').exec();

		if (!response || response.memberStatus === MemberStatus.DELETE) {
			throw new InternalServerErrorException(Message.NO_MEMBER_NICK);
		} else if (response.memberStatus === MemberStatus.BLOCK) {
			throw new InternalServerErrorException(Message.BLOCKED_USER);
		} else if (!response.memberPassword) {
			throw new InternalServerErrorException(Message.WRONG_PASSWORD);
		}

		const isMatch = await this.authService.comparePasswords(input.memberPassword, response.memberPassword);
		if (!isMatch) {
			throw new InternalServerErrorException(Message.WRONG_PASSWORD);
		}
		response.accessToken = await this.authService.createToken(response);

		return response;
	}

	// updateMember — faqat o'zini: ID tokendan (memberId), faqat ACTIVE; new: true → yangilangan holat qaytadi
	public async updateMember(memberId: ObjectId, input: MemberUpdate): Promise<Member> {
		const result: Member = await this.memberModel
			.findOneAndUpdate(
				{
					_id: memberId,
					memberStatus: MemberStatus.ACTIVE,
				},
				input,
				{ new: true },
			)
			.exec();
		if (!result) throw new InternalServerErrorException(Message.UPLOAD_FAILED);

		result.accessToken = await this.authService.createToken(result);
		return result;
	}

	// getMember metodi, argumentlari: memberId — kim ko'ryapti (tokendan, null bo'lishi mumkin), targetId — kimni ko'ryapti
	public async getMember(memberId: ObjectId, targetId: ObjectId): Promise<Member> {
		const search: T = {
			_id: targetId,
			memberStatus: {
				// $in — ACTIVE yoki BLOCK bo'lsa topiladi, DELETE ko'rinmaydi
				$in: [MemberStatus.ACTIVE, MemberStatus.BLOCK],
			},
		};
		// lean() — oddiy JS obyekt qaytaradi (yengil, keyin memberViews++ qilish mumkin)
		const targetMember = await this.memberModel.findOne(search).lean().exec();
		if (!targetMember) throw new InternalServerErrorException(Message.NO_DATA_FOUND);

		// Ko'rayotgan odam login bo'lgan bo'lsagina view yoziladi
		if (memberId) {
			const viewInput = { memberId: memberId, viewRefId: targetId, viewGroup: ViewGroup.MEMBER };
			// viewService'ning recordView metodi: avval ko'rmagan bo'lsa yangi view, ko'rgan bo'lsa null
			const newView = await this.viewService.recordView(viewInput);
			if (newView) {
				// $inc — bazadagi memberViews'ni 1 ga oshiradi; ++ — javobdagi sonni ham oshiradi
				await this.memberModel.findOneAndUpdate(search, { $inc: { memberViews: 1 } }, { new: true }).exec();
				targetMember.memberViews++;
			}
		}

		return targetMember;
	}

	// getAgents metodi, argumentlari: memberId (ko'rayotgan), input: AgentsInquiry; qaytaradi — Members
	public async getAgents(memberId: ObjectId, input: AgentsInquiry): Promise<Members> {
		const { text } = input.search;
		// match — filtr: doim faqat AGENT va ACTIVE
		const match: T = { memberType: MemberType.AGENT, memberStatus: MemberStatus.ACTIVE };
		// sort — [kalit]: yo'nalish. sort berilmasa createdAt, direction berilmasa DESC (-1)
		// ?? — chap tomon null/undefined bo'lsa o'ng tomonni oladi
		const sort: T = { [input?.sort ?? 'createdAt']: input?.direction ?? Direction.DESC };

		// text bo'lsa — $regex + 'i': nick ichida shu so'z bormi, katta-kichik harfga qaramay
		if (text) match.memberNick = { $regex: new RegExp(text, 'i') };
		console.log('match:', match);

		const result = await this.memberModel
			// memberModel'ning aggregate metodi — konveyer: $match (filtr) → $sort (tartib) → $facet (ikki natija)
			// list: $skip = (page - 1) * limit (oldingi sahifalarni tashlab o'tish), $limit = nechta olish
			// metaCounter: $count — jami soni
			.aggregate([
				{ $match: match },
				{ $sort: sort },
				{
					$facet: {
						list: [{ $skip: (input.page - 1) * input.limit }, { $limit: input.limit }],
						metaCounter: [{ $count: 'total' }],
					},
				},
			])
			.exec();
		// aggregate massiv qaytaradi: bo'sh bo'lsa — NO_DATA_FOUND, aks holda birinchi element (list + metaCounter)
		if (!result.length) throw new InternalServerErrorException(Message.NO_DATA_FOUND);

		return result[0];
	}

	// getAllMembersByAdmin — admin uchun: match bo'sh boshlanadi (hamma), search'dagi shartlar bo'lsa qo'shiladi
	public async getAllMembersByAdmin(input: MembersInquiry): Promise<Members> {
		const { memberStatus, memberType, text } = input.search;
		const match: T = {};
		const sort: T = { [input?.sort ?? 'createdAt']: input?.direction ?? Direction.DESC };

		if (memberStatus) match.memberStatus = memberStatus;
		if (memberType) match.memberType = memberType;
		if (text) match.memberNick = { $regex: new RegExp(text, 'i') };
		console.log('match:', match);

		const result = await this.memberModel
			.aggregate([
				{ $match: match },
				{ $sort: sort },
				{
					$facet: {
						list: [{ $skip: (input.page - 1) * input.limit }, { $limit: input.limit }],
						metaCounter: [{ $count: 'total' }],
					},
				},
			])
			.exec();
		if (!result.length) throw new InternalServerErrorException(Message.NO_DATA_FOUND);

		return result[0];
	}

	// updateMemberByAdmin — ID input'dan olinadi → admin istalgan member'ni o'zgartira oladi (masalan BLOCK)
	public async updateMemberByAdmin(input: MemberUpdate): Promise<Member> {
		const result: Member = await this.memberModel.findOneAndUpdate({ _id: input._id }, input, { new: true }).exec();
		if (!result) throw new InternalServerErrorException(Message.UPDATE_FAILED);

		return result;
	}

	// memberStatsEditor metodi, argumenti — input (StatisticModifier); qaytaradi — yangilangan Member
	public async memberStatsEditor(input: StatisticModifier): Promise<Member> {
		// destructuring — input'dan _id, targetKey, modifier ajratib olinadi
		const { _id, targetKey, modifier } = input;
		// memberModel'ning findOneAndUpdate metodi, argumentlari:
		// 1) { _id: _id } — qaysi document
		// 2) { $inc: { [targetKey]: modifier } } — $inc maydonni modifier qadar oshiradi;
		//    [targetKey] — computed key: maydon nomi o'zgaruvchidan olinadi
		// 3) { new: true } — yangilangan holatni qaytaradi
		const result = await this.memberModel
			.findOneAndUpdate({ _id: _id }, { $inc: { [targetKey]: modifier } }, { new: true })
			.exec();
		if (!result) throw new InternalServerErrorException(Message.UPDATE_FAILED);

		return result;
	}
}
