import { Schema } from 'mongoose';
import { LikeGroup } from '../libs/enums/like.enum';

// LIKE = bitta "yurakcha" (Instagramdagidek).
// Har bir like — bazadagi bitta hujjat: "KIM (memberId) NIMAGA (likeRefId) like bosdi".
// Masalan: { likeGroup: 'PROPERTY', likeRefId: <uy id>, memberId: <Goga id> }
const LikeSchema = new Schema(
	{
		// like qaysi turdagi narsaga bosilgan: MEMBER / PROPERTY / ARTICLE
		likeGroup: {
			type: String,
			enum: LikeGroup,
			required: true,
		},

		// like bosilgan narsaning _id si (uy, maqola yoki member)
		likeRefId: {
			type: Schema.Types.ObjectId,
			required: true,
		},

		// like bosgan odamning _id si
		memberId: {
			type: Schema.Types.ObjectId,
			required: true,
			ref: 'Member',
		},
	},
	{ timestamps: true, collection: 'likes' },
);

// unique: bitta odam bitta narsaga faqat BIR MARTA like bosa oladi
// (ikkinchi marta yozmoqchi bo'lsa — MongoDB xato beradi)
LikeSchema.index({ memberId: 1, likeRefId: 1 }, { unique: true });

export default LikeSchema;
