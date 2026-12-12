import {ObjectId} from 'bson';

// shapeIntoMongoObjectId — arrow function, argumenti — target: any
// ternary: string bo'lsa — new ObjectId(target), aks holda — target'ning o'zi
export const shapeIntoMongoObjectId = (target: any) => {
  return typeof target === 'string' ? new ObjectId(target) : target;
}

export const availableAgentSorts = ['createdAt', 'updatedAt', 'memberLikes', 'memberViews', 'memberRank'];
export const availableMemberSorts = ['createdAt', 'updatedAt', 'memberLikes', 'memberViews'];
