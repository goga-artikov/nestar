import { Schema } from 'mongoose';

// FOLLOW = obuna (Instagramdagi "Follow" tugmasi).
// Har bir obuna — bazadagi bitta hujjat: "KIM (followerId) KIMNI (followingId) kuzatyapti".
// Masalan: Goga Martinni kuzatsa → { followerId: <Goga id>, followingId: <Martin id> }
const FollowSchema = new Schema(
	{
		// kuzatilayotgan odam (Martin)
		followingId: {
			type: Schema.Types.ObjectId,
			required: true,
		},

		// kuzatayotgan odam, ya'ni obunachi (Goga)
		followerId: {
			type: Schema.Types.ObjectId,
			required: true,
		},
	},
	{ timestamps: true },
);

// unique: bitta odam boshqa birovga faqat BIR MARTA obuna bo'la oladi
FollowSchema.index({ followingId: 1, followerId: 1 }, { unique: true });

export default FollowSchema;
