
const mongoose = require("mongoose");
const Contractor = require("../models/Contractor");
const Branch = require("../models/Branch");

// Get contractors
const getContractors = async (req, res) => {
  try {
    const isAdmin = req.user.role === "admin";
    const requestedBranchId = req.query.branchId || req.query.branch;

    const filter = {};

    if (req.query.includeInactive === "true" && isAdmin) {
      // Admin can view inactive contractors too.
    } else {
      filter.isActive = true;
    }

    if (isAdmin) {
      if (requestedBranchId) {
        if (!mongoose.isValidObjectId(requestedBranchId)) {
          return res.status(400).json({
            message: "Invalid branch ID",
          });
        }

        filter.branch = requestedBranchId;
      }
    } else {
      const assignedBranchIds = [
        ...(Array.isArray(req.user.branches)
          ? req.user.branches.map((branch) =>
              String(branch?._id || branch)
            )
          : []),
        ...(req.user.branch
          ? [String(req.user.branch?._id || req.user.branch)]
          : []),
      ];

      const uniqueBranchIds = [...new Set(assignedBranchIds)];

      if (uniqueBranchIds.length === 0) {
        return res.status(403).json({
          message: "No branch assigned to this user",
        });
      }

      if (requestedBranchId) {
        if (!mongoose.isValidObjectId(requestedBranchId)) {
          return res.status(400).json({
            message: "Invalid branch ID",
          });
        }

        if (!uniqueBranchIds.includes(String(requestedBranchId))) {
          return res.status(403).json({
            message: "You do not have access to this branch",
          });
        }

        filter.branch = requestedBranchId;
      } else {
        filter.branch = { $in: uniqueBranchIds };
      }
    }

    const contractors = await Contractor.find(filter)
      .populate("branch", "name code")
      .sort({ name: 1 });

    return res.status(200).json({
      message: "Contractors fetched successfully",
      contractors,
    });
  } catch (error) {
    console.error("Get contractors error:", error);

    return res.status(500).json({
      message: "Server error",
    });
  }
};


// Create contractor (admin only)
const createContractor = async (req, res) => {
  try {
    const { name, branchId } = req.body;

    if (!name?.trim()) {
      return res.status(400).json({
        message: "Contractor name is required",
      });
    }

    if (!branchId || !mongoose.isValidObjectId(branchId)) {
      return res.status(400).json({
        message: "A valid branch is required",
      });
    }

    const branch = await Branch.findById(branchId);

    if (!branch) {
      return res.status(404).json({
        message: "Branch not found",
      });
    }

    if (!branch.isActive) {
      return res.status(400).json({
        message: "Selected branch is inactive",
      });
    }

    const trimmedName = name.trim();

    const existing = await Contractor.findOne({
      branch: branchId,
      name: {
        $regex: `^${trimmedName.replace(
          /[.*+?^${}()|[\]\\]/g,
          "\\$&"
        )}$`,
        $options: "i",
      },
    });

    if (existing) {
      return res.status(409).json({
        message: "Contractor already exists in this branch",
      });
    }

    const contractor = await Contractor.create({
      name: trimmedName,
      branch: branchId,
    });

    const populatedContractor = await Contractor.findById(
      contractor._id
    ).populate("branch", "name code");

    return res.status(201).json({
      message: "Contractor created successfully",
      contractor: populatedContractor,
    });
  } catch (error) {
    console.error("Create contractor error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Contractor already exists in this branch",
      });
    }

    return res.status(500).json({
      message: "Server error",
    });
  }
};


// Delete contractor (admin only)
const deleteContractor = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid contractor ID",
      });
    }

    const contractor = await Contractor.findById(id);

    if (!contractor) {
      return res.status(404).json({
        message: "Contractor not found",
      });
    }

    // Prevent deletion if contractor is already assigned to records.
    const FormRecord = require("../models/FormRecord");

    const usedInRecords = await FormRecord.exists({
      contractor: contractor._id,
    });

    if (usedInRecords) {
      return res.status(409).json({
        message:
          "This contractor is assigned to form records and cannot be deleted.",
      });
    }

    await contractor.deleteOne();

    return res.status(200).json({
      message: "Contractor deleted successfully",
      deletedContractorId: id,
    });
  } catch (error) {
    console.error("Delete contractor error:", error);

    return res.status(500).json({
      message: "Server error",
    });
  }
};

module.exports = {
  getContractors,
  createContractor,
  deleteContractor,
};
