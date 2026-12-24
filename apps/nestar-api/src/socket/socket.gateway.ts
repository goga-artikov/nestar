import { Logger } from '@nestjs/common';
import { OnGatewayInit, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import { Server, WebSocket } from 'ws'; // WebSocket'ni ham shu yerdan olamiz: Node 20'da u o'z-o'zidan mavjud emas

// GraphQL — XAT yozishga o'xshaydi: klient so'raydi, server javob beradi, aloqa uziladi.
// WebSocket — TELEFON qo'ng'irog'iga o'xshaydi: aloqa ochiq turadi, server ham o'zi birinchi bo'lib gapira oladi.
// Gateway — WebSocket uchun "resolver": ulanish, uzilish va xabarlarni shu klass kutib oladi.
@WebSocketGateway({ transports: ['websocket'], secure: false })
export class SocketGateway implements OnGatewayInit {
	private logger: Logger = new Logger('SocketEventsGateway');
	private summaryClient: number = 0; // hozir nechta klient ulangan

	// WebSocket server tayyor bo'lganda BIR MARTA ishlaydi
	public afterInit(server: Server) {
		this.logger.log(`WebSocket Server Initialized total: ${this.summaryClient}`);
	}

	// har bir yangi klient ulanganda ishlaydi
	handleConnection(client: WebSocket, ...args: any[]) {
		this.summaryClient++;
		this.logger.log(`== Client connected total: ${this.summaryClient} ==`);
	}

	// klient uzilganda ishlaydi (sahifani yopdi, internet uzildi ...)
	handleDisconnect(client: WebSocket) {
		this.summaryClient--;
		this.logger.log(`== Client disconnected left total: ${this.summaryClient} ==`);
	}

	// klient { "event": "message", "data": ... } yuborsa — shu metod ishlaydi
	@SubscribeMessage('message')
	public handleMessage(client: WebSocket, payload: any): string {
		return 'Hello world!'; // javob faqat yuborgan klientga qaytadi
	}
}
