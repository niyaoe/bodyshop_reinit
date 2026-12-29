
const mongoose = require("mongoose");

const contractorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Branch",
      required: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Same contractor name can exist in different branches,
// but not twice in the same branch.
contractorSchema.index(
  { name: 1, branch: 1 },
  { unique: true }
);

module.exports = mongoose.model("Contractor", contractorSchema);
