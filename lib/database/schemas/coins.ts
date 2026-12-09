import mongoose, { type Document, Schema } from "mongoose";

export interface IKakeleCoin extends Document {
  price: number;
  amount: number;
  iconURL: string;
  name: string;
}

export const kakeleCoinSchema: Schema<IKakeleCoin> = new Schema<IKakeleCoin>(
  {
    price: { type: Number, required: true },
    amount: { type: Number, required: true },
    iconURL: { type: String, required: true },
    name: { type: String, required: true },
  },
  { timestamps: true },
);

export default mongoose.models.KakeleCoin ||
  mongoose.model<IKakeleCoin>("KakeleCoin", kakeleCoinSchema);
