import { Schema, model, Document, Types } from 'mongoose';

export interface IBadge extends Document {
  name: string;
  userId: Types.ObjectId;
  createdAt: Date;
}

const BadgeSchema = new Schema<IBadge>(
  {
    name: { type: String, required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true }
  },
  { timestamps: true }
);

export default model<IBadge>('Badge', BadgeSchema);
