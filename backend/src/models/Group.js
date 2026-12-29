const mongoose = require('mongoose');

function normalizeMembers(members) {
  if (!Array.isArray(members)) return [];
  return members.map((m) => (typeof m === 'string' ? m.trim() : '')).filter(Boolean);
}

const groupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Group name is required'],
      trim: true,
      minlength: [2, 'Group name must be at least 2 characters'],
      maxlength: [80, 'Group name must be at most 80 characters'],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    members: {
      type: [String],
      required: true,
      set: normalizeMembers,
      validate: [
        {
          validator(arr) {
            return Array.isArray(arr) && arr.length >= 2 && arr.length <= 6;
          },
          message: 'A group must have between 2 and 6 members',
        },
        {
          validator(arr) {
            const lower = arr.map((m) => m.toLowerCase());
            return new Set(lower).size === lower.length;
          },
          message: 'Member names must be unique within a group',
        },
      ],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

module.exports = mongoose.model('Group', groupSchema);
