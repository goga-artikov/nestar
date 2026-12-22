import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import LikeSchema from '../../schemas/Like.model';
import { LikeService } from './like.service';

// LikeModule — "yordamchi" modul.
// Uning O'Z resolver'i (API'si) YO'Q. Like API'lari boshqa joylarda:
//   likeTargetMember        → member.resolver
//   likeTargetProperty      → property.resolver
//   likeTargetBoardArticle  → board-article.resolver
// Ular hammasi shu modulning LikeService'idan foydalanadi.
@Module({
	imports: [MongooseModule.forFeature([{ name: 'Like', schema: LikeSchema }])],
	providers: [LikeService],
	exports: [LikeService], // boshqa modullar ishlata olishi uchun "tashqariga beramiz"
})
export class LikeModule {}
