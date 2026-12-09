import {ObjectId} from 'bson';

export const shapeIntoMongodbObjectId = (target: any) => {
  return typeof target === 'string' ? new ObjectId(target) : target;
}