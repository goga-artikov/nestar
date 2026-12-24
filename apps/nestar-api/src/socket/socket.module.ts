import { Module } from '@nestjs/common';
import { SocketGateway } from './socket.gateway';
import { AuthModule } from '../components/auth/auth.module';

@Module({
	imports: [AuthModule], // SocketGateway ichida AuthService (verifyToken) kerak
	providers: [SocketGateway],
})
export class SocketModule {}
