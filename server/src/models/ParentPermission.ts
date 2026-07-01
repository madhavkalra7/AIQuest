import { Schema, model, Document, Types } from 'mongoose';

export interface IParentPermission extends Document {
  userId: Types.ObjectId;
  parentEmail: string;
  approved: boolean;
  approvalToken: string;
  createdAt: Date;
}

const ParentPermissionSchema = new Schema<IParentPermission>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    parentEmail: { type: String, required: true },
    approved: { type: Boolean, default: false },
    approvalToken: { type: String, required: true, unique: true }
  },
  { timestamps: true }
);

export default model<IParentPermission>('ParentPermission', ParentPermissionSchema);
