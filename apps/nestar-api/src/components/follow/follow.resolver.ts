import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { ObjectId } from 'mongoose';
import { FollowService } from './follow.service';
import { Follower, Followers, Followings } from '../../libs/dto/follow/follow';
import { FollowInquiry } from '../../libs/dto/follow/follow.input';
import { AuthGuard } from '../auth/guards/auth.guard';
import { WithoutGuard } from '../auth/guards/without.guard';
import { AuthMember } from '../auth/decorators/authMember.decorator';
import { shapeIntoMongoObjectId } from '../../libs/config';

// Misollarda: Goga (men, login qilgan) va Martin (boshqa odam)
@Resolver()
export class FollowResolver {
	constructor(private readonly followService: FollowService) {}

	// "Follow" tugmasi: Goga Martinga obuna bo'ladi
	// AuthGuard — kim obuna bo'layotganini bilish uchun login shart
	@UseGuards(AuthGuard)
	@Mutation(() => Follower)
	public async subscribe(
		@Args('input') input: string, // Martinning id si (KIMGA obuna)
		@AuthMember('_id') memberId: ObjectId, // Goganing id si (KIM obuna) — tokendan
	): Promise<Follower> {
		console.log('Mutation: subscribe');
		const followingId = shapeIntoMongoObjectId(input); // string → ObjectId
		return await this.followService.subscribe(memberId, followingId);
	}

	// "Unfollow" tugmasi: Goga Martindan obunani bekor qiladi
	@UseGuards(AuthGuard)
	@Mutation(() => Follower)
	public async unsubscribe(
		@Args('input') input: string,
		@AuthMember('_id') memberId: ObjectId,
	): Promise<Follower> {
		console.log('Mutation: unsubscribe');
		const followingId = shapeIntoMongoObjectId(input);
		return await this.followService.unsubscribe(memberId, followingId);
	}

	// "Goga KIMLARNI kuzatyapti?" ro'yxati — profil sahifasidagi "Following" bo'limi
	// WithoutGuard — hamma ko'ra oladi (login ixtiyoriy)
	@UseGuards(WithoutGuard)
	@Query(() => Followings)
	public async getMemberFollowings(
		@Args('input') input: FollowInquiry,
		@AuthMember('_id') memberId: ObjectId,
	): Promise<Followings> {
		console.log('Query: getMemberFollowings');
		const { followerId } = input.search;
		input.search.followerId = shapeIntoMongoObjectId(followerId); // aggregation string'ni tanimaydi → ObjectId
		return await this.followService.getMemberFollowings(memberId, input);
	}

	// "Martinni KIMLAR kuzatyapti?" ro'yxati — profil sahifasidagi "Followers" bo'limi
	@UseGuards(WithoutGuard)
	@Query(() => Followers)
	public async getMemberFollowers(
		@Args('input') input: FollowInquiry,
		@AuthMember('_id') memberId: ObjectId,
	): Promise<Followers> {
		console.log('Query: getMemberFollowers');
		const { followingId } = input.search;
		input.search.followingId = shapeIntoMongoObjectId(followingId);
		return await this.followService.getMemberFollowers(memberId, input);
	}
}
