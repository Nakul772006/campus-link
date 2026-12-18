import { model, Schema } from 'mongoose';

/**
 * Represents a shortened campus link document stored in Cosmos DB.
 */
export interface ILink {
  shortCode: string;
  longUrl: string;
  clicks: number;
  expiryDate?: Date | null;
  qrCodeUrl: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const linkSchema = new Schema<ILink>(
  {
    shortCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    longUrl: {
      type: String,
      required: true,
      trim: true,
    },
    clicks: {
      type: Number,
      default: 0,
    },
    expiryDate: {
      type: Date,
      default: null,
    },
    qrCodeUrl: {
      type: String,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

linkSchema.index({ createdAt: -1 });

export const Link = model<ILink>('Link', linkSchema);

export default Link;
