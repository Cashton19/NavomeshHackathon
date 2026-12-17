import mongoose from 'mongoose';

const maintenanceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    treeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tree',
      required: true,
      index: true,
    },
    treeSpecies: {
      type: String,
      required: true,
      trim: true,
    },
    activityType: {
      type: String,
      enum: ['watering', 'fertilization', 'pruning', 'pest-control'],
      required: true,
    },
    maintenanceDate: {
      type: String,
      required: true,
      trim: true,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: ['completed', 'scheduled'],
      default: 'completed',
    },
    completed: {
      type: Boolean,
      default: true,
    },
    paymentStatus: {
      type: String,
      enum: ['none', 'pending', 'paid'],
      default: 'none',
    },
    cancellable: {
      type: Boolean,
      default: false,
    },
    amountCents: {
      type: Number,
      default: 0,
    },
    stripeSessionId: {
      type: String,
      sparse: true,
    },
  },
  { timestamps: true }
);

export const Maintenance = mongoose.model('Maintenance', maintenanceSchema);
