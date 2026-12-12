import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { Member } from '../../libs/dto/member/member';
import { T } from '../../libs/types/common';
import { JwtService } from '@nestjs/jwt';
import { shapeIntoMongodbObjectId } from '../../libs/config';

@Injectable()
export class AuthService {
	constructor(private jwtService: JwtService) {}

	public async hashPassword(memberPassword: string): Promise<string> {
		const salt = await bcrypt.genSalt();
		return await bcrypt.hash(memberPassword, salt);
	}

	public async comparePasswords(password: string, hashedPassword: string): Promise<boolean> {
		return await bcrypt.compare(password, hashedPassword);
	}

	public async createToken(member: Member): Promise<string> {
		const payload: T = {};
		Object.keys(member['_doc'] ? member['_doc'] : member).map((ele) => {
			payload[`${ele}`] = member[`${ele}`];
		});
		delete payload.memberPassword;

		return await this.jwtService.signAsync(payload);
	}

	// verifyToken metodi, argumenti — token: string, qaytaradi — Promise<Member>
	public async verifyToken(token: string): Promise<Member> {
		// jwtService'ning verifyAsync metodi, argumenti — token: imzo va muddatni tekshirib, payload'ni qaytaradi
		const member = await this.jwtService.verifyAsync(token);
		// shapeIntoMongodbObjectId — standalone funksiya, argumenti — member._id (string → ObjectId)
		member._id = shapeIntoMongodbObjectId(member._id);
		return member;
	}
}
