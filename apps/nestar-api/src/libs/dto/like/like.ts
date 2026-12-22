import { Field, ObjectType } from '@nestjs/graphql';
import { ObjectId } from 'mongoose';
import { LikeGroup } from '../../enums/like.enum';

// MeLiked = "MEN shu narsaga like bosganmanmi?" degan savolga javob.
// Frontend shunga qarab yurakchani QIZIL (bosilgan) yoki BO'SH qilib chizadi.
// Bosgan bo'lsa → [{ memberId, likeRefId, myFavorite: true }]
// Bosmagan bo'lsa → []  (bo'sh massiv)
@ObjectType()
export class MeLiked {
	@Field(() => String)
	memberId: ObjectId;

	@Field(() => String)
	likeRefId: ObjectId;

	@Field(() => Boolean)
	myFavorite: boolean; // true = yurakcha qizil
}

// Like — bazadagi like hujjatining GraphQL shakli
@ObjectType()
export class Like {
	@Field(() => String)
	_id: ObjectId;

	@Field(() => LikeGroup)
	likeGroup: LikeGroup;

	@Field(() => String)
	likeRefId: ObjectId;

	@Field(() => String)
	memberId: ObjectId;

	@Field(() => Date)
	createdAt: Date;

	@Field(() => Date)
	updatedAt: Date;
}
