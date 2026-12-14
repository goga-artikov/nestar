import { ObjectId } from 'mongoose';

// T — istalgan kalit/qiymatli obyekt turi (match, sort kabi dinamik obyektlar uchun)
export interface T {
	[key: string]: any;
}

// StatisticModifier — memberStatsEditor metodining input turi
export interface StatisticModifier {
	// _id — qaysi member'ning statistikasi o'zgaradi
	_id: ObjectId;
	// targetKey — qaysi maydon: 'memberProperties', 'memberArticles', 'memberLikes' ...
	targetKey: string;
	// modifier — qanchaga: +1 (qo'shish) yoki -1 (ayirish)
	modifier: number;
}
