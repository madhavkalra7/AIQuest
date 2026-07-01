import { Schema, model, Document } from 'mongoose';

export interface IUser extends Document {
  clerkId: string;
  email: string;
  username: string;
  role: string;
  xp: number;
  coins: number;
  avatar: string;
  level: string;
  completedQuests: string[];
  createdAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    clerkId: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true, unique: true },
    username: { type: String, required: true },
    role: { type: String, default: 'student' },
    xp: { type: Number, default: 0 },
    coins: { type: Number, default: 120 },
    avatar: { type: String, default: 'BOT-X11' },
    level: { type: String, default: 'AI Explorer' },
    completedQuests: { type: [String], default: [] }
  },
  { timestamps: true }
);

export default model<IUser>('User', UserSchema);
