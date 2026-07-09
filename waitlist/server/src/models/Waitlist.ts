import { Schema, model, Document } from 'mongoose';

export interface IWaitlist extends Document {
  name: string;
  email: string;
  country: string;
  age: number;
  position: number;
  confirmed: boolean;
  confirmToken?: string;
  createdAt: Date;
}

const WaitlistSchema = new Schema<IWaitlist>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    country: { type: String, required: true },
    age: { type: Number, required: true, min: 1, max: 120 },
    position: { type: Number, default: 0 },
    confirmed: { type: Boolean, default: false },
    confirmToken: { type: String, index: true, sparse: true },
  },
  { timestamps: true }
);

export default model<IWaitlist>('Waitlist', WaitlistSchema);
