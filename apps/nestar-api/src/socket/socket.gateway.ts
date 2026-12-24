import { Logger } from '@nestjs/common';
import { OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, WebSocket } from 'ws'; // WebSocket'ni ham shu yerdan olamiz: Node 20'da u o'z-o'zidan mavjud emas
import * as url from 'url';
import { Member } from '../libs/dto/member/member';
import { AuthService } from '../components/auth/auth.service';

// Chatga yozilgan bitta xabar
interface MessagePayload {
	event: string; // 'message'
	text: string; // xabar matni
	memberData: Member; // kim yozdi (mehmon bo'lsa null)
}

// "Kimdir kirdi / chiqdi" degan xabar
interface InfoPayload {
	event: string; // 'info'
	totalClients: number; // hozir nechta klient ulangan
	memberData: Member; // kim kirdi yoki chiqdi (mehmon bo'lsa null)
	action: string; // 'joined' (kirdi) yoki 'left' (chiqdi)
}

// GraphQL — XAT yozishga o'xshaydi: klient so'raydi, server javob beradi, aloqa uziladi.
// WebSocket — TELEFON qo'ng'irog'iga o'xshaydi: aloqa ochiq turadi, server ham o'zi birinchi bo'lib gapira oladi.
// Gateway — WebSocket uchun "resolver": ulanish, uzilish va xabarlarni shu klass kutib oladi.
//
// XABAR KIMGA BORADI — 3 xil:
//   1. Client    — faqat bitta klientga      → client.send()
//   2. Broadcast — yuborgandan BOSHQA hammaga → broadcastMessage()
//   3. Emit      — HAMMAGA, yuborganga ham   → emitMessage()
@WebSocketGateway({ transports: ['websocket'], secure: false })
export class SocketGateway implements OnGatewayInit {
	private logger: Logger = new Logger('SocketEventsGateway');
	private summaryClient: number = 0; // hozir nechta klient ulangan
	// Map — "kalit → qiymat" daftari: qaysi ulanish (client) → qaysi member
	private clientsAuthMap = new Map<WebSocket, Member>();
	// oxirgi 5 ta xabar. Bazada emas, server xotirasida turadi → server o'chsa, yo'qoladi
	private messagesList: MessagePayload[] = [];

	constructor(private authService: AuthService) {}

	// WebSocket serverning o'zi: server.clients — hozir ulangan hamma klientlar
	@WebSocketServer()
	server: Server;

	// WebSocket server tayyor bo'lganda BIR MARTA ishlaydi
	public afterInit(server: Server) {
		this.logger.verbose(`WebSocket Server Initialized & total [${this.summaryClient}]`);
	}

	// Ulangan odam kim? Token manzilning ichida keladi: ws://localhost:3007?token=eyJhb...
	private async retrieveAuth(req: any): Promise<Member> {
		try {
			const parseUrl = url.parse(req.url, true); // true → ?token=... qismini obyektga aylantiradi
			const { token } = parseUrl.query;
			return await this.authService.verifyToken(token as string);
		} catch (err) {
			return null; // token yo'q yoki yaroqsiz → mehmon (xato bermaymiz, chat mehmonga ham ochiq)
		}
	}

	// KIRDI — har bir yangi klient ulanganda ishlaydi
	public async handleConnection(client: WebSocket, req: any) {
		const authMember = await this.retrieveAuth(req);
		this.summaryClient++;
		this.clientsAuthMap.set(client, authMember); // eslab qolamiz: shu ulanish — shu member

		const clientNick: string = authMember?.memberNick ?? 'Guest';
		this.logger.verbose(`Connection [${clientNick}] & total [${this.summaryClient}]`);

		const infoMsg: InfoPayload = {
			event: 'info',
			totalClients: this.summaryClient,
			memberData: authMember,
			action: 'joined',
		};
		this.emitMessage(infoMsg); // hammaga: "falonchi kirdi"

		// faqat yangi kirganga: oxirgi xabarlar (chat bo'sh ko'rinmasligi uchun)
		client.send(JSON.stringify({ event: 'getMessages', list: this.messagesList }));
	}

	// CHIQDI — klient uzilganda ishlaydi (sahifani yopdi, internet uzildi ...)
	public handleDisconnect(client: WebSocket) {
		const authMember = this.clientsAuthMap.get(client); // avval o'qib olamiz, keyin o'chiramiz
		this.summaryClient--;
		this.clientsAuthMap.delete(client);

		const clientNick: string = authMember?.memberNick ?? 'Guest';
		this.logger.verbose(`Disconnection [${clientNick}] & total [${this.summaryClient}]`);

		const infoMsg: InfoPayload = {
			event: 'info',
			totalClients: this.summaryClient,
			memberData: authMember,
			action: 'left',
		};
		this.broadcastMessage(client, infoMsg); // chiqib ketganning o'ziga yuborib bo'lmaydi → qolganlarga
	}

	// XABAR YOZDI — klient { "event": "message", "data": "salom" } yuborsa ishlaydi (payload = "salom")
	@SubscribeMessage('message')
	public async handleMessage(client: WebSocket, payload: string): Promise<void> {
		// kim yozganini klientdan so'ramaymiz (yolg'on aytishi mumkin) → o'zimiz eslab qolganimizdan olamiz
		const authMember = this.clientsAuthMap.get(client);
		const newMessage: MessagePayload = { event: 'message', text: payload, memberData: authMember };

		const clientNick: string = authMember?.memberNick ?? 'Guest';
		this.logger.verbose(`NEW MESSAGE [${clientNick}]: ${payload}`);

		this.messagesList.push(newMessage);
		// 5 tadan oshsa, boshidan (eng eskisidan) ortiqchasini kesib tashlaymiz
		if (this.messagesList.length > 5) this.messagesList.splice(0, this.messagesList.length - 5);

		this.emitMessage(newMessage); // hammaga, yozganning o'ziga ham
	}

	// yuborgandan BOSHQA hammaga
	private broadcastMessage(sender: WebSocket, message: InfoPayload | MessagePayload) {
		this.server.clients.forEach((client) => {
			// OPEN — aloqa ochiq. Uzilayotgan klientga yuborsak, xato bo'lishi mumkin
			if (client !== sender && client.readyState === WebSocket.OPEN) {
				client.send(JSON.stringify(message)); // WebSocket'dan obyekt emas, matn o'tadi → JSON
			}
		});
	}

	// HAMMAGA
	private emitMessage(message: InfoPayload | MessagePayload) {
		this.server.clients.forEach((client) => {
			if (client.readyState === WebSocket.OPEN) {
				client.send(JSON.stringify(message));
			}
		});
	}
}
