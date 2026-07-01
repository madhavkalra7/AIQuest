import { Schema, model, Document, Types } from 'mongoose';

export interface IProject extends Document {
  title: string;
  config: string;
  ownerId: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ProjectSchema = new Schema<IProject>(
  {
    title: { type: String, required: true },
    config: { type: String, required: true },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true }
  },
  { timestamps: true }
);

export default model<IProject>('Project', ProjectSchema);
