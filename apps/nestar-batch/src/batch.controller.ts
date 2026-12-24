import { Controller, Get, Logger } from '@nestjs/common';
import { Cron, Timeout } from '@nestjs/schedule';
import { BatchService } from './batch.service';
import { BATCH_ROLLBACK, BATCH_TOP_AGENTS, BATCH_TOP_PROPERTIES } from './libs/config';

// Controller faqat VAQTNI biladi (qachon ishlasin), ishning o'zini BatchService bajaradi.
//
// @Timeout(1000)  — server yongandan 1 soniya keyin, BIR MARTA
// @Interval(1000) — HAR 1 soniyada (bu yerda ishlatilmagan)
// @Cron('...')    — aniq jadval bo'yicha
//
// Cron yozuvi 6 ta qismdan iborat:   '20   00    01    *    *    *'
//                                  soniya daqiqa soat  kun   oy  hafta kuni      (* — har qanday)
//
// Har kecha 3 ta ish ketma-ket bajariladi:
//   01:00:00 — ROLLBACK:       hamma reytingni 0 qilish
//   01:00:20 — TOP_PROPERTIES: uylar reytingini hisoblash
//   01:00:40 — TOP_AGENTS:     agentlar reytingini hisoblash
// Tez sinash uchun vaqtincha '00 * * * * *', '20 * * * * *', '40 * * * * *' qilib qo'ying (har daqiqada ishlaydi)
@Controller()
export class BatchController {
	private logger: Logger = new Logger('BatchController');

	constructor(private readonly batchService: BatchService) {}

	@Timeout(1000)
	handleTimeout() {
		this.logger.debug('BATCH SERVER READY');
	}

	@Cron('00 00 01 * * *', { name: BATCH_ROLLBACK })
	public async batchRollback() {
		try {
			this.logger['context'] = BATCH_ROLLBACK; // logda [BATCH_ROLLBACK] deb chiqadi
			this.logger.debug('EXECUTED!');
			await this.batchService.batchRollback();
		} catch (err) {
			// xatoni qaytaradigan klient yo'q — faqat logga yozamiz, server esa ishlashda davom etadi
			this.logger.error(err);
		}
	}

	@Cron('20 00 01 * * *', { name: BATCH_TOP_PROPERTIES })
	public async batchTopProperties() {
		try {
			this.logger['context'] = BATCH_TOP_PROPERTIES;
			this.logger.debug('EXECUTED!');
			await this.batchService.batchTopProperties();
		} catch (err) {
			this.logger.error(err);
		}
	}

	@Cron('40 00 01 * * *', { name: BATCH_TOP_AGENTS })
	public async batchTopAgents() {
		try {
			this.logger['context'] = BATCH_TOP_AGENTS;
			this.logger.debug('EXECUTED!');
			await this.batchService.batchTopAgents();
		} catch (err) {
			this.logger.error(err);
		}
	}

	@Get()
	getHello(): string {
		return this.batchService.getHello();
	}
}
