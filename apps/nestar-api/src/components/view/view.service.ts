import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { View } from '../../libs/dto/view/view';
import { ViewInput } from '../../libs/dto/view/view.input';
import { T } from '../../libs/types/common';

@Injectable()
export class ViewService {
	constructor(@InjectModel('View') private readonly viewModel: Model<View>) {}

	// recordView metodi, argumenti — ViewInput (memberId, viewRefId, viewGroup); qaytaradi — yangi View yoki null
	public async recordView(input: ViewInput): Promise<View | null> {
		// Avval shu member shu narsani ko'rganmi — tekshiramiz
		const viewExist = await this.checkViewExistence(input);
		if (!viewExist) {
			console.log('- New View Insert -');
			// Ko'rmagan → viewModel'ning create metodi bilan yangi view yoziladi
			return await this.viewModel.create(input);
		} else return null;
	}

	// private — faqat shu klass ichida; memberId + viewRefId bo'yicha bitta view qidiradi
	private async checkViewExistence(input: ViewInput): Promise<View> {
		const { memberId, viewRefId } = input;
		const search: T = { memberId: memberId, viewRefId: viewRefId };
		return await this.viewModel.findOne(search).exec();
	}
}
