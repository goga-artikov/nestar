import {ObjectId} from 'bson';

// shapeIntoMongodbObjectId — arrow function, argumenti — target: any
// ternary: string bo'lsa — new ObjectId(target), aks holda — target'ning o'zi
export const shapeIntoMongodbObjectId = (target: any) => {
  return typeof target === 'string' ? new ObjectId(target) : target;
}