import mongoose from 'mongoose';
import toJSON from '../../db/plugins/toJSON.js';
import { REVIEW } from '../../config/constants.js';

const sampleReviewSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    seedKey: { type: String, required: true, trim: true },
    reviewerName: { type: String, required: true, trim: true, maxlength: 80 },
    rating: {
      type: Number,
      required: true,
      min: REVIEW.RATING_MIN,
      max: REVIEW.RATING_MAX,
      validate: Number.isInteger,
    },
    title: { type: String, required: true, trim: true, maxlength: REVIEW.TITLE_MAX },
    comment: {
      type: String,
      required: true,
      trim: true,
      minlength: REVIEW.COMMENT_MIN,
      maxlength: REVIEW.COMMENT_MAX,
    },
  },
  { timestamps: true },
);

sampleReviewSchema.index({ product: 1, seedKey: 1 }, { unique: true });
sampleReviewSchema.index({ product: 1, createdAt: -1 });
sampleReviewSchema.plugin(toJSON);

export default mongoose.models.SampleReview || mongoose.model('SampleReview', sampleReviewSchema);
