import { Field, InputType, Int } from '@nestjs/graphql';
import { IsNotEmpty, IsOptional, Min } from 'class-validator';
import { ObjectId } from 'mongoose';

// Ro'yxat so'rash uchun qidiruv. Ikkalasi ham ixtiyoriy, lekin bittasi albatta kerak:
@InputType()
class FollowSearch {
	@IsOptional()
	@Field(() => String, { nullable: true })
	followingId?: ObjectId; // getMemberFollowers uchun: "Martinni KIMLAR kuzatyapti?" → Martin id

	@IsOptional()
	@Field(() => String, { nullable: true })
	followerId?: ObjectId; // getMemberFollowings uchun: "Goga KIMLARNI kuzatyapti?" → Goga id
}

// page / limit — sahifalash (property va maqoladagidek)
@InputType()
export class FollowInquiry {
	@IsNotEmpty()
	@Min(1)
	@Field(() => Int)
	page: number;

	@IsNotEmpty()
	@Min(1)
	@Field(() => Int)
	limit: number;

	@IsNotEmpty()
	@Field(() => FollowSearch)
	search: FollowSearch;
}
