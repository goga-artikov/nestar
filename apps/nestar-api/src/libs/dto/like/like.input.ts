import { Field, InputType } from '@nestjs/graphql';
import { IsNotEmpty } from 'class-validator';
import { ObjectId } from 'mongoose';
import { LikeGroup } from '../../enums/like.enum';

// Like yaratish uchun kerak bo'lgan 3 ta ma'lumot.
// E'tibor: buni FRONTEND yubormaydi — backend o'zi yig'adi:
// memberId tokendan, likeRefId resolver argumentidan, likeGroup esa qaysi service ekanidan.
@InputType()
export class LikeInput {
	@IsNotEmpty()
	@Field(() => String)
	memberId: ObjectId; // KIM like bosdi

	@IsNotEmpty()
	@Field(() => String)
	likeRefId: ObjectId; // NIMAGA like bosildi (uy / maqola / member _id si)

	@IsNotEmpty()
	@Field(() => LikeGroup)
	likeGroup: LikeGroup; // u narsa QAYSI TURDAN: MEMBER / PROPERTY / ARTICLE
}
