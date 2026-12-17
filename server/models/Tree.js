import mongoose from 'mongoose';

const treeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    species: {
      type: String,
      required: true,
      trim: true,
    },
    plantedDate: {
      type: String,
      required: true,
      trim: true,
    },
    locationName: {
      type: String,
      required: true,
      trim: true,
    },
    coordinates: {
      lat: {
        type: Number,
        required: true,
        min: -90,
        max: 90,
      },
      lng: {
        type: Number,
        required: true,
        min: -180,
        max: 180,
      },
    },
    status: {
      type: String,
      enum: ['alive', 'needs-care', 'dead'],
      default: 'alive',
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { timestamps: true }
);

export const Tree = mongoose.model('Tree', treeSchema);
