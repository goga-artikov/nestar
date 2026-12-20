import { Field, ObjectType } from '@nestjs/graphql';
import { ObjectId } from 'mongoose';
import { LikeGroup } from '../../enums/like.enum';

// "Men shu narsaga like bosganmanmi?" — javob sifatida qaytadi (frontend yurakchani qizil qiladi)
@ObjectType()
export class MeLiked {
	@Field(() => String)
	memberId: ObjectId;

	@Field(() => String)
	likeRefId: ObjectId;

	@Field(() => Boolean)
	myFavorite: boolean;
}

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
