
const express = require("express");
const router = express.Router();

const {
  getContractors,
  createContractor,
  deleteContractor,
} = require("../controllers/contractorController");

const protect = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

// Admin, manager and user can view contractors
router.get(
  "/",
  protect,
  authorize("admin", "manager", "user"),
  getContractors
);

// Admin only
router.post(
  "/",
  protect,
  authorize("admin"),
  createContractor
);

// Admin only
router.delete(
  "/:id",
  protect,
  authorize("admin"),
  deleteContractor
);

module.exports = router;
