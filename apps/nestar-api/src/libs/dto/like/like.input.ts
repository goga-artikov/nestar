import { Field, InputType } from '@nestjs/graphql';
import { IsNotEmpty } from 'class-validator';
import { ObjectId } from 'mongoose';
import { LikeGroup } from '../../enums/like.enum';

@InputType()
export class LikeInput {
	@IsNotEmpty()
	@Field(() => String)
	memberId: ObjectId; // kim like bosdi

	@IsNotEmpty()
	@Field(() => String)
	likeRefId: ObjectId; // nimaga like bosildi (member / property / article _id si)

	@IsNotEmpty()
	@Field(() => LikeGroup)
	likeGroup: LikeGroup; // qaysi kolleksiya: MEMBER / PROPERTY / ARTICLE
}
